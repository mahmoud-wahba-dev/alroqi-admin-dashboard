import { SquarePen, Trash2 } from "lucide-react";

// Edit / delete buttons at the end of a table row.
// `name` tells screen readers which record each button acts on.
export default function RowActions({ name, onEdit, onDelete, disabled }) {
  return (
    <div className="flex justify-end gap-1">
      {onEdit && (
        <button type="button" className="row-action" data-kind="edit" title="تعديل" aria-label={`تعديل ${name}`} disabled={disabled} onClick={onEdit}>
          <SquarePen size={16} strokeWidth={1.9} />
        </button>
      )}
      {onDelete && (
        <button type="button" className="row-action" data-kind="delete" title="حذف" aria-label={`حذف ${name}`} onClick={onDelete}>
          <Trash2 size={16} strokeWidth={1.9} />
        </button>
      )}
    </div>
  );
}
