// src/schemas/loginSchema.js
//
// Validation rules for the login form (name + phone).
// react-hook-form reads these automatically via yupResolver.
// `phone` is only the part after +966; see utils/phone.js.

import * as yup from "yup";

export const loginSchema = yup.object({
  name: yup
    .string()
    .trim()
    .required("الاسم مطلوب")
    .min(2, "الاسم يجب أن يكون حرفين على الأقل"),

  phone: yup
    .string()
    .required("رقم الجوال مطلوب")
    .matches(/^5\d{8}$/, "أدخل 9 أرقام تبدأ بالرقم 5"),
});
