export type UserRole = 'student' | 'admin';
export type AccountStatus = 'pending' | 'active' | 'suspended';
export type SubjectSlug = 'vat-li' | 'lich-su' | 'tieng-anh' | 'tin-hoc';
export type GradeLevel = 10 | 11 | 12;
export type ResourceType =
  | 'html5_game'
  | 'simulation'
  | 'learning_app'
  | 'video'
  | 'document'
  | 'assessment';
export type ResourceStatus = 'draft' | 'published' | 'archived';
export type ProgressStatus = 'in_progress' | 'completed';

export type Profile = {
  id: string;
  email: string | null;
  full_name: string;
  school_name: string | null;
  class_name: string | null;
  role: UserRole;
  account_status: AccountStatus;
  profile_completed: boolean;
  avatar_url: string | null;
  approved_at: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
};

export type Subject = {
  id: string;
  slug: SubjectSlug;
  name: string;
  description: string | null;
  theme_color: string;
  icon: string;
  order_index: number;
  created_at: string;
};

export type Chapter = {
  id: string;
  subject_id: string;
  grade: GradeLevel;
  title: string;
  order_index: number;
  is_archived: boolean;
  created_at: string;
};

export type Lesson = {
  id: string;
  chapter_id: string;
  slug: string;
  title: string;
  summary: string | null;
  order_index: number;
  is_archived: boolean;
  created_at: string;
};

export type Resource = {
  id: string;
  lesson_id: string;
  created_by: string | null;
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
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ResourceProgress = {
  id: string;
  user_id: string;
  resource_id: string;
  status: ProgressStatus;
  last_accessed_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string;
          school_name?: string | null;
          class_name?: string | null;
          role?: UserRole;
          account_status?: AccountStatus;
          profile_completed?: boolean;
          avatar_url?: string | null;
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string | null;
          full_name?: string;
          school_name?: string | null;
          class_name?: string | null;
          role?: UserRole;
          account_status?: AccountStatus;
          profile_completed?: boolean;
          avatar_url?: string | null;
          approved_at?: string | null;
          approved_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      subjects: {
        Row: Subject;
        Insert: {
          id?: string;
          slug: SubjectSlug;
          name: string;
          description?: string | null;
          theme_color?: string;
          icon?: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          slug?: SubjectSlug;
          name?: string;
          description?: string | null;
          theme_color?: string;
          icon?: string;
          order_index?: number;
        };
        Relationships: [];
      };
      chapters: {
        Row: Chapter;
        Insert: {
          id?: string;
          subject_id: string;
          grade: GradeLevel;
          title: string;
          order_index?: number;
          is_archived?: boolean;
          created_at?: string;
        };
        Update: {
          subject_id?: string;
          grade?: GradeLevel;
          title?: string;
          order_index?: number;
          is_archived?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'chapters_subject_id_fkey';
            columns: ['subject_id'];
            referencedRelation: 'subjects';
            referencedColumns: ['id'];
          }
        ];
      };
      lessons: {
        Row: Lesson;
        Insert: {
          id?: string;
          chapter_id: string;
          slug: string;
          title: string;
          summary?: string | null;
          order_index?: number;
          is_archived?: boolean;
          created_at?: string;
        };
        Update: {
          chapter_id?: string;
          slug?: string;
          title?: string;
          summary?: string | null;
          order_index?: number;
          is_archived?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'lessons_chapter_id_fkey';
            columns: ['chapter_id'];
            referencedRelation: 'chapters';
            referencedColumns: ['id'];
          }
        ];
      };
      resources: {
        Row: Resource;
        Insert: {
          id?: string;
          lesson_id: string;
          created_by?: string | null;
          title: string;
          description?: string | null;
          resource_type: ResourceType;
          embed_url: string;
          thumbnail_url?: string | null;
          author_display_name?: string;
          author_class?: string | null;
          is_student_ai_product?: boolean;
          tags?: string[];
          estimated_minutes?: number | null;
          status?: ResourceStatus;
          order_index?: number;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          lesson_id?: string;
          created_by?: string | null;
          title?: string;
          description?: string | null;
          resource_type?: ResourceType;
          embed_url?: string;
          thumbnail_url?: string | null;
          author_display_name?: string;
          author_class?: string | null;
          is_student_ai_product?: boolean;
          tags?: string[];
          estimated_minutes?: number | null;
          status?: ResourceStatus;
          order_index?: number;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'resources_lesson_id_fkey';
            columns: ['lesson_id'];
            referencedRelation: 'lessons';
            referencedColumns: ['id'];
          }
        ];
      };
      resource_progress: {
        Row: ResourceProgress;
        Insert: {
          id?: string;
          user_id: string;
          resource_id: string;
          status?: ProgressStatus;
          last_accessed_at?: string;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: ProgressStatus;
          last_accessed_at?: string;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'resource_progress_resource_id_fkey';
            columns: ['resource_id'];
            referencedRelation: 'resources';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
};

/** Bản ghi học liệu kèm ngữ cảnh bài học, chương và môn học cho giao diện công khai */
export interface ResourceWithContext extends Resource {
  lesson: Pick<Lesson, 'id' | 'slug' | 'title' | 'chapter_id'> & {
    chapter: Pick<Chapter, 'id' | 'title' | 'grade' | 'subject_id'> & {
      subject: Pick<Subject, 'id' | 'slug' | 'name' | 'theme_color' | 'icon'>;
    };
  };
}

/** Bản ghi chương kèm danh sách bài học đã xuất bản */
export interface ChapterWithLessons extends Chapter {
  lessons: Array<
    Lesson & {
      resources?: Array<Pick<Resource, 'id' | 'resource_type' | 'is_student_ai_product' | 'status'>>;
    }
  >;
}
