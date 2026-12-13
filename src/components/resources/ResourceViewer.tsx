import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Maximize2,
  Minimize2,
  ShieldCheck,
} from 'lucide-react';
import { resolveSafeEmbed } from '../../lib/embedUtils';
import { RESOURCE_TYPE_META } from '../../lib/resourceMeta';
import type { ResourceType } from '../../types/database';

interface ResourceViewerProps {
  title: string;
  resourceType: ResourceType;
  embedUrl: string;
}

export function ResourceViewer({ title, resourceType, embedUrl }: ResourceViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState<string | null>(null);

  const safeResult = resolveSafeEmbed(embedUrl, resourceType);
  const typeMeta = RESOURCE_TYPE_META[resourceType];

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    setFullscreenNotice(null);
    const el = containerRef.current;
    if (!el) return;

    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else {
          setFullscreenNotice(
            'Trình duyệt hiện tại chưa hỗ trợ chế độ toàn màn hình tự động. Bạn có thể mở liên kết ở tab mới.'
          );
        }
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setFullscreenNotice(
        'Không thể chuyển sang chế độ toàn màn hình. Vui lòng thử lại hoặc dùng nút mở ở tab mới.'
      );
    }
  };

  if (!safeResult.isValid || !safeResult.embedUrl) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-14 text-center"
        role="alert"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-700">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-lg font-bold text-rose-950">
          Không thể hiển thị học liệu vì lý do an toàn
        </h2>
        <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-rose-800">
          {safeResult.error ??
            'Đường dẫn nhúng không đáp ứng chuẩn HTTPS bắt buộc của hệ thống.'}
        </p>
      </div>
    );
  }

  const showNewTabFallback =
    resourceType === 'document' ||
    resourceType === 'assessment' ||
    safeResult.isSandboxedInteractive;

  const newTabLabel =
    resourceType === 'document'
      ? 'Mở tài liệu ở tab mới'
      : resourceType === 'assessment'
      ? 'Mở biểu mẫu ở tab mới'
      : 'Mở ở tab mới';

  // Khung cao hơn cho tài liệu/biểu mẫu/trò chơi để dễ đọc trên máy chiếu & laptop
  const frameHeightClass = isFullscreen
    ? 'h-[calc(100vh-64px)]'
    : resourceType === 'video'
    ? 'aspect-video min-h-[240px]'
    : 'h-[62vh] min-h-[420px] sm:h-[68vh] lg:h-[74vh]';

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden border border-slate-300 bg-slate-950 shadow-md ${
        isFullscreen ? 'flex h-screen w-screen flex-col rounded-none' : 'rounded-2xl'
      }`}
    >
      {/* Thanh điều khiển độ tương phản cao cho máy chiếu & điện thoại */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2.5 text-white sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="truncate text-xs font-semibold text-slate-200 sm:text-sm">
            {typeMeta.label}
            {safeResult.isSandboxedInteractive ? ' • Sandbox cô lập an toàn' : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showNewTabFallback && safeResult.externalUrl && (
            <a
              href={safeResult.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:bg-slate-700 sm:text-sm"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>{newTabLabel}</span>
            </a>
          )}

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-500 sm:text-sm"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
                <span>Thu nhỏ</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                <span>Phóng to toàn màn hình</span>
              </>
            )}
          </button>
        </div>
      </div>

      {fullscreenNotice && (
        <div className="bg-amber-950 px-4 py-2 text-xs text-amber-200">
          {fullscreenNotice}
        </div>
      )}

      {/* Khung nhúng iframe */}
      <div className={`relative w-full bg-white ${frameHeightClass}`}>
        {safeResult.isSandboxedInteractive ? (
          <iframe
            src={safeResult.embedUrl}
            title={title}
            sandbox="allow-scripts allow-forms allow-popups"
            referrerPolicy="no-referrer"
            allow="fullscreen"
            loading="lazy"
            className="h-full w-full border-0"
          />
        ) : resourceType === 'video' ? (
          <iframe
            src={safeResult.embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
            className="h-full w-full border-0 bg-black"
          />
        ) : (
          <iframe
            src={safeResult.embedUrl}
            title={title}
            allow="fullscreen"
            allowFullScreen
            referrerPolicy="no-referrer"
            loading="lazy"
            className="h-full w-full border-0"
          />
        )}
      </div>
    </div>
  );
}
