import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, School, UserCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export function OnboardingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [className, setClassName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setSchoolName(profile.school_name || '');
      setClassName(profile.class_name || '');
    }
  }, [profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const cleanName = fullName.trim();
    const cleanSchool = schoolName.trim();
    const cleanClass = className.trim();

    if (cleanName.length < 2) {
      setError('Vui lòng nhập đầy đủ Họ và tên (tối thiểu 2 ký tự).');
      return;
    }
    if (cleanSchool.length < 2) {
      setError('Vui lòng nhập tên Trường học.');
      return;
    }
    if (cleanClass.length < 1) {
      setError('Vui lòng nhập Lớp (hoặc Tổ chuyên môn nếu là giáo viên).');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: cleanName,
          school_name: cleanSchool,
          class_name: cleanClass,
          profile_completed: true,
        })
        .eq('id', user.id);

      if (updateError) {
        throw new Error(`Không thể lưu thông tin hồ sơ: ${updateError.message}`);
      }

      const updated = await refreshProfile();
      if (updated?.account_status === 'active') {
        navigate('/hoc-tap-cua-toi', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Đã xảy ra lỗi khi lưu hồ sơ.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="flex items-start gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
          <UserCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Hoàn thiện hồ sơ thành viên
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Vui lòng khai báo Họ tên, Trường và Lớp để quản trị viên xác nhận và kích hoạt
            tính năng lưu tiến trình học tập cho bạn.
          </p>
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="onboarding-email"
            className="block text-sm font-semibold text-slate-700"
          >
            Email Google
          </label>
          <input
            id="onboarding-email"
            type="email"
            value={profile?.email ?? user?.email ?? ''}
            disabled
            className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-sm text-slate-500"
          />
        </div>

        <div>
          <label
            htmlFor="onboarding-fullname"
            className="block text-sm font-semibold text-slate-800"
          >
            Họ và tên <span className="text-rose-600">*</span>
          </label>
          <input
            id="onboarding-fullname"
            type="text"
            required
            maxLength={120}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ví dụ: Nguyễn Minh Anh"
            className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="onboarding-school"
            className="block text-sm font-semibold text-slate-800"
          >
            Trường học <span className="text-rose-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <School
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="onboarding-school"
              type="text"
              required
              maxLength={150}
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="Ví dụ: Trường THPT Nguyễn Trãi"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="onboarding-class"
            className="block text-sm font-semibold text-slate-800"
          >
            Lớp <span className="text-rose-600">*</span>
          </label>
          <input
            id="onboarding-class"
            type="text"
            required
            maxLength={50}
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Ví dụ: 11A1 (hoặc GV Tin học)"
            className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-base font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          {submitting ? 'Đang lưu hồ sơ...' : 'Lưu thông tin và tiếp tục'}
        </button>
      </form>
    </div>
  );
}
