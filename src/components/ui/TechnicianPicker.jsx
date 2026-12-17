import { useEffect, useId, useState } from "react";
import { Search } from "lucide-react";
import TechnicianAvatar from "./TechnicianAvatar.jsx";
import { getAllTechnicians } from "../../services/techniciansService.js";
import { toastError } from "../../utils/toastError.js";
import { technicianName } from "../../utils/requestStatus.js";

/**
 * Radio list of active technicians. By default it shows the request's category
 * only; "show all" drops that filter (the API accepts any active technician).
 *
 * @param {string}   categoryId  the request's category, used as the default filter
 * @param {object}   current     the technician on the request now, or null
 * @param {string}   value       the chosen id, or "" for no technician
 * @param {Function} onChange    called with the chosen id, or ""
 * @param {boolean}  allowNone   adds a "no technician" choice
 * @param {boolean}  active      loads the list only while the dialog is open
 */
export default function TechnicianPicker({ categoryId, current, value, onChange, allowNone = false, active = true }) {
  const name = useId();
  const [showAll, setShowAll] = useState(!categoryId);
  const [query, setQuery] = useState("");
  // The list is loading until a result for the current filter arrives.
  const filter = showAll || !categoryId ? "" : categoryId;
  const [result, setResult] = useState({ filter: null, list: [] });
  const loading = result.filter !== filter;
  const technicians = result.list;

  // Reloads each time the dialog opens, so new technicians show up.
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    getAllTechnicians({ is_active: true, ...(filter ? { category: filter } : {}) })
      .then((list) => { if (!cancelled) setResult({ filter, list }); })
      .catch((err) => {
        if (cancelled) return;
        toastError(err);
        setResult({ filter, list: [] });
      });
    return () => { cancelled = true; };
  }, [active, filter]);

  const q = query.trim().toLowerCase();
  const matches = (t) =>
    !q || [t.name_ar, t.name_en, t.phone, t.national_id].some((v) => v?.toLowerCase().includes(q));
  // The current technician stays visible even if they are outside the filter.
  const list = [
    ...(current && !technicians.some((t) => t.id === current.id) ? [current] : []),
    ...technicians,
  ].filter(matches);

  return (
    <fieldset className="fieldset">
      <legend className="fieldset-legend">الفني</legend>
      <div className="flex flex-wrap items-center gap-3">
        <label className="input input-sm flex min-w-0 grow items-center gap-2">
          <Search size={14} className="text-base-content/60" aria-hidden="true" />
          <input type="search" className="grow" placeholder="بحث بالاسم أو الجوال" aria-label="بحث عن فني"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        {categoryId && (
          <label className="label cursor-pointer gap-2 text-sm">
            <input type="checkbox" className="toggle toggle-sm" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
            عرض كل الفنيين
          </label>
        )}
      </div>

      <div className="mt-2 max-h-64 overflow-y-auto rounded-box border border-base-300">
        {allowNone && (
          <label className="flex cursor-pointer items-center gap-3 border-b border-base-200 px-3 py-2.5 hover:bg-base-200">
            <input type="radio" className="radio radio-sm" name={name} checked={value === ""} onChange={() => onChange("")} />
            <span className="text-sm">بدون فني</span>
          </label>
        )}
        {loading ? (
          <div className="flex justify-center p-4"><span className="loading loading-spinner loading-sm" /></div>
        ) : list.length === 0 ? (
          <p className="p-4 text-center text-sm text-base-content/70">
            {showAll || !categoryId ? "لا يوجد فنيون نشطون." : "لا يوجد فنيون في هذه الفئة. جرّب «عرض كل الفنيين»."}
          </p>
        ) : (
          list.map((t) => (
            <label key={t.id} className="flex cursor-pointer items-center gap-3 border-b border-base-200 px-3 py-2.5 last:border-0 hover:bg-base-200">
              <input type="radio" className="radio radio-sm" name={name} checked={value === t.id} onChange={() => onChange(t.id)} />
              <TechnicianAvatar technician={t} size="2rem" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{technicianName(t)}</span>
                {t.phone && <span className="block text-xs text-base-content/70"><bdi dir="ltr">{t.phone}</bdi></span>}
              </span>
              {current?.id === t.id && <span className="tag">الحالي</span>}
            </label>
          ))
        )}
      </div>
    </fieldset>
  );
}
