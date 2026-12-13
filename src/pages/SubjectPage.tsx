import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Layers,
  Sparkles,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateFeedback';
import { SubjectIcon } from '../components/common/SubjectIcon';
import { fetchSubjectCurriculum } from '../lib/publicApi';
import { GRADE_OPTIONS, RESOURCE_TYPE_META } from '../lib/resourceMeta';
import type { ChapterWithLessons, GradeLevel, Subject } from '../types/database';

function parseGradeParam(raw: string | null): GradeLevel {
  if (raw === '10') return 10;
  if (raw === '12') return 12;
  return 11; // Mặc định ưu tiên Khối 11 theo quy chuẩn
}

export function SubjectPage() {
  const { subjectSlug = '' } = useParams<{ subjectSlug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeGrade = parseGradeParam(searchParams.get('khoi'));

  const [subject, setSubject] = useState<Subject | null>(null);
  const [chapters, setChapters] = useState<ChapterWithLessons[]>([]);
  const [expandedChapterIds, setExpandedChapterIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCurriculum = useCallback(async () => {
    if (!subjectSlug) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSubjectCurriculum(subjectSlug, activeGrade);
      setSubject(data.subject);
      setChapters(data.chapters);

      const defaultExpanded: Record<string, boolean> = {};
      for (const ch of data.chapters) {
        defaultExpanded[ch.id] = true;
      }
      setExpandedChapterIds(defaultExpanded);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải cây chương và bài học của môn học.'
      );
    } finally {
      setLoading(false);
    }
  }, [subjectSlug, activeGrade]);

  useEffect(() => {
    void loadCurriculum();
  }, [loadCurriculum]);

  const handleGradeChange = (grade: GradeLevel) => {
    setSearchParams({ khoi: String(grade) });
  };

  const toggleChapter = (chapterId: string) => {
    setExpandedChapterIds((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  if (loading) {
    return <LoadingState message="Đang tải chương trình và danh sách bài học..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadCurriculum()} />;
  }

  if (!subject) {
    return (
      <EmptyState
        title="Không tìm thấy môn học"
        description="Đường dẫn môn học bạn truy cập không tồn tại trong hệ thống 4 môn học cốt lõi."
        actionLabel="Quay lại Trang chủ"
        onAction={() => {
          window.location.assign('/');
        }}
      />
    );
  }

  const totalLessons = chapters.reduce((sum, ch) => sum + ch.lessons.length, 0);
  const totalPublishedResources = chapters.reduce(
    (sum, ch) =>
      sum +
      ch.lessons.reduce((lSum, lesson) => lSum + (lesson.resources?.length ?? 0), 0),
    0
  );

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-600" aria-label="Đường dẫn">
        <Link
          to="/"
          className="inline-flex min-h-10 items-center gap-1.5 font-medium text-slate-700 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Trang chủ
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-slate-900">Môn {subject.name}</span>
      </nav>

      {/* Banner môn học */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
              style={{ backgroundColor: subject.theme_color }}
            >
              <SubjectIcon iconName={subject.icon} className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Môn {subject.name}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                {subject.description ?? 'Hệ thống học liệu theo chương và bài học THPT.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-sm">
            <div className="rounded-xl bg-slate-100 px-3.5 py-2 font-semibold text-slate-700">
              {chapters.length} chương
            </div>
            <div className="rounded-xl bg-slate-100 px-3.5 py-2 font-semibold text-slate-700">
              {totalLessons} bài học
            </div>
            <div className="rounded-xl bg-blue-50 px-3.5 py-2 font-semibold text-blue-700">
              {totalPublishedResources} học liệu mở
            </div>
          </div>
        </div>

        {/* Bộ lọc Khối 10 / 11 / 12 (mặc định Khối 11) */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Chọn khối lớp
          </p>
          <div className="flex flex-wrap gap-2.5" role="tablist" aria-label="Chọn khối lớp">
            {GRADE_OPTIONS.map((option) => {
              const isSelected = activeGrade === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleGradeChange(option.value)}
                  className={`inline-flex min-h-11 items-center rounded-xl px-4 py-2 text-sm font-bold transition ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cây Chương / Bài học */}
      <section aria-label="Danh sách chương và bài học">
        {chapters.length === 0 ? (
          <EmptyState
            title={`Khối ${activeGrade} môn ${subject.name} chưa có chương nào`}
            description="Nội dung khối lớp này đang được tổ chuyên môn cập nhật. Bạn có thể chuyển sang Khối 11 hoặc quay lại chọn môn học khác."
            actionLabel={activeGrade !== 11 ? 'Xem Khối 11 (Trọng tâm)' : undefined}
            onAction={activeGrade !== 11 ? () => handleGradeChange(11) : undefined}
          />
        ) : (
          <div className="space-y-4">
            {chapters.map((chapter, chapterIdx) => {
              const isExpanded = Boolean(expandedChapterIds[chapter.id]);
              return (
                <div
                  key={chapter.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleChapter(chapter.id)}
                    aria-expanded={isExpanded}
                    className="flex min-h-14 w-full items-center justify-between gap-3 bg-slate-50/70 px-4 py-3.5 text-left transition hover:bg-slate-100/80 sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 ring-1 ring-slate-200">
                        <FolderOpen className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                          Chương {chapterIdx + 1} • Lớp {chapter.grade}
                        </span>
                        <h2 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                          {chapter.title}
                        </h2>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="hidden rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 sm:inline-block">
                        {chapter.lessons.length} bài học
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="h-5 w-5 text-slate-500" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-5 w-5 text-slate-500" aria-hidden="true" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="divide-y divide-slate-100 border-t border-slate-200">
                      {chapter.lessons.length === 0 ? (
                        <div className="px-6 py-5 text-sm text-slate-500">
                          Chương này chưa có bài học nào được mở công khai.
                        </div>
                      ) : (
                        chapter.lessons.map((lesson) => {
                          const lessonResources = lesson.resources ?? [];
                          const hasAiProduct = lessonResources.some(
                            (r) => r.is_student_ai_product
                          );
                          const uniqueTypes = Array.from(
                            new Set(lessonResources.map((r) => r.resource_type))
                          );

                          return (
                            <Link
                              key={lesson.id}
                              to={`/bai-hoc/${lesson.slug}`}
                              className="group flex flex-col gap-3 px-4 py-4 transition hover:bg-blue-50/40 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                            >
                              <div className="flex min-w-0 items-start gap-3">
                                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700">
                                    {lesson.title}
                                  </h3>
                                  {lesson.summary && (
                                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                                      {lesson.summary}
                                    </p>
                                  )}

                                  {uniqueTypes.length > 0 && (
                                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                      {uniqueTypes.map((type) => (
                                        <span
                                          key={type}
                                          className={`rounded-md px-2 py-0.5 text-xs font-medium ${RESOURCE_TYPE_META[type].badgeClass}`}
                                        >
                                          {RESOURCE_TYPE_META[type].shortLabel}
                                        </span>
                                      ))}
                                      {hasAiProduct && (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                                          Có sản phẩm AI
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center justify-between gap-3 pl-12 sm:justify-end sm:pl-0">
                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                                  <Layers className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                                  {lessonResources.length} học liệu
                                </span>
                                <span className="inline-flex min-h-10 items-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition group-hover:bg-blue-700">
                                  Xem bài học →
                                </span>
                              </div>
                            </Link>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
