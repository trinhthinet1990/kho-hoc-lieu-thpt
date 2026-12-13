import { supabase } from './supabase';
import type {
  Chapter,
  ChapterWithLessons,
  GradeLevel,
  Lesson,
  Resource,
  ResourceType,
  ResourceWithContext,
  Subject,
  SubjectSlug,
} from '../types/database';

const VALID_SUBJECT_SLUGS: ReadonlySet<string> = new Set<SubjectSlug>([
  'vat-li',
  'lich-su',
  'tieng-anh',
  'tin-hoc',
]);

function isSubjectSlug(value: string): value is SubjectSlug {
  return VALID_SUBJECT_SLUGS.has(value);
}

const RESOURCE_WITH_CONTEXT_SELECT = `
  *,
  lesson:lessons!inner (
    id,
    slug,
    title,
    chapter_id,
    is_archived,
    chapter:chapters!inner (
      id,
      title,
      grade,
      subject_id,
      is_archived,
      subject:subjects!inner (
        id,
        slug,
        name,
        theme_color,
        icon
      )
    )
  )
`;

interface RawResourceContextRow extends Resource {
  lesson: {
    id: string;
    slug: string;
    title: string;
    chapter_id: string;
    is_archived: boolean;
    chapter: {
      id: string;
      title: string;
      grade: GradeLevel;
      subject_id: string;
      is_archived: boolean;
      subject: Pick<Subject, 'id' | 'slug' | 'name' | 'theme_color' | 'icon'>;
    };
  };
}

function mapResourceWithContext(row: RawResourceContextRow): ResourceWithContext {
  return {
    ...row,
    lesson: {
      id: row.lesson.id,
      slug: row.lesson.slug,
      title: row.lesson.title,
      chapter_id: row.lesson.chapter_id,
      chapter: {
        id: row.lesson.chapter.id,
        title: row.lesson.chapter.title,
        grade: row.lesson.chapter.grade,
        subject_id: row.lesson.chapter.subject_id,
        subject: row.lesson.chapter.subject,
      },
    },
  };
}

/**
 * Lấy danh sách 4 môn học cốt lõi.
 */
export async function fetchSubjects(): Promise<Subject[]> {
  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .order('order_index', { ascending: true });

  if (error) {
    throw new Error(`Không thể tải danh sách môn học: ${error.message}`);
  }

  return data ?? [];
}

/**
 * Lấy danh sách học liệu sản phẩm AI của học sinh (đã xuất bản).
 */
export async function fetchStudentAiResources(limit = 6): Promise<ResourceWithContext[]> {
  const { data, error } = await supabase
    .from('resources')
    .select(RESOURCE_WITH_CONTEXT_SELECT)
    .eq('status', 'published')
    .eq('is_student_ai_product', true)
    .eq('lesson.is_archived', false)
    .eq('lesson.chapter.is_archived', false)
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Không thể tải góc sản phẩm AI học sinh: ${error.message}`);
  }

  return ((data ?? []) as unknown as RawResourceContextRow[]).map(mapResourceWithContext);
}

export interface PublicSearchFilters {
  query?: string;
  subjectSlug?: string;
  resourceType?: ResourceType | 'all';
  onlyStudentAi?: boolean;
  limit?: number;
}

/**
 * Tìm kiếm và lọc học liệu công khai (status = 'published').
 */
export async function fetchPublicResources(
  filters: PublicSearchFilters = {}
): Promise<ResourceWithContext[]> {
  const {
    query = '',
    subjectSlug = 'all',
    resourceType = 'all',
    onlyStudentAi = false,
    limit = 24,
  } = filters;

  let builder = supabase
    .from('resources')
    .select(RESOURCE_WITH_CONTEXT_SELECT)
    .eq('status', 'published')
    .eq('lesson.is_archived', false)
    .eq('lesson.chapter.is_archived', false);

  if (resourceType !== 'all') {
    builder = builder.eq('resource_type', resourceType);
  }

  if (onlyStudentAi) {
    builder = builder.eq('is_student_ai_product', true);
  }

  if (subjectSlug !== 'all') {
    builder = builder.eq('lesson.chapter.subject.slug', subjectSlug);
  }

  const sanitizedTerm = query.trim().replace(/[,().%*]/g, ' ').trim();
  if (sanitizedTerm.length > 0) {
    builder = builder.or(
      `title.ilike.%${sanitizedTerm}%,description.ilike.%${sanitizedTerm}%,author_display_name.ilike.%${sanitizedTerm}%`
    );
  }

  const { data, error } = await builder
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Không thể tìm kiếm học liệu: ${error.message}`);
  }

  return ((data ?? []) as unknown as RawResourceContextRow[]).map(mapResourceWithContext);
}

/**
 * Lấy thông tin môn học theo slug cùng toàn bộ chương & bài học của khối lớp được chọn.
 */
