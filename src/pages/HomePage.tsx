import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Filter,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/common/StateFeedback';
import { SubjectIcon } from '../components/common/SubjectIcon';
import { ResourceCard } from '../components/resources/ResourceCard';
import {
  fetchPublicResources,
  fetchStudentAiResources,
  fetchSubjects,
} from '../lib/publicApi';
import {
  RESOURCE_TYPES_ORDER,
  RESOURCE_TYPE_META,
  SUBJECT_STYLE_MAP,
} from '../lib/resourceMeta';
import type { ResourceType, ResourceWithContext, Subject } from '../types/database';

export function HomePage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [aiResources, setAiResources] = useState<ResourceWithContext[]>([]);
  const [recentResources, setRecentResources] = useState<ResourceWithContext[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState<string | null>(null);

  // Trạng thái tìm kiếm & bộ lọc
  const [searchText, setSearchText] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<ResourceType | 'all'>('all');
  const [onlyStudentAi, setOnlyStudentAi] = useState(false);

  const [searchResults, setSearchResults] = useState<ResourceWithContext[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const isFiltering =
    searchText.trim().length > 0 ||
    selectedSubject !== 'all' ||
    selectedType !== 'all' ||
    onlyStudentAi;

  const loadInitialData = useCallback(async () => {
    setInitialLoading(true);
    setInitialError(null);
    try {
      const [subjectsData, aiData, recentData] = await Promise.all([
        fetchSubjects(),
        fetchStudentAiResources(6),
        fetchPublicResources({ limit: 6 }),
      ]);
      setSubjects(subjectsData);
      setAiResources(aiData);
      setRecentResources(recentData);
    } catch (err) {
      setInitialError(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối tới máy chủ học liệu. Vui lòng thử lại.'
      );
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    if (!isFiltering) {
      setSearchResults([]);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError(null);
      try {
        const results = await fetchPublicResources({
          query: searchText,
          subjectSlug: selectedSubject,
          resourceType: selectedType,
          onlyStudentAi,
          limit: 30,
        });
        if (!cancelled) {
          setSearchResults(results);
        }
      } catch (err) {
        if (!cancelled) {
          setSearchError(
            err instanceof Error
              ? err.message
              : 'Đã xảy ra lỗi khi tìm kiếm học liệu.'
          );
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isFiltering, searchText, selectedSubject, selectedType, onlyStudentAi]);

  const handleResetFilters = () => {
    setSearchText('');
    setSelectedSubject('all');
    setSelectedType('all');
    setOnlyStudentAi(false);
  };

  return (
    <div className="space-y-12">
      {/* Hero & Thanh tìm kiếm nhanh */}
      <section className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 px-5 py-8 text-white shadow-lg sm:px-8 sm:py-12 lg:px-12">
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-blue-100 backdrop-blur-xs">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Kho học liệu số mở THPT • Trọng tâm Khối 11
          </span>

          <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[2.5rem]">
            Dạy học trực quan, tự học chủ động &amp; lan tỏa sáng tạo AI
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base lg:text-lg">
            Truy cập miễn phí trò chơi HTML5, mô phỏng tương tác, video bài giảng,
            phiếu học tập và các sản phẩm ứng dụng AI của học sinh ở 4 môn: Vật lí,
            Lịch sử, Tiếng Anh, Tin học.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#danh-muc-mon"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-400"
            >
              Khám phá 4 môn học
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#goc-ai-hoc-sinh"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-500/20 px-5 py-2.5 text-sm font-bold text-amber-100 transition hover:bg-amber-500/30"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Góc sản phẩm AI học sinh
            </a>
          </div>
        </div>

        {/* Khối tìm kiếm & bộ lọc */}
        <div className="relative z-10 mt-8 rounded-2xl border border-white/15 bg-white p-4 text-slate-900 shadow-xl sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm tên học liệu, tác giả, chủ đề..."
                aria-label="Tìm kiếm học liệu"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                aria-label="Lọc theo môn học"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                <option value="all">Tất cả 4 môn học</option>
                {subjects.map((subj) => (
                  <option key={subj.id} value={subj.slug}>
                    Môn {subj.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <select
                value={selectedType}
                onChange={(e) =>
                  setSelectedType(e.target.value as ResourceType | 'all')
                }
                aria-label="Lọc theo loại học liệu"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                <option value="all">Tất cả loại học liệu</option>
                {RESOURCE_TYPES_ORDER.map((type) => (
                  <option key={type} value={type}>
                    {RESOURCE_TYPE_META[type].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-2 py-1 text-sm font-medium text-slate-700 hover:bg-slate-100">
              <input
                type="checkbox"
                checked={onlyStudentAi}
                onChange={(e) => setOnlyStudentAi(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <span>Chỉ hiển thị sản phẩm AI của học sinh</span>
            </label>

            {isFiltering && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Kết quả tìm kiếm (khi người dùng đang nhập hoặc lọc) */}
      {isFiltering && (
        <section aria-labelledby="ket-qua-tim-kiem">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-blue-600" aria-hidden="true" />
              <h2
                id="ket-qua-tim-kiem"
                className="text-xl font-bold text-slate-900 sm:text-2xl"
              >
                Kết quả lọc học liệu
              </h2>
            </div>
            {!searchLoading && !searchError && (
              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
                Tìm thấy {searchResults.length} học liệu
              </span>
            )}
          </div>

          {searchLoading ? (
            <LoadingState message="Đang tìm kiếm học liệu phù hợp..." />
          ) : searchError ? (
            <ErrorState message={searchError} />
          ) : searchResults.length === 0 ? (
            <EmptyState
              title="Chưa tìm thấy học liệu phù hợp"
              description="Thử thay đổi từ khóa ngắn gọn hơn hoặc xóa bớt điều kiện lọc để xem toàn bộ học liệu công khai."
              actionLabel="Xóa tất cả bộ lọc"
              onAction={handleResetFilters}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {searchResults.map((item) => (
                <ResourceCard key={item.id} resource={item} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Trạng thái tải dữ liệu chung của trang chủ */}
      {initialLoading ? (
        <LoadingState message="Đang tải danh mục 4 môn học và học liệu nổi bật..." />
      ) : initialError ? (
        <ErrorState message={initialError} onRetry={() => void loadInitialData()} />
      ) : (
        <>
          {/* 4 Môn học cốt lõi */}
          <section id="danh-muc-mon" aria-labelledby="tieu-de-mon-hoc">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="tieu-de-mon-hoc"
                  className="text-xl font-bold text-slate-900 sm:text-2xl"
                >
                  4 Môn học cốt lõi
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Chọn môn học để xem cây Chương – Bài học (mặc định mở Khối 11, hỗ trợ Khối 10 &amp; 12).
                </p>
              </div>
            </div>

            {subjects.length === 0 ? (
              <EmptyState
                title="Chưa có dữ liệu môn học"
                description="Hệ thống chưa khởi tạo danh sách môn học. Vui lòng kiểm tra dữ liệu khởi tạo trên Supabase."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {subjects.map((subject) => {
                  const styleMeta = SUBJECT_STYLE_MAP[subject.slug] ?? {
                    bgSoft: 'bg-slate-50',
                    borderSoft: 'border-slate-200',
                    textAccent: 'text-slate-800',
                    pillBg: 'bg-slate-700',
                  };

                  return (
                    <Link
                      key={subject.id}
                      to={`/mon/${subject.slug}`}
                      className={`group flex flex-col rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:shadow-md ${styleMeta.bgSoft} ${styleMeta.borderSoft}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-xs"
                          style={{ backgroundColor: subject.theme_color }}
                        >
                          <SubjectIcon iconName={subject.icon} className="h-6 w-6" />
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${styleMeta.textAccent}`}
                        >
                          Khối 10–12
                          <ArrowRight
                            className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>

                      <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                        {subject.name}
                      </h3>
                      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">
                        {subject.description ??
                          'Học liệu số theo chương trình THPT mới.'}
                      </p>

                      <div className="mt-4 inline-flex min-h-10 items-center text-sm font-bold text-slate-900 group-hover:text-blue-700">
                        Vào học liệu môn {subject.name} →
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Góc sản phẩm AI của học sinh */}
          <section
            id="goc-ai-hoc-sinh"
            aria-labelledby="tieu-de-goc-ai"
            className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/70 p-5 sm:p-8"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Minh chứng sáng tạo học sinh
                </span>
                <h2
                  id="tieu-de-goc-ai"
                  className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl"
                >
                  Góc sản phẩm AI của học sinh
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Trò chơi, mô phỏng, truyện tranh, phim ngắn và ứng dụng học tập do học sinh THPT xây dựng cùng AI.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOnlyStudentAi(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-100/60"
              >
                Xem tất cả sản phẩm AI
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {aiResources.length === 0 ? (
              <EmptyState
                title="Chưa có sản phẩm AI học sinh nào được xuất bản"
                description="Khi quản trị viên duyệt và gắn nhãn 'Sản phẩm AI của học sinh', các sản phẩm nổi bật sẽ hiển thị ngay tại đây."
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {aiResources.map((item) => (
                  <ResourceCard key={item.id} resource={item} />
                ))}
              </div>
            )}
          </section>

          {/* Học liệu mới xuất bản */}
          <section aria-labelledby="tieu-de-moi-xuat-ban">
            <div className="mb-5">
              <h2
                id="tieu-de-moi-xuat-ban"
                className="text-xl font-bold text-slate-900 sm:text-2xl"
              >
                Học liệu mới xuất bản
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Các học liệu đã kiểm duyệt sẵn sàng trình chiếu trên lớp hoặc tự học tại nhà.
              </p>
            </div>

            {recentResources.length === 0 ? (
              <EmptyState
                title="Chưa có học liệu công khai nào"
                description="Kho học liệu hiện chưa có bản ghi nào ở trạng thái đã xuất bản (published). Quản trị viên có thể thêm học liệu mới trong bước quản trị."
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {recentResources.map((item) => (
                  <ResourceCard key={item.id} resource={item} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
