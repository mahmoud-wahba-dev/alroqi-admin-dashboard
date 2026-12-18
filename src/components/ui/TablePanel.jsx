import { Inbox } from "lucide-react";

// Frame shared by every data table: loading rows, empty state and footer.
// Children is a <table className="data-table">.
export default function TablePanel({ loading, empty, emptyTitle, emptyHint, emptyIcon: EmptyIcon = Inbox, footer, children }) {
  // `relative` keeps screen-reader-only labels inside the scroll area; without
  // it they widen the whole page on small screens.
  let body = <div className="relative overflow-x-auto">{children}</div>;

  if (loading) {
    body = (
      <div role="status" aria-label="جارٍ التحميل">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex h-14 items-center gap-8 border-b border-base-200 px-5 last:border-0">
            <div className="skeleton h-3 w-1/4" />
            <div className="skeleton h-3 w-1/6" />
            <div className="skeleton h-3 w-1/6" />
            <div className="skeleton ms-auto h-3 w-12" />
          </div>
        ))}
      </div>
    );
  } else if (empty) {
    body = (
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-base-200 text-base-content/55" aria-hidden="true">
          <EmptyIcon size={22} />
        </span>
        <p className="font-semibold">{emptyTitle}</p>
        {emptyHint && <p className="mt-1 max-w-sm text-sm text-base-content/70">{emptyHint}</p>}
      </div>
    );
  }

  return (
    <div className="table-panel">
      {body}
      {footer}
    </div>
  );
}
