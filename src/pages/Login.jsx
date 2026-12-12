// src/pages/Login.jsx
//
// Staff login: phone + password + the 6-digit code from an authenticator app
// (Google Authenticator, Microsoft Authenticator…). No SMS is sent.
//
// FLOW:
//   Submit → adminLogin() → signIn() stores the session → /home
//
// • A wrong phone, password or code all give the same error, shown above the
//   button. The code is cleared because each code works only once.
// • Typing the sixth digit logs in right away when phone and password are filled.
// • Staff without a password yet need a setup link from a system admin.

import { useRef } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { loginSchema } from "../schemas/loginSchema.js";
import { adminLogin, signIn } from "../services/authService.js";
import { toFullPhone } from "../utils/phone.js";
import AuthLayout from "../components/AuthLayout.jsx";
import PhoneField from "../components/ui/PhoneField.jsx";
import PasswordField from "../components/ui/PasswordField.jsx";
import OtpInput from "../components/ui/OtpInput.jsx";

function Login() {
  const navigate = useNavigate();

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    setFocus,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: { phone: "", password: "", code: "" },
    // Don't complain about a short code while a new one is being typed
    reValidateMode: "onSubmit",
  });

  // Stops the automatic submit and the button from sending the same code twice
  const sending = useRef(false);

  const onSubmit = async ({ phone, password, code }) => {
    if (sending.current) return;
    sending.current = true;
    clearErrors("root");
    try {
      signIn(await adminLogin({ phone: toFullPhone(phone), password, code }));
      toast.success("تم تسجيل الدخول بنجاح");
      navigate("/home", { replace: true });
    } catch (err) {
      // 400: the server checked the code, and a code works only once.
      // After a 429 or a network failure the code is kept for another try.
      if (err.status === 400) setValue("code", "");
      setError("root.server", { message: err.detail ?? err.message });
      setFocus("code");
    } finally {
      sending.current = false;
    }
  };

  const submit = (event) => handleSubmit(onSubmit)(event);

  // The sixth digit logs in only when the other fields are filled, so the user
  // isn't shown errors for fields they haven't reached yet.
  function onCodeComplete() {
    const { phone, password } = getValues();
    if (phone && password) submit();
  }

  return (
    <AuthLayout>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        <div className="mb-2 text-center">
          <h1 className="text-2xl font-bold">تسجيل الدخول</h1>
          <p className="mt-2 text-sm text-base-content/70">
            أدخل رقم جوالك وكلمة المرور والرمز من تطبيق المصادقة
          </p>
        </div>

        <PhoneField label="رقم الجوال" autoFocus error={errors.phone} {...register("phone")} />

        <PasswordField
          label="كلمة المرور"
          autoComplete="current-password"
          error={errors.password}
          {...register("password")}
        />

        <fieldset className="fieldset w-full">
          <label className="label" htmlFor="login-code">
            رمز التحقق
          </label>
          <Controller
            name="code"
            control={control}
            render={({ field }) => (
              <OtpInput
                ref={field.ref}
                id="login-code"
                autoFocus={false}
                hintId="login-code-hint"
                value={field.value}
                onChange={(code) => {
                  field.onChange(code);
                  if (errors.code) clearErrors("code");
                }}
                onComplete={onCodeComplete}
                readOnly={isSubmitting}
                error={errors.code}
              />
            )}
          />
          <p id="login-code-hint" className="mt-1 text-xs text-base-content/70">
            الرمز المكوّن من 6 أرقام الظاهر الآن في تطبيق المصادقة، ويتغيّر كل 30 ثانية
          </p>
        </fieldset>

        {errors.root?.server && (
          <p role="alert" className="rounded-field bg-error/10 px-3 py-2 text-sm text-(--ink-danger)">
            {errors.root.server.message}
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-lg mt-3 w-full text-base"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="loading loading-spinner loading-sm" aria-label="جارٍ تسجيل الدخول" />
          ) : (
            "تسجيل الدخول"
          )}
        </button>

        <p className="text-center text-xs text-base-content/70">
          ليس لديك كلمة مرور أو فقدت جهازك؟ اطلب رابط إعداد من مدير النظام.
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;