export async function fetchSubjectCurriculum(
  subjectSlug: string,
  grade: GradeLevel
): Promise<{
  subject: Subject | null;
  chapters: ChapterWithLessons[];
}> {
  if (!isSubjectSlug(subjectSlug)) {
    return { subject: null, chapters: [] };
  }

  const { data: subject, error: subjectError } = await supabase
    .from('subjects')
    .select('*')
    .eq('slug', subjectSlug)
    .maybeSingle();

  if (subjectError) {
    throw new Error(`Không thể tải thông tin môn học: ${subjectError.message}`);
  }

  if (!subject) {
    return { subject: null, chapters: [] };
  }

  const { data: chaptersData, error: chaptersError } = await supabase
    .from('chapters')
    .select(
      `
      *,
      lessons (
        *,
        resources (
          id,
          resource_type,
          is_student_ai_product,
          status
        )
      )
    `
    )
    .eq('subject_id', subject.id)
    .eq('grade', grade)
    .eq('is_archived', false)
    .order('order_index', { ascending: true });

  if (chaptersError) {
    throw new Error(`Không thể tải danh sách chương và bài học: ${chaptersError.message}`);
  }

  const rawChapters = (chaptersData ?? []) as unknown as ChapterWithLessons[];

  const normalizedChapters: ChapterWithLessons[] = rawChapters.map((chapter) => ({
    ...chapter,
    lessons: (chapter.lessons ?? [])
      .filter((lesson) => !lesson.is_archived)
      .sort((a, b) => a.order_index - b.order_index)
      .map((lesson) => ({
        ...lesson,
        resources: (lesson.resources ?? []).filter((r) => r.status === 'published'),
      })),
  }));

  return { subject, chapters: normalizedChapters };
}

export interface LessonDetailData {
  lesson: Lesson;
  chapter: Chapter;
  subject: Subject;
  resources: Resource[];
  siblingLessons: Array<Pick<Lesson, 'id' | 'slug' | 'title' | 'order_index'>>;
}

interface RawLessonDetail extends Lesson {
  chapter: Chapter & {
    subject: Subject;
  };
}

/**
 * Lấy chi tiết bài học theo slug cùng danh sách học liệu đã xuất bản.
 */
export async function fetchLessonBySlug(lessonSlug: string): Promise<LessonDetailData | null> {
  const { data: lessonData, error: lessonError } = await supabase
    .from('lessons')
    .select(
      `
      *,
      chapter:chapters!inner (
        *,
        subject:subjects!inner (*)
      )
    `
    )
    .eq('slug', lessonSlug)
    .eq('is_archived', false)
    .eq('chapter.is_archived', false)
    .maybeSingle();

  if (lessonError) {
    throw new Error(`Không thể tải thông tin bài học: ${lessonError.message}`);
  }

  if (!lessonData) {
    return null;
  }

  const typedLesson = lessonData as unknown as RawLessonDetail;

  const [resourcesRes, siblingsRes] = await Promise.all([
    supabase
      .from('resources')
      .select('*')
      .eq('lesson_id', typedLesson.id)
      .eq('status', 'published')
      .order('order_index', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('lessons')
      .select('id, slug, title, order_index')
      .eq('chapter_id', typedLesson.chapter_id)
      .eq('is_archived', false)
      .order('order_index', { ascending: true }),
  ]);

  if (resourcesRes.error) {
    throw new Error(`Không thể tải danh sách học liệu: ${resourcesRes.error.message}`);
  }

  if (siblingsRes.error) {
    throw new Error(`Không thể tải danh sách bài cùng chương: ${siblingsRes.error.message}`);
  }

  const { chapter, ...lessonOnly } = typedLesson;
  const { subject, ...chapterOnly } = chapter;

  return {
    lesson: lessonOnly,
    chapter: chapterOnly,
    subject,
    resources: resourcesRes.data ?? [],
    siblingLessons: siblingsRes.data ?? [],
  };
}

export interface ResourceDetailData {
  resource: ResourceWithContext;
  siblingResources: Array<
    Pick<Resource, 'id' | 'title' | 'resource_type' | 'is_student_ai_product' | 'estimated_minutes'>
  >;
}

/**
 * Lấy chi tiết học liệu công khai theo ID.
 */
export async function fetchResourceById(resourceId: string): Promise<ResourceDetailData | null> {
  const { data, error } = await supabase
    .from('resources')
    .select(RESOURCE_WITH_CONTEXT_SELECT)
    .eq('id', resourceId)
    .eq('status', 'published')
    .eq('lesson.is_archived', false)
    .eq('lesson.chapter.is_archived', false)
    .maybeSingle();

  if (error) {
    throw new Error(`Không thể tải học liệu: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  const resource = mapResourceWithContext(data as unknown as RawResourceContextRow);

  const { data: siblingsData, error: siblingsError } = await supabase
    .from('resources')
    .select('id, title, resource_type, is_student_ai_product, estimated_minutes')
    .eq('lesson_id', resource.lesson_id)
    .eq('status', 'published')
    .order('order_index', { ascending: true })
    .order('created_at', { ascending: true });

  if (siblingsError) {
    throw new Error(`Không thể tải học liệu cùng bài học: ${siblingsError.message}`);
  }

  return {
    resource,
    siblingResources: siblingsData ?? [],
  };
}
