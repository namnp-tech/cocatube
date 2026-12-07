# CocaTube

Trang xem video YouTube yêu thích, giao diện giống YouTube, chia theo danh mục.

## Dùng thế nào
- Cuộn chuột lên xuống để xem các danh mục; bấm tên danh mục ở thanh bên trái để nhảy tới.
- Bấm vào video để xem. Bấm 🤍 để thêm vào **Yêu thích**.
- Bấm **＋ Thêm video**, dán link YouTube, chọn danh mục (hoặc tạo danh mục mới).
  Video thêm bằng nút này chỉ lưu trên trình duyệt của máy đang dùng.
- Bấm 🗑️ trên video (hoặc nút **Xoá khỏi danh mục** khi đang xem) để xoá video khỏi danh mục.
  Xoá nhầm thì bấm **Hoàn tác** ngay sau đó, hoặc **♻️ Lấy lại video đã xoá** ở menu trái.
- Bấm **✏️ Sửa** (cạnh chữ "Danh mục" ở menu trái, hoặc cạnh tên danh mục) để đổi tên, đổi biểu tượng
  và sắp xếp danh mục: kéo ⠿ hoặc bấm ▲ ▼, rồi bấm **Lưu**. Nút **↺ Như ban đầu** trả lại tên và thứ tự gốc.
- Video nào YouTube không cho phát trong trang thì sẽ hiện nút **Xem trên YouTube**.
- Nút 🌙 đổi giao diện sáng/tối.

Lưu ý: hãy mở trang bằng link https://namnp-tech.github.io/cocatube/.
Mở thẳng file `index.html` trên máy (link bắt đầu bằng `file://`) thì YouTube không cho phát video.

## Thêm video cố định cho mọi máy
Mở `videos.js`, chép một dòng video và đổi `id` (11 ký tự sau `v=` trong link YouTube) và tên.
