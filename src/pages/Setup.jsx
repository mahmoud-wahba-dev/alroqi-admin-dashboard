// src/pages/Setup.jsx
//
// Account setup from a one-time link: https://<dashboard>/setup#token=<token>
// A system admin creates the link on the Users page. It is used by new staff,
// and by staff who lost their phone or forgot their password.
//
// FLOW:
//   1. Read the token from the part after "#" (it never reaches a server log).
//   2. startSetup(token) → { otpauth_uri, secret }. The QR code is drawn in
//      the browser: the URI contains the secret, so it is never sent to a QR service.
//   3. New password + the code the app now shows → confirmSetup() → logged in → /home.
//
// Works with or without a session: a finished setup replaces any session in
// this browser. Errors come back per field (token / password / code).

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Check, Copy, Link2Off, Smartphone } from "lucide-react";
import toast from "react-hot-toast";

import { setupSchema } from "../schemas/loginSchema.js";
import { startSetup, confirmSetup, signIn } from "../services/authService.js";
import { copyText } from "../utils/clipboard.js";
import AuthLayout from "../components/AuthLayout.jsx";
import PasswordField from "../components/ui/PasswordField.jsx";
import OtpInput from "../components/ui/OtpInput.jsx";

const INVALID_LINK = "رابط الإعداد غير صالح أو منتهي الصلاحية أو مستخدم من قبل.";

// One request per token, also when React StrictMode runs the effect twice.
const setupRequests = new Map();
function loadSetup(token) {
  if (!setupRequests.has(token)) {
    const request = startSetup(token);
    setupRequests.set(token, request);
    // A failure may be temporary, so a retry sends a new request.
    request.catch(() => setupRequests.delete(token));
  }
  return setupRequests.get(token);
}

const messagesFor = (err, field) =>
  (err.errors ?? []).filter((e) => e.field === field && e.message).map((e) => e.message);

// "JBSWY3DPEHPK3PXP" → "JBSW Y3DP EHPK 3PXP", easier to type into an app
const groupSecret = (secret) => secret.match(/.{1,4}/g)?.join(" ") ?? secret;

function InvalidLink({ message }) {
  return (
    <div className="flex flex-col gap-4 text-center">
      <Link2Off size={32} className="mx-auto text-(--ink-danger)" aria-hidden="true" />
      <h1 className="text-xl font-bold">لا يمكن استخدام هذا الرابط</h1>
      <p role="alert" className="text-sm text-base-content/80">{message}</p>
      <p className="text-sm text-base-content/70">اطلب رابط إعداد جديداً من مدير النظام.</p>
      <Link to="/" className="btn btn-ghost">العودة إلى تسجيل الدخول</Link>
    </div>
  );
}

function QrCode({ uri }) {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    let active = true;
    // Loaded only on this page; it draws the code locally.
    import("qrcode")
      .then((QRCode) => QRCode.toDataURL(uri, { margin: 1, width: 440, errorCorrectionLevel: "M" }))
      .then((url) => active && setSrc(url))
      .catch(() => active && setSrc(""));
    return () => {
      active = false;
    };
  }, [uri]);

  if (src === "") {
    return <p className="text-sm text-(--ink-danger)">تعذر رسم رمز QR. استخدم المفتاح المكتوب أدناه.</p>;
  }
  // Always dark on white, also in dark mode: scanners need that contrast.
  return (
    <div className="mx-auto grid size-55 place-items-center rounded-box border border-base-300 bg-white p-2">
      {src ? (
        <img src={src} alt="رمز QR لإضافة الحساب إلى تطبيق المصادقة" className="size-full" />
      ) : (
        <span className="loading loading-spinner" aria-label="جارٍ رسم رمز QR" />
      )}
    </div>
  );
}

function SecretKey({ secret }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (await copyText(secret)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("تعذر النسخ. حدد المفتاح وانسخه يدوياً.");
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-field border border-base-300 bg-base-200 p-2 ps-3">
      <code dir="ltr" className="min-w-0 grow font-mono text-sm font-semibold tracking-wider break-all select-all">
        {groupSecret(secret)}
      </code>
      <button
        type="button"
        onClick={copy}
        className="btn btn-ghost btn-sm shrink-0"
        aria-label="نسخ المفتاح"
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? "تم النسخ" : "نسخ"}
      </button>
    </div>
  );
}

