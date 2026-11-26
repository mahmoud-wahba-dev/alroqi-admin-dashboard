import toast from "react-hot-toast";

// The message is also the toast id, so several requests failing for the same
// reason show a single toast.
export function toastError(err) {
  toast.error(err.message, { id: err.message });
}
