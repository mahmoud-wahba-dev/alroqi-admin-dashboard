import { ChevronRight, ChevronLeft } from "lucide-react";

export const PAGE_SIZE = 20;

// Footer for paginated lists: how many records there are, and page buttons
// when there is more than one page.
export default function Pagination({ page, totalPages = 1, count, pageSize = PAGE_SIZE, onChange }) {
  if (!count && totalPages <= 1) return null;

  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, count ?? page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 px-5 py-2.5 text-sm tabular-nums text-base-content/70">
      <span>
        {count != null &&
          (totalPages > 1 ? (
            <>
              عرض <bdi>{first}–{last}</bdi> من {count}
            </>
          ) : (
            `الإجمالي: ${count}`
          ))}
      </span>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="row-action"
            aria-label="الصفحة السابقة"
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
          >
            <ChevronRight size={16} />
          </button>
          <span className="px-2">
            صفحة {page} من {totalPages}
          </span>
          <button
            type="button"
            className="row-action"
            aria-label="الصفحة التالية"
            disabled={page >= totalPages}
            onClick={() => onChange(page + 1)}
          >
            <ChevronLeft size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
