import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Archive,
  ArchiveRestore,
  BookPlus,
  Edit3,
  FolderPlus,
  Save,
  X,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../common/StateFeedback';
import {
  buildLessonSlug,
  fetchAdminCurriculum,
  saveChapter,
  saveLesson,
  setChapterArchived,
  setLessonArchived,
  type AdminChapterWithLessons,
} from '../../lib/adminApi';
import { fetchSubjects } from '../../lib/publicApi';
import { GRADE_OPTIONS } from '../../lib/resourceMeta';
import type { Chapter, GradeLevel, Lesson, Subject } from '../../types/database';

export function TabCurriculum() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(11);
  const [showArchived, setShowArchived] = useState(false);

  const [chapters, setChapters] = useState<AdminChapterWithLessons[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Form Chương
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterOrder, setChapterOrder] = useState(1);
  const [savingChapter, setSavingChapter] = useState(false);

  // Form Bài học
  const [lessonFormChapterId, setLessonFormChapterId] = useState<string | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonSlug, setLessonSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonOrder, setLessonOrder] = useState(1);
  const [savingLesson, setSavingLesson] = useState(false);

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) ?? null;

  useEffect(() => {
    let mounted = true;
    void fetchSubjects()
      .then((list) => {
        if (!mounted) return;
        setSubjects(list);
        if (list[0]) {
          setSelectedSubjectId(list[0].id);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setError(
          err instanceof Error ? err.message : 'Không thể tải danh sách môn học.'
        );
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadCurriculum = useCallback(async () => {
    if (!selectedSubjectId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminCurriculum(selectedSubjectId, selectedGrade);
      setChapters(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể tải danh sách chương/bài học.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedSubjectId, selectedGrade]);

  useEffect(() => {
    void loadCurriculum();
  }, [loadCurriculum]);

  const resetChapterForm = () => {
    setEditingChapter(null);
    setChapterTitle('');
    setChapterOrder(chapters.length + 1);
  };

  const handleStartEditChapter = (ch: Chapter) => {
    setEditingChapter(ch);
    setChapterTitle(ch.title);
    setChapterOrder(ch.order_index);
    setNotice(null);
  };

  const handleSaveChapter = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId || !chapterTitle.trim()) return;
    setSavingChapter(true);
    setError(null);
    setNotice(null);
    try {
      await saveChapter({
        id: editingChapter?.id,
        subject_id: selectedSubjectId,
        grade: selectedGrade,
        title: chapterTitle,
        order_index: Number(chapterOrder) || 0,
        is_archived: editingChapter?.is_archived,
      });
      setNotice(
        editingChapter ? 'Đã cập nhật thông tin chương.' : 'Đã thêm chương mới.'
      );
      setEditingChapter(null);
      setChapterTitle('');
      setChapterOrder(chapters.length + 2);
      await loadCurriculum();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu chương.');
    } finally {
      setSavingChapter(false);
    }
  };

  const handleOpenNewLesson = (chapter: AdminChapterWithLessons) => {
    setLessonFormChapterId(chapter.id);
    setEditingLesson(null);
    setLessonTitle('');
    setLessonSlug(
      selectedSubject ? `${selectedSubject.slug}-${selectedGrade}-` : ''
    );
    setSlugTouched(false);
    setLessonSummary('');
    setLessonOrder(chapter.lessons.length + 1);
    setNotice(null);
  };

  const handleOpenEditLesson = (lesson: Lesson) => {
    setLessonFormChapterId(lesson.chapter_id);
    setEditingLesson(lesson);
    setLessonTitle(lesson.title);
    setLessonSlug(lesson.slug);
    setSlugTouched(true);
    setLessonSummary(lesson.summary ?? '');
    setLessonOrder(lesson.order_index);
    setNotice(null);
  };

  const handleLessonTitleChange = (nextTitle: string) => {
    setLessonTitle(nextTitle);
    if (!slugTouched && selectedSubject) {
      setLessonSlug(buildLessonSlug(selectedSubject.slug, selectedGrade, nextTitle));
    }
  };

  const handleSaveLesson = async (e: FormEvent) => {
    e.preventDefault();
    if (!lessonFormChapterId || !lessonTitle.trim()) return;
    setSavingLesson(true);
    setError(null);
    setNotice(null);
    try {
      await saveLesson({
        id: editingLesson?.id,
        chapter_id: lessonFormChapterId,
        title: lessonTitle,
        slug: lessonSlug,
        summary: lessonSummary,
        order_index: Number(lessonOrder) || 0,
        is_archived: editingLesson?.is_archived,
      });
      setNotice(editingLesson ? 'Đã cập nhật bài học.' : 'Đã thêm bài học mới.');
      setLessonFormChapterId(null);
      setEditingLesson(null);
      await loadCurriculum();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi lưu bài học.');
    } finally {
      setSavingLesson(false);
    }
  };

  const visibleChapters = showArchived
    ? chapters
    : chapters.filter((ch) => !ch.is_archived);

  return (
    <div className="space-y-6">
      {/* Chọn Môn & Khối */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedSubjectId}
            onChange={(e) => {
              setSelectedSubjectId(e.target.value);
              setEditingChapter(null);
              setLessonFormChapterId(null);
            }}
            aria-label="Chọn môn học"
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            {subjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                Môn {subj.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1.5">
            {GRADE_OPTIONS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => {
                  setSelectedGrade(g.value);
                  setEditingChapter(null);
                  setLessonFormChapterId(null);
                }}
                className={`min-h-11 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                  selectedGrade === g.value
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                Khối {g.value}
              </button>
            ))}
          </div>
        </div>

        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600"
          />
          Hiển thị mục đã lưu trữ
        </label>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {notice}
        </div>
      )}

      {error && <ErrorState message={error} onRetry={() => void loadCurriculum()} />}

      {/* Form Thêm / Sửa Chương */}
      <form
        onSubmit={(e) => void handleSaveChapter(e)}
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
            <FolderPlus className="h-5 w-5 text-blue-600" aria-hidden="true" />
            {editingChapter
              ? `Đang sửa chương: ${editingChapter.title}`
              : `Thêm chương mới (${selectedSubject?.name ?? ''} - Khối ${selectedGrade})`}
          </h2>
          {editingChapter && (
            <button
              type="button"
              onClick={resetChapterForm}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Hủy sửa
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <input
              type="text"
              required
              value={chapterTitle}
              onChange={(e) => setChapterTitle(e.target.value)}
              placeholder="Tên chương (ví dụ: Chương 1. Dao động cơ)"
              aria-label="Tên chương"
              className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <input
              type="number"
              min={0}
              value={chapterOrder}
              onChange={(e) => setChapterOrder(Number(e.target.value))}
              aria-label="Thứ tự chương"
              placeholder="Thứ tự"
              className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingChapter}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {savingChapter ? 'Đang lưu...' : editingChapter ? 'Cập nhật' : 'Thêm chương'}
            </button>
          </div>
        </div>
      </form>

      {/* Form Thêm / Sửa Bài học */}
      {lessonFormChapterId && (
        <form
          onSubmit={(e) => void handleSaveLesson(e)}
          className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 text-base font-bold text-blue-950">
              <BookPlus className="h-5 w-5 text-blue-600" aria-hidden="true" />
              {editingLesson ? `Sửa bài học: ${editingLesson.title}` : 'Thêm bài học mới'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setLessonFormChapterId(null);
                setEditingLesson(null);
              }}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-white px-3 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Đóng
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tên bài học *
              </label>
              <input
                type="text"
                required
                value={lessonTitle}
                onChange={(e) => handleLessonTitleChange(e.target.value)}
                placeholder="Ví dụ: Bài 5. Cấu trúc rẽ nhánh"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Slug đường dẫn (tự sinh không dấu, sửa được) *
              </label>
              <input
                type="text"
                required
                value={lessonSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setLessonSlug(e.target.value);
                }}
                placeholder="tin-hoc-11-bai-5-cau-truc-re-nhanh"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Thứ tự
              </label>
              <input
                type="number"
                min={0}
                value={lessonOrder}
                onChange={(e) => setLessonOrder(Number(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-9">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tóm tắt ngắn (tùy chọn)
              </label>
              <input
                type="text"
                value={lessonSummary}
                onChange={(e) => setLessonSummary(e.target.value)}
                placeholder="Mục tiêu trọng tâm của bài học..."
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-end sm:col-span-3">
              <button
                type="submit"
                disabled={savingLesson}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {savingLesson ? 'Đang lưu...' : 'Lưu bài học'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Danh sách Chương & Bài học */}
      {loading ? (
        <LoadingState message="Đang tải danh sách chương và bài học..." />
      ) : visibleChapters.length === 0 ? (
        <EmptyState
          title="Chưa có chương nào ở khối lớp này"
          description="Sử dụng biểu mẫu phía trên để thêm chương đầu tiên cho môn học và khối lớp đang chọn."
        />
      ) : (
        <div className="space-y-4">
          {visibleChapters.map((chapter) => {
            const visibleLessons = showArchived
              ? chapter.lessons
              : chapter.lessons.filter((l) => !l.is_archived);

            return (
              <div
                key={chapter.id}
                className={`overflow-hidden rounded-2xl border bg-white ${
                  chapter.is_archived
                    ? 'border-amber-200 opacity-80'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col gap-3 bg-slate-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700">
                        #{chapter.order_index}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">
                        {chapter.title}
                      </h3>
                      {chapter.is_archived && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                          Đã lưu trữ
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenNewLesson(chapter)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      <BookPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Thêm bài học
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartEditChapter(chapter)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void setChapterArchived(chapter.id, !chapter.is_archived).then(
                          () => loadCurriculum()
                        )
                      }
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      {chapter.is_archived ? (
                        <>
                          <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                          Khôi phục
                        </>
                      ) : (
                        <>
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          Lưu trữ
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 border-t border-slate-200">
                  {visibleLessons.length === 0 ? (
                    <p className="px-5 py-4 text-sm text-slate-500">
                      Chưa có bài học nào trong chương này.
                    </p>
                  ) : (
                    visibleLessons.map((lesson) => (
                      <div
                        key={lesson.id}
                        className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-500">
                              #{lesson.order_index}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {lesson.title}
                            </span>
                            {lesson.is_archived && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                Đã lưu trữ
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
                            /bai-hoc/{lesson.slug}
                          </p>
                        </div>

                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditLesson(lesson)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void setLessonArchived(lesson.id, !lesson.is_archived).then(
                                () => loadCurriculum()
                              )
                            }
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            {lesson.is_archived ? 'Khôi phục' : 'Lưu trữ'}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
