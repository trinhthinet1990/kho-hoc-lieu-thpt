---
description: Quy trình lập trình theo từng phần, kiểm tra build và kiểm thử 4 nhóm người dùng cho Giai đoạn 1.
---

# QUY TRÌNH DỰNG & KIỂM THỬ GIAI ĐOẠN 1

Thực hiện lần lượt theo 4 bước, kiểm tra chạy ổn định từng bước trước khi sang bước tiếp theo:

## Bước 1: Khởi tạo & Kết nối Supabase
1. Kiểm tra `.env` có đủ `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`.
2. Tạo `src/lib/supabase.ts`, `src/types/database.ts`, `src/lib/embedUtils.ts`, `vercel.json`.
3. Chạy `npm run build` để chắc chắn không có lỗi TypeScript cơ bản.

## Bước 2: Xây dựng khu vực công khai
1. Xây dựng `HomePage`, `SubjectPage`, `LessonPage`, `ResourcePage` và `ResourceViewer` (hỗ trợ YouTube, Drive, Forms, HTML5 iframe sandbox + nút toàn màn hình).
2. Kiểm tra truy cập khi **chưa đăng nhập (`anon`)**: mở được 4 môn học, lọc khối 11, xem được học liệu `published` mà không gặp lỗi quyền.

## Bước 3: Xác thực Google & Lưu tiến trình
1. Xây dựng `AuthContext`, `LoginPage`, `OnboardingPage`, `MyLearningPage`.
2. Kiểm tra luồng:
   - Tài khoản `pending`: khai báo được Họ tên/Trường/Lớp, xem được học liệu công khai, không ghi được tiến trình.
   - Tài khoản `active`: mở học liệu tự lưu `in_progress`, bấm hoàn thành chuyển `completed`, tải lại trang vẫn giữ `completed`, xem được thống kê tại `/hoc-tap-cua-toi`.

## Bước 4: Trang quản trị Admin & Nghiệm thu giao diện
1. Xây dựng `AdminPage` với đủ 3 tab (Tài khoản, Chương/Bài học, Học liệu + upload thumbnail).
2. Chạy `npm run build` đảm bảo 0 lỗi biên dịch.
3. Kiểm tra hiển thị trên 3 kích thước: điện thoại (`375px`), laptop (`1280px`) và chế độ toàn màn hình máy chiếu.
4. Báo cáo rõ các hạng mục đã chạy kiểm thử thực tế và các hạng mục cần người dùng tự xác nhận trên trình duyệt.
