import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  LogIn,
  RotateCcw,
  Sparkles,
  Tag,
  User,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateFeedback';
import { ResourceViewer } from '../components/resources/ResourceViewer';
import { useAuth } from '../contexts/AuthContext';
import {
  recordResourceAccess,
  setResourceProgressStatus,
} from '../lib/progressApi';
import { fetchResourceById, type ResourceDetailData } from '../lib/publicApi';
import { RESOURCE_TYPE_META } from '../lib/resourceMeta';
import type { ResourceProgress } from '../types/database';

export function ResourcePage() {
  const { resourceId = '' } = useParams<{ resourceId: string }>();
  const { user, profile } = useAuth();

  const [data, setData] = useState<ResourceDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [progress, setProgress] = useState<ResourceProgress | null>(null);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressSaving, setProgressSaving] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);

  const isActiveMember = Boolean(user && profile?.account_status === 'active');

  const loadResource = useCallback(async () => {
    if (!resourceId) return;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchResourceById(resourceId);
      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể tải nội dung học liệu.'
      );
    } finally {
      setLoading(false);
    }
  }, [resourceId]);

  useEffect(() => {
    void loadResource();
  }, [loadResource]);

  // Tự động ghi nhận tiến trình 'in_progress' (hoặc cập nhật last_accessed_at) khi tài khoản active mở học liệu
  useEffect(() => {
    if (!isActiveMember || !user || !data?.resource.id) {
      setProgress(null);
      return;
    }

    let cancelled = false;
    setProgressLoading(true);
    setProgressError(null);

    void recordResourceAccess(user.id, data.resource.id)
      .then((saved) => {
        if (!cancelled) {
          setProgress(saved);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setProgressError(
            err instanceof Error
              ? err.message
              : 'Không thể tự động ghi nhận tiến trình.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setProgressLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isActiveMember, user, data?.resource.id]);

  const handleToggleCompleted = async () => {
    if (!isActiveMember || !user || !data?.resource.id) return;
    const nextStatus =
      progress?.status === 'completed' ? 'in_progress' : 'completed';

    setProgressSaving(true);
    setProgressError(null);
    try {
      const updated = await setResourceProgressStatus(
        user.id,
        data.resource.id,
        nextStatus
      );
      setProgress(updated);
    } catch (err) {
      setProgressError(
        err instanceof Error
          ? err.message
          : 'Không thể cập nhật trạng thái hoàn thành.'
      );
    } finally {
      setProgressSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Đang mở trình xem học liệu..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadResource()} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="Không tìm thấy học liệu"
        description="Học liệu này không tồn tại hoặc chưa được xuất bản công khai."
        actionLabel="Quay lại Trang chủ"
        onAction={() => {
          window.location.assign('/');
        }}
      />
    );
  }

  const { resource, siblingResources } = data;
  const { lesson } = resource;
  const { chapter } = lesson;
  const { subject } = chapter;
  const typeMeta = RESOURCE_TYPE_META[resource.resource_type];
  const isCompleted = progress?.status === 'completed';

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav
        className="flex flex-wrap items-center gap-2 text-sm text-slate-600"
        aria-label="Đường dẫn học liệu"
      >
        <Link to="/" className="font-medium hover:text-blue-700">
          Trang chủ
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          to={`/mon/${subject.slug}?khoi=${chapter.grade}`}
          className="font-medium hover:text-blue-700"
        >
          {subject.name} (Lớp {chapter.grade})
        </Link>
        <span aria-hidden="true">/</span>
        <Link to={`/bai-hoc/${lesson.slug}`} className="font-medium hover:text-blue-700">
          {lesson.title}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-semibold text-slate-900">{resource.title}</span>
      </nav>

      {/* Tiêu đề, nhãn & nút lưu tiến trình */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold ${typeMeta.badgeClass}`}
            >
              {typeMeta.label}
            </span>
            {resource.is_student_ai_product && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Sản phẩm AI của học sinh
              </span>
            )}
            {isActiveMember && progress && (
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                  isCompleted
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {isCompleted ? 'Đã hoàn thành' : 'Đang học'}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
            {resource.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <User className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Tác giả: {resource.author_display_name}
              {resource.author_class ? ` (${resource.author_class})` : ''}
            </span>
            {resource.estimated_minutes && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Thời lượng dự kiến: {resource.estimated_minutes} phút
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isActiveMember && (
            <button
              type="button"
              onClick={() => void handleToggleCompleted()}
              disabled={progressLoading || progressSaving}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${
                isCompleted
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {progressSaving || progressLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : isCompleted ? (
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isCompleted
                  ? 'Bỏ đánh dấu hoàn thành'
                  : 'Đánh dấu đã hoàn thành'}
              </span>
            </button>
          )}

          <Link
            to={`/bai-hoc/${lesson.slug}`}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Về bài học
          </Link>
        </div>
      </header>

      {progressError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {progressError}
        </div>
      )}

      {/* Trình xem học liệu trung tâm (hỗ trợ Toàn màn hình cho máy chiếu) */}
      <ResourceViewer
        title={resource.title}
        resourceType={resource.resource_type}
        embedUrl={resource.embed_url}
      />

      {/* Mô tả chi tiết & Học liệu cùng bài */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-8">
          <h2 className="text-lg font-bold text-slate-900">Giới thiệu học liệu</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
            {resource.description ||
              'Học liệu phục vụ giảng dạy trực quan trên lớp và tự học trực tuyến theo chương trình THPT.'}
          </p>

          {resource.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <Tag className="h-4 w-4 text-slate-400" aria-hidden="true" />
              {resource.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Ghi chú trạng thái lưu tiến trình */}
          {!user ? (
            <div className="flex flex-col gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-blue-950">
                Bạn đang xem ở chế độ công khai. Đăng nhập Google (tài khoản được duyệt) để
                lưu tiến trình học tập cá nhân.
              </p>
              <Link
                to="/dang-nhap"
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Đăng nhập
              </Link>
            </div>
          ) : profile?.account_status === 'pending' ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Tài khoản của bạn đang chờ quản trị viên duyệt nên hệ thống tạm thời chưa ghi
              nhận tiến trình học tập.
            </div>
          ) : profile?.account_status === 'suspended' ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              Tài khoản đang tạm khóa tính năng lưu tiến trình. Bạn vẫn xem được đầy đủ học
              liệu công khai.
            </div>
          ) : (
            <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-emerald-950">
                {isCompleted
                  ? 'Bạn đã hoàn thành học liệu này. Kết quả đã được lưu vào hồ sơ cá nhân.'
                  : 'Hệ thống đã tự động ghi nhận bạn đang học học liệu này. Bấm "Đánh dấu đã hoàn thành" sau khi học xong.'}
              </p>
              <Link
                to="/hoc-tap-cua-toi"
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-800"
              >
                Xem Học tập của tôi
              </Link>
            </div>
          )}
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-4">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">Học liệu cùng bài học</h2>
          </div>

          <div className="mt-4 space-y-2.5">
            {siblingResources.map((item) => {
              const isCurrent = item.id === resource.id;
              const itemMeta = RESOURCE_TYPE_META[item.resource_type];
              return (
                <Link
                  key={item.id}
                  to={`/hoc-lieu/${item.id}`}
                  className={`block rounded-xl border p-3 transition ${
                    isCurrent
                      ? 'border-blue-300 bg-blue-50/70'
                      : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${itemMeta.badgeClass}`}
                    >
                      {itemMeta.shortLabel}
                    </span>
                    {item.is_student_ai_product && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        AI học sinh
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-slate-900">{item.title}</p>
                  {isCurrent && (
                    <span className="mt-1 inline-block text-xs font-semibold text-blue-700">
                      Đang xem
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
