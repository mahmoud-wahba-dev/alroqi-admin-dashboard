// src/schemas/otpSchema.js
//
// Validation rules for the OTP verification form.

import * as yup from "yup";

export const otpSchema = yup.object({
  // The OTP input component joins 6 individual digits into one string.
  code: yup
    .string()
    .matches(/^\d{6}$/, "أدخل رمز التحقق المكوّن من 6 أرقام")
    .required("رمز التحقق مطلوب"),
});
