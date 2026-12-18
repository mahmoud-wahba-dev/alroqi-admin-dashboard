import { createElement } from "react";
import { useLocation } from "react-router-dom";
import { sectionIcon } from "../../config/nav.js";

// Page title on one side, filters and the main action on the other, on one
// card. The icon defaults to the section's sidebar icon.
export default function PageHeader({ title, subtitle, icon, children }) {
  const { pathname } = useLocation();
  const Icon = icon ?? sectionIcon(pathname);

  return (
    <div className="surface flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
      <div className="flex min-w-0 items-center gap-3.5">
        {Icon && (
          <span className="icon-chip" data-tone="navy" aria-hidden="true">
            {createElement(Icon, { size: 20 })}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-xl font-bold">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-base-content/70">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
