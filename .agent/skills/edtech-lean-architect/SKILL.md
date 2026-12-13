---
name: edtech-lean-architect
description: Hướng dẫn triển khai đầy đủ luồng nghiệp vụ Kho học liệu số THPT Giai đoạn 1 (nhúng học liệu thông minh, đăng nhập Google & chờ duyệt, lưu tiến trình 2 trạng thái, và quản trị Admin 3 tab).
---

# KỸ NĂNG TRIỂN KHAI NGHIỆP VỤ KHO HỌC LIỆU SỐ THPT (PHASE 1 LEAN)

Sử dụng kỹ năng này mỗi khi xây dựng hoặc chỉnh sửa tính năng liên quan đến học liệu, tài khoản, tiến trình học tập hoặc trang quản trị.

## 1. Bộ chuyển đổi link nhúng thông minh (`src/lib/embedUtils.ts`)
Mọi URL đầu vào phải kiểm tra `url.startsWith('https://')` trước khi xử lý. Nếu sai giao thức, từ chối render và báo lỗi an toàn.

- **`video` (YouTube):**
  - Chuyển đổi các dạng `youtube.com/watch?v=ID`, `youtu.be/ID`, `youtube.com/shorts/ID` sang dạng nhúng an toàn không lưu cookie theo dõi:
    `https://www.youtube-nocookie.com/embed/{VIDEO_ID}?rel=0`
- **`document` (Google Drive / PDF):**
  - Chuyển link `drive.google.com/file/d/{FILE_ID}/view...` sang `https://drive.google.com/file/d/{FILE_ID}/preview`.
  - Hỗ trợ hiển thị kèm nút "Mở tài liệu ở tab mới" dự phòng trên điện thoại.
- **`assessment` (Google Forms / Quiz):**
  - Nếu link Google Forms chưa có `embedded=true`, tự động thêm `?embedded=true` (hoặc `&embedded=true`) và kèm nút "Mở biểu mẫu ở tab mới".
- **`html5_game`, `simulation`, `learning_app`:**
  - Nhúng trực tiếp bằng `<iframe src={safeUrl} sandbox="allow-scripts allow-forms allow-popups" referrerpolicy="no-referrer" allow="fullscreen" />`.
  - **Không thêm `allow-same-origin`** để giữ cô lập an toàn.
  - Cung cấp nút **"Phóng to toàn màn hình"** sử dụng `containerRef.current.requestFullscreen()`.

## 2. Luồng xác thực & Duyệt tài khoản
1. Người dùng bấm **Đăng nhập bằng Google** -> gọi `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })`.
2. Sau khi đăng nhập, `AuthContext` đọc bản ghi của người dùng trong `public.profiles`.
3. Kiểm tra trạng thái:
   - Nếu `profile_completed === false`: chuyển hướng tới `/ho-so-khoi-tao`, yêu cầu nhập **Họ và tên**, **Trường học**, **Lớp** -> `update` vào `profiles` kèm `profile_completed: true`.
   - Nếu `account_status === 'pending'`: hiển thị thanh thông báo nhẹ màu hổ phách trên đầu trang: *"Tài khoản của bạn đang chờ quản trị viên duyệt để mở tính năng lưu tiến trình học tập. Bạn vẫn có thể xem toàn bộ học liệu công khai."*
   - Nếu `account_status === 'suspended'`: thông báo tài khoản đang bị tạm khóa tính năng thành viên.
   - Nếu `account_status === 'active'`: mở đầy đủ chức năng lưu tiến trình và trang `/hoc-tap-cua-toi`.

## 3. Logic lưu tiến trình học tập (`resource_progress`)
- Chỉ thực hiện ghi tiến trình khi `profile?.account_status === 'active'`.
- **Khi học sinh mở trang xem học liệu (`/hoc-lieu/:resourceId`):**
  1. Kiểm tra đã có bản ghi `(user_id, resource_id)` hay chưa.
  2. Nếu **chưa có**: `insert` bản ghi mới với `status: 'in_progress'`.
  3. Nếu **đã có**: chỉ cập nhật `last_accessed_at: new Date().toISOString()` (giữ nguyên `status` hiện tại — **tuyệt đối không hạ `'completed'` xuống `'in_progress'`**).
- **Khi học sinh bấm nút "Đánh dấu đã hoàn thành" / "Bỏ đánh dấu hoàn thành":**
  - Chuyển `status` giữa `'completed'` và `'in_progress'` bằng `upsert(..., { onConflict: 'user_id,resource_id' })`.
- **Trang "Học tập của tôi" (`/hoc-tap-cua-toi`):**
  - Hiển thị 3 thẻ số liệu: Tổng học liệu đang học, Tổng học liệu đã hoàn thành, Tiến trình theo từng môn trong 4 môn (số bài đã hoàn thành / tổng số học liệu `published` của môn đó).
  - Hiển thị 2 danh sách: **Đang học gần đây** (`in_progress`) và **Đã hoàn thành** (`completed`).

## 4. Trang Quản trị Admin (`/admin`)
Bảo vệ route nghiêm ngặt: chỉ cho phép khi `profile?.role === 'admin' && profile?.account_status === 'active'`.
- **Tab 1 – Duyệt tài khoản:** Lọc theo `pending` (mặc định mở đầu tiên), `active`, `suspended`. Hiển thị Họ tên, Email, Trường, Lớp, Ngày đăng ký. Có nút 1 bấm **Duyệt** (`account_status = 'active'`) và **Tạm khóa** (`account_status = 'suspended'`).
- **Tab 2 – Chương & Bài học:** Chọn Môn -> Chọn Khối (10/11/12) -> Thêm/Sửa/Lưu trữ (`is_archived`) Chương và Bài học. Tự động sinh `slug` bài học không dấu theo chuẩn `<subject-slug>-<grade>-<ten-khong-dau>` (có thể chỉnh tay trước khi lưu).
- **Tab 3 – Học liệu:** Thêm/Sửa/Đổi trạng thái (`draft` / `published` / `archived`). Form gồm: Bài học, Tiêu đề, Loại học liệu, Đường dẫn `embed_url` (validate `https://`), Upload ảnh bìa tùy chọn vào bucket `resource-thumbnails` (kiểm tra <= 2 MB), Tên tác giả hiển thị, Lớp/Đơn vị, Thời lượng dự kiến, Tags, và hộp kiểm nổi bật **"Sản phẩm AI của học sinh"** (`is_student_ai_product`).
