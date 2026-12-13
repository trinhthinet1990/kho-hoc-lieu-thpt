import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpenCheck,
  GraduationCap,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const SUBJECT_NAV_ITEMS = [
  { slug: 'vat-li', label: 'Vật lí' },
  { slug: 'lich-su', label: 'Lịch sử' },
  { slug: 'tieng-anh', label: 'Tiếng Anh' },
  { slug: 'tin-hoc', label: 'Tin học' },
];

export function Header() {
  const { user, profile, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isActiveMember = profile?.account_status === 'active';
  const isActiveAdmin =
    profile?.role === 'admin' && profile?.account_status === 'active';

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setMobileMenuOpen(false);
      navigate('/');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex min-h-11 items-center gap-2.5 rounded-xl pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Kho Học Liệu Số THPT
            </span>
            <span className="hidden text-xs font-medium text-slate-500 sm:block">
              Học liệu mở đa môn &amp; Sản phẩm AI học sinh
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Điều hướng môn học">
          {SUBJECT_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.slug}
              to={`/mon/${item.slug}`}
              className={({ isActive }) =>
                `inline-flex min-h-10 items-center rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <a
            href="/#goc-ai-hoc-sinh"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-amber-700 transition hover:bg-amber-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Sản phẩm AI
          </a>
        </nav>

        <div className="flex items-center gap-2">
          {!loading && !user && (
            <Link
              to="/dang-nhap"
              className="hidden min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-slate-400 hover:bg-slate-50 sm:inline-flex"
            >
              <LogIn className="h-4 w-4 text-blue-600" aria-hidden="true" />
              Đăng nhập Google
            </Link>
          )}

          {!loading && user && (
            <div className="hidden items-center gap-2 sm:flex">
              {isActiveMember && (
                <NavLink
                  to="/hoc-tap-cua-toi"
                  className={({ isActive }) =>
                    `inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold transition ${
                      isActive
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`
                  }
                >
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  Học tập của tôi
                </NavLink>
              )}

              {isActiveAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold transition ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                    }`
                  }
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Quản trị
                </NavLink>
              )}

              <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 xl:flex">
                <span className="max-w-36 truncate text-xs font-bold text-slate-800">
                  {profile?.full_name || user.email}
                </span>
                {profile?.account_status === 'pending' && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                    Chờ duyệt
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
                title="Đăng xuất"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 lg:hidden"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu điều hướng'}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-3 lg:hidden">
          <nav className="flex flex-col gap-1.5" aria-label="Menu di động">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
              4 Môn học trọng tâm
            </p>
            {SUBJECT_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.slug}
                to={`/mon/${item.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-base font-semibold transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <a
              href="/#goc-ai-hoc-sinh"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-11 items-center gap-2 rounded-xl px-3.5 py-2.5 text-base font-semibold text-amber-700 hover:bg-amber-50"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Góc sản phẩm AI học sinh
            </a>

            <div className="mt-2 border-t border-slate-100 pt-3">
              {!user ? (
                <Link
                  to="/dang-nhap"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-base font-semibold text-white transition hover:bg-slate-800"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Đăng nhập Google (Lưu tiến trình)
                </Link>
              ) : (
                <div className="space-y-2">
                  <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
                    <p className="font-bold text-slate-900">
                      {profile?.full_name || user.email}
                    </p>
                    <p className="text-xs text-slate-600">
                      {profile?.account_status === 'active'
                        ? profile.role === 'admin'
                          ? 'Quản trị viên (Đang hoạt động)'
                          : 'Tài khoản đã kích hoạt'
                        : profile?.account_status === 'pending'
                        ? 'Đang chờ quản trị viên duyệt'
                        : 'Tài khoản đang tạm khóa'}
                    </p>
                  </div>

                  {isActiveMember && (
                    <Link
                      to="/hoc-tap-cua-toi"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-11 items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-base font-bold text-emerald-900"
                    >
                      <GraduationCap className="h-4 w-4" aria-hidden="true" />
                      Học tập của tôi
                    </Link>
                  )}

                  {isActiveAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-11 items-center gap-2 rounded-xl bg-indigo-50 px-3.5 py-2.5 text-base font-bold text-indigo-900"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Trang Quản trị
                    </Link>
                  )}

                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
