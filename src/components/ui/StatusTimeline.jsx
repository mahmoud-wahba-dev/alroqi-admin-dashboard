import { useRef } from "react";
import { gsap, useGSAP, ease, dur } from "../../lib/gsap.js";
import { formatDateTime } from "../../utils/format.js";
import { REQUEST_STATUS } from "../../utils/requestStatus.js";

/**
 * Animated horizontal lifecycle for a maintenance request's status history.
 * Focal motion: the rail draws across, then steps cascade in along the path.
 */
export default function StatusTimeline({ history = [], labels = {} }) {
  const root = useRef(null);
  const count = history.length;
  const last = count - 1;

  useGSAP(
    () => {
      if (!count) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: ease.out } });
        tl.fromTo(
          ".status-timeline__fill",
          { scaleX: 0 },
          { scaleX: 1, duration: dur.focal },
        ).from(
          ".status-timeline__step",
          {
            autoAlpha: 0,
            y: 12,
            duration: dur.layout,
            stagger: { amount: Math.min(0.5, count * 0.07) },
          },
          "-=0.45",
        ).from(
          ".status-timeline__marker",
          {
            scale: 0.55,
            duration: dur.state,
            stagger: { amount: Math.min(0.5, count * 0.07) },
            ease: ease.out,
          },
          "<",
        );
      });

      return () => mm.revert();
    },
    { scope: root, dependencies: [history], revertOnUpdate: true },
  );

  if (!count) return null;

  return (
    <div className="panel" ref={root}>
      <h2 className="panel-title">سجل الحالات</h2>
      <div className="status-timeline">
        <div className="status-timeline__rail" aria-hidden="true">
          <span className="status-timeline__fill" />
        </div>
        <ol className="status-timeline__list" aria-label="رحلة حياة الطلب">
          {history.map((h, i) => {
            const tone = REQUEST_STATUS[h.to_status]?.tone || "info";
            const isCurrent = i === last;
            const label = labels[h.to_status] || REQUEST_STATUS[h.to_status]?.label || h.to_status;
            return (
              <li
                key={`${h.to_status}-${h.created_at}-${i}`}
                className={`status-timeline__step${isCurrent ? " is-current" : ""}`}
                data-tone={tone}
              >
                <span className="status-timeline__marker" aria-hidden="true">
                  {i + 1}
                </span>
                <div className="status-timeline__body">
                  <span className="status-timeline__label">{label}</span>
                  <time className="status-timeline__time" dateTime={h.created_at}>
                    {formatDateTime(h.created_at)}
                  </time>
                  {isCurrent && <span className="status-timeline__now">الحالية</span>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
