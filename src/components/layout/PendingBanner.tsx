import { AlertTriangle, Clock3 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function PendingBanner() {
  const { user, profile } = useAuth();

  if (!user || !profile) {
    return null;
  }

  if (profile.account_status === 'pending') {
    return (
      <div
        role="status"
        className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-amber-950"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-2.5 text-xs font-medium sm:text-sm">
          <Clock3 className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <p>
            Tài khoản của bạn đang chờ quản trị viên duyệt để mở tính năng lưu tiến trình
            học tập. Bạn vẫn có thể xem toàn bộ học liệu công khai.
          </p>
        </div>
      </div>
    );
  }

  if (profile.account_status === 'suspended') {
    return (
      <div
        role="alert"
        className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-rose-950"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-2.5 text-xs font-medium sm:text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <p>
            Tài khoản thành viên của bạn hiện đang bị tạm khóa tính năng lưu tiến trình.
            Bạn vẫn có thể xem các học liệu công khai hoặc liên hệ quản trị viên để được
            hỗ trợ.
          </p>
        </div>
      </div>
    );
  }

  return null;
}
