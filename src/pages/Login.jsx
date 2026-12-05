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
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { loginSchema } from "../schemas/loginSchema.js";
import { requestOTP } from "../services/authService.js";
import { recentSend, rememberSend } from "../utils/otpCooldown.js";
import { toFullPhone } from "../utils/phone.js";
import AuthLayout from "../components/AuthLayout.jsx";
import FormField from "../components/ui/FormField.jsx";
import PhoneField from "../components/ui/PhoneField.jsx";

function Login() {
  const navigate = useNavigate();
  // Filled in when the user comes back from the code page to change the number
  const previous = useLocation().state;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: { name: previous?.name ?? "", phone: previous?.phone ?? "" },
  });

  const onSubmit = async ({ name, phone: localPhone }) => {
    // The user types the local part; the API gets the full number
    const phone = toFullPhone(localPhone);

    // Router state keeps the phone out of the URL (more private)
    const openOtpPage = (serverPhone) =>
      navigate("/otp", { state: { phone: serverPhone, name } });

    // A code was just sent to this number: don't pay for another one
    const recent = recentSend(phone);
    if (recent) {
      toast("أُرسل رمز إلى هذا الرقم قبل قليل");
      openOtpPage(recent.phone);
      return;
    }

    try {
      const data = await requestOTP({ name, phone });
      // The server returns the number in its own format (+966…)
      const serverPhone = data?.phone ?? phone;
      rememberSend({ typed: phone, phone: serverPhone });

      toast.success("تم إرسال رمز التحقق إلى جوالك");
      openOtpPage(serverPhone);
    } catch (err) {
      toast.error(err.detail ?? err.message);
    }
  };

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3">
        <div className="mb-2 text-center">
          <h1 className="text-2xl font-bold">تسجيل الدخول</h1>
          <p className="mt-2 text-sm text-base-content/70">أدخل اسمك ورقم جوالك لاستقبال رمز التحقق</p>
        </div>

        <FormField
          label="الاسم"
          type="text"
          placeholder="محمد أحمد"
          autoComplete="name"
          className={`input input-lg w-full text-base ${errors.name ? "input-error" : ""}`}
          error={errors.name}
          {...register("name")}
        />

        <PhoneField label="رقم الجوال" error={errors.phone} {...register("phone")} />

        <button
          type="submit"
          className="btn btn-primary btn-lg mt-3 w-full text-base"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="loading loading-spinner loading-sm" aria-label="جارٍ الإرسال" />
          ) : (
            "إرسال رمز التحقق"
          )}
        </button>
      </form>
    </AuthLayout>
  );
}

export default Login;
