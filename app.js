(() => {
  const $ = (s) => document.querySelector(s);
  const KHOA_THEM = "cocatube-video-them";
  const KHOA_THICH = "cocatube-yeu-thich";
  const KHOA_GIAO_DIEN = "cocatube-giao-dien";

  const doc = (k, macDinh) => { try { return JSON.parse(localStorage.getItem(k)) ?? macDinh; } catch { return macDinh; } };
  const ghi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  const KHOA_DA_XOA = "cocatube-da-xoa";
  let videoThem = doc(KHOA_THEM, []);      // [{id, ten, kenh, dm, dmTen}]
  let yeuThich = new Set(doc(KHOA_THICH, []));
  let daXoa = new Set(doc(KHOA_DA_XOA, [])); // "danhmuc|id" của video có sẵn đã bị xoá
  const KHOA_SUA_DM = "cocatube-sua-danh-muc";
  let suaDm = Object.assign({ ten: {}, bieuTuong: {}, thuTu: [] }, doc(KHOA_SUA_DM, {})); // tên, biểu tượng, thứ tự do Coca đặt
  let dangXem = null;
  let boLoc = "tat-ca";

  // ---------- Dữ liệu ----------
  // Danh mục sau khi áp tên, biểu tượng và thứ tự Coca đã sửa
  function layDanhMuc() {
    const ds = layDanhMucGoc();
    for (const d of ds) {
      if (suaDm.ten[d.id]) d.ten = suaDm.ten[d.id];
      if (suaDm.bieuTuong[d.id]) d.bieuTuong = suaDm.bieuTuong[d.id];
    }
    const viTri = (d, i) => { const k = suaDm.thuTu.indexOf(d.id); return k < 0 ? 10000 + i : k; };
    return ds.map((d, i) => [viTri(d, i), d]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }

  function layDanhMucGoc() {
    const ds = DANH_MUC_MAC_DINH.map((d) => ({
      ...d,
      videos: d.videos.filter((v) => !daXoa.has(d.id + "|" + v.id)).map((v) => ({ ...v, dm: d.id }))
    }));
    for (const v of videoThem) {
      let d = ds.find((x) => x.id === v.dm);
      if (!d) { d = { id: v.dm, ten: v.dmTen || v.dm, bieuTuong: "⭐", videos: [] }; ds.push(d); }
      d.videos.push({ ...v, cuaToi: true });
    }
    return ds;
  }
  const tatCaVideo = () => layDanhMuc().flatMap((d) => d.videos.map((v) => ({ ...v, dmTen: d.ten })));
  const anh = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const chuCai = (s) => (s || "?").trim().charAt(0).toUpperCase();
  const mauKenh = (s) => `hsl(${[...(s || "")].reduce((a, c) => a + c.charCodeAt(0), 0) * 37 % 360} 65% 50%)`;
  const thoat = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function layIdYoutube(link) {
    link = link.trim();
    if (/^[\w-]{11}$/.test(link)) return link;
    const m = link.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);
    return m ? m[1] : null;
  }

  // ---------- Thẻ video ----------
  function theVideo(v) {
    const el = document.createElement("div");
    el.className = "the";
    el.innerHTML = `
      <div class="anh-nho">
        <img loading="lazy" src="${anh(v.id)}" alt="">
        <div class="phat">▶</div>
        <button class="the-tim" title="Yêu thích">${yeuThich.has(v.id) ? "❤️" : "🤍"}</button>
        <button class="the-tim the-xoa" title="Xoá khỏi danh mục">🗑️</button>
      </div>
      <div class="thong-tin">
        <div class="avatar nho" style="background:${mauKenh(v.kenh)}">${thoat(chuCai(v.kenh))}</div>
        <div><h3>${thoat(v.ten)}</h3><p>${thoat(v.kenh || "")}</p></div>
      </div>`;
    el.addEventListener("click", () => moVideo(v.id));
    el.querySelector(".the-tim").addEventListener("click", (e) => { e.stopPropagation(); doiYeuThich(v.id); });
    el.querySelector(".the-xoa").addEventListener("click", (e) => { e.stopPropagation(); xoaVideo(v); });
    return el;
  }

  // Xoá video khỏi danh mục (có nút Hoàn tác)
  function xoaVideo(v) {
    const dmTen = layDanhMuc().find((d) => d.id === v.dm)?.ten || "";
    if (!confirm(`Xoá "${v.ten}" khỏi danh mục "${dmTen}"?`)) return;
    let hoanTac;
    if (v.cuaToi) {
      const viTri = videoThem.findIndex((x) => x.id === v.id && x.dm === v.dm);
      const ban = videoThem[viTri];
      videoThem.splice(viTri, 1);
      hoanTac = () => { videoThem.splice(viTri, 0, ban); ghi(KHOA_THEM, videoThem); };
    } else {
      const khoa = v.dm + "|" + v.id;
      daXoa.add(khoa);
      hoanTac = () => { daXoa.delete(khoa); ghi(KHOA_DA_XOA, [...daXoa]); };
    }
    ghi(KHOA_THEM, videoThem);
    ghi(KHOA_DA_XOA, [...daXoa]);
    if (dangXem && dangXem.id === v.id && dangXem.dm === v.dm) dongVideo();
    veTatCa();
    bao("Đã xoá video 🗑️", () => { hoanTac(); veTatCa(); bao("Đã lấy lại video"); });
  }

  function khuDanhMuc(id, tieuDe, videos, choSua = false) {
    const sec = document.createElement("section");
    sec.className = "danh-muc";
    sec.id = "dm-" + id;
    sec.innerHTML = `<h2>${tieuDe} <small>${videos.length} video</small>${choSua ? '<button class="nut-sua-tieu-de" title="Đổi tên và sắp xếp danh mục">✏️ Sửa</button>' : ""}</h2>`;
    if (choSua) sec.querySelector(".nut-sua-tieu-de").onclick = () => moHopDanhMuc(id);
    const luoi = document.createElement("div");
    luoi.className = "luoi";
    videos.forEach((v) => luoi.appendChild(theVideo(v)));
    sec.appendChild(luoi);
    return sec;
  }

  // ---------- Vẽ trang ----------
  function veThanhBen() {
    const nav = $("#dsDanhMucBen");
    nav.innerHTML = "";
    for (const d of layDanhMuc()) {
      const a = document.createElement("a");
      a.className = "muc-ben";
      a.dataset.di = d.id;
      a.innerHTML = `${thoat(d.bieuTuong)} <span>${thoat(d.ten)}</span><span class="so">${d.videos.length}</span>`;
      nav.appendChild(a);
    }
    document.querySelectorAll(".muc-ben[data-di]").forEach((a) => {
      a.classList.toggle("dang-chon", a.dataset.di === boLoc || (boLoc === "tat-ca" && a.dataset.di === "trang-chu"));
      a.onclick = () => {
        const di = a.dataset.di;
        document.body.classList.remove("mo-menu");
        if (di === "trang-chu") chonBoLoc("tat-ca");
        else if (di === "yeu-thich") chonBoLoc("yeu-thich");
        else { chonBoLoc("tat-ca"); cuonToi(di); }
      };
    });
  }

  function veKhoiPhuc() {
    $("#khuKhoiPhuc").hidden = daXoa.size === 0;
    $("#soDaXoa").textContent = daXoa.size;
  }

  function veChip() {
    const bar = $("#thanhChip");
    bar.innerHTML = "";
    const ds = [{ id: "tat-ca", ten: "Tất cả", bieuTuong: "" }, ...layDanhMuc(), { id: "yeu-thich", ten: "Yêu thích", bieuTuong: "❤️" }];
    for (const d of ds) {
      const b = document.createElement("button");
      b.className = "chip" + (d.id === boLoc ? " dang-chon" : "");
      b.textContent = `${d.bieuTuong ? d.bieuTuong + " " : ""}${d.ten}`;
      b.onclick = () => chonBoLoc(d.id);
      bar.appendChild(b);
    }
  }

  function veTrangChu() {
    const khu = $("#khuTrangChu");
    khu.innerHTML = "";
    const tuKhoa = $("#oTim").value.trim().toLowerCase();

    if (tuKhoa) {
      const kq = tatCaVideo().filter((v) => (v.ten + " " + v.kenh + " " + v.dmTen).toLowerCase().includes(tuKhoa));
      const daCo = new Set();
      const kqKhongTrung = kq.filter((v) => !daCo.has(v.id) && daCo.add(v.id));
      khu.appendChild(khuDanhMuc("tim", `🔍 Kết quả cho "${thoat(tuKhoa)}"`, kqKhongTrung));
      if (!kq.length) khu.insertAdjacentHTML("beforeend", '<p class="trong">Không tìm thấy video nào. Thử từ khác nhé!</p>');
      return;
    }
    if (boLoc === "yeu-thich") {
      const ds = [];
      const daCo = new Set();
      for (const v of tatCaVideo()) if (yeuThich.has(v.id) && !daCo.has(v.id)) { daCo.add(v.id); ds.push(v); }
      khu.appendChild(khuDanhMuc("yeu-thich", "❤️ Video yêu thích", ds));
      if (!ds.length) khu.insertAdjacentHTML("beforeend", '<p class="trong">Chưa có video yêu thích. Bấm 🤍 trên video để thêm vào đây.</p>');
      return;
    }
    for (const d of layDanhMuc()) {
      if (boLoc !== "tat-ca" && boLoc !== d.id) continue;
      khu.appendChild(khuDanhMuc(d.id, `${thoat(d.bieuTuong)} ${thoat(d.ten)}`, d.videos, true));
    }
  }

  function veTatCa() {
    veThanhBen();
    veKhoiPhuc();
    veChip();
    veTrangChu();
    if (dangXem) veKeBen();
    capNhatNutThich();
  }

  function chonBoLoc(id) {
    boLoc = id;
    $("#oTim").value = "";
    dongVideo(false);
    veTatCa();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cuonToi(id) {
    const el = document.getElementById("dm-" + id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- Xem video ----------
  function moVideo(id) {
    const v = tatCaVideo().find((x) => x.id === id);
    if (!v) return;
    dangXem = v;
    phatVideo(id);
    $("#linkYoutube").href = $("#nutMoYoutube").href = "https://www.youtube.com/watch?v=" + id;
    $("#tenDangXem").textContent = v.ten;
    $("#kenhDangXem").textContent = v.kenh || "";
    $("#dmDangXem").textContent = v.dmTen;
    $("#avKenh").textContent = chuCai(v.kenh);
    $("#avKenh").style.background = mauKenh(v.kenh);
    $("#khuTrangChu").hidden = true;
    $("#thanhChip").hidden = true;
    $("#khuXem").hidden = false;
    capNhatNutThich();
    veKeBen();
    if (location.hash !== "#xem=" + id) history.pushState(null, "", "#xem=" + id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function dongVideo(capNhatLink = true) {
    if (!dangXem) return;
    dangXem = null;
    dungPhat();
    $("#khuXem").hidden = true;
    $("#khuTrangChu").hidden = false;
    $("#thanhChip").hidden = false;
    if (capNhatLink && location.hash) history.pushState(null, "", location.pathname);
  }

  // ---------- Trình phát (YouTube IFrame API, tự báo lỗi) ----------
  let trinhPhat = null;
  let apiSanSang = false;
  let choApi = null;
  window.onYouTubeIframeAPIReady = () => { apiSanSang = true; if (choApi) { const f = choApi; choApi = null; f(); } };
  if (location.protocol !== "file:") {
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  }

  const LOI_PHAT = {
    2: "Mã video không đúng. Hãy kiểm tra lại link.",
    5: "Trình duyệt không phát được video này.",
    100: "Video này đã bị xoá hoặc để riêng tư trên YouTube.",
    101: "Video này không phát được trên trang khác (chủ kênh chặn, hoặc video không còn).",
    150: "Video này không phát được trên trang khác (chủ kênh chặn, hoặc video không còn).",
    153: "YouTube chặn trình phát vì trang đang được mở trực tiếp từ file trên máy."
  };

  function hienLoiPhat(chu) {
    $("#loiPhatChu").textContent = chu + " Con vẫn xem được bằng nút bên dưới nhé.";
    $("#loiPhat").hidden = false;
  }

  function dungPhat() {
    choApi = null;
    try { trinhPhat?.destroy(); } catch {}
    trinhPhat = null;
    $("#khungPhat").innerHTML = "";
    $("#loiPhat").hidden = true;
  }

  function phatVideo(id) {
    dungPhat();
    if (location.protocol === "file:") {
      hienLoiPhat("Trang đang được mở trực tiếp từ file trên máy nên YouTube không cho phát. Hãy mở trang bằng link https://namnp-tech.github.io/cocatube/.");
      return;
    }
    const cho = document.createElement("div");
    $("#khungPhat").appendChild(cho);
    const taoBangApi = () => {
      trinhPhat = new YT.Player(cho, {
        host: "https://www.youtube-nocookie.com",
        videoId: id,
        width: "100%", height: "100%",
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, origin: location.origin },
        events: { onError: (e) => hienLoiPhat(LOI_PHAT[e.data] || "Video này không phát được ở đây.") }
      });
    };
    if (apiSanSang) { taoBangApi(); return; }
    choApi = taoBangApi;
    // Nếu không tải được API sau 4 giây thì dùng khung nhúng thường
    setTimeout(() => {
      if (choApi !== taoBangApi) return;
      choApi = null;
      cho.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="Trình phát video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    }, 4000);
  }

  function veKeBen() {
    const ds = tatCaVideo().filter((v) => v.id !== dangXem.id);
    ds.sort((a, b) => (b.dm === dangXem.dm) - (a.dm === dangXem.dm));
    const khu = $("#dsTiepTheo");
    khu.innerHTML = "";
    const daCo = new Set();
    for (const v of ds) {
      if (daCo.has(v.id)) continue;
      daCo.add(v.id);
      const el = document.createElement("div");
      el.className = "muc-ke";
      el.innerHTML = `<img loading="lazy" src="${anh(v.id)}" alt=""><div><h4>${thoat(v.ten)}</h4><p>${thoat(v.kenh || "")}</p><p>${thoat(v.dmTen)}</p></div>`;
      el.onclick = () => moVideo(v.id);
      khu.appendChild(el);
    }
  }

  function doiYeuThich(id) {
    if (yeuThich.has(id)) { yeuThich.delete(id); bao("Đã bỏ khỏi Yêu thích"); }
    else { yeuThich.add(id); bao("Đã thêm vào Yêu thích ❤️"); }
    ghi(KHOA_THICH, [...yeuThich]);
    veTatCa();
  }

  function capNhatNutThich() {
    if (!dangXem) return;
    const co = yeuThich.has(dangXem.id);
    const nut = $("#nutThich");
    nut.textContent = co ? "❤️ Đã thích" : "🤍 Yêu thích";
    nut.classList.toggle("da-thich", co);
  }

  // ---------- Thêm video ----------
  function moHopThem() {
    const sel = $("#oDanhMuc");
    sel.innerHTML = layDanhMuc().map((d) => `<option value="${d.id}">${thoat(d.bieuTuong)} ${thoat(d.ten)}</option>`).join("")
      + '<option value="__moi">＋ Danh mục mới...</option>';
    if (boLoc !== "tat-ca" && boLoc !== "yeu-thich") sel.value = boLoc;
    $("#nhanDmMoi").hidden = true;
    $("#loiThem").textContent = "";
    $("#formThem").reset();
    $("#hopThem").showModal();
  }

  async function layTenTuYoutube(id) {
    try {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}`);
      if (!r.ok) return null;
      const j = await r.json();
      return { ten: j.title, kenh: j.author_name };
    } catch { return null; }
  }

  async function themVideo(e) {
    e.preventDefault();
    const id = layIdYoutube($("#oLink").value);
    if (!id) { $("#loiThem").textContent = "Link chưa đúng. Hãy dán link YouTube nhé."; return; }
    let dm = $("#oDanhMuc").value;
    let dmTen = "";
    if (dm === "__moi") {
      dmTen = $("#oDmMoi").value.trim();
      if (!dmTen) { $("#loiThem").textContent = "Hãy đặt tên cho danh mục mới."; return; }
      dm = "rieng-" + dmTen.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-");
    } else {
      dmTen = layDanhMuc().find((d) => d.id === dm)?.ten || dm;
    }
    $("#loiThem").textContent = "Đang thêm...";
    const thongTin = await layTenTuYoutube(id);
    const ten = $("#oTen").value.trim() || thongTin?.ten || "Video mới";
    videoThem.push({ id, ten, kenh: thongTin?.kenh || "YouTube", dm, dmTen });
    ghi(KHOA_THEM, videoThem);
    $("#hopThem").close();
    boLoc = "tat-ca";
    veTatCa();
    setTimeout(() => cuonToi(dm), 50);
    bao("Đã thêm video mới 🎉");
  }

  // ---------- Đổi tên và sắp xếp danh mục ----------
  let nhapDm = [];   // bản nháp trong hộp, chỉ lưu khi bấm Lưu
  let dangKeo = null;

  function moHopDanhMuc(oChon) {
    nhapDm = layDanhMuc().map((d) => ({ id: d.id, ten: d.ten, bieuTuong: d.bieuTuong, so: d.videos.length }));
    $("#loiDanhMuc").textContent = "";
    veHopDanhMuc();
    $("#hopDanhMuc").showModal();
    const o = oChon && document.querySelector(`#dsSuaDm li[data-id="${CSS.escape(oChon)}"] .o-ten-dm`);
    if (o) { o.focus(); o.select(); }
  }

  function veHopDanhMuc() {
    const ul = $("#dsSuaDm");
    ul.innerHTML = "";
    nhapDm.forEach((d, i) => {
      const li = document.createElement("li");
      li.dataset.id = d.id;
      li.innerHTML = `
        <span class="tay-keo" title="Kéo để đổi chỗ">⠿</span>
        <input class="o-bieu-tuong" maxlength="4" aria-label="Biểu tượng" value="${thoat(d.bieuTuong)}">
        <input class="o-ten-dm" maxlength="30" aria-label="Tên danh mục" value="${thoat(d.ten)}">
        <span class="so-video">${d.so} video</span>
        <button type="button" class="nut-mui len" title="Lên trên" ${i === 0 ? "disabled" : ""}>▲</button>
        <button type="button" class="nut-mui xuong" title="Xuống dưới" ${i === nhapDm.length - 1 ? "disabled" : ""}>▼</button>`;
      li.querySelector(".o-ten-dm").oninput = (e) => { d.ten = e.target.value; };
      li.querySelector(".o-bieu-tuong").oninput = (e) => { d.bieuTuong = e.target.value; };
      li.querySelector(".len").onclick = () => doiCho(i, i - 1, ".len");
      li.querySelector(".xuong").onclick = () => doiCho(i, i + 1, ".xuong");

      // Kéo thả: chỉ kéo được khi nắm vào ⠿ (để vẫn gõ chữ bình thường trong ô)
      const tay = li.querySelector(".tay-keo");
      tay.onpointerdown = () => { li.draggable = true; };
      li.addEventListener("dragstart", (e) => { dangKeo = i; li.classList.add("dang-keo"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", d.id); });
      li.addEventListener("dragend", () => { li.draggable = false; li.classList.remove("dang-keo"); dangKeo = null; ul.querySelectorAll(".tha-vao").forEach((x) => x.classList.remove("tha-vao")); });
      li.addEventListener("dragover", (e) => { if (dangKeo === null) return; e.preventDefault(); li.classList.add("tha-vao"); });
      li.addEventListener("dragleave", () => li.classList.remove("tha-vao"));
      li.addEventListener("drop", (e) => { e.preventDefault(); if (dangKeo !== null && dangKeo !== i) doiCho(dangKeo, i); });
      ul.appendChild(li);
    });
  }

  function doiCho(tu, den, giuNut) {
    if (den < 0 || den >= nhapDm.length) return;
    const [d] = nhapDm.splice(tu, 1);
    nhapDm.splice(den, 0, d);
    veHopDanhMuc();
    // Giữ con trỏ ở nút vừa bấm để bấm tiếp được nhiều lần
    const nut = giuNut && document.querySelector(`#dsSuaDm li[data-id="${CSS.escape(d.id)}"] ${giuNut}`);
    if (nut && !nut.disabled) nut.focus();
  }

  function luuDanhMuc(e) {
    e.preventDefault();
    const tenTrung = new Set();
    for (const d of nhapDm) {
      d.ten = d.ten.trim();
      d.bieuTuong = d.bieuTuong.trim();
      if (!d.ten) { $("#loiDanhMuc").textContent = "Tên danh mục không được để trống."; return; }
      const k = d.ten.toLowerCase();
      if (tenTrung.has(k)) { $("#loiDanhMuc").textContent = `Có hai danh mục cùng tên "${d.ten}".`; return; }
      tenTrung.add(k);
    }
    const goc = Object.fromEntries(layDanhMucGoc().map((d) => [d.id, d]));
    suaDm = { ten: {}, bieuTuong: {}, thuTu: nhapDm.map((d) => d.id) };
    for (const d of nhapDm) {
      if (goc[d.id] && d.ten !== goc[d.id].ten) suaDm.ten[d.id] = d.ten;
      if (goc[d.id] && d.bieuTuong !== goc[d.id].bieuTuong) suaDm.bieuTuong[d.id] = d.bieuTuong || "📁";
    }
    ghi(KHOA_SUA_DM, suaDm);
    $("#hopDanhMuc").close();
    veTatCa();
    if (dangXem) $("#dmDangXem").textContent = layDanhMuc().find((d) => d.id === dangXem.dm)?.ten || "";
    bao("Đã lưu danh mục ✅");
  }

  // ---------- Tiện ích ----------
  let henGio;
  function bao(chu, hoanTac) {
    const el = $("#thongBao");
    $("#thongBaoChu").textContent = chu;
    const nut = $("#nutHoanTac");
    nut.hidden = !hoanTac;
    nut.onclick = () => { nut.hidden = true; el.classList.remove("hien"); hoanTac && hoanTac(); };
    el.classList.add("hien");
    clearTimeout(henGio);
    henGio = setTimeout(() => el.classList.remove("hien"), hoanTac ? 6000 : 2000);
  }

  function datGiaoDien(g) {
    document.documentElement.dataset.theme = g;
    $("#nutGiaoDien").textContent = g === "dark" ? "☀️" : "🌙";
    ghi(KHOA_GIAO_DIEN, g);
  }

  function docLink() {
    const m = location.hash.match(/^#xem=([\w-]{11})$/);
    if (m) moVideo(m[1]); else dongVideo(false);
  }

  // ---------- Gắn sự kiện ----------
  $("#nutMenu").onclick = () => {
    if (window.innerWidth <= 800) document.body.classList.toggle("mo-menu");
    else document.body.classList.toggle("thu-gon");
  };
  $("#manChe").onclick = () => document.body.classList.remove("mo-menu");
  $("#logo").onclick = (e) => { e.preventDefault(); chonBoLoc("tat-ca"); };
  $("#formTim").onsubmit = (e) => { e.preventDefault(); dongVideo(); veTrangChu(); window.scrollTo({ top: 0 }); };
  $("#oTim").oninput = () => { if (!dangXem) veTrangChu(); };
  $("#nutThich").onclick = () => dangXem && doiYeuThich(dangXem.id);
  $("#nutSuaDmBen").onclick = () => { document.body.classList.remove("mo-menu"); moHopDanhMuc(); };
  $("#formDanhMuc").onsubmit = luuDanhMuc;
  $("#nutHuyDm").onclick = () => $("#hopDanhMuc").close();
  $("#nutMacDinhDm").onclick = () => {
    nhapDm = layDanhMucGoc().map((d) => ({ id: d.id, ten: d.ten, bieuTuong: d.bieuTuong, so: d.videos.length }));
    $("#loiDanhMuc").textContent = "";
    veHopDanhMuc();
  };
  $("#nutXoaDangXem").onclick = () => dangXem && xoaVideo(dangXem);
  $("#nutKhoiPhuc").onclick = () => {
    if (!confirm(`Lấy lại ${daXoa.size} video có sẵn đã xoá?`)) return;
    daXoa.clear();
    ghi(KHOA_DA_XOA, []);
    document.body.classList.remove("mo-menu");
    veTatCa();
    bao("Đã lấy lại các video ♻️");
  };
  $("#nutQuayLai").onclick = () => { dongVideo(); veTatCa(); };
  $("#nutThem").onclick = moHopThem;
  $("#nutHuy").onclick = () => $("#hopThem").close();
  $("#oDanhMuc").onchange = (e) => { $("#nhanDmMoi").hidden = e.target.value !== "__moi"; };
  $("#formThem").onsubmit = themVideo;
  $("#nutGiaoDien").onclick = () => datGiaoDien(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  $("#nutLen").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  window.addEventListener("scroll", () => $("#nutLen").classList.toggle("hien", window.scrollY > 400), { passive: true });
  window.addEventListener("popstate", docLink);

  datGiaoDien(doc(KHOA_GIAO_DIEN, "light"));
  veTatCa();
  docLink();
})();
