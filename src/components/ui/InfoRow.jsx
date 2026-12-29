import { MapPin } from "lucide-react";

// One label and value of a <dl>. Empty values are left out.
// `<bdi>` lets English text and phone numbers keep their own direction.
// `multiline` is for long text: on a phone it goes under its label.
export default function InfoRow({ label, value, ltr, multiline }) {
  if (!value) return null;
  return (
    <div className={`grid gap-x-3 border-b border-base-200 px-5 py-3 text-sm last:border-0 ${multiline ? "gap-y-1 sm:grid-cols-[8.5rem_1fr]" : "grid-cols-[8.5rem_1fr]"}`}>
      <dt className="text-base-content/70">{label}</dt>
      <dd className={`min-w-0 break-words font-medium ${multiline ? "whitespace-pre-line" : ""}`}>
        <bdi dir={ltr ? "ltr" : "auto"}>{value}</bdi>
      </dd>
    </div>
  );
}

// A point with a link that opens it in the maps app or site.
export function LocationRow({ latitude, longitude, emptyText }) {
  const hasLocation = latitude != null && longitude != null && latitude !== "" && longitude !== "";
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3 border-b border-base-200 px-5 py-3 text-sm last:border-0">
      <dt className="text-base-content/70">الموقع</dt>
      <dd className="min-w-0 break-words font-medium">
        {hasLocation ? (
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <bdi dir="ltr" className="tabular-nums">{latitude}, {longitude}</bdi>
            <a
              href={`https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link link-primary inline-flex items-center gap-1 whitespace-nowrap"
            >
              <MapPin size={14} aria-hidden="true" />
              فتح في الخرائط
              <span className="sr-only">(يفتح في نافذة جديدة)</span>
            </a>
          </span>
        ) : (
          <span className="font-normal text-base-content/70">{emptyText}</span>
        )}
      </dd>
    </div>
  );
}
