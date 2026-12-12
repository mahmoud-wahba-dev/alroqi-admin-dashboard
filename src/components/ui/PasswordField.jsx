// Password input with a show/hide button.
//
//   <PasswordField label="كلمة المرور" autoComplete="current-password"
//     error={errors.password} {...register("password")} />
//
// `error` is a react-hook-form error ({ message }); `messages` is a list of
// strings, for when the server sends several (for example password rules).

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

function PasswordField({ label, error, messages = [], hint, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const id = inputProps.name;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const lines = [error?.message, ...messages].filter(Boolean);
  const invalid = lines.length > 0;
  const describedBy = [invalid ? errorId : null, hint && !invalid ? hintId : null].filter(Boolean).join(" ") || undefined;

  return (
    <fieldset className="fieldset w-full">
      <label className="label" htmlFor={id}>
        {label}
      </label>

      <div className={`input input-lg w-full gap-0 pe-1 ${invalid ? "input-error" : ""}`}>
        <input
          id={id}
          type={visible ? "text" : "password"}
          dir="ltr"
          spellCheck={false}
          autoCapitalize="off"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="min-w-0 grow text-base"
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          aria-pressed={visible}
          title={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          className="grid size-9 shrink-0 place-items-center rounded-field text-base-content/70 hover:bg-base-200 focus-visible:outline-2 focus-visible:outline-accent"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>

      {hint && !invalid && (
        <p id={hintId} className="mt-1 text-xs text-base-content/70">
          {hint}
        </p>
      )}

      {invalid && (
        <ul id={errorId} role="alert" className="mt-1 space-y-0.5 text-xs text-(--ink-danger)">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

export default PasswordField;
