// Toggle newest / oldest on list tables. Server may ignore ordering=; pages also sort client-side.
export default function SortByUpdated({ value = "desc", onChange }) {
  return (
    <div role="group" aria-label="ترتيب حسب آخر تحديث" className="join">
      <button
        type="button"
        className={`btn btn-sm join-item ${value === "desc" ? "btn-secondary" : "btn-ghost border-base-300"}`}
        aria-pressed={value === "desc"}
        onClick={() => onChange("desc")}
      >
        الأحدث
      </button>
      <button
        type="button"
        className={`btn btn-sm join-item ${value === "asc" ? "btn-secondary" : "btn-ghost border-base-300"}`}
        aria-pressed={value === "asc"}
        onClick={() => onChange("asc")}
      >
        الأقدم
      </button>
    </div>
  );
}
