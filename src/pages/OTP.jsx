// src/pages/OTP.jsx
//
// Step 2 of the auth flow: enter the 6-digit OTP and verify it.
//
// GUARDS:
//   • If the user lands here without a phone in router state
//     (e.g. typed the URL directly), they are redirected back to login.
//
// FEATURES:
//   • 6-box code input with paste and SMS autofill support
//   • Verifies as soon as the sixth digit is entered
//   • Errors appear under the boxes; a code the server rejects is cleared
//   • Resend button with a 60-second cooldown that survives reloads
//   • Saves the session in cookies on success (staff accounts only)
//   • Redirects to /home on success

import { useEffect, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Navigate, useNavigate, useLocation } from "react-router-dom";
import { Pencil, RotateCw } from "lucide-react";
import toast from "react-hot-toast";

import { otpSchema } from "../schemas/otpSchema.js";
import { requestOTP, verifyOTP, signIn } from "../services/authService.js";
import { RESEND_COOLDOWN, recentSend, rememberSend } from "../utils/otpCooldown.js";
import { formatPhone, toLocalPhone } from "../utils/phone.js";
import AuthLayout from "../components/AuthLayout.jsx";
import OtpInput from "../components/ui/OtpInput.jsx";

// 75 → "1:15"
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function OTP() {
  const navigate = useNavigate();
  const location = useLocation();

  // The Login page passed { phone, name } via navigate('/otp', { state })
  const { phone, name } = location.state ?? {};

  // ── Resend cooldown timer ─────────────────────────────────────
  const [secondsLeft, setSecondsLeft] = useState(
    () => recentSend(phone)?.secondsLeft ?? 0,
  );
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  // ── Form ──────────────────────────────────────────────────────
  const {
    control,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(otpSchema),
    defaultValues: { code: "" },
    // Don't complain about a short code while a new one is being typed
    reValidateMode: "onSubmit",
  });

  // Stops the automatic check and the button from verifying the same code twice
  const verifying = useRef(false);

  const onSubmit = async ({ code }) => {
    if (verifying.current) return;
    verifying.current = true;
    try {
      signIn(await verifyOTP({ phone, code }));

      toast.success("تم تسجيل الدخول بنجاح 🎉");
      navigate("/home", { replace: true });
    } catch (err) {
      // `status` means the server answered. After a network failure the code is
      // kept, so the same one can be tried again.
      if (err.status) setValue("code", "");
      setError("code", { message: err.detail ?? err.message });
      setFocus("code");
    } finally {
      verifying.current = false;
    }
  };

  const submit = (event) => handleSubmit(onSubmit)(event);

  async function handleResend() {
    setResending(true);
    try {
      await requestOTP({ name, phone });
      rememberSend({ typed: phone, phone });
      toast.success("تم إعادة إرسال رمز التحقق");
      setSecondsLeft(RESEND_COOLDOWN);
      setValue("code", "");
      clearErrors("code");
      setFocus("code");
    } catch (err) {
      toast.error(err.detail ?? err.message);
    } finally {
      setResending(false);
    }
  }

  // Back to login with the form still filled in
  const editPhone = () =>
    navigate("/", { state: { name, phone: toLocalPhone(phone) } });

  // Opened directly, without a phone number: back to login
  if (!phone) return <Navigate to="/" replace />;

  return (
    <AuthLayout>
      <form onSubmit={submit} noValidate className="flex flex-col gap-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">رمز التحقق</h1>
          <p className="mt-2 text-sm text-base-content/70">
            أدخل الرمز المكوّن من 6 أرقام المرسل إلى
          </p>
          <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-base-300 bg-base-200 py-1 ps-4 pe-1">
            <bdi dir="ltr" className="font-bold tabular-nums">{formatPhone(phone)}</bdi>
            <button
              type="button"
              onClick={editPhone}
              aria-label="تغيير رقم الجوال"
              title="تغيير رقم الجوال"
              className="grid size-8 place-items-center rounded-full text-(--ink-info) transition-colors hover:bg-base-300 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Pencil size={15} />
            </button>
          </div>
        </div>

        {/* OTP input — Controller connects it to react-hook-form */}
        <Controller
          name="code"
          control={control}
          render={({ field }) => (
            <OtpInput
              ref={field.ref}
              value={field.value}
              onChange={(code) => {
                field.onChange(code);
                if (errors.code) clearErrors("code");
              }}
              onComplete={submit}
              readOnly={isSubmitting}
              error={errors.code}
            />
          )}
        />

        <button
          type="submit"
          className="btn btn-primary btn-lg w-full text-base"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="loading loading-spinner loading-sm" aria-label="جارٍ التحقق" />
          ) : (
            "تحقق"
          )}
        </button>

        <div className="flex min-h-10 flex-wrap items-center justify-center gap-x-1.5 border-t border-base-300 pt-4 text-sm">
          <span className="text-base-content/70">لم يصلك الرمز؟</span>
          {secondsLeft > 0 ? (
            <span className="text-base-content/70">
              إعادة الإرسال بعد{" "}
              <bdi dir="ltr" className="font-bold text-base-content tabular-nums">
                {clock(secondsLeft)}
              </bdi>
            </span>
          ) : (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-field px-1.5 py-1 font-semibold text-(--ink-info) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
              onClick={handleResend}
              disabled={resending || isSubmitting}
            >
              {resending ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <RotateCw size={14} />
              )}
              إعادة إرسال الرمز
            </button>
          )}
        </div>
      </form>
    </AuthLayout>
  );
}

export default OTP;
