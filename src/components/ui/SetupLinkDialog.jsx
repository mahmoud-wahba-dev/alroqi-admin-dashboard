// Creates a one-time setup link for a staff account (system admins only).
// The person opens the link to connect an authenticator app and choose a
// password. It is also how someone gets back in after losing their phone or
// forgetting their password.
//
//   <SetupLinkDialog key={user?.id} user={user} onClose={() => setUser(null)} />
//
// Give it a `key` so each user starts with an empty dialog. It opens when
// `user` is set. The link is created only when the button is pressed.

import { useEffect, useRef, useState } from "react";
import { Check, Copy, KeyRound, TriangleAlert } from "lucide-react";
import toast from "react-hot-toast";
import { createSetupLink } from "../../services/usersService.js";
import { copyText } from "../../utils/clipboard.js";
import { formatDateTime } from "../../utils/format.js";

export default function SetupLinkDialog({ user, onClose }) {
  const dialogRef = useRef(null);
  const urlRef = useRef(null);
  const [link, setLink] = useState(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user) dialogRef.current?.showModal();
  }, [user]);

  async function create() {
    setCreating(true);
    setError("");
    try {
      setLink(await createSetupLink(user.id));
    } catch (err) {
      setError(err.detail ?? err.message);
    } finally {
      setCreating(false);
    }
  }

  async function copy() {
    if (await copyText(link.setup_url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      urlRef.current?.select();
      toast("حُدد الرابط، انسخه بالضغط على Ctrl+C");
    }
  }

  const name = user?.name || user?.phone;

  return (
    <dialog ref={dialogRef} className="modal" onClose={onClose} aria-labelledby="setup-link-title">
      <div className="modal-box">
        <h3 id="setup-link-title" className="mb-1 flex items-center gap-2 text-lg font-bold">
          <KeyRound size={20} aria-hidden="true" />
          رابط إعداد الحساب
        </h3>
        {user && (
          <p className="mb-4 text-sm text-base-content/70">
            {name} · <bdi dir="ltr">{user.phone}</bdi>
          </p>
        )}

        <p className="mb-3 text-sm">
          يفتح الموظف الرابط ليربط تطبيق المصادقة ويختار كلمة مرور جديدة. استخدمه أيضاً إذا فقد جواله أو نسي
          كلمة المرور.
        </p>

        <div className="alert alert-warning mb-4 items-start text-sm">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            يعمل الرابط مرة واحدة خلال 24 ساعة، ومن يملكه يستطيع الاستيلاء على الحساب. أرسله إلى صاحب الحساب
            فقط وبطريقة خاصة.
          </span>
        </div>

        {link ? (
          <div className="space-y-2">
            <label className="label text-sm" htmlFor="setup-link-url">
              الرابط
            </label>
            <div className="flex gap-2">
              <input
                ref={urlRef}
                id="setup-link-url"
                className="input input-bordered min-w-0 grow font-mono text-xs"
                value={link.setup_url}
                readOnly
                dir="ltr"
                onFocus={(e) => e.target.select()}
              />
              <button type="button" className="btn btn-primary shrink-0" onClick={copy}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? "تم النسخ" : "نسخ"}
              </button>
            </div>
            <p className="text-xs text-base-content/70">
              ينتهي في {formatDateTime(link.expires_at)}
            </p>
          </div>
        ) : (
          <>
            {error && (
              <p role="alert" className="mb-3 text-sm text-(--ink-danger)">
                {error}
              </p>
            )}
            <button type="button" className="btn btn-primary w-full" onClick={create} disabled={creating}>
              {creating ? <span className="loading loading-spinner loading-sm" /> : "إنشاء الرابط"}
            </button>
          </>
        )}

        <div className="modal-action">
          <button type="button" className="btn btn-ghost" onClick={() => dialogRef.current?.close()}>
            إغلاق
          </button>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button>close</button>
      </form>
    </dialog>
  );
}
