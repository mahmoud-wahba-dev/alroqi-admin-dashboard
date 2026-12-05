// Saudi mobile field: a fixed +966 prefix, and an input that only accepts the
// digits after it.
//
//   <PhoneField label="رقم الجوال" error={errors.phone} {...register("phone")} />

import { COUNTRY_CODE, toLocalPhone } from "../../utils/phone.js";

function PhoneField({ label, error, onChange, ...inputProps }) {
  const id = inputProps.name;
  const errorId = `${id}-error`;

  // Cleans the value before the form reads it
  function handleChange(event) {
    const clean = toLocalPhone(event.target.value);
    if (clean !== event.target.value) event.target.value = clean;
    return onChange?.(event);
  }

  return (
    <fieldset className="fieldset w-full">
      <label className="label" htmlFor={id}>
        {label}
      </label>

      {/* Phone numbers read left to right, also in a right-to-left page */}
      <div dir="ltr" className={`input input-lg w-full gap-0 overflow-hidden ps-0 ${error ? "input-error" : ""}`}>
        <span className="flex h-full items-center border-e border-base-300 bg-base-200 px-3.5 text-base font-semibold select-none">
          <bdi>{COUNTRY_CODE}</bdi>
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="5X XXX XXXX"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          aria-label={`${label} بعد مفتاح الدولة ${COUNTRY_CODE}`}
          className="min-w-0 grow ps-3 text-base tracking-wide tabular-nums"
          onChange={handleChange}
          {...inputProps}
        />
      </div>

      {error && (
        <p id={errorId} className="mt-1 text-xs text-(--ink-danger)">
          {error.message}
        </p>
      )}
    </fieldset>
  );
}

export default PhoneField;
