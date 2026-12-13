import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  Plus,
  Save,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../common/StateFeedback';
import {
  fetchAdminResources,
  fetchLessonsForAdminSelect,
  saveAdminResource,
  updateAdminResourceStatus,
  uploadResourceThumbnail,
  type AdminResourceRow,
  type LessonSelectOption,
} from '../../lib/adminApi';
import { validateHttpsUrl } from '../../lib/embedUtils';
import { RESOURCE_TYPES_ORDER, RESOURCE_TYPE_META } from '../../lib/resourceMeta';
import type { ResourceStatus, ResourceType } from '../../types/database';

const STATUS_BADGE: Record<ResourceStatus, { label: string; className: string }> = {
  draft: {
    label: 'Bản nháp',
    className: 'bg-slate-100 text-slate-700',
  },
  published: {
    label: 'Đã xuất bản',
    className: 'bg-emerald-100 text-emerald-800',
  },
  archived: {
    label: 'Đã lưu trữ',
    className: 'bg-amber-100 text-amber-800',
  },
};

export function TabResources() {
  const [resources, setResources] = useState<AdminResourceRow[]>([]);
  const [lessonOptions, setLessonOptions] = useState<LessonSelectOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<ResourceStatus | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [lessonId, setLessonId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType>('html5_game');
  const [embedUrl, setEmbedUrl] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [authorDisplayName, setAuthorDisplayName] = useState('Tổ chuyên môn');
  const [authorClass, setAuthorClass] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [orderIndex, setOrderIndex] = useState(0);
  const [status, setStatus] = useState<ResourceStatus>('published');
  const [isStudentAiProduct, setIsStudentAiProduct] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [resourcesData, lessonsData] = await Promise.all([
        fetchAdminResources(),
        fetchLessonsForAdminSelect(),
      ]);
      setResources(resourcesData);
      setLessonOptions(lessonsData);
      if (!lessonId && lessonsData[0]) {
        setLessonId(lessonsData[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể tải dữ liệu học liệu.'
      );
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setLessonId(lessonOptions[0]?.id ?? '');
    setTitle('');
    setDescription('');
    setResourceType('html5_game');
    setEmbedUrl('');
    setThumbnailUrl('');
    setAuthorDisplayName('Tổ chuyên môn');
    setAuthorClass('');
    setEstimatedMinutes('');
    setTagsInput('');
    setOrderIndex(0);
    setStatus('published');
    setIsStudentAiProduct(false);
  };

  const handleOpenCreate = () => {
    resetForm();
    setShowForm(true);
    setNotice(null);
    setError(null);
  };

  const handleOpenEdit = (item: AdminResourceRow) => {
    setEditingId(item.id);
    setLessonId(item.lesson_id);
    setTitle(item.title);
    setDescription(item.description ?? '');
    setResourceType(item.resource_type);
    setEmbedUrl(item.embed_url);
    setThumbnailUrl(item.thumbnail_url ?? '');
    setAuthorDisplayName(item.author_display_name);
    setAuthorClass(item.author_class ?? '');
    setEstimatedMinutes(item.estimated_minutes ? String(item.estimated_minutes) : '');
    setTagsInput(item.tags.join(', '));
    setOrderIndex(item.order_index);
    setStatus(item.status);
    setIsStudentAiProduct(item.is_student_ai_product);
    setShowForm(true);
    setNotice(null);
    setError(null);
  };

  const handleThumbnailUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingThumb(true);
    setError(null);
    try {
      const uploadedUrl = await uploadResourceThumbnail(file);
      setThumbnailUrl(uploadedUrl);
      setNotice('Đã tải ảnh bìa lên Storage thành công.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tải ảnh bìa thất bại.');
    } finally {
      setUploadingThumb(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lessonId) {
      setError('Vui lòng chọn Bài học trước khi lưu học liệu.');
      return;
    }

    const parsedMinutes = estimatedMinutes.trim()
      ? Number(estimatedMinutes.trim())
      : null;

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await saveAdminResource({
        id: editingId ?? undefined,
        lesson_id: lessonId,
        title,
        description,
        resource_type: resourceType,
        embed_url: embedUrl,
        thumbnail_url: thumbnailUrl || null,
        author_display_name: authorDisplayName,
        author_class: authorClass || null,
        is_student_ai_product: isStudentAiProduct,
        tags: parsedTags,
        estimated_minutes: parsedMinutes,
        status,
        order_index: Number(orderIndex) || 0,
      });

      setNotice(
        editingId ? 'Đã cập nhật học liệu thành công.' : 'Đã thêm học liệu mới.'
      );
      setShowForm(false);
      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu học liệu.');
    } finally {
      setSaving(false);
    }
  };

  const filteredResources =
    statusFilter === 'all'
      ? resources
      : resources.filter((r) => r.status === statusFilter);

  const previewThumbnail = validateHttpsUrl(thumbnailUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { value: 'all', label: `Tất cả (${resources.length})` },
              { value: 'published', label: 'Đã xuất bản' },
              { value: 'draft', label: 'Bản nháp' },
              { value: 'archived', label: 'Đã lưu trữ' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`min-h-11 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                statusFilter === tab.value
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          disabled={lessonOptions.length === 0}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Thêm học liệu mới
        </button>
      </div>

      {lessonOptions.length === 0 && !loading && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Chưa có bài học nào trong hệ thống. Vui lòng tạo Chương và Bài học ở Tab 2
          trước khi thêm học liệu.
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {notice}
        </div>
      )}

      {error && <ErrorState message={error} />}

      {/* Form Thêm / Sửa Học liệu */}
      {showForm && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              {editingId ? 'Chỉnh sửa học liệu' : 'Thêm học liệu mới'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-700 hover:bg-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Đóng
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Bài học gắn kết *
              </label>
              <select
                required
                value={lessonId}
                onChange={(e) => setLessonId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {lessonOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    [{opt.chapter.subject.name} • Lớp {opt.chapter.grade}] {opt.chapter.title} → {opt.title}
                    {opt.is_archived ? ' (Đã lưu trữ)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Tiêu đề học liệu *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Mô phỏng dao động con lắc đơn"
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Loại học liệu *
              </label>
              <select
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {RESOURCE_TYPES_ORDER.map((type) => (
                  <option key={type} value={type}>
                    {RESOURCE_TYPE_META[type].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Đường dẫn nhúng (Bắt buộc https://) *
              </label>
              <input
                type="url"
                required
                value={embedUrl}
                onChange={(e) => setEmbedUrl(e.target.value)}
                placeholder="https://... (YouTube, Google Drive, Google Forms hoặc link Game HTML5)"
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Mô tả học liệu
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Hướng dẫn sử dụng trên lớp hoặc mục tiêu kiến thức..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {/* Ảnh bìa: nhập URL hoặc Upload lên bucket resource-thumbnails */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <ImageIcon className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  Ảnh bìa học liệu (Tùy chọn, tối đa 2 MB)
                </label>

                <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-blue-700">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploadingThumb ? 'Đang tải ảnh...' : 'Tải ảnh từ máy'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingThumb}
                    onChange={(e) => void handleThumbnailUpload(e)}
                    className="sr-only"
                  />
                </label>
              </div>

              <input
                type="url"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="https://... (tự điền sau khi tải ảnh hoặc dán link ảnh HTTPS)"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />

              {previewThumbnail && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={previewThumbnail}
                    alt="Xem trước ảnh bìa"
                    className="h-16 w-28 rounded-lg border border-slate-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setThumbnailUrl('')}
                    className="text-xs font-semibold text-rose-700 hover:underline"
                  >
                    Xóa ảnh bìa
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Tên tác giả hiển thị
              </label>
              <input
                type="text"
                value={authorDisplayName}
                onChange={(e) => setAuthorDisplayName(e.target.value)}
                placeholder="Tổ chuyên môn"
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Lớp / Đơn vị (tùy chọn)
              </label>
              <input
                type="text"
                value={authorClass}
                onChange={(e) => setAuthorClass(e.target.value)}
                placeholder="Ví dụ: 11A1 hoặc Tổ Vật lí"
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Thời lượng dự kiến (1–180 phút)
              </label>
              <input
                type="number"
                min={1}
                max={180}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                placeholder="Ví dụ: 15"
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Từ khóa (cách nhau bằng dấu phẩy)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="ví dụ: dao-dong, mo-phong, on-tap"
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Trạng thái xuất bản
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ResourceStatus)}
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="published">Xuất bản công khai (published)</option>
                <option value="draft">Bản nháp (draft)</option>
                <option value="archived">Lưu trữ (archived)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-800">
                Thứ tự hiển thị trong bài
              </label>
              <input
                type="number"
                min={0}
                value={orderIndex}
                onChange={(e) => setOrderIndex(Number(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {/* Hộp kiểm nổi bật: Sản phẩm AI của học sinh */}
            <div className="md:col-span-2">
              <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50/90 px-4 py-3">
                <input
                  type="checkbox"
                  checked={isStudentAiProduct}
                  onChange={(e) => setIsStudentAiProduct(e.target.checked)}
                  className="h-5 w-5 rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                />
                <div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-amber-950">
                    <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    Sản phẩm AI của học sinh
                  </span>
                  <p className="text-xs text-amber-800">
                    Đánh dấu để hiển thị nổi bật tại Góc sản phẩm AI của học sinh trên Trang chủ.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || uploadingThumb}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Đang lưu...' : editingId ? 'Lưu cập nhật' : 'Lưu học liệu'}
            </button>
          </div>
        </form>
      )}

      {/* Danh sách học liệu */}
      {loading ? (
        <LoadingState message="Đang tải danh sách học liệu..." />
      ) : filteredResources.length === 0 ? (
        <EmptyState
          title="Chưa có học liệu nào"
          description="Nhấn 'Thêm học liệu mới' để đăng tải trò chơi HTML5, mô phỏng, video, tài liệu hoặc bài tập trắc nghiệm."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Học liệu</th>
                  <th className="px-4 py-3.5">Môn / Bài học</th>
                  <th className="px-4 py-3.5">Loại</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResources.map((item) => {
                  const typeMeta = RESOURCE_TYPE_META[item.resource_type];
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-900">{item.title}</span>
                          {item.is_student_ai_product && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              AI học sinh
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.author_display_name}
                          {item.author_class ? ` (${item.author_class})` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        <p className="font-semibold">
                          {item.lesson.chapter.subject.name} • Lớp {item.lesson.chapter.grade}
                        </p>
                        <p className="mt-0.5 text-slate-500">{item.lesson.title}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-bold ${typeMeta.badgeClass}`}
                        >
                          {typeMeta.shortLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={item.status}
                          aria-label={`Đổi trạng thái học liệu ${item.title}`}
                          onChange={(e) =>
                            void updateAdminResourceStatus(
                              item.id,
                              e.target.value as ResourceStatus
                            ).then(() => loadData())
                          }
                          className={`min-h-9 rounded-lg px-2.5 text-xs font-bold focus:outline-none ${STATUS_BADGE[item.status].className}`}
                        >
                          <option value="draft">Bản nháp</option>
                          <option value="published">Đã xuất bản</option>
                          <option value="archived">Đã lưu trữ</option>
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-2">
                          {item.status === 'published' && (
                            <a
                              href={`/hoc-lieu/${item.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              Xem
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Sửa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
