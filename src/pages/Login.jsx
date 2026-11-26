// src/pages/Login.jsx
//
// Step 1 of the auth flow: collect name + phone, request OTP.
//
// FLOW:
//   User submits → requestOTP() called → on success → navigate to /otp
//   The phone number is passed via router state so the OTP page can
//   use it for verification without storing it in a URL param.

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { loginSchema } from "../schemas/loginSchema.js";
import { requestOTP } from "../services/authService.js";
import FormField from "../components/ui/FormField.jsx";

function Login() {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(loginSchema),
  });

  const onSubmit = async ({ name, phone }) => {
    try {
      await requestOTP({ name, phone });

      toast.success("تم إرسال رمز التحقق إلى جوالك");

      // Pass phone via router state — the OTP page reads it with useLocation()
      // Using state keeps the phone out of the URL (more private)
      navigate("/otp", { state: { phone, name } });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <section className="center min-h-screen bg-base-100">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="bg-base-200 border border-base-300 rounded-box w-xs p-6 flex flex-col gap-3"
      >
        <div className="mb-2 text-center">
          <h1 className="text-xl font-bold">تسجيل الدخول</h1>
          <p className="text-base-content/60 text-sm mt-1">أدخل اسمك ورقم جوالك لاستقبال رمز التحقق</p>
        </div>

        <FormField
          label="الاسم"
          type="text"
          placeholder="محمد أحمد"
          autoComplete="name"
          error={errors.name}
          {...register("name")}
        />

        <FormField
          label="رقم الجوال"
          type="tel"
          placeholder="0501234567"
          autoComplete="tel"
          inputMode="numeric"
          dir="ltr"  /* phone numbers are always LTR even in RTL layout */
          error={errors.phone}
          {...register("phone")}
        />

        <button
          type="submit"
          className="btn btn-primary mt-2 w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            "إرسال رمز التحقق"
          )}
        </button>
      </form>
    </section>
  );
}

export default Login;
