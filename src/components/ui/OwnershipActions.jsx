import { useRef, useState } from "react";
import { Check, X } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../../utils/toastError.js";
import { verifyOwnership, rejectOwnership } from "../../services/propertiesService.js";

// Verify / reject ownership for a pending unit link.
// `name` is used in aria-labels; `onDone` reloads the parent list after success.
export default function OwnershipActions({ unitId, name, disabled, onDone }) {
  const [busy, setBusy] = useState(false);
  const rejectModalRef = useRef(null);

  async function run(action, successMessage) {
    if (!unitId || busy) return;
    setBusy(true);
    try {
      await action(unitId);
      toast.success(successMessage);
      onDone?.();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(false);
    }
  }

  async function confirmReject() {
    rejectModalRef.current?.close();
    await run(rejectOwnership, "تم رفض الملكية");
  }

  return (
    <>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="row-action"
          data-kind="verify"
          title="تحقق"
          aria-label={`تحقق من ملكية ${name}`}
          disabled={disabled || busy || !unitId}
          onClick={() => run(verifyOwnership, "تم التحقق من الملكية")}
        >
          <Check size={16} strokeWidth={1.9} />
        </button>
        <button
          type="button"
          className="row-action"
          data-kind="reject"
          title="رفض"
          aria-label={`رفض ملكية ${name}`}
          disabled={disabled || busy || !unitId}
          onClick={() => rejectModalRef.current?.showModal()}
        >
          <X size={16} strokeWidth={1.9} />
        </button>
      </div>

      <dialog ref={rejectModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg">رفض الملكية</h3>
          <p className="py-3">
            هل أنت متأكد من رفض ملكية <strong>{name}</strong>؟ سيتم فك ارتباط المالك بالوحدة.
          </p>
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost" disabled={busy}>إلغاء</button></form>
            <button type="button" className="btn btn-error" onClick={confirmReject} disabled={busy}>
              {busy ? <span className="loading loading-spinner loading-sm" /> : "رفض"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>
    </>
  );
}
