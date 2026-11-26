// src/components/ui/FormField.jsx
//
// Reusable form field: label + input + error message.
//
// HOW TO USE:
//   const { register, formState: { errors } } = useForm(...)
//
//   <FormField
//     label="البريد الإلكتروني"
//     type="email"
//     placeholder="you@example.com"
//     error={errors.email}       ← the error object from react-hook-form
//     {...register("email")}     ← spreads name, ref, onChange, onBlur
//   />
//
// WHY A SEPARATE COMPONENT:
//   Without this, you repeat the fieldset/label/input/error markup
//   for every field. One component = one place to change styling.

function FormField({ label, error, ...inputProps }) {
  // inputProps contains the result of register() plus type, placeholder, etc.
  // register() returns: { name, ref, onChange, onBlur }
  // We use inputProps.name to wire the <label htmlFor> to the <input id>.

  return (
    <fieldset className="fieldset w-full">
      <label className="label" htmlFor={inputProps.name}>
        {label}
      </label>

      <input
        id={inputProps.name}
        className={`input w-full ${error ? "input-error" : ""}`}
        {...inputProps}
      />

      {/* Show the Yup error message, or nothing if the field is valid */}
      {error && (
        <p className="text-error text-xs mt-1">{error.message}</p>
      )}
    </fieldset>
  );
}

export default FormField;
