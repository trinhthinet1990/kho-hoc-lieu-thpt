import type { ResourceType } from '../types/database';

export interface SafeEmbedResult {
  isValid: boolean;
  embedUrl: string | null;
  externalUrl: string | null;
  error?: string;
  isSandboxedInteractive: boolean;
}

const SANDBOXED_INTERACTIVE_TYPES: ReadonlySet<ResourceType> = new Set([
  'html5_game',
  'simulation',
  'learning_app',
]);

/**
 * Kiểm tra nghiêm ngặt URL bắt buộc dùng HTTPS (chặn javascript:, data:, http://, khoảng trắng).
 */
export function validateHttpsUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('https://') || /\s/.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Trích xuất YouTube Video ID từ các dạng link phổ biến:
 * youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID, youtube.com/live/ID, youtube.com/embed/ID
 */
function extractYouTubeVideoId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{6,}$/.test(id) ? id : null;
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    const vParam = url.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{6,}$/.test(vParam)) {
      return vParam;
    }

    const parts = url.pathname.split('/').filter(Boolean);
    const prefix = parts[0];
    const candidate = parts[1];
    if (
      prefix &&
      candidate &&
      ['embed', 'shorts', 'live'].includes(prefix) &&
      /^[a-zA-Z0-9_-]{6,}$/.test(candidate)
    ) {
      return candidate;
    }
  }

  return null;
}

/**
 * Chuẩn hóa link Google Drive sang /preview để nhúng mượt mà.
 */
function normalizeDriveUrl(url: URL): string {
  const host = url.hostname.toLowerCase();
  if (host !== 'drive.google.com') {
    return url.toString();
  }

  const fileMatch = url.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  }

  const openId = url.searchParams.get('id');
  if (url.pathname === '/open' && openId && /^[a-zA-Z0-9_-]+$/.test(openId)) {
    return `https://drive.google.com/file/d/${openId}/preview`;
  }

  return url.toString();
}

/**
 * Chuẩn hóa link Google Forms để luôn có embedded=true khi nhúng.
 */
function normalizeAssessmentUrl(url: URL): string {
  const host = url.hostname.toLowerCase();
  if (host === 'docs.google.com' && url.pathname.includes('/forms/')) {
    const nextUrl = new URL(url.toString());
    if (!nextUrl.searchParams.has('embedded')) {
      nextUrl.searchParams.set('embedded', 'true');
    }
    return nextUrl.toString();
  }
  return url.toString();
}

/**
 * Bộ chuyển đổi link nhúng thông minh và kiểm tra an toàn HTTPS.
 */
export function resolveSafeEmbed(
  rawUrl: string,
  resourceType: ResourceType
): SafeEmbedResult {
  const isSandboxedInteractive = SANDBOXED_INTERACTIVE_TYPES.has(resourceType);
  const safeOriginal = validateHttpsUrl(rawUrl);

  if (!safeOriginal) {
    return {
      isValid: false,
      embedUrl: null,
      externalUrl: null,
      error:
        'Liên kết học liệu không hợp lệ hoặc chưa sử dụng giao thức HTTPS an toàn (bắt buộc bắt đầu bằng https://).',
      isSandboxedInteractive,
    };
  }

  const parsed = new URL(safeOriginal);

  if (resourceType === 'video') {
    const videoId = extractYouTubeVideoId(parsed);
    if (videoId) {
      return {
        isValid: true,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        externalUrl: safeOriginal,
        isSandboxedInteractive: false,
      };
    }
    return {
      isValid: true,
      embedUrl: safeOriginal,
      externalUrl: safeOriginal,
      isSandboxedInteractive: false,
    };
  }

  if (resourceType === 'document') {
    return {
      isValid: true,
      embedUrl: normalizeDriveUrl(parsed),
      externalUrl: safeOriginal,
      isSandboxedInteractive: false,
    };
  }

  if (resourceType === 'assessment') {
    return {
      isValid: true,
      embedUrl: normalizeAssessmentUrl(parsed),
      externalUrl: safeOriginal,
      isSandboxedInteractive: false,
    };
  }

  // html5_game, simulation, learning_app: nhúng trực tiếp trong iframe sandbox (không allow-same-origin)
  return {
    isValid: true,
    embedUrl: safeOriginal,
    externalUrl: safeOriginal,
    isSandboxedInteractive: true,
  };
}
