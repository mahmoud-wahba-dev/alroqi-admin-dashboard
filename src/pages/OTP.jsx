// src/pages/OTP.jsx
//
// Step 2 of the auth flow: enter the 6-digit OTP and verify it.
//
// GUARDS:
//   • If the user lands here without a phone in router state
//     (e.g. typed the URL directly), they are redirected back to login.
//
// FEATURES:
//   • 6-box OTP input with auto-advance and paste support
//   • Resend button with a 60-second cooldown
//   • Loading spinner on submit
//   • Saves token to localStorage on success
//   • Redirects to /home on success

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";

import { otpSchema } from "../schemas/otpSchema.js";
import { requestOTP, verifyOTP } from "../services/authService.js";
import { saveTokens } from "../utils/storage.js";
import OtpInput from "../components/ui/OtpInput.jsx";

// Cooldown between resend attempts (seconds)
const RESEND_COOLDOWN = 60;

function OTP() {
  const navigate = useNavigate();
  const location = useLocation();

  // The Login page passed { phone, name } via navigate('/otp', { state })
  const { phone, name } = location.state ?? {};

  // Guard: if the user has no phone in state, send them back to login
  useEffect(() => {
    if (!phone) {
      toast.error("الرجاء إدخال رقم الجوال أولاً");
      navigate("/", { replace: true });
    }
  }, [phone, navigate]);

  // ── Resend cooldown timer ─────────────────────────────────────
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  async function handleResend() {
    setResending(true);
    try {
      await requestOTP({ name, phone });
      toast.success("تم إعادة إرسال رمز التحقق");
      setSecondsLeft(RESEND_COOLDOWN);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setResending(false);
    }
  }

  // ── Form ──────────────────────────────────────────────────────
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(otpSchema),
    defaultValues: { code: "" },
  });

  const onSubmit = async ({ code }) => {
    try {
      const response = await verifyOTP({ phone, code });

      // Save token(s) from the response.
      // Update saveTokens() in utils/storage.js when you share the response format.
      saveTokens({
        access_token: response.access_token,
        refresh_token: response.refresh_token,
      });

      toast.success("تم تسجيل الدخول بنجاح 🎉");
      navigate("/home", { replace: true });
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Don't render anything while redirecting (phone is missing)
  if (!phone) return null;

  return (
    <section className="center min-h-screen bg-base-100">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="bg-base-200 border border-base-300 rounded-box w-xs p-6 flex flex-col gap-5"
      >
        {/* Header */}
        <div className="text-center">
          <h1 className="text-xl font-bold">رمز التحقق</h1>
          <p className="text-base-content/60 text-sm mt-1">
            أُرسل رمز مكوّن من 6 أرقام إلى
          </p>
          {/* Show the phone number LTR even inside a RTL layout */}
          <p className="font-bold mt-0.5" dir="ltr">{phone}</p>
        </div>

        {/* OTP input — Controller connects it to react-hook-form */}
        <Controller
          name="code"
          control={control}
          render={({ field }) => (
            <OtpInput
              value={field.value}
              onChange={field.onChange}
              error={errors.code}
            />
          )}
        />

        {/* Submit */}
        <button
          type="submit"
          className="btn btn-primary w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            "تحقق"
          )}
        </button>

        {/* Resend */}
        <div className="text-center text-sm">
          {secondsLeft > 0 ? (
            <p className="text-base-content/50">
              إعادة الإرسال بعد{" "}
              <span className="font-bold text-primary">{secondsLeft}</span> ثانية
            </p>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                "إعادة إرسال الرمز"
              )}
            </button>
          )}
        </div>

        {/* Back link */}
        <button
          type="button"
          className="btn btn-ghost btn-sm text-base-content/50"
          onClick={() => navigate("/")}
        >
          ← تغيير رقم الجوال
        </button>
      </form>
    </section>
  );
}

export default OTP;