function Setup({ token }) {
  const navigate = useNavigate();

  // { status: "loading" | "ready" | "invalid" | "failed", data?, message? }
  const [setup, setSetup] = useState(() =>
    token ? { status: "loading" } : { status: "invalid", message: INVALID_LINK },
  );
  const [attempt, setAttempt] = useState(0);
  const [passwordMessages, setPasswordMessages] = useState([]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    loadSetup(token).then(
      (data) => active && setSetup({ status: "ready", data }),
      (err) => {
        if (!active) return;
        const tokenErrors = messagesFor(err, "token");
        if (tokenErrors.length || err.status === 400) {
          setSetup({ status: "invalid", message: tokenErrors[0] ?? err.detail ?? INVALID_LINK });
        } else {
          setSetup({ status: "failed", message: err.detail ?? err.message });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [token, attempt]);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(setupSchema),
    defaultValues: { password: "", confirm: "", code: "" },
    reValidateMode: "onSubmit",
  });

  const onSubmit = async ({ password, code }) => {
    clearErrors("root");
    setPasswordMessages([]);
    try {
      signIn(await confirmSetup({ token, password, code }));
      setupRequests.delete(token);
      toast.success("تم إعداد حسابك وتسجيل الدخول");
      // Replacing the entry also drops the token from the address bar
      navigate("/home", { replace: true });
    } catch (err) {
      const tokenErrors = messagesFor(err, "token");
      const passwordErrors = messagesFor(err, "password");
      const codeErrors = messagesFor(err, "code");

      if (tokenErrors.length) {
        setSetup({ status: "invalid", message: tokenErrors[0] });
        return;
      }
      if (passwordErrors.length) {
        setPasswordMessages(passwordErrors);
        setFocus("password");
      }
      if (codeErrors.length) {
        setValue("code", "");
        setError("code", { message: codeErrors[0] });
        if (!passwordErrors.length) setFocus("code");
      }
      if (!passwordErrors.length && !codeErrors.length) {
        setError("root.server", { message: err.detail ?? err.message });
      }
    }
  };

  if (setup.status === "invalid") {
    return (
      <AuthLayout>
        <InvalidLink message={setup.message} />
      </AuthLayout>
    );
  }

  if (setup.status !== "ready") {
    return (
      <AuthLayout>
        {setup.status === "loading" ? (
          <div className="flex justify-center py-8">
            <span className="loading loading-spinner loading-lg" aria-label="جارٍ التحقق من الرابط" />
          </div>
        ) : (
          <div className="flex flex-col gap-4 text-center">
            <p role="alert" className="text-sm text-(--ink-danger)">{setup.message}</p>
            <button type="button" className="btn btn-primary" onClick={() => {
                setSetup({ status: "loading" });
                setAttempt((n) => n + 1);
              }}>
              إعادة المحاولة
            </button>
          </div>
        )}
      </AuthLayout>
    );
  }

  const { otpauth_uri, secret } = setup.data ?? {};

  return (
    <AuthLayout wide>
      <div className="flex flex-col gap-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">إعداد حسابك</h1>
          <p className="mt-2 text-sm text-base-content/70">
            خطوتان: اربط تطبيق المصادقة، ثم اختر كلمة المرور.
          </p>
        </div>

        <section aria-labelledby="step-app" className="flex flex-col gap-3">
          <h2 id="step-app" className="font-bold">
            الخطوة 1: أضف الحساب إلى تطبيق المصادقة
          </h2>
          <p className="text-sm text-base-content/70">
            افتح Google Authenticator أو Microsoft Authenticator، واختر إضافة حساب، ثم امسح الرمز.
          </p>
          {otpauth_uri && <QrCode uri={otpauth_uri} />}
          {otpauth_uri && (
            <a href={otpauth_uri} className="btn btn-ghost btn-sm self-center">
              <Smartphone size={16} />
              فتح في تطبيق المصادقة على هذا الجوال
            </a>
          )}
          {secret && (
            <>
              <p className="text-sm text-base-content/70">
                أو أدخل هذا المفتاح في التطبيق يدوياً (نوع الرمز: حسب الوقت):
              </p>
              <SecretKey secret={secret} />
            </>
          )}
        </section>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          aria-labelledby="step-password"
          className="flex flex-col gap-3 border-t border-base-300 pt-5"
        >
          <h2 id="step-password" className="font-bold">
            الخطوة 2: اختر كلمة المرور
          </h2>

          <PasswordField
            label="كلمة المرور الجديدة"
            autoComplete="new-password"
            error={errors.password}
            messages={passwordMessages}
            hint="لا تستخدم رقم جوالك أو اسمك أو كلمة مرور سهلة."
            {...register("password", { onChange: () => setPasswordMessages([]) })}
          />

          <PasswordField
            label="تأكيد كلمة المرور"
            autoComplete="new-password"
            error={errors.confirm}
            {...register("confirm")}
          />

          <h2 className="font-bold pt-2">
            الخطوة 3: أدخل الرمز الظاهر في التطبيق الآن
          </h2>
          <p className="text-sm text-base-content/70 -mt-1">
            الرمز يتغيّر كل 30 ثانية. إذا انتهت صلاحيته، اكتب الرمز الجديد.
          </p>

          <fieldset className="fieldset w-full">
            <label className="label" htmlFor="setup-code">
              رمز التحقق
            </label>
            <Controller
              name="code"
              control={control}
              render={({ field }) => (
                <OtpInput
                  ref={field.ref}
                  id="setup-code"
                  autoFocus={false}
                  value={field.value}
                  onChange={(code) => {
                    field.onChange(code);
                    if (errors.code) clearErrors("code");
                  }}
                  readOnly={isSubmitting}
                  error={errors.code}
                />
              )}
            />
          </fieldset>

          {errors.root?.server && (
            <p role="alert" className="rounded-field bg-error/10 px-3 py-2 text-sm text-(--ink-danger)">
              {errors.root.server.message}
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-lg mt-2 w-full text-base" disabled={isSubmitting}>
            {isSubmitting ? (
              <span className="loading loading-spinner loading-sm" aria-label="جارٍ الإعداد" />
            ) : (
              "إتمام الإعداد"
            )}
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}

// A new link opened in the same tab starts over with a fresh form.
function SetupPage() {
  const { hash } = useLocation();
  // Read the token from the hash fragment — it never appears in the query string
  // or in a network request path, so it doesn't reach server logs.
  const token = new URLSearchParams(hash.slice(1)).get("token");

  // Remove the token from the address bar immediately after reading it so it
  // isn't kept in browser history or copied from the URL bar.
  if (token && window.location.hash) {
    history.replaceState(null, "", window.location.pathname);
  }

  return <Setup key={token ?? ""} token={token} />;
}

export default SetupPage;
