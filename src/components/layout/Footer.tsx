import { Link } from 'react-router-dom';
import { BookOpenCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Kho Học Liệu Số Mở THPT (Giai đoạn 1)
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Phục vụ dạy học trên lớp, tự học đa thiết bị và lan tỏa sản phẩm ứng dụng AI của học sinh.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-slate-600">
          <Link to="/mon/vat-li" className="hover:text-blue-700">
            Vật lí
          </Link>
          <Link to="/mon/lich-su" className="hover:text-amber-700">
            Lịch sử
          </Link>
          <Link to="/mon/tieng-anh" className="hover:text-rose-700">
            Tiếng Anh
          </Link>
          <Link to="/mon/tin-hoc" className="hover:text-emerald-700">
            Tin học
          </Link>
        </div>
      </div>
    </footer>
  );
}
