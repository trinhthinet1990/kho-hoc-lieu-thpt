import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, Clock3, Home } from 'lucide-react';
import { LoadingState, ErrorState } from '../common/StateFeedback';
import { useAuth } from '../../contexts/AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
  requireCompletedProfile?: boolean;
  requireActive?: boolean;
  requireAdmin?: boolean;
}

export function ProtectedRoute({
  children,
  requireCompletedProfile = true,
  requireActive = false,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const { user, profile, loading, profileError, refreshProfile } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState message="Đang kiểm tra trạng thái tài khoản..." />;
  }

  if (!user) {
    return <Navigate to="/dang-nhap" state={{ from: location.pathname }} replace />;
  }

  if (profileError || !profile) {
    return (
      <ErrorState
        title="Chưa tải được hồ sơ tài khoản"
        message={
          profileError ??
          'Hệ thống đang đồng bộ hồ sơ của bạn. Vui lòng thử tải lại.'
        }
        onRetry={() => void refreshProfile()}
      />
    );
  }

  if (
    requireCompletedProfile &&
    !profile.profile_completed &&
    location.pathname !== '/ho-so-khoi-tao'
  ) {
    return <Navigate to="/ho-so-khoi-tao" replace />;
  }

  if (requireAdmin && (profile.role !== 'admin' || profile.account_status !== 'active')) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-xs sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-slate-900">
          Không có quyền truy cập trang Quản trị
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Khu vực này chỉ dành cho tài khoản quản trị viên đã được kích hoạt (
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            role = admin, status = active
          </code>
          ).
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

  if (requireActive && profile.account_status !== 'active') {
    const isSuspended = profile.account_status === 'suspended';
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-amber-200 bg-white p-6 text-center shadow-xs sm:p-8">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
            isSuspended ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
          }`}
        >
          {isSuspended ? (
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Clock3 className="h-6 w-6" aria-hidden="true" />
          )}
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-slate-900">
          {isSuspended
            ? 'Tài khoản đang bị tạm khóa tính năng thành viên'
            : 'Tài khoản đang chờ quản trị viên duyệt'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {isSuspended
            ? 'Bạn vẫn có thể xem toàn bộ học liệu công khai, nhưng không thể truy cập bảng tiến trình cá nhân.'
            : 'Sau khi quản trị viên xác nhận tài khoản của bạn sang trạng thái hoạt động, tính năng lưu tiến trình và trang Học tập của tôi sẽ tự động mở khóa.'}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Khám phá học liệu công khai
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
