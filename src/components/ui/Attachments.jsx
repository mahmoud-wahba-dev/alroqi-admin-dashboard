import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, ImageOff, Play, X } from "lucide-react";

const EXPIRED = "انتهت صلاحية الرابط — أعد تحميل الصفحة";

const isVideo = (item) => item.media_type === "video";
const kindLabel = (item) => (isVideo(item) ? "فيديو" : "صورة");

// `#t=0.1` makes the browser paint the first frame, so a video tile isn't blank.
const posterSrc = (src) => (src.includes("#") ? src : `${src}#t=0.1`);

const isRtl = (el) => getComputedStyle(el).direction === "rtl";

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Still frame of an attachment, used for the grid tiles and the strip in the viewer.
function Thumb({ item, failed, onFail }) {
  if (failed) {
    return (
      <span className="attachment-thumb__expired">
        <ImageOff size={18} aria-hidden="true" />
        <span className="attachment-thumb__expired-text">انتهت صلاحية الرابط</span>
      </span>
    );
  }
  if (isVideo(item)) {
    return (
      <>
        <video
          src={posterSrc(item.image)}
          preload="metadata"
          muted
          playsInline
          tabIndex={-1}
          aria-hidden="true"
          className="attachment-thumb__media"
          onError={onFail}
        />
        <span className="attachment-thumb__play" aria-hidden="true">
          <Play size={16} fill="currentColor" />
        </span>
      </>
    );
  }
  return <img src={item.image} alt="" loading="lazy" className="attachment-thumb__media" onError={onFail} />;
}

// Photos and videos the customer attached in the app (`request.photos`).
// Clicking one opens a full-screen viewer that slides between all of them.
export default function Attachments({ items: list }) {
  const items = list ?? [];
  const total = items.length;

  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const stripRef = useRef(null);
  const swipeRef = useRef(null);
  const swipedRef = useRef(false);

  const [current, setCurrent] = useState(null);
  // Signed links expire; remember which ones failed so tile and viewer agree.
  const [failed, setFailed] = useState(() => new Set());

  const item = current === null ? null : items[current];
  const markFailed = (src) => setFailed((prev) => (prev.has(src) ? prev : new Set(prev).add(src)));

  function open(index) {
    setCurrent(index);
    dialogRef.current?.showModal();
    closeRef.current?.focus();
  }

  function go(step) {
    if (total < 2) return;
    setCurrent((i) => (i + step + total) % total);
  }

  // Arrow keys follow the reading direction: in Arabic, ← is "next".
  function onKeyDown(e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.target instanceof HTMLVideoElement) return; // let the player seek
    e.preventDefault();
    const forward = (e.key === "ArrowLeft") === isRtl(e.currentTarget);
    go(forward ? 1 : -1);
  }

  // Touch swipe on the stage. Swiping toward the reading direction goes forward.
  function onPointerDown(e) {
    swipedRef.current = false;
    if (e.pointerType === "mouse" || e.target instanceof HTMLVideoElement) return;
    swipeRef.current = { x: e.clientX, y: e.clientY };
  }
  function onPointerUp(e) {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
    swipedRef.current = true;
    go((dx > 0) === isRtl(e.currentTarget) ? 1 : -1);
  }

  // A click on the empty area around the media closes the viewer.
  function onStageClick(e) {
    if (swipedRef.current) {
      swipedRef.current = false;
      return;
    }
    if (e.target === e.currentTarget) dialogRef.current?.close();
  }

  // Keep the active thumbnail visible in the strip.
  useEffect(() => {
    if (current === null) return;
    stripRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [current]);

  return (
    <section className="panel" aria-labelledby="attachments-title">
      <h2 id="attachments-title" className="panel-title">
        المرفقات{total > 0 && <span className="ms-1 text-base-content/60">({total})</span>}
      </h2>

      {total === 0 ? (
        <p className="px-5 py-4 text-sm text-base-content/70">لم يرفق العميل صوراً أو فيديو.</p>
      ) : (
        <ul className="attachment-grid">
          {items.map((it, index) => (
            <li key={it.id ?? it.image}>
              <button
                type="button"
                className="attachment-thumb attachment-tile"
                onClick={() => open(index)}
                aria-label={`عرض ${kindLabel(it)} ${index + 1} من ${total}`}
              >
                <Thumb item={it} failed={failed.has(it.image)} onFail={() => markFailed(it.image)} />
                {isVideo(it) && <span className="attachment-tile__badge">فيديو</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        className="lightbox"
        aria-label="عرض المرفقات"
        onClose={() => setCurrent(null)}
        onKeyDown={onKeyDown}
      >
        <div className="lightbox__bar">
          {item && !failed.has(item.image) ? (
            <a
              href={item.image}
              target="_blank"
              rel="noopener noreferrer"
              className="lightbox__icon-btn"
              title="فتح في تبويب جديد"
            >
              <ExternalLink size={18} aria-hidden="true" />
              <span className="sr-only">فتح في تبويب جديد</span>
            </a>
          ) : (
            <span className="lightbox__icon-btn invisible" aria-hidden="true" />
          )}
          <p className="lightbox__counter" aria-live="polite">
            {item && (
              <>
                {kindLabel(item)} <bdi>{current + 1}</bdi> من <bdi>{total}</bdi>
              </>
            )}
          </p>
          <button ref={closeRef} type="button" className="lightbox__icon-btn" title="إغلاق" onClick={() => dialogRef.current?.close()}>
            <X size={20} aria-hidden="true" />
            <span className="sr-only">إغلاق</span>
          </button>
        </div>

        <div
          className="lightbox__stage"
          onClick={onStageClick}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { swipeRef.current = null; }}
        >
          {item &&
            (failed.has(item.image) ? (
              <div key={current} className="lightbox__media lightbox__expired">
                <ImageOff size={28} aria-hidden="true" />
                {EXPIRED}
              </div>
            ) : isVideo(item) ? (
              <video
                key={current}
                src={item.image}
                controls
                playsInline
                preload="metadata"
                aria-label={`${kindLabel(item)} ${current + 1}`}
                className="lightbox__media"
                onError={() => markFailed(item.image)}
              />
            ) : (
              <img
                key={current}
                src={item.image}
                alt={`${kindLabel(item)} ${current + 1}`}
                draggable={false}
                className="lightbox__media"
                onError={() => markFailed(item.image)}
              />
            ))}

          {item && total > 1 && (
            <>
              <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => go(-1)}>
                <ChevronLeft size={24} className="rtl:-scale-x-100" aria-hidden="true" />
                <span className="sr-only">السابق</span>
              </button>
              <button type="button" className="lightbox__nav lightbox__nav--next" onClick={() => go(1)}>
                <ChevronRight size={24} className="rtl:-scale-x-100" aria-hidden="true" />
                <span className="sr-only">التالي</span>
              </button>
            </>
          )}
        </div>

        {item && total > 1 && (
          <ul ref={stripRef} className="lightbox__strip" aria-label="كل المرفقات">
            {items.map((it, index) => (
              <li key={it.id ?? it.image}>
                <button
                  type="button"
                  className="attachment-thumb lightbox__strip-thumb"
                  aria-current={index === current}
                  aria-label={`${kindLabel(it)} ${index + 1}`}
                  onClick={() => setCurrent(index)}
                >
                  <Thumb item={it} failed={failed.has(it.image)} onFail={() => markFailed(it.image)} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </dialog>
    </section>
  );
}
