// src/components/ui/OtpInput.jsx
//
// Six boxes drawn over ONE real input. Because there is a single input, the
// browser handles typing, Backspace and SMS autofill, and screen readers hear
// one field instead of six.
//
// HOW TO USE WITH react-hook-form:
//   <Controller
//     name="code"
//     control={control}
//     render={({ field }) => (
//       <OtpInput ref={field.ref} value={field.value} onChange={field.onChange} />
//     )}
//   />
//
// `onComplete` is called when the last digit is filled in.
// `autoFocus` (default true) can be turned off when the code is not the first field.
// `hintId` points at help text shown next to the field.

import { toLatinDigits } from "../../utils/digits.js";

const OTP_LENGTH = 6;

const clean = (text) => toLatinDigits(text).replace(/\D/g, "").slice(0, OTP_LENGTH);

function OtpInput({ ref, id = "otp-code", value = "", onChange, onComplete, error, readOnly, autoFocus = true, hintId }) {
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hintId].filter(Boolean).join(" ") || undefined;

  function update(next) {
    if (next === value) return;
    onChange(next);
    if (next.length === OTP_LENGTH) onComplete?.();
  }

  // A pasted code replaces whatever was typed, even with spaces or text around it
  function handlePaste(event) {
    event.preventDefault();
    const pasted = clean(event.clipboardData.getData("text"));
    if (pasted && !readOnly) update(pasted);
  }

  // The boxes show no text cursor position, so the cursor stays at the end.
  // A selection (for example Select All) is left alone.
  function keepCursorAtEnd(event) {
    const input = event.currentTarget;
    const end = input.value.length;
    if (input.selectionStart === input.selectionEnd && input.selectionStart !== end) {
      input.setSelectionRange(end, end);
    }
  }

  const activeIndex = Math.min(value.length, OTP_LENGTH - 1);

  return (
    <div className="flex w-full flex-col gap-2">
      {/* Digits read left to right, also in a right-to-left page */}
      <div className="otp-field relative" dir="ltr" data-invalid={error ? "" : undefined}>
        <input
          ref={ref}
          id={id}
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus={autoFocus}
          value={value}
          readOnly={readOnly}
          onChange={(e) => update(clean(e.target.value))}
          onPaste={handlePaste}
          onSelect={keepCursorAtEnd}
          aria-label="رمز التحقق المكوّن من 6 أرقام"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          // Invisible but on top: it receives every click. 16px stops iOS zoom.
          className="absolute inset-0 z-10 size-full cursor-text text-base opacity-0"
        />
        <div className="grid grid-cols-6 gap-1.5 sm:gap-2" aria-hidden="true">
          {Array.from({ length: OTP_LENGTH }, (_, i) => (
            <span
              key={i}
              className="otp-box"
              data-filled={value[i] ? "" : undefined}
              data-active={i === activeIndex ? "" : undefined}
            >
              {value[i]}
            </span>
          ))}
        </div>
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-center text-sm text-(--ink-danger)">
          {error.message}
        </p>
      )}
    </div>
  );
}

export default OtpInput;
