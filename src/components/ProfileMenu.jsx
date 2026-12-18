import { useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Check, ChevronDown, ChevronUp, LogOut, Pencil, Settings, UserRound, X } from "lucide-react";
import { useCurrentUser } from "../utils/useCurrentUser.js";
import { signOut } from "../services/authService.js";
import { updateCurrentUser } from "../services/usersService.js";
import { setCurrentUser } from "../utils/currentUserCache.js";
import { getSessionUser, updateSessionUser } from "../utils/storage.js";
import { toastError } from "../utils/toastError.js";
import Status from "./ui/Status.jsx";

const PANEL_WIDTH = 272;
const GAP = 8;

function roleLabel(user) {
  if (user.is_superuser) return "مدير النظام";
  return user.is_staff ? "موظف" : "عميل";
}

function Initial({ user }) {
  const letter = user?.name?.trim().charAt(0).toUpperCase();
  return (
    <span className="avatar-initial" aria-hidden="true">
      {letter || <UserRound size={18} />}
    </span>
  );
}

/**
 * The account's name with an inline editor. Any signed-in staff member can
 * rename their own account; the phone number can't change.
 */
function NameEditor({ user }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const inputId = useId();

  function start() {
    setDraft(user.name || "");
    setEditing(true);
  }

  async function save(e) {
    e.preventDefault();
    const name = draft.trim();
    if (!name || name === user.name) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      const saved = await updateCurrentUser({ name });
      setCurrentUser({ ...user, ...saved, name: saved?.name ?? name });
      updateSessionUser({ name: saved?.name ?? name });
      toast.success("تم تحديث الاسم");
      setEditing(false);
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <form onSubmit={save} className="flex items-center gap-1">
        <label htmlFor={inputId} className="sr-only">الاسم</label>
        <input
          id={inputId}
          className="input input-sm min-w-0 flex-1"
          value={draft}
          maxLength={150}
          required
          autoFocus
          dir="auto"
          placeholder="اكتب اسمك"
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="btn btn-sm btn-square btn-primary" disabled={saving || !draft.trim()} aria-label="حفظ الاسم">
          {saving ? <span className="loading loading-spinner loading-xs" /> : <Check size={15} aria-hidden="true" />}
        </button>
        <button type="button" className="btn btn-sm btn-square btn-ghost" onClick={() => setEditing(false)} disabled={saving} aria-label="إلغاء">
          <X size={15} aria-hidden="true" />
        </button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <p className={`truncate font-semibold ${user.name ? "" : "text-base-content/60"}`}>{user.name || "بدون اسم"}</p>
      <button
        type="button"
        className="btn btn-ghost btn-xs btn-square shrink-0"
        onClick={start}
        aria-label={user.name ? "تعديل الاسم" : "إضافة اسم"}
        title={user.name ? "تعديل الاسم" : "إضافة اسم"}
      >
        <Pencil size={13} aria-hidden="true" />
      </button>
    </div>
  );
}

// Placeholder shapes while the account loads. Hidden from screen readers: the
// button and the panel announce the loading state in words instead.
function Bar({ className }) {
  return <span className={`skeleton block rounded-full ${className}`} aria-hidden="true" />;
}

function AvatarSkeleton() {
  return <span className="skeleton size-9 shrink-0 rounded-full" aria-hidden="true" />;
}

function PanelSkeleton() {
  return (
    <>
      <div className="flex items-center gap-3 border-b border-base-300 p-4">
        <AvatarSkeleton />
        <div className="flex-1 space-y-2">
          <Bar className="h-3.5 w-28" />
          <Bar className="h-3 w-24" />
        </div>
      </div>
      <div className="space-y-3.5 px-4 py-4">
        {["w-20", "w-14", "w-16"].map((width) => (
          <div key={width} className="flex items-center justify-between gap-3">
            <Bar className="h-3 w-12" />
            <Bar className={`h-3 ${width}`} />
          </div>
        ))}
      </div>
      <p className="sr-only" role="status">جارٍ تحميل الحساب</p>
    </>
  );
}

