import { useState } from "react";
import { ImageOff } from "lucide-react";

const EXPIRED = "انتهت صلاحية الرابط — أعد تحميل الصفحة";

function Expired() {
  return (
    <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-box bg-base-200 p-3 text-center text-xs text-base-content/70">
      <ImageOff size={20} aria-hidden="true" />
      {EXPIRED}
    </div>
  );
}

function Video({ src, label }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Expired />;
  return (
    <video
      src={src}
      controls
      preload="metadata"
      aria-label={label}
      className="aspect-square w-full rounded-box bg-black object-contain"
      onError={() => setFailed(true)}
    />
  );
}

// The thumbnail links to the full-size image in a new tab.
function ImageTile({ src, label }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Expired />;
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className="block rounded-box focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <img
        src={src}
        alt={label}
        loading="lazy"
        className="aspect-square w-full rounded-box bg-base-200 object-cover"
        onError={() => setFailed(true)}
      />
    </a>
  );
}

// Photos and videos the customer attached in the app (`request.photos`).
export default function Attachments({ items: list }) {
  const items = list ?? [];
  return (
    <section className="panel" aria-labelledby="attachments-title">
      <h2 id="attachments-title" className="panel-title">
        المرفقات{items.length > 0 && <span className="ms-1 text-base-content/60">({items.length})</span>}
      </h2>
      {items.length === 0 ? (
        <p className="px-5 py-4 text-sm text-base-content/70">لم يرفق العميل صوراً أو فيديو.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 px-5 py-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item, index) => {
            const label = `${item.media_type === "video" ? "فيديو" : "مرفق"} رقم ${index + 1}`;
            return (
              <li key={item.id ?? item.image}>
                {item.media_type === "video" ? (
                  <Video src={item.image} label={label} />
                ) : (
                  <ImageTile src={item.image} label={label} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
