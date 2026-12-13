import { supabase } from './supabase';
import type {
  GradeLevel,
  ProgressStatus,
  Resource,
  ResourceProgress,
  ResourceWithContext,
  Subject,
} from '../types/database';

/**
 * Đọc tiến trình hiện tại của 1 học liệu đối với tài khoản active.
 */
export async function fetchResourceProgress(
  userId: string,
  resourceId: string
): Promise<ResourceProgress | null> {
  const { data, error } = await supabase
    .from('resource_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('resource_id', resourceId)
    .maybeSingle();

  if (error) {
    throw new Error(`Không thể đọc tiến trình học liệu: ${error.message}`);
  }

  return data ?? null;
}

/**
 * Ghi nhận lượt mở học liệu cho tài khoản active:
 * - Chưa có bản ghi -> insert status = 'in_progress'
 * - Đã có bản ghi -> chỉ cập nhật last_accessed_at, TUYỆT ĐỐI giữ nguyên status ('completed' không bị hạ xuống 'in_progress')
 */
export async function recordResourceAccess(
  userId: string,
  resourceId: string
): Promise<ResourceProgress> {
  const existing = await fetchResourceProgress(userId, resourceId);

  if (!existing) {
    const { data, error } = await supabase
      .from('resource_progress')
      .insert({
        user_id: userId,
        resource_id: resourceId,
        status: 'in_progress',
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(`Không thể lưu tiến trình bắt đầu học: ${error.message}`);
    }
    return data;
  }

  const { data, error } = await supabase
    .from('resource_progress')
    .update({
      last_accessed_at: new Date().toISOString(),
    })
    .eq('id', existing.id)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Không thể cập nhật thời gian học gần nhất: ${error.message}`);
  }
  return data;
}

/**
 * Chuyển đổi trạng thái hoàn thành ('completed' <-> 'in_progress') bằng upsert.
 */
export async function setResourceProgressStatus(
  userId: string,
  resourceId: string,
  status: ProgressStatus
): Promise<ResourceProgress> {
  const { data, error } = await supabase
    .from('resource_progress')
    .upsert(
      {
        user_id: userId,
        resource_id: resourceId,
        status,
        last_accessed_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,resource_id' }
    )
    .select('*')
    .single();

  if (error) {
    throw new Error(`Không thể cập nhật trạng thái hoàn thành: ${error.message}`);
  }

  return data;
}

export interface ProgressEntryWithResource {
  progress: ResourceProgress;
  resource: ResourceWithContext;
}

export interface SubjectProgressSummary {
  subject: Subject;
  completedCount: number;
  inProgressCount: number;
  totalPublishedCount: number;
}

export interface MyLearningDashboardData {
  inProgressItems: ProgressEntryWithResource[];
  completedItems: ProgressEntryWithResource[];
  subjectSummaries: SubjectProgressSummary[];
}

interface RawProgressRow extends ResourceProgress {
  resource: Resource & {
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
  };
}

interface RawPublishedCountRow {
  id: string;
  lesson: {
    is_archived: boolean;
    chapter: {
      is_archived: boolean;
      subject_id: string;
    };
  };
}

/**
 * Tải toàn bộ dữ liệu thống kê và 2 danh sách cho trang "Học tập của tôi".
 */
export async function fetchMyLearningDashboard(
  userId: string
): Promise<MyLearningDashboardData> {
  const [subjectsRes, publishedRes, progressRes] = await Promise.all([
    supabase.from('subjects').select('*').order('order_index', { ascending: true }),
    supabase
      .from('resources')
      .select(
        `
        id,
        lesson:lessons!inner (
          is_archived,
          chapter:chapters!inner (
            is_archived,
            subject_id
          )
        )
      `
      )
      .eq('status', 'published')
      .eq('lesson.is_archived', false)
      .eq('lesson.chapter.is_archived', false),
    supabase
      .from('resource_progress')
      .select(
        `
        *,
        resource:resources!inner (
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
        )
      `
      )
      .eq('user_id', userId)
      .eq('resource.status', 'published')
      .eq('resource.lesson.is_archived', false)
      .eq('resource.lesson.chapter.is_archived', false)
      .order('last_accessed_at', { ascending: false }),
  ]);

  if (subjectsRes.error) {
    throw new Error(`Không thể tải danh mục môn học: ${subjectsRes.error.message}`);
  }
  if (publishedRes.error) {
    throw new Error(
      `Không thể thống kê tổng học liệu các môn: ${publishedRes.error.message}`
    );
  }
  if (progressRes.error) {
    throw new Error(`Không thể tải tiến trình học tập: ${progressRes.error.message}`);
  }

  const subjects = subjectsRes.data ?? [];
  const publishedRows = (publishedRes.data ?? []) as unknown as RawPublishedCountRow[];
  const rawProgress = (progressRes.data ?? []) as unknown as RawProgressRow[];

  const entries: ProgressEntryWithResource[] = rawProgress.map((row) => {
    const { resource, ...progressOnly } = row;
    return {
      progress: progressOnly,
      resource: {
        ...resource,
        lesson: {
          id: resource.lesson.id,
          slug: resource.lesson.slug,
          title: resource.lesson.title,
          chapter_id: resource.lesson.chapter_id,
          chapter: {
            id: resource.lesson.chapter.id,
            title: resource.lesson.chapter.title,
            grade: resource.lesson.chapter.grade,
            subject_id: resource.lesson.chapter.subject_id,
            subject: resource.lesson.chapter.subject,
          },
        },
      },
    };
  });

  const inProgressItems = entries.filter(
    (item) => item.progress.status === 'in_progress'
  );
  const completedItems = entries
    .filter((item) => item.progress.status === 'completed')
    .sort((a, b) => {
      const timeA = a.progress.completed_at ?? a.progress.last_accessed_at;
      const timeB = b.progress.completed_at ?? b.progress.last_accessed_at;
      return timeB.localeCompare(timeA);
    });

  const totalBySubject = new Map<string, number>();
  for (const row of publishedRows) {
    const subjectId = row.lesson.chapter.subject_id;
    totalBySubject.set(subjectId, (totalBySubject.get(subjectId) ?? 0) + 1);
  }

  const completedBySubject = new Map<string, number>();
  const inProgressBySubject = new Map<string, number>();
  for (const item of entries) {
    const subjectId = item.resource.lesson.chapter.subject_id;
    if (item.progress.status === 'completed') {
      completedBySubject.set(subjectId, (completedBySubject.get(subjectId) ?? 0) + 1);
    } else {
      inProgressBySubject.set(subjectId, (inProgressBySubject.get(subjectId) ?? 0) + 1);
    }
  }

  const subjectSummaries: SubjectProgressSummary[] = subjects.map((subject) => ({
    subject,
    completedCount: completedBySubject.get(subject.id) ?? 0,
    inProgressCount: inProgressBySubject.get(subject.id) ?? 0,
    totalPublishedCount: totalBySubject.get(subject.id) ?? 0,
  }));

  return {
    inProgressItems,
    completedItems,
    subjectSummaries,
  };
}
