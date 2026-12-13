import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  PlayCircle,
  RotateCcw,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateFeedback';
import { SubjectIcon } from '../components/common/SubjectIcon';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchMyLearningDashboard,
  setResourceProgressStatus,
  type MyLearningDashboardData,
  type ProgressEntryWithResource,
} from '../lib/progressApi';
import { RESOURCE_TYPE_META } from '../lib/resourceMeta';

function formatDateVi(isoDate: string | null): string {
  if (!isoDate) return '';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function MyLearningPage() {
  const { user, profile } = useAuth();
  const [dashboard, setDashboard] = useState<MyLearningDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyLearningDashboard(user.id);
      setDashboard(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải dữ liệu học tập cá nhân.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleToggleItem = async (entry: ProgressEntryWithResource) => {
    if (!user) return;
    const nextStatus =
      entry.progress.status === 'completed' ? 'in_progress' : 'completed';

    setUpdatingId(entry.resource.id);
    setError(null);
    try {
      await setResourceProgressStatus(user.id, entry.resource.id, nextStatus);
      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật trạng thái học liệu.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <LoadingState message="Đang tải thống kê học tập cá nhân..." />;
  }

  if (error && !dashboard) {
    return <ErrorState message={error} onRetry={() => void loadDashboard()} />;
  }

  const inProgressItems = dashboard?.inProgressItems ?? [];
  const completedItems = dashboard?.completedItems ?? [];
  const subjectSummaries = dashboard?.subjectSummaries ?? [];

  return (
    <div className="space-y-8">
      {/* Header hồ sơ cá nhân */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
              <GraduationCap className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Học tập của tôi
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Xin chào <strong className="text-slate-900">{profile?.full_name}</strong>
                {profile?.class_name ? ` • Lớp ${profile.class_name}` : ''}
                {profile?.school_name ? ` • ${profile.school_name}` : ''}
              </p>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Tìm thêm học liệu
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        {/* 3 thẻ số liệu theo đặc tả kỹ năng */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-blue-900">Đang học</span>
              <PlayCircle className="h-5 w-5 text-blue-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-blue-950">
              {inProgressItems.length}
            </p>
            <p className="mt-1 text-xs text-blue-800">
              Học liệu đã mở và đang thực hiện
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-emerald-900">Đã hoàn thành</span>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-emerald-950">
              {completedItems.length}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              Học liệu đã đánh dấu hoàn thành
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
            <p className="text-sm font-bold text-slate-900">Tiến trình theo 4 môn học</p>
            <div className="mt-3 space-y-2.5">
              {subjectSummaries.map((item) => {
                const ratio =
                  item.totalPublishedCount > 0
                    ? Math.round((item.completedCount / item.totalPublishedCount) * 100)
                    : 0;
                return (
                  <div key={item.subject.id}>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <SubjectIcon
                          iconName={item.subject.icon}
                          className="h-3.5 w-3.5"
                        />
                        {item.subject.name}
                      </span>
                      <span>
                        {item.completedCount}/{item.totalPublishedCount} hoàn thành
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${ratio}%`,
                          backgroundColor: item.subject.theme_color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Danh sách 1: Đang học gần đây */}
      <section aria-labelledby="tieu-de-dang-hoc" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="tieu-de-dang-hoc" className="text-xl font-bold text-slate-900">
            Đang học gần đây ({inProgressItems.length})
          </h2>
        </div>

        {inProgressItems.length === 0 ? (
          <EmptyState
            title="Chưa có học liệu nào đang học dở"
            description="Khi bạn mở bất kỳ học liệu công khai nào, hệ thống sẽ tự động lưu vào danh sách này để bạn học tiếp nhanh chóng."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {inProgressItems.map((entry) => {
              const typeMeta = RESOURCE_TYPE_META[entry.resource.resource_type];
              const isSaving = updatingId === entry.resource.id;
              return (
                <article
                  key={entry.progress.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-lg px-2.5 py-0.5 text-xs font-bold ${typeMeta.badgeClass}`}
                      >
                        {typeMeta.shortLabel}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {entry.resource.lesson.chapter.subject.name} • Lớp{' '}
                        {entry.resource.lesson.chapter.grade}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-lg font-bold text-slate-900">
                      <Link
                        to={`/hoc-lieu/${entry.resource.id}`}
                        className="hover:text-blue-700"
                      >
                        {entry.resource.title}
                      </Link>
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Bài: {entry.resource.lesson.title}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Mở gần nhất: {formatDateVi(entry.progress.last_accessed_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <Link
                      to={`/hoc-lieu/${entry.resource.id}`}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                      Học tiếp
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleToggleItem(entry)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {isSaving ? 'Đang lưu...' : 'Hoàn thành'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Danh sách 2: Đã hoàn thành */}
      <section aria-labelledby="tieu-de-da-hoan-thanh" className="space-y-4">
        <h2 id="tieu-de-da-hoan-thanh" className="text-xl font-bold text-slate-900">
          Đã hoàn thành ({completedItems.length})
        </h2>

        {completedItems.length === 0 ? (
          <EmptyState
            title="Chưa có học liệu nào được đánh dấu hoàn thành"
            description="Sau khi xem hoặc làm xong một học liệu, hãy bấm nút 'Đánh dấu đã hoàn thành' để ghi nhận thành tích."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {completedItems.map((entry) => {
              const typeMeta = RESOURCE_TYPE_META[entry.resource.resource_type];
              const isSaving = updatingId === entry.resource.id;
              return (
                <article
                  key={entry.progress.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-2xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Đã hoàn thành
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-0.5 text-xs font-bold ${typeMeta.badgeClass}`}
                      >
                        {typeMeta.shortLabel}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {entry.resource.lesson.chapter.subject.name} • Lớp{' '}
                        {entry.resource.lesson.chapter.grade}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-lg font-bold text-slate-900">
                      <Link
                        to={`/hoc-lieu/${entry.resource.id}`}
                        className="hover:text-blue-700"
                      >
                        {entry.resource.title}
                      </Link>
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Bài: {entry.resource.lesson.title}
                    </p>
                    <p className="mt-1 text-xs text-emerald-700">
                      Hoàn thành lúc:{' '}
                      {formatDateVi(
                        entry.progress.completed_at ?? entry.progress.last_accessed_at
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <Link
                      to={`/hoc-lieu/${entry.resource.id}`}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                    >
                      Xem lại
                    </Link>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleToggleItem(entry)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-60"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      {isSaving ? 'Đang lưu...' : 'Bỏ đánh dấu'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
