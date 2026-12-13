import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateFeedback';
import { ResourceCard } from '../components/resources/ResourceCard';
import { fetchLessonBySlug, type LessonDetailData } from '../lib/publicApi';
import { RESOURCE_TYPE_META } from '../lib/resourceMeta';
import type { ResourceType } from '../types/database';

export function LessonPage() {
  const { lessonSlug = '' } = useParams<{ lessonSlug: string }>();

  const [data, setData] = useState<LessonDetailData | null>(null);
  const [selectedType, setSelectedType] = useState<ResourceType | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLesson = useCallback(async () => {
    if (!lessonSlug) return;
    setLoading(true);
    setError(null);
    setSelectedType('all');
    try {
      const result = await fetchLessonBySlug(lessonSlug);
      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải thông tin bài học.'
      );
    } finally {
      setLoading(false);
    }
  }, [lessonSlug]);

  useEffect(() => {
    void loadLesson();
  }, [loadLesson]);

  if (loading) {
    return <LoadingState message="Đang tải bài học và danh sách học liệu..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadLesson()} />;
  }

  if (!data) {
    return (
      <EmptyState
        title="Không tìm thấy bài học"
        description="Bài học này không tồn tại hoặc đang ở trạng thái lưu trữ."
        actionLabel="Quay lại Trang chủ"
        onAction={() => {
          window.location.assign('/');
        }}
      />
    );
  }

  const { lesson, chapter, subject, resources, siblingLessons } = data;
  const availableTypes = Array.from(new Set(resources.map((r) => r.resource_type)));
  const filteredResources =
    selectedType === 'all'
      ? resources
      : resources.filter((r) => r.resource_type === selectedType);

  const currentIdx = siblingLessons.findIndex((item) => item.id === lesson.id);
  const prevLesson = currentIdx > 0 ? siblingLessons[currentIdx - 1] : undefined;
  const nextLesson =
    currentIdx >= 0 && currentIdx < siblingLessons.length - 1
      ? siblingLessons[currentIdx + 1]
      : undefined;

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav
        className="flex flex-wrap items-center gap-2 text-sm text-slate-600"
        aria-label="Đường dẫn bài học"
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
        <span className="truncate font-semibold text-slate-900">{lesson.title}</span>
      </nav>

      {/* Thông tin bài học */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center rounded-lg px-3 py-1 text-xs font-bold text-white"
            style={{ backgroundColor: subject.theme_color }}
          >
            {subject.name} • Lớp {chapter.grade}
          </span>
          <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {chapter.title}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {lesson.title}
        </h1>

        {lesson.summary && (
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {lesson.summary}
          </p>
        )}

        {/* Bộ lọc loại học liệu trong bài (khi có từ 2 loại trở lên) */}
        {availableTypes.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => setSelectedType('all')}
              className={`min-h-10 rounded-xl px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${
                selectedType === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tất cả ({resources.length})
            </button>
            {availableTypes.map((type) => {
              const count = resources.filter((r) => r.resource_type === type).length;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  className={`min-h-10 rounded-xl px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${
                    selectedType === type
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {RESOURCE_TYPE_META[type].shortLabel} ({count})
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Danh sách học liệu của bài học */}
      <section aria-label="Danh sách học liệu của bài học">
        {filteredResources.length === 0 ? (
          <EmptyState
            title="Bài học này chưa có học liệu công khai"
            description="Các học liệu của bài học đang được biên soạn hoặc chờ xuất bản."
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredResources.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                showContext={false}
              />
            ))}
          </div>
        )}
      </section>

      {/* Điều hướng bài trước / bài sau trong cùng chương */}
      {(prevLesson || nextLesson) && (
        <nav
          className="flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between"
          aria-label="Điều hướng giữa các bài học"
        >
          {prevLesson ? (
            <Link
              to={`/bai-hoc/${prevLesson.slug}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Bài trước: {prevLesson.title}</span>
            </Link>
          ) : (
            <span />
          )}

          {nextLesson && (
            <Link
              to={`/bai-hoc/${nextLesson.slug}`}
              className="inline-flex min-h-12 items-center justify-end gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <span className="truncate">Bài tiếp theo: {nextLesson.title}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </nav>
      )}

      <div className="flex justify-start">
        <Link
          to={`/mon/${subject.slug}?khoi=${chapter.grade}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Quay lại cây chương môn {subject.name}
        </Link>
      </div>
    </div>
  );
}
