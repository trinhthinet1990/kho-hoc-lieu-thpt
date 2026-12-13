import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <p className="text-sm font-bold uppercase tracking-wider text-blue-600">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
        Không tìm thấy trang yêu cầu
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Đường dẫn bạn truy cập không tồn tại hoặc đã thay đổi.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        <Home className="h-4 w-4" aria-hidden="true" />
        Về trang chủ
      </Link>
    </div>
  );
}
