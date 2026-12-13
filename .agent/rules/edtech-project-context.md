---
trigger: always_on
description: Bối cảnh cố định, schema database và giới hạn bảo mật cho dự án Kho học liệu số THPT (Giai đoạn 1 - Tinh gọn).
---

# BỐI CẢNH DỰ ÁN: KHO HỌC LIỆU SỐ THPT ĐA MÔN (GIAI ĐOẠN 1 - TINH GỌN)

## 1. Mục tiêu & Phạm vi
- Xây dựng website **Kho học liệu số mở** phục vụ Sáng kiến kinh nghiệm về dạy học, tự học và hướng dẫn học sinh ứng dụng AI.
- **4 môn học:** Vật lí (`vat-li`), Lịch sử (`lich-su`), Tiếng Anh (`tieng-anh`), Tin học (`tin-hoc`).
- **Trọng tâm:** Khối 11 (kiến trúc hỗ trợ đầy đủ Khối 10, 11, 12).
- **Mô hình truy cập:**
  - **Công khai đọc:** Mọi người (giáo viên, học sinh, phụ huynh ở bất kỳ trường nào) đều xem được trang chủ, môn học, chương, bài học và học liệu `published` mà KHÔNG cần đăng nhập.
  - **Đăng nhập Google OAuth để lưu tiến trình:** Tài khoản mới mặc định `role = 'student'`, `account_status = 'pending'`. Học sinh khai báo Họ tên, Trường, Lớp -> Admin duyệt sang `active` mới được sử dụng tính năng lưu tiến trình học tập.

## 2. Công nghệ bắt buộc (Fixed Stack)
- Frontend: **React + Vite + TypeScript + Tailwind CSS + Lucide React + React Router DOM**.
- Backend: **Supabase** (`@supabase/supabase-js`) với PostgreSQL, Auth (Google OAuth), RLS và Storage.
- Hosting: **GitHub + Vercel**.
- **CẤM:** Không cài đặt backend riêng (Node/Express/NestJS), không dùng GraphQL/tRPC, không cài Prisma/Drizzle ORM, không chạy kịch bản Python/Playwright bắt buộc.

## 3. Hợp đồng Cơ sở dữ liệu (`supabase-schema-phase1-lean.sql`)
Luôn sử dụng đúng tên bảng, tên cột và giá trị `enum` sau đây (không tự ý đổi schema):

1. `public.profiles`
   - Cột: `id`, `email`, `full_name`, `school_name`, `class_name`, `role` (`'student' | 'admin'`), `account_status` (`'pending' | 'active' | 'suspended'`), `profile_completed` (`boolean`), `avatar_url`, `approved_at`, `approved_by`, `created_at`, `updated_at`.
2. `public.subjects`
   - Cột: `id`, `slug` (`'vat-li' | 'lich-su' | 'tieng-anh' | 'tin-hoc'`), `name`, `description`, `theme_color`, `icon`, `order_index`.
3. `public.chapters`
   - Cột: `id`, `subject_id`, `grade` (`10 | 11 | 12`), `title`, `order_index`, `is_archived`.
4. `public.lessons`
   - Cột: `id`, `chapter_id`, `slug` (duy nhất toàn hệ thống, chuẩn `<subject-slug>-<grade>-<lesson-code>-<short-title>`), `title`, `summary`, `order_index`, `is_archived`.
5. `public.resources`
   - Cột: `id`, `lesson_id`, `created_by`, `title`, `description`, `resource_type` (`'html5_game' | 'simulation' | 'learning_app' | 'video' | 'document' | 'assessment'`), `embed_url` (bắt buộc `https://`), `thumbnail_url` (`https://` hoặc `null`), `author_display_name`, `author_class`, `is_student_ai_product` (`boolean`), `tags` (`text[]`), `estimated_minutes` (`1..180`), `status` (`'draft' | 'published' | 'archived'`), `order_index`, `published_at`.
6. `public.resource_progress`
   - Cột: `id`, `user_id`, `resource_id`, `status` (`'in_progress' | 'completed'`), `last_accessed_at`, `completed_at`.
   - Ràng buộc: `unique (user_id, resource_id)`. Không có trạng thái `not_started` (chưa có bản ghi = chưa học) và không có `progress_percent`.
7. Storage Bucket: `resource-thumbnails` (công khai đọc, chỉ Admin tải lên/cập nhật/xóa, tối đa 2 MB, định dạng `jpeg/png/webp`).

## 4. Ràng buộc bảo mật bắt buộc
- Chỉ dùng `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` ở Frontend. **Tuyệt đối không dùng `service_role` key trong mã nguồn client.**
- Mọi `embed_url` và `thumbnail_url` phải kiểm tra bắt đầu bằng `https://` trước khi lưu và trước khi render (chặn `javascript:`, `data:`, `http://`).
- Game HTML5 / mô phỏng / ứng dụng học tập phải được host ở **tên miền tĩnh riêng (2-origin)** và nhúng trong `<iframe sandbox="allow-scripts allow-forms allow-popups" referrerpolicy="no-referrer" />`. **Không cấp `allow-same-origin` mặc định.**
- Không cho học sinh tự sửa `role`, `account_status`, `email` (DB đã chặn ở trigger, UI cũng không hiển thị trường sửa các cột này).
- Không tự ý chạy lệnh đẩy code hay triển khai thẳng lên Production nếu chưa được người dùng xác nhận.

## 5. Phạm vi CẤM làm ở Giai đoạn 1 (Để dành Giai đoạn 2+)
- Không xây dựng: tính năng học sinh upload file ZIP, vai trò `teacher` riêng, bảng `teacher_subjects`, `manifest.json` parser, quản lý lớp học, điểm danh, ngân hàng đề thi, sổ điểm, bảng xếp hạng XP/Gamification, chat/bình luận.
