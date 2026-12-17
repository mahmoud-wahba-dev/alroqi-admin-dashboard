import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import { Save, X } from "lucide-react";
import {
  getAppInfo, updateAppInfo,
  getSupportContact, updateSupportContact,
  getSocialLinks, updateSocialLinks,
  getPublicAbout,
} from "../services/appService.js";
import Status from "../components/ui/Status.jsx";
import LegalPages from "../components/settings/LegalPages.jsx";
import OnboardingSlides from "../components/settings/OnboardingSlides.jsx";
import InAppPreview from "../components/settings/InAppPreview.jsx";

const TABS = [
  { key: "app", label: "معلومات التطبيق" },
  { key: "support", label: "التواصل والدعم" },
  { key: "social", label: "وسائل التواصل" },
  { key: "legal", label: "الصفحات القانونية" },
  { key: "slides", label: "شرائح البداية" },
];

// These tabs load and save their own data.
const SELF_LOADING_TABS = ["legal", "slides"];

const EMPTY_APP = { app_name: "", version: "", build: "", calling_version: "", copyright: "" };
const EMPTY_SUPPORT = { email: "", phone: "", whatsapp: "" };
const EMPTY_SOCIAL = { instagram: "", twitter: "", facebook: "", tiktok: "", website: "" };

// The admin API wraps each record, e.g. { app_info: {...} }; the public
// /api/about/ that the app reads names them `support` and `social`.
const WRAPPERS = {
  app: ["app_info"],
  support: ["support_contact", "support"],
  social: ["social_links", "social"],
};

const SUPPORT_FIELDS = [
  { key: "phone", label: "رقم الهاتف" },
  { key: "whatsapp", label: "واتساب" },
  { key: "email", label: "البريد الإلكتروني" },
];

// The backend has these five platforms only.
const SOCIAL_FIELDS = [
  { key: "instagram", label: "إنستغرام", example: "https://instagram.com/…" },
  { key: "twitter", label: "إكس (تويتر)", example: "https://x.com/…" },
  { key: "facebook", label: "فيسبوك", example: "https://facebook.com/…" },
  { key: "tiktok", label: "تيك توك", example: "https://tiktok.com/@…" },
  { key: "website", label: "الموقع الإلكتروني", example: "https://alroqi.sa" },
];

// Only known fields are kept, as strings.
function readRecord(data, wrappers, empty) {
  const wrapped = wrappers.map((w) => data?.[w]).find((r) => r && typeof r === "object");
  const record = wrapped ?? data ?? {};
  return Object.fromEntries(Object.keys(empty).map((k) => [k, String(record[k] ?? "")]));
}

// "+966 00 000 0000" and the like: a sample number left in place of a real one.
const isSampleNumber = (value) => /^(966)?0+$/.test(String(value).replace(/\D/g, ""));

function SampleWarning({ id, value }) {
  if (!isSampleNumber(value)) return null;
  return (
    <p id={id} className="text-xs text-(--ink-warning)">
      هذا رقم تجريبي ويظهر للعملاء في التطبيق. اكتب الرقم الصحيح أو احذفه.
    </p>
  );
}

function SaveButton({ disabled, submitting }) {
  return (
    <div className="flex justify-end border-t border-base-200 pt-4">
      <button type="submit" className="btn btn-primary btn-sm min-w-28" disabled={disabled}>
        {submitting ? <span className="loading loading-spinner loading-sm" /> : <><Save size={16} aria-hidden="true" /> حفظ</>}
      </button>
    </div>
  );
}

