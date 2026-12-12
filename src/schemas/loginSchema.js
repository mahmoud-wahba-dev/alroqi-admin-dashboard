// src/schemas/loginSchema.js
//
// Validation rules for the staff login and setup forms.
// react-hook-form reads these automatically via yupResolver.
// `phone` is only the part after +966; see utils/phone.js.

import * as yup from "yup";

// The 6-digit code from the authenticator app (OtpInput joins the digits).
export const codeField = yup
  .string()
  .required("رمز التحقق مطلوب")
  .matches(/^\d{6}$/, "أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة");

export const loginSchema = yup.object({
  phone: yup
    .string()
    .required("رقم الجوال مطلوب")
    .matches(/^5\d{8}$/, "أدخل 9 أرقام تبدأ بالرقم 5"),
  password: yup.string().required("كلمة المرور مطلوبة"),
  code: codeField,
});

// The server checks the strength rules and sends its own messages.
export const setupSchema = yup.object({
  password: yup.string().required("كلمة المرور مطلوبة"),
  confirm: yup
    .string()
    .required("أعد كتابة كلمة المرور")
    .oneOf([yup.ref("password")], "كلمتا المرور غير متطابقتين"),
  code: codeField,
});
