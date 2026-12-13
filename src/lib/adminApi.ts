import { validateHttpsUrl } from './embedUtils';
import { supabase } from './supabase';
import type {
  AccountStatus,
  Chapter,
  GradeLevel,
  Lesson,
  Profile,
  Resource,
  ResourceStatus,
  ResourceType,
  Subject,
} from '../types/database';

const ALLOWED_THUMBNAIL_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024; // 2 MB theo cấu hình bucket

export const LESSON_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Chuẩn hóa chuỗi tiếng Việt có dấu thành slug ASCII không dấu theo chuẩn:
 * <subject-slug>-<grade>-<ten-bai-khong-dau>
 */
export function buildLessonSlug(
  subjectSlug: string,
  grade: GradeLevel,
  lessonTitle: string
): string {
  const asciiTitle = lessonTitle
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  const prefix = `${subjectSlug}-${grade}`;
  return asciiTitle ? `${prefix}-${asciiTitle}` : prefix;
}

// =====================================================================
// TAB 1: QUẢN LÝ & DUYỆT TÀI KHOẢN
// =====================================================================
export async function fetchAdminProfiles(
  statusFilter?: AccountStatus | 'all'
): Promise<Profile[]> {
  let query = supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (statusFilter && statusFilter !== 'all') {
    query = query.eq('account_status', statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Không thể tải danh sách tài khoản: ${error.message}`);
  }
  return data ?? [];
}

export async function updateProfileAccountStatus(
  userId: string,
  accountStatus: AccountStatus
): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ account_status: accountStatus })
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Không thể cập nhật trạng thái tài khoản: ${error.message}`);
  }
  return data;
}

// =====================================================================
// TAB 2: QUẢN LÝ CHƯƠNG & BÀI HỌC
// =====================================================================
export interface AdminChapterWithLessons extends Chapter {
  lessons: Lesson[];
}

export async function fetchAdminCurriculum(
  subjectId: string,
  grade: GradeLevel
): Promise<AdminChapterWithLessons[]> {
  const { data, error } = await supabase
    .from('chapters')
    .select('*, lessons(*)')
    .eq('subject_id', subjectId)
    .eq('grade', grade)
    .order('order_index', { ascending: true });

  if (error) {
    throw new Error(`Không thể tải danh sách chương/bài học: ${error.message}`);
  }

  const chapters = (data ?? []) as unknown as AdminChapterWithLessons[];
  return chapters.map((ch) => ({
    ...ch,
    lessons: [...(ch.lessons ?? [])].sort((a, b) => a.order_index - b.order_index),
  }));
}

export async function saveChapter(payload: {
  id?: string;
  subject_id: string;
  grade: GradeLevel;
  title: string;
  order_index: number;
  is_archived?: boolean;
}): Promise<Chapter> {
  if (payload.id) {
    const { data, error } = await supabase
      .from('chapters')
      .update({
        title: payload.title.trim(),
        order_index: payload.order_index,
        is_archived: payload.is_archived ?? false,
      })
      .eq('id', payload.id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Không thể cập nhật chương: ${error.message}`);
    }
    return data;
  }

  const { data, error } = await supabase
    .from('chapters')
    .insert({
      subject_id: payload.subject_id,
      grade: payload.grade,
      title: payload.title.trim(),
      order_index: payload.order_index,
      is_archived: false,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(`Không thể tạo chương mới: ${error.message}`);
  }
  return data;
}

export async function setChapterArchived(
  chapterId: string,
  isArchived: boolean
): Promise<void> {
  const { error } = await supabase
    .from('chapters')
    .update({ is_archived: isArchived })
    .eq('id', chapterId);

  if (error) {
    throw new Error(`Không thể đổi trạng thái lưu trữ chương: ${error.message}`);
  }
}

export async function saveLesson(payload: {
  id?: string;
  chapter_id: string;
  title: string;
  slug: string;
  summary: string | null;
  order_index: number;
  is_archived?: boolean;
}): Promise<Lesson> {
  const cleanSlug = payload.slug.trim().toLowerCase();
  if (!LESSON_SLUG_REGEX.test(cleanSlug)) {
    throw new Error(
      'Slug bài học chỉ được chứa chữ thường không dấu (a-z), số (0-9) và dấu gạch ngang (-).'
    );
  }

  if (payload.id) {
    const { data, error } = await supabase
      .from('lessons')
      .update({
        chapter_id: payload.chapter_id,
        title: payload.title.trim(),
        slug: cleanSlug,
        summary: payload.summary?.trim() || null,
        order_index: payload.order_index,
        is_archived: payload.is_archived ?? false,
      })
      .eq('id', payload.id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Không thể cập nhật bài học: ${error.message}`);
    }
    return data;
  }

  const { data, error } = await supabase
    .from('lessons')
    .insert({
      chapter_id: payload.chapter_id,
      title: payload.title.trim(),
      slug: cleanSlug,
      summary: payload.summary?.trim() || null,
      order_index: payload.order_index,
      is_archived: false,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(`Không thể tạo bài học mới: ${error.message}`);
  }
  return data;
}

export async function setLessonArchived(
  lessonId: string,
  isArchived: boolean
): Promise<void> {
  const { error } = await supabase
    .from('lessons')
    .update({ is_archived: isArchived })
    .eq('id', lessonId);

  if (error) {
    throw new Error(`Không thể đổi trạng thái lưu trữ bài học: ${error.message}`);
  }
}

