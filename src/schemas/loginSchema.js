// src/schemas/loginSchema.js
//
// Validation rules for the login form (name + phone).
// react-hook-form reads these automatically via yupResolver.

import * as yup from "yup";

export const loginSchema = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, "الاسم يجب أن يكون حرفين على الأقل")
    .required("الاسم مطلوب"),

  phone: yup
    .string()
    .trim()
    .required("رقم الجوال مطلوب"),
});
