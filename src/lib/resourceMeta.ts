import type { GradeLevel, ResourceType, SubjectSlug } from '../types/database';

export interface ResourceTypeMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
  description: string;
}

export const RESOURCE_TYPE_META: Record<ResourceType, ResourceTypeMeta> = {
  html5_game: {
    label: 'Trò chơi HTML5',
    shortLabel: 'Game HTML5',
    badgeClass: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
    description: 'Trò chơi tương tác trực tiếp trên trình duyệt',
  },
  simulation: {
    label: 'Mô phỏng tương tác',
    shortLabel: 'Mô phỏng',
    badgeClass: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
    description: 'Mô phỏng thí nghiệm, thuật toán hoặc hiện tượng trực quan',
  },
  learning_app: {
    label: 'Ứng dụng học tập',
    shortLabel: 'Ứng dụng AI / Web',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    description: 'Công cụ học tập tương tác hoặc ứng dụng do giáo viên/học sinh tạo',
  },
  video: {
    label: 'Video bài giảng',
    shortLabel: 'Video',
    badgeClass: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
    description: 'Bài giảng ngắn, phim minh họa hoặc hướng dẫn thực hành',
  },
  document: {
    label: 'Tài liệu & Phiếu học tập',
    shortLabel: 'Tài liệu',
    badgeClass: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
    description: 'Tài liệu PDF, slide bài giảng hoặc phiếu học tập đọc trực tuyến',
  },
  assessment: {
    label: 'Trắc nghiệm & Đánh giá',
    shortLabel: 'Bài tập / Quiz',
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
    description: 'Biểu mẫu trắc nghiệm tự kiểm tra kiến thức bài học',
  },
};

export const RESOURCE_TYPES_ORDER: ResourceType[] = [
  'html5_game',
  'simulation',
  'learning_app',
  'video',
  'document',
  'assessment',
];

export const GRADE_OPTIONS: Array<{ value: GradeLevel; label: string }> = [
  { value: 11, label: 'Khối 11 (Trọng tâm)' },
  { value: 10, label: 'Khối 10' },
  { value: 12, label: 'Khối 12' },
];

export interface SubjectStyleMeta {
  bgSoft: string;
  borderSoft: string;
  textAccent: string;
  pillBg: string;
}

export const SUBJECT_STYLE_MAP: Record<SubjectSlug, SubjectStyleMeta> = {
  'vat-li': {
    bgSoft: 'bg-blue-50/80',
    borderSoft: 'border-blue-200/80',
    textAccent: 'text-blue-700',
    pillBg: 'bg-blue-600',
  },
  'lich-su': {
    bgSoft: 'bg-amber-50/80',
    borderSoft: 'border-amber-200/80',
    textAccent: 'text-amber-700',
    pillBg: 'bg-amber-600',
  },
  'tieng-anh': {
    bgSoft: 'bg-rose-50/80',
    borderSoft: 'border-rose-200/80',
    textAccent: 'text-rose-700',
    pillBg: 'bg-rose-600',
  },
  'tin-hoc': {
    bgSoft: 'bg-emerald-50/80',
    borderSoft: 'border-emerald-200/80',
    textAccent: 'text-emerald-700',
    pillBg: 'bg-emerald-600',
  },
};