// =====================================================================
// TAB 3: QUẢN LÝ HỌC LIỆU & UPLOAD ẢNH BÌA
// =====================================================================
export interface LessonSelectOption {
  id: string;
  title: string;
  slug: string;
  is_archived: boolean;
  chapter: {
    id: string;
    title: string;
    grade: GradeLevel;
    is_archived: boolean;
    subject: Pick<Subject, 'id' | 'slug' | 'name' | 'order_index'>;
  };
}

export async function fetchLessonsForAdminSelect(): Promise<LessonSelectOption[]> {
  const { data, error } = await supabase
    .from('lessons')
    .select(
      `
      id,
      title,
      slug,
      is_archived,
      order_index,
      chapter:chapters!inner (
        id,
        title,
        grade,
        is_archived,
        order_index,
        subject:subjects!inner (
          id,
          slug,
          name,
          order_index
        )
      )
    `
    )
    .order('order_index', { ascending: true });

  if (error) {
    throw new Error(`Không thể tải danh sách bài học: ${error.message}`);
  }

  const rows = (data ?? []) as unknown as LessonSelectOption[];
  return rows.sort((a, b) => {
    const subjDiff = a.chapter.subject.order_index - b.chapter.subject.order_index;
    if (subjDiff !== 0) return subjDiff;
    const gradeDiff = a.chapter.grade - b.chapter.grade;
    if (gradeDiff !== 0) return gradeDiff;
    return a.title.localeCompare(b.title, 'vi');
  });
}

export interface AdminResourceRow extends Resource {
  lesson: {
    id: string;
    title: string;
    slug: string;
    chapter: {
      id: string;
      title: string;
      grade: GradeLevel;
      subject: Pick<Subject, 'id' | 'slug' | 'name'>;
    };
  };
}

export async function fetchAdminResources(): Promise<AdminResourceRow[]> {
  const { data, error } = await supabase
    .from('resources')
    .select(
      `
      *,
      lesson:lessons!inner (
        id,
        title,
        slug,
        chapter:chapters!inner (
          id,
          title,
          grade,
          subject:subjects!inner (
            id,
            slug,
            name
          )
        )
      )
    `
    )
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Không thể tải danh sách học liệu quản trị: ${error.message}`);
  }

  return (data ?? []) as unknown as AdminResourceRow[];
}

export async function uploadResourceThumbnail(file: File): Promise<string> {
  if (!ALLOWED_THUMBNAIL_TYPES.has(file.type)) {
    throw new Error('Chỉ hỗ trợ tải lên ảnh định dạng JPEG, PNG hoặc WebP.');
  }
  if (file.size > MAX_THUMBNAIL_BYTES) {
    throw new Error('Kích thước ảnh bìa tối đa là 2 MB.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
  const filePath = `thumbnails/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const { error: uploadError } = await supabase.storage
    .from('resource-thumbnails')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(`Tải ảnh bìa lên Storage thất bại: ${uploadError.message}`);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from('resource-thumbnails').getPublicUrl(filePath);

  const safeUrl = validateHttpsUrl(publicUrl);
  if (!safeUrl) {
    throw new Error('Đường dẫn ảnh bìa trả về không hợp lệ chuẩn HTTPS.');
  }

  return safeUrl;
}

export interface SaveResourceInput {
  id?: string;
  lesson_id: string;
  title: string;
  description: string | null;
  resource_type: ResourceType;
  embed_url: string;
  thumbnail_url: string | null;
  author_display_name: string;
  author_class: string | null;
  is_student_ai_product: boolean;
  tags: string[];
  estimated_minutes: number | null;
  status: ResourceStatus;
  order_index: number;
}

export async function saveAdminResource(
  input: SaveResourceInput
): Promise<Resource> {
  const safeEmbedUrl = validateHttpsUrl(input.embed_url);
  if (!safeEmbedUrl) {
    throw new Error(
      'Đường dẫn nhúng (embed_url) bắt buộc phải bắt đầu bằng https:// và không chứa khoảng trắng.'
    );
  }

  let safeThumbnailUrl: string | null = null;
  if (input.thumbnail_url && input.thumbnail_url.trim().length > 0) {
    safeThumbnailUrl = validateHttpsUrl(input.thumbnail_url);
    if (!safeThumbnailUrl) {
      throw new Error(
        'Đường dẫn ảnh bìa (thumbnail_url) phải bắt đầu bằng https:// hoặc để trống.'
      );
    }
  }

  const minutes = input.estimated_minutes;
  if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 180)) {
    throw new Error('Thời lượng dự kiến phải là số nguyên từ 1 đến 180 phút.');
  }

  const record = {
    lesson_id: input.lesson_id,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    resource_type: input.resource_type,
    embed_url: safeEmbedUrl,
    thumbnail_url: safeThumbnailUrl,
    author_display_name: input.author_display_name.trim() || 'Tổ chuyên môn',
    author_class: input.author_class?.trim() || null,
    is_student_ai_product: input.is_student_ai_product,
    tags: input.tags,
    estimated_minutes: minutes,
    status: input.status,
    order_index: input.order_index,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('resources')
      .update(record)
      .eq('id', input.id)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Không thể cập nhật học liệu: ${error.message}`);
    }
    return data;
  }

  const { data, error } = await supabase
    .from('resources')
    .insert(record)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Không thể tạo học liệu mới: ${error.message}`);
  }
  return data;
}

export async function updateAdminResourceStatus(
  resourceId: string,
  status: ResourceStatus
): Promise<void> {
  const { error } = await supabase
    .from('resources')
    .update({ status })
    .eq('id', resourceId);

  if (error) {
    throw new Error(`Không thể đổi trạng thái học liệu: ${error.message}`);
  }
}
