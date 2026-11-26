import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import { Save } from "lucide-react";
import {
  getAppInfo, updateAppInfo,
  getSupportContact, updateSupportContact,
  getSocialLinks, updateSocialLinks,
  getLegalPages,
} from "../services/appService.js";

const TABS = [
  { key: "app", label: "معلومات التطبيق" },
  { key: "support", label: "التواصل والدعم" },
  { key: "social", label: "وسائل التواصل" },
  { key: "legal", label: "الصفحات القانونية" },
];

const EMPTY_APP = { app_name: "", version: "", build: "", calling_version: "", copyright: "" };
const EMPTY_SUPPORT = { email: "", phone: "", whatsapp: "" };
const EMPTY_SOCIAL = { instagram: "", twitter: "", facebook: "", tiktok: "", website: "" };

// The API wraps each record, e.g. { app_info: {...} }. Only known fields are kept.
function readRecord(data, wrapper, empty) {
  const record = data?.[wrapper] ?? data ?? {};
  return Object.fromEntries(Object.keys(empty).map((k) => [k, String(record[k] ?? "")]));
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
  const [legal, setLegal] = useState([]);

  async function loadTab(key) {
    const loadId = ++latestLoad.current;
    setLoading(true);
    setLoadFailed(false);
    try {
      if (key === "app") {
        setAppInfo(readRecord(await getAppInfo(), "app_info", EMPTY_APP));
      } else if (key === "support") {
        setSupport(readRecord(await getSupportContact(), "support_contact", EMPTY_SUPPORT));
      } else if (key === "social") {
        setSocial(readRecord(await getSocialLinks(), "social_links", EMPTY_SOCIAL));
      } else if (key === "legal") {
        const d = await getLegalPages();
        setLegal(Array.isArray(d) ? d : d?.results ?? []);
      }
    } catch (err) {
      if (loadId === latestLoad.current) setLoadFailed(true);
      toastError(err);
    } finally {
      if (loadId === latestLoad.current) setLoading(false);
    }
  }

  useEffect(() => { loadTab(tab); }, [tab]);

  // The API doesn't describe the body it expects when saving, so the record is
  // read back to confirm the change was really stored.
  async function saveSection(e, { update, get, wrapper, values, message }) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const sent = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
      await update(sent);
      const stored = readRecord(await get(), wrapper, sent);
      if (Object.keys(sent).every((k) => stored[k] === sent[k])) toast.success(message);
      else toast.error("لم يحفظ الخادم التغييرات");
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const saveAppInfo = (e) => saveSection(e, {
    update: updateAppInfo, get: getAppInfo, wrapper: "app_info",
    values: appInfo, message: "تم حفظ معلومات التطبيق",
  });
  const saveSupport = (e) => saveSection(e, {
    update: updateSupportContact, get: getSupportContact, wrapper: "support_contact",
    values: support, message: "تم حفظ بيانات الدعم",
  });
  const saveSocial = (e) => saveSection(e, {
    update: updateSocialLinks, get: getSocialLinks, wrapper: "social_links",
    values: social, message: "تم حفظ روابط التواصل الاجتماعي",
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
        <div className="flex justify-center p-10"><span className="loading loading-spinner loading-lg" /></div>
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
                    <label className="label">{label}</label>
                    <input className="input input-bordered w-full" value={appInfo[key]} dir="auto" onChange={setApp(key)} />
                  </fieldset>
                ))}
              </div>
              <div className="flex justify-end border-t border-base-200 pt-4">
                <button type="submit" className="btn btn-primary btn-sm min-w-28" disabled={submitting || loadFailed}>
                  {submitting ? <span className="loading loading-spinner loading-sm" /> : <><Save size={16} /> حفظ</>}
                </button>
              </div>
            </form>
          )}

          {/* Support Contact */}
          {tab === "support" && (
            <form onSubmit={saveSupport} className="panel max-w-2xl space-y-4 p-5">
              <h2 className="font-semibold text-lg">بيانات التواصل والدعم</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <fieldset className="fieldset">
                  <label className="label">رقم الهاتف</label>
                  <input className="input input-bordered w-full" value={support.phone} dir="ltr" onChange={setSup("phone")} />
                </fieldset>
                <fieldset className="fieldset">
                  <label className="label">واتساب</label>
                  <input className="input input-bordered w-full" value={support.whatsapp} dir="ltr" onChange={setSup("whatsapp")} />
                </fieldset>
                <fieldset className="fieldset sm:col-span-2">
                  <label className="label">البريد الإلكتروني</label>
                  <input type="email" className="input input-bordered w-full" value={support.email} dir="ltr" onChange={setSup("email")} />
                </fieldset>
              </div>
              <div className="flex justify-end border-t border-base-200 pt-4">
                <button type="submit" className="btn btn-primary btn-sm min-w-28" disabled={submitting || loadFailed}>
                  {submitting ? <span className="loading loading-spinner loading-sm" /> : <><Save size={16} /> حفظ</>}
                </button>
              </div>
            </form>
          )}

          {/* Social Links */}
          {tab === "social" && (
            <form onSubmit={saveSocial} className="panel max-w-2xl space-y-4 p-5">
              <h2 className="font-semibold text-lg">روابط التواصل الاجتماعي</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: "twitter", label: "تويتر / X" },
                  { key: "instagram", label: "إنستغرام" },
                  { key: "facebook", label: "فيسبوك" },
                  { key: "tiktok", label: "تيك توك" },
                  { key: "website", label: "الموقع الإلكتروني" },
                ].map(({ key, label }) => (
                  <fieldset key={key} className="fieldset">
                    <label className="label">{label}</label>
                    <input className="input input-bordered w-full" value={social[key]} dir="ltr"
                      placeholder="https://..." onChange={setSoc(key)} />
                  </fieldset>
                ))}
              </div>
              <div className="flex justify-end border-t border-base-200 pt-4">
                <button type="submit" className="btn btn-primary btn-sm min-w-28" disabled={submitting || loadFailed}>
                  {submitting ? <span className="loading loading-spinner loading-sm" /> : <><Save size={16} /> حفظ</>}
                </button>
              </div>
            </form>
          )}

          {/* Legal Pages */}
          {tab === "legal" && (
            <div className="space-y-3 max-w-2xl">
              {legal.length === 0 ? (
                <div className="panel px-6 py-14 text-center font-semibold">لا توجد صفحات قانونية</div>
              ) : (
                legal.map((page, index) => (
                  <div key={page.id} className="panel p-5">
                    <div className="mb-2 flex items-center gap-3">
                      <span className="text-sm tabular-nums text-base-content/70">{index + 1}</span>
                      <h3 className="flex-1 font-semibold">{page.title_ar || page.title}</h3>
                      <span className="tag"><bdi dir="ltr">{page.page_type}</bdi></span>
                    </div>
                    <p className="line-clamp-3 text-sm text-base-content/70">{page.content_ar || page.content}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
