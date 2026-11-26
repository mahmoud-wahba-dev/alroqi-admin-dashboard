// src/components/ui/OtpInput.jsx
//
// 6-box OTP input styled with daisyUI.
//
// FEATURES:
//   • Auto-advances to the next box on digit entry
//   • Backspace moves back to the previous box
//   • Paste: paste all 6 digits at once into any box
//   • Only accepts digits (0–9)
//   • Calls onChange(combinedString) so react-hook-form treats it
//     as a single field value ("123456")
//
// HOW TO USE WITH react-hook-form:
//   <Controller
//     name="code"
//     control={control}
//     render={({ field }) => (
//       <OtpInput value={field.value} onChange={field.onChange} />
//     )}
//   />

import { useRef } from "react";

const OTP_LENGTH = 6;

function OtpInput({ value = "", onChange, error }) {
  // Split the string value into an array of characters for each box
  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] ?? "");
  const inputRefs = useRef([]);

  // Update one digit, then fire onChange with the full combined string
  function updateDigit(index, char) {
    const next = [...digits];
    next[index] = char;
    onChange(next.join(""));
  }

  function handleKeyDown(e, index) {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits[index]) {
        // Clear the current box
        updateDigit(index, "");
      } else if (index > 0) {
        // Current box already empty — move back and clear previous
        inputRefs.current[index - 1]?.focus();
        updateDigit(index - 1, "");
      }
    }
  }

  function handleChange(e, index) {
    const raw = e.target.value;
    // Keep only the last digit typed (in case the browser adds to the value)
    const digit = raw.replace(/\D/g, "").slice(-1);
    if (!digit) return;

    updateDigit(index, digit);

    // Auto-advance
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e) {
    e.preventDefault();
    // Strip everything that isn't a digit, then take the first OTP_LENGTH chars
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (!pasted) return;

    // Fill as many boxes as we have digits
    const next = [...digits];
    pasted.split("").forEach((char, i) => {
      next[i] = char;
    });
    onChange(next.join(""));

    // Focus the box after the last pasted digit
    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  }

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      {/* OTP boxes — LTR even in RTL layout (digits read left-to-right) */}
      <div className="flex gap-2 justify-center" dir="ltr">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => (inputRefs.current[index] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(e, index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            onPaste={handlePaste}
            // Select the text on focus so re-typing replaces it cleanly
            onFocus={(e) => e.target.select()}
            className={`input w-12 h-12 text-center text-xl font-bold ${
              error ? "input-error" : ""
            }`}
            aria-label={`الرقم ${index + 1} من رمز التحقق`}
          />
        ))}
      </div>

      {/* Error message */}
      {error && (
        <p className="text-error text-xs">{error.message}</p>
      )}
    </div>
  );
}

export default OtpInput;