function Detail({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="text-base-content/70">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

/**
 * Account button with a details panel.
 * The panel is a native popover: it sits above everything and closes with
 * Escape or a click outside.
 *
 * @param {{ placement: "navbar" | "sidebar" }} props
 */
export default function ProfileMenu({ placement }) {
  const { user, failed } = useCurrentUser();
  const navigate = useNavigate();
  const panelId = useId();
  const buttonRef = useRef(null);
  const inSidebar = placement === "sidebar";
  // Counts openings, so a half-finished name edit starts over next time.
  const [openCount, setOpenCount] = useState(0);

  const loading = !user && !failed;
  // While the profile loads, the name from the login response is shown if
  // there is one; everything else is a skeleton.
  const sessionName = loading ? getSessionUser()?.name?.trim() || "" : "";
  const name = user ? user.name || user.phone : failed ? "تعذر تحميل الحساب" : sessionName;
  const role = user ? roleLabel(user) : "";

  function logout() {
    signOut();
    navigate("/", { replace: true });
  }

  // Places the panel next to the button that opened it.
  function position(event) {
    if (event.newState !== "open") return;
    setOpenCount((n) => n + 1);
    const panel = event.currentTarget;
    const button = buttonRef.current.getBoundingClientRect();
    const clampLeft = (x) => Math.max(GAP, Math.min(x, window.innerWidth - PANEL_WIDTH - GAP));
    const collapsed = inSidebar && button.width < 100;

    Object.assign(panel.style, { top: "auto", bottom: "auto", width: `${PANEL_WIDTH}px` });
    // On short or zoomed screens the panel scrolls instead of leaving the screen.
    const limit = (space) => (panel.style.maxHeight = `${Math.max(space, 120)}px`);
    if (!inSidebar) {
      panel.style.top = `${button.bottom + GAP}px`;
      limit(window.innerHeight - button.bottom - GAP * 2);
      panel.style.left = `${clampLeft(button.left)}px`;
    } else if (collapsed) {
      // Narrow sidebar: open beside it.
      panel.style.bottom = `${window.innerHeight - button.bottom}px`;
      limit(button.bottom - GAP);
      panel.style.left = `${clampLeft(button.left - PANEL_WIDTH - GAP * 2)}px`;
    } else {
      panel.style.bottom = `${window.innerHeight - button.top + GAP}px`;
      limit(button.top - GAP * 2);
      panel.style.left = `${clampLeft(button.left + button.width / 2 - PANEL_WIDTH / 2)}px`;
    }
  }

  const Chevron = inSidebar ? ChevronUp : ChevronDown;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={panelId}
        aria-label={name ? `حساب ${name}` : "جارٍ تحميل الحساب"}
        aria-busy={loading || undefined}
        className={`flex items-center gap-3 rounded-field text-start transition-colors hover:bg-base-300/60 focus-visible:outline-2 focus-visible:outline-accent ${
          inSidebar
            ? "w-full border border-base-300 bg-base-200/60 p-2 is-drawer-close:justify-center is-drawer-close:border-transparent is-drawer-close:bg-transparent is-drawer-close:p-0.5"
            : "p-1.5"
        }`}
      >
        {loading && !sessionName ? <AvatarSkeleton /> : <Initial user={user ?? { name: sessionName }} />}
        <span className={`min-w-0 leading-tight ${inSidebar ? "flex-1 is-drawer-close:hidden" : "hidden sm:block"}`}>
          {loading && !sessionName ? (
            <Bar className="my-0.5 h-3.5 w-24" />
          ) : (
            <span className="block max-w-40 truncate text-sm font-semibold">
              {user && !user.name ? <bdi dir="ltr">{user.phone}</bdi> : name}
            </span>
          )}
          {loading ? <Bar className="mt-1.5 h-2.5 w-14" /> : <span className="block text-xs text-base-content/70">{role}</span>}
        </span>
        <Chevron
          size={15}
          className={`shrink-0 text-base-content/60 ${inSidebar ? "is-drawer-close:hidden" : "hidden sm:block"}`}
        />
      </button>

      <div
        id={panelId}
        popover="auto"
        onBeforeToggle={position}
        className="fixed inset-auto m-0 overflow-y-auto overflow-x-hidden rounded-xl border border-base-300 bg-base-100 p-0 text-base-content shadow-lg"
      >
        {user ? (
          <>
            <div className="flex items-center gap-3 border-b border-base-300 p-4">
              <Initial user={user} />
              <div className="min-w-0 flex-1">
                <NameEditor key={`${user.id}-${openCount}`} user={user} />
                <p className="text-sm text-base-content/70">
                  <bdi dir="ltr">{user.phone}</bdi>
                </p>
              </div>
            </div>
            <dl className="px-4 py-2 text-sm">
              <Detail label="الدور">{role}</Detail>
              <Detail label="حالة الحساب">
                <Status tone={user.is_active ? "success" : "danger"}>{user.is_active ? "نشط" : "معطل"}</Status>
              </Detail>
              <Detail label="الإشعارات">{user.notifications_enabled ? "مفعّلة" : "متوقفة"}</Detail>
            </dl>
          </>
        ) : loading ? (
          <PanelSkeleton />
        ) : (
          <p className="p-4 text-sm text-base-content/70">{name}</p>
        )}
        <div className="border-t border-base-300 p-1.5">
          <Link
            to="/settings"
            onClick={(e) => e.currentTarget.closest("[popover]").hidePopover()}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm hover:bg-base-200"
          >
            <Settings size={15} />
            الإعدادات
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm text-(--ink-danger) hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <LogOut size={15} />
            تسجيل الخروج
          </button>
        </div>
      </div>
    </>
  );
}
