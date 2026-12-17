import { formatDateTime } from "../../utils/format.js";
import { technicianName } from "../../utils/requestStatus.js";

const staffName = (s) => s?.name || s?.phone || "موظف";

/** Who set or removed the technician, newest first. */
export default function AssignmentHistory({ assignments = [] }) {
  if (!assignments.length) return null;

  return (
    <section className="panel" aria-labelledby="assignment-history-title">
      <h2 id="assignment-history-title" className="panel-title">سجل تعيين الفنيين</h2>
      <ol className="divide-y divide-base-200">
        {assignments.map((a) => (
          <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-5 py-3 text-sm">
            <span>
              <bdi className="font-semibold">{staffName(a.assigned_by)}</bdi>{" "}
              {a.technician ? (
                <>عيّن <bdi className="font-semibold">{technicianName(a.technician)}</bdi></>
              ) : (
                "أزال الفني"
              )}
            </span>
            <time className="text-xs text-base-content/70" dateTime={a.created_at}>{formatDateTime(a.created_at)}</time>
          </li>
        ))}
      </ol>
    </section>
  );
}
