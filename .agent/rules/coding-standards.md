---
trigger: always_on
description: Quy chuẩn cấu trúc thư mục, TypeScript, giao diện THPT và triển khai Vercel.
---

# QUY CHUẨN LẬP TRÌNH & GIAO DIỆN

## 1. Cấu trúc thư mục chuẩn
```text
src/
├── lib/
│   ├── supabase.ts          # Khởi tạo Supabase client duy nhất
│   └── embedUtils.ts        # Chuẩn hóa link YouTube, Drive, Forms & kiểm tra HTTPS
├── types/
│   └── database.ts          # Interface TypeScript khớp 100% với 6 bảng Supabase
├── contexts/
│   └── AuthContext.tsx      # Quản lý session, profile, login/logout Google
├── components/
│   ├── layout/              # Header, Footer, PendingBanner, ProtectedRoute
│   ├── resources/           # ResourceCard, ResourceViewer (iframe sandbox + fullscreen)
│   └── admin/               # TabUsers, TabCurriculum, TabResources
├── pages/
│   ├── HomePage.tsx         # Trang chủ + 4 môn + Góc sản phẩm AI học sinh + Tìm kiếm
│   ├── SubjectPage.tsx      # Lọc khối (mặc định 11) + Cây Chương/Bài học
│   ├── LessonPage.tsx       # Chi tiết bài học + danh sách học liệu
│   ├── ResourcePage.tsx     # Trình xem học liệu + ghi nhận tiến trình
│   ├── LoginPage.tsx        # Đăng nhập Google OAuth
│   ├── OnboardingPage.tsx   # Khai báo Họ tên, Trường, Lớp cho tài khoản mới
│   ├── MyLearningPage.tsx   # Trang "Học tập của tôi" (chỉ tài khoản active)
│   └── AdminPage.tsx        # Trang quản trị 3 tab (chỉ admin active)
└── App.tsx
```

## 2. Yêu cầu giao diện THPT (3 thiết bị)
- **Ngôn ngữ:** 100% tiếng Việt tự nhiên, rõ ràng, dễ hiểu cho giáo viên và học sinh THPT.
- **Điện thoại (375px):** Bố cục 1 cột thoáng, nút bấm tối thiểu cao 40–44px, không tràn ngang.
- **Laptop:** Lưới 2–3 cột gọn gàng, thanh tìm kiếm và bộ lọc dễ thao tác.
- **Máy chiếu lớp học:** Cỡ chữ đọc rõ từ xa, độ tương phản cao, **bắt buộc có nút "Phóng to toàn màn hình" (Fullscreen API)** ngay trên khung hiển thị Game HTML5, Mô phỏng, Video và Tài liệu.

## 3. Quy tắc TypeScript & Build
- Không dùng `any` bừa bãi; định nghĩa rõ kiểu dữ liệu cho mọi câu truy vấn Supabase.
- Luôn xử lý đủ 3 trạng thái giao diện: Đang tải (`loading`), Rỗng (`empty`), và Lỗi (`error` bằng tiếng Việt dễ hiểu).
- Luôn tạo tệp `vercel.json` ở thư mục gốc để cấu hình SPA rewrite cho React Router DOM:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```