export default function Settings() {
  const [tab, setTab] = useState("app");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Saving stays disabled if loading failed, so blank fields can't overwrite saved data.
  const [loadFailed, setLoadFailed] = useState(false);
  const latestLoad = useRef(0);

  const [appInfo, setAppInfo] = useState(EMPTY_APP);
  const [support, setSupport] = useState(EMPTY_SUPPORT);
  const [social, setSocial] = useState(EMPTY_SOCIAL);
  // What the customer app reads now (public /api/about/).
  const [about, setAbout] = useState(null);
  const [aboutLoading, setAboutLoading] = useState(false);
  const [aboutFailed, setAboutFailed] = useState(false);

  async function refreshAbout() {
    setAboutLoading(true);
    try {
      const data = await getPublicAbout();
      setAbout(data);
      setAboutFailed(false);
      return data;
    } catch {
      setAboutFailed(true);
      return null;
    } finally {
      setAboutLoading(false);
    }
  }

  async function loadTab(key) {
    const loadId = ++latestLoad.current;
    if (SELF_LOADING_TABS.includes(key)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadFailed(false);
    try {
      if (key === "app") {
        setAppInfo(readRecord(await getAppInfo(), WRAPPERS.app, EMPTY_APP));
      } else if (key === "support") {
        setSupport(readRecord(await getSupportContact(), WRAPPERS.support, EMPTY_SUPPORT));
      } else if (key === "social") {
        setSocial(readRecord(await getSocialLinks(), WRAPPERS.social, EMPTY_SOCIAL));
      }
    } catch (err) {
      if (loadId === latestLoad.current) setLoadFailed(true);
      toastError(err);
    } finally {
      if (loadId === latestLoad.current) setLoading(false);
    }
  }

  useEffect(() => { loadTab(tab); }, [tab]);

  // The support and social tabs show what the app reads now.
  useEffect(() => {
    if (tab !== "support" && tab !== "social") return undefined;
    let active = true;
    getPublicAbout().then(
      (data) => {
        if (!active) return;
        setAbout(data);
        setAboutFailed(false);
      },
      () => active && setAboutFailed(true),
    );
    return () => { active = false; };
  }, [tab]);

  // The record is read back to confirm the change was really stored. Support
  // and social links are also checked against what the app reads.
  async function saveSection(e, { update, get, wrappers, values, setValues, message, aboutKey }) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const sent = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
      await update(sent);
      const matches = (record) => Object.keys(sent).every((k) => record[k] === sent[k]);
      if (!matches(readRecord(await get(), wrappers, sent))) {
        toast.error("لم يحفظ الخادم التغييرات");
        return;
      }
      setValues(sent);
      if (!aboutKey) {
        toast.success(message);
        return;
      }
      const shown = await refreshAbout();
      const inApp = Boolean(shown) && matches(readRecord(shown, [aboutKey], sent));
      toast.success(inApp ? `${message}، وتظهر الآن في التطبيق` : message);
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const saveAppInfo = (e) => saveSection(e, {
    update: updateAppInfo, get: getAppInfo, wrappers: WRAPPERS.app,
    values: appInfo, setValues: setAppInfo, message: "تم حفظ معلومات التطبيق",
  });
  const saveSupport = (e) => saveSection(e, {
    update: updateSupportContact, get: getSupportContact, wrappers: WRAPPERS.support,
    values: support, setValues: setSupport, message: "تم حفظ بيانات الدعم", aboutKey: "support",
  });
  const saveSocial = (e) => saveSection(e, {
    update: updateSocialLinks, get: getSocialLinks, wrappers: WRAPPERS.social,
    values: social, setValues: setSocial, message: "تم حفظ روابط التواصل الاجتماعي", aboutKey: "social",
  });

  function field(setter) {
    return (key) => (e) => setter((f) => ({ ...f, [key]: e.target.value }));
  }

  const setApp = field(setAppInfo);
  const setSup = field(setSupport);
  const setSoc = field(setSocial);

  return (
    <div className="space-y-5">
      <PageHeader title="الإعدادات" subtitle="بيانات التطبيق التي تظهر للعملاء" />

      <div role="tablist" className="tabs tabs-border border-b border-base-300">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key}
            className={`tab ${tab === t.key ? "tab-active font-semibold" : ""}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="panel max-w-2xl space-y-4 p-5" role="status" aria-label="جارٍ تحميل البيانات">
          <div className="skeleton h-6 w-40" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: tab === "app" ? 5 : tab === "support" ? 3 : 5 }, (_, i) => (
              <fieldset key={i} className={`fieldset${(tab === "support" && i === 2) ? " sm:col-span-2" : ""}`}>
                <div className="skeleton h-4 w-24 mb-2" />
                <div className="skeleton h-10 w-full rounded-lg" />
              </fieldset>
            ))}
          </div>
          <div className="flex justify-end border-t border-base-200 pt-4">
            <div className="skeleton h-9 w-28 rounded-lg" />
          </div>
        </div>
      ) : (
        <>
          {/* App Info */}
          {tab === "app" && (
            <form onSubmit={saveAppInfo} className="panel max-w-2xl space-y-4 p-5">
              <h2 className="font-semibold text-lg">معلومات التطبيق</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: "app_name", label: "اسم التطبيق" },
                  { key: "version", label: "الإصدار" },
                  { key: "build", label: "رقم البناء" },
                  { key: "calling_version", label: "إصدار الاتصال (calling version)" },
                  { key: "copyright", label: "حقوق النشر" },
                ].map(({ key, label }) => (
                  <fieldset key={key} className="fieldset">
                    <label className="label" htmlFor={`app-${key}`}>{label}</label>
                    <input id={`app-${key}`} className="input input-bordered w-full" value={appInfo[key]} dir="auto" onChange={setApp(key)} />
                  </fieldset>
                ))}
              </div>
              <SaveButton disabled={submitting || loadFailed} submitting={submitting} />
            </form>
          )}

          {/* Support Contact */}
          {tab === "support" && (
            <div className="grid max-w-5xl grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
              <form onSubmit={saveSupport} className="panel space-y-4 p-5">
                <div>
                  <h2 className="text-lg font-semibold">بيانات التواصل والدعم</h2>
                  <p className="mt-1 text-sm text-base-content/70">تظهر في تطبيق العملاء ليتواصلوا معكم. عدّلها ثم احفظ.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <fieldset className="fieldset">
                    <label className="label" htmlFor="support-phone">رقم الهاتف</label>
                    <input id="support-phone" type="tel" inputMode="tel" dir="ltr" className="input input-bordered w-full"
                      value={support.phone} onChange={setSup("phone")} placeholder="+966 5XXXXXXXX"
                      pattern="\+?[0-9 ]{7,20}" title="أرقام فقط، ويمكن أن يبدأ بـ +"
                      aria-describedby="support-phone-hint support-phone-sample" />
                    <p id="support-phone-hint" className="text-xs text-base-content/70">رقم الاتصال الذي يضغط عليه العميل.</p>
                    <SampleWarning id="support-phone-sample" value={support.phone} />
                  </fieldset>
                  <fieldset className="fieldset">
                    <label className="label" htmlFor="support-whatsapp">واتساب</label>
                    <input id="support-whatsapp" type="tel" inputMode="tel" dir="ltr" className="input input-bordered w-full"
                      value={support.whatsapp} onChange={setSup("whatsapp")} placeholder="+9665XXXXXXXX"
                      pattern="\+[0-9 ]{8,20}" title="بالصيغة الدولية مع رمز الدولة، مثل +9665XXXXXXXX"
                      aria-describedby="support-whatsapp-hint support-whatsapp-sample" />
                    <p id="support-whatsapp-hint" className="text-xs text-base-content/70">بالصيغة الدولية مع رمز الدولة (+966) ليفتح واتساب من التطبيق.</p>
                    <SampleWarning id="support-whatsapp-sample" value={support.whatsapp} />
                  </fieldset>
                  <fieldset className="fieldset sm:col-span-2">
                    <label className="label" htmlFor="support-email">البريد الإلكتروني</label>
                    <input id="support-email" type="email" dir="ltr" className="input input-bordered w-full"
                      value={support.email} onChange={setSup("email")} placeholder="support@alroqi.sa" />
                  </fieldset>
                </div>
                <SaveButton disabled={submitting || loadFailed} submitting={submitting} />
              </form>
              <InAppPreview fields={SUPPORT_FIELDS} values={about?.support} loading={aboutLoading || (!about && !aboutFailed)}
                failed={aboutFailed} onRefresh={refreshAbout} />
            </div>
          )}

          {/* Social Links */}
          {tab === "social" && (
            <div className="grid max-w-5xl grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
              <form onSubmit={saveSocial} className="panel space-y-4 p-5">
                <div>
                  <h2 className="text-lg font-semibold">روابط التواصل الاجتماعي</h2>
                  <p className="mt-1 text-sm text-base-content/70">أضف رابط المنصة أو احذفه، ثم احفظ. تظهر الروابط في تطبيق العملاء.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {SOCIAL_FIELDS.map(({ key, label, example }) => {
                    const value = social[key];
                    const added = value.trim() !== "";
                    return (
                      <fieldset key={key} className="fieldset">
                        <div className="flex items-center justify-between gap-2">
                          <label className="label" htmlFor={`social-${key}`}>{label}</label>
                          <Status tone={added ? "success" : undefined}>{added ? "مضاف" : "غير مضاف"}</Status>
                        </div>
                        <div className="flex items-center gap-2">
                          <input id={`social-${key}`} type="url" dir="ltr" className="input input-bordered w-full"
                            value={value} onChange={setSoc(key)} placeholder={example}
                            pattern="https?://.+" title="رابط كامل يبدأ بـ https://" />
                          {value && (
                            <button type="button" className="btn btn-ghost btn-sm btn-square text-(--ink-danger)"
                              aria-label={`حذف رابط ${label}`} title="حذف الرابط"
                              onClick={() => setSocial((f) => ({ ...f, [key]: "" }))}>
                              <X size={16} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </fieldset>
                    );
                  })}
                </div>
                <p className="text-xs text-base-content/70">
                  هذه هي المنصات المتاحة. إضافة منصة أخرى (مثل سناب شات أو يوتيوب) تحتاج تحديثاً في الخادم والتطبيق.
                </p>
                <SaveButton disabled={submitting || loadFailed} submitting={submitting} />
              </form>
              <InAppPreview fields={SOCIAL_FIELDS} values={about?.social} loading={aboutLoading || (!about && !aboutFailed)}
                failed={aboutFailed} onRefresh={refreshAbout} />
            </div>
          )}

          {tab === "legal" && <LegalPages />}
          {tab === "slides" && <OnboardingSlides />}
        </>
      )}
    </div>
  );
}
