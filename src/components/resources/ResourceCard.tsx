import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles, User } from 'lucide-react';
import { validateHttpsUrl } from '../../lib/embedUtils';
import { RESOURCE_TYPE_META } from '../../lib/resourceMeta';
import type { Resource, ResourceWithContext } from '../../types/database';

interface ResourceCardProps {
  resource: Resource | ResourceWithContext;
  showContext?: boolean;
}

function hasContext(
  resource: Resource | ResourceWithContext
): resource is ResourceWithContext {
  return 'lesson' in resource && Boolean(resource.lesson);
}

export function ResourceCard({ resource, showContext = true }: ResourceCardProps) {
  const typeMeta = RESOURCE_TYPE_META[resource.resource_type];
  const safeThumbnail = validateHttpsUrl(resource.thumbnail_url);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      {/* Thumbnail hoặc nền minh họa theo loại học liệu */}
      <Link
        to={`/hoc-lieu/${resource.id}`}
        className="relative block aspect-video w-full overflow-hidden bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        {safeThumbnail ? (
          <img
            src={safeThumbnail}
            alt={resource.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-103"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-700 to-blue-900 p-4 text-center text-white">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              {typeMeta.shortLabel}
            </span>
            <p className="mt-2 line-clamp-2 text-sm font-semibold text-white/90">
              {resource.title}
            </p>
          </div>
        )}

        {resource.is_student_ai_product && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Sản phẩm AI của học sinh
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${typeMeta.badgeClass}`}
          >
            {typeMeta.shortLabel}
          </span>

          {showContext && hasContext(resource) && (
            <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
              {resource.lesson.chapter.subject.name} • Lớp {resource.lesson.chapter.grade}
            </span>
          )}
        </div>

        <h3 className="mt-3 text-base font-bold leading-snug text-slate-900 sm:text-lg">
          <Link
            to={`/hoc-lieu/${resource.id}`}
            className="line-clamp-2 transition hover:text-blue-700"
          >
            {resource.title}
          </Link>
        </h3>

        {resource.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
            {resource.description}
          </p>
        )}

        {resource.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {resource.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {resource.author_display_name}
              {resource.author_class ? ` (${resource.author_class})` : ''}
            </span>

            {resource.estimated_minutes && (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {resource.estimated_minutes} phút
              </span>
            )}
          </div>

          <Link
            to={`/hoc-lieu/${resource.id}`}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Mở học liệu
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
