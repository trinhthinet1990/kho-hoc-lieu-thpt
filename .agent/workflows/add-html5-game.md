---
description: Hướng dẫn an toàn đưa một trò chơi/mô phỏng HTML5 (sản phẩm AI của học sinh) lên kho tĩnh tách tên miền và gắn vào web chính.
---

# QUY TRÌNH ĐƯA GAME HTML5 LÊN KHO HỌC LIỆU (AN TOÀN 2-ORIGIN)

Áp dụng khi Admin muốn xuất bản một trò chơi, mô phỏng hoặc ứng dụng HTML5 do giáo viên hoặc học sinh tạo bằng AI:

1. **Kiểm tra sơ bộ tệp nguồn trước khi đưa lên kho tĩnh:**
   - Chỉ giữ các tệp web tĩnh an toàn: `.html`, `.css`, `.js`, `.json`, `.png`, `.jpg`, `.webp`, `.svg` (không chứa thẻ `<script>`), `.mp3`, `.wav`, `.ogg`, `.woff2`.
   - Loại bỏ mọi tệp thực thi hoặc tệp hệ thống thừa (`.exe`, `.bat`, `.sh`, `.php`, `.env`, `.DS_Store`).
   - Đảm bảo mã nguồn game **không chứa khóa API**, không gọi khóa Supabase của web chính và dùng đường dẫn tương đối (`./styles/game.css`, không dùng `/styles/game.css`).

2. **Đưa lên kho game tĩnh tách tên miền (GitHub + Vercel riêng):**
   - Tạo thư mục gọn theo môn học trong kho GitHub game tĩnh (ví dụ `kho-game-thpt`):
     `/games/<subject-slug>/<ten-game-khong-dau>/index.html`
   - Đẩy thư mục lên GitHub để Vercel tự tạo liên kết `https://<ten-du-an-game>.vercel.app/games/<subject-slug>/<ten-game-khong-dau>/index.html`.
   - Mở thử liên kết trên trình duyệt ẩn danh để kiểm tra hiển thị và âm thanh.

3. **Đăng ký vào Kho học liệu chính:**
   - Đăng nhập bằng tài khoản **Admin** -> vào `/admin` -> tab **Học liệu** -> **Thêm học liệu mới**.
   - Chọn đúng **Bài học**, chọn loại (`html5_game`, `simulation`, hoặc `learning_app`), dán đường dẫn `https://...` vừa xuất bản vào ô `embed_url`.
   - Điền **Tên tác giả**, **Lớp** và tích chọn **"Sản phẩm AI của học sinh"** (`is_student_ai_product = true`) để hiển thị tại góc trưng bày trên Trang chủ.
   - Đổi trạng thái sang `published` và kiểm tra nút **Phóng to toàn màn hình** trên web chính.
