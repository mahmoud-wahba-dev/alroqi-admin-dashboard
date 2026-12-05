import { useId, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp, LogOut, Settings, UserRound } from "lucide-react";
import { useCurrentUser } from "../utils/useCurrentUser.js";
import { signOut } from "../services/authService.js";
import { getSessionUser } from "../utils/storage.js";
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

  // While the profile loads, the name from the login response is shown.
  const loadingName = getSessionUser()?.name || "جارٍ التحميل…";
  const name = user ? user.name || user.phone : failed ? "تعذر تحميل الحساب" : loadingName;
  const role = user ? roleLabel(user) : "";

  function logout() {
    signOut();
    navigate("/", { replace: true });
  }

  // Places the panel next to the button that opened it.
  function position(event) {
    if (event.newState !== "open") return;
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
        aria-label={`حساب ${name}`}
        className={`flex items-center gap-3 rounded-field p-1.5 text-start transition-colors hover:bg-base-300/60 focus-visible:outline-2 focus-visible:outline-accent ${
          inSidebar ? "w-full is-drawer-close:justify-center is-drawer-close:p-0.5" : ""
        }`}
      >
        <Initial user={user} />
        <span className={`min-w-0 leading-tight ${inSidebar ? "flex-1 is-drawer-close:hidden" : "hidden sm:block"}`}>
          <span className="block max-w-40 truncate text-sm font-semibold">{name}</span>
          <span className="block text-xs text-base-content/70">{role}</span>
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
              <div className="min-w-0">
                <p className="truncate font-semibold">{user.name || "بدون اسم"}</p>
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
