import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, BookOpenCheck, CheckCircle2, LogIn } from 'lucide-react';
import { LoadingState } from '../components/common/StateFeedback';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const { user, profile, loading, signInWithGoogle } = useAuth();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectFrom =
    typeof (location.state as { from?: unknown } | null)?.from === 'string'
      ? ((location.state as { from: string }).from || '/')
      : '/';

  if (loading) {
    return <LoadingState message="Đang kiểm tra phiên đăng nhập..." />;
  }

  if (user && profile) {
    if (!profile.profile_completed) {
      return <Navigate to="/ho-so-khoi-tao" replace />;
    }
    if (redirectFrom !== '/dang-nhap') {
      return <Navigate to={redirectFrom} replace />;
    }
    return (
      <Navigate
        to={profile.account_status === 'active' ? '/hoc-tap-cua-toi' : '/'}
        replace
      />
    );
  }

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể khởi tạo đăng nhập Google. Vui lòng thử lại.'
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
          <BookOpenCheck className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
          Đăng nhập Kho Học Liệu Số THPT
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Sử dụng tài khoản Google để khai báo thông tin học sinh/giáo viên và lưu tiến
          trình học tập cá nhân sau khi được quản trị viên duyệt.
        </p>
      </div>

      <div className="mt-6 space-y-2.5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>Xem toàn bộ học liệu công khai hoàn toàn miễn phí, không cần tài khoản.</span>
        </div>
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>Tài khoản mới được tạo ở trạng thái chờ duyệt để bảo vệ lớp học.</span>
        </div>
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>Sau khi được duyệt, hệ thống tự động lưu bài đang học và bài đã hoàn thành.</span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      <div className="mt-6 space-y-3">
        <button
          type="button"
          onClick={() => void handleGoogleLogin()}
          disabled={submitting}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-blue-600 px-5 py-3 text-base font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogIn className="h-5 w-5" aria-hidden="true" />
          {submitting ? 'Đang chuyển tới Google...' : 'Đăng nhập bằng Google'}
        </button>

        <Link
          to="/"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại xem học liệu công khai
        </Link>
      </div>
    </div>
  );
}
