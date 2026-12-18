// Toggle newest / oldest on list tables. Server may ignore ordering=; pages also sort client-side.
export default function SortByUpdated({ value = "desc", onChange }) {
  return (
    <div role="group" aria-label="ترتيب حسب آخر تحديث" className="seg-tabs" data-size="sm">
      <button
        type="button"
        className="seg-tab"
        aria-pressed={value === "desc"}
        onClick={() => onChange("desc")}
      >
        الأحدث
      </button>
      <button
        type="button"
        className="seg-tab"
        aria-pressed={value === "asc"}
        onClick={() => onChange("asc")}
      >
        الأقدم
      </button>
    </div>
  );
}
