(() => {
  const $ = (s) => document.querySelector(s);
  const KHOA_THEM = "cocatube-video-them";
  const KHOA_THICH = "cocatube-yeu-thich";
  const KHOA_GIAO_DIEN = "cocatube-giao-dien";

  const doc = (k, macDinh) => { try { return JSON.parse(localStorage.getItem(k)) ?? macDinh; } catch { return macDinh; } };
  const ghi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  let videoThem = doc(KHOA_THEM, []);      // [{id, ten, kenh, dm, dmTen}]
  let yeuThich = new Set(doc(KHOA_THICH, []));
  let dangXem = null;
  let boLoc = "tat-ca";

  // ---------- Dữ liệu ----------
  function layDanhMuc() {
    const ds = DANH_MUC_MAC_DINH.map((d) => ({ ...d, videos: d.videos.map((v) => ({ ...v, dm: d.id })) }));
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
        ${v.cuaToi ? '<button class="the-tim the-xoa" title="Xoá video này">🗑️</button>' : ""}
      </div>
      <div class="thong-tin">
        <div class="avatar nho" style="background:${mauKenh(v.kenh)}">${thoat(chuCai(v.kenh))}</div>
        <div><h3>${thoat(v.ten)}</h3><p>${thoat(v.kenh || "")}</p></div>
      </div>`;
    el.addEventListener("click", () => moVideo(v.id));
    el.querySelector(".the-tim").addEventListener("click", (e) => { e.stopPropagation(); doiYeuThich(v.id); });
    const xoa = el.querySelector(".the-xoa");
    if (xoa) xoa.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!confirm(`Xoá video "${v.ten}"?`)) return;
      videoThem = videoThem.filter((x) => !(x.id === v.id && x.dm === v.dm));
      ghi(KHOA_THEM, videoThem);
      veTatCa();
      bao("Đã xoá video");
    });
    return el;
  }

  function khuDanhMuc(id, tieuDe, videos) {
    const sec = document.createElement("section");
    sec.className = "danh-muc";
    sec.id = "dm-" + id;
    sec.innerHTML = `<h2>${tieuDe} <small>${videos.length} video</small></h2>`;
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
      a.innerHTML = `${d.bieuTuong} <span>${thoat(d.ten)}</span><span class="so">${d.videos.length}</span>`;
      nav.appendChild(a);
    }
    document.querySelectorAll(".muc-ben").forEach((a) => {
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
      khu.appendChild(khuDanhMuc(d.id, `${d.bieuTuong} ${thoat(d.ten)}`, d.videos));
    }
  }

  function veTatCa() {
    veThanhBen();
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
    $("#khungPhat").src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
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
    $("#khungPhat").src = "about:blank";
    $("#khuXem").hidden = true;
    $("#khuTrangChu").hidden = false;
    $("#thanhChip").hidden = false;
    if (capNhatLink && location.hash) history.pushState(null, "", location.pathname);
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
    sel.innerHTML = layDanhMuc().map((d) => `<option value="${d.id}">${d.bieuTuong} ${thoat(d.ten)}</option>`).join("")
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

  // ---------- Tiện ích ----------
  let henGio;
  function bao(chu) {
    const el = $("#thongBao");
    el.textContent = chu;
    el.classList.add("hien");
    clearTimeout(henGio);
    henGio = setTimeout(() => el.classList.remove("hien"), 2000);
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
