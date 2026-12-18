import { useState } from "react";
import { formatNumber } from "../../utils/format.js";
import { formatTick, isRtl, labelWidth, niceTicks, stepFromKey, useElementWidth } from "./chartUtils.js";

// Room around the plot: tick labels on the axis side, month names below.
const PAD = { top: 16, bottom: 30, axis: 44, edge: 16 };
const LINE_INSET = 14; // keeps the first and last dots off the plot's edges
const END_LABEL_ROOM = 36;
const BAR_MAX = 24;
const BAR_GAP = 2;

// A column with a rounded data end and a square baseline.
function columnPath(x, y, w, h, r = 4) {
  if (h <= 0) return "";
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

/**
 * A chart over time: `kind="line"` for trends, `kind="column"` for counts per
 * period. Time runs from the axis side, so in RTL the oldest period is on the
 * right. Hover or the arrow keys show every series at one period; the same
 * numbers are in a table for screen readers.
 *
 * categories: [{ key, axisLabel, shortLabel?, fullLabel }]
 *   shortLabel is shown instead of axisLabel when the axis labels would touch.
 * series:     [{ key, label, color, values: number[], muted? }]
 */
export default function TimeChart({
  kind = "line",
  categories,
  series,
  label,
  caption,
  categoryHeader,
  formatValue = formatNumber,
  unit = "",
  height = 220,
  integer = true,
  endLabels = false,
}) {
  const [ref, width] = useElementWidth();
  const [active, setActive] = useState(null);
  const rtl = isRtl();
  const n = categories.length;
  const line = kind === "line";

  const ticks = niceTicks(Math.max(0, ...series.flatMap((s) => s.values)), { integer });
  const top = ticks[ticks.length - 1];
  const edge = line && endLabels ? END_LABEL_ROOM : PAD.edge;
  const plotW = Math.max(0, width - PAD.axis - edge);
  const plotH = height - PAD.top - PAD.bottom;
  const baseY = PAD.top + plotH;
  const start = rtl ? width - PAD.axis : PAD.axis;
  const dir = rtl ? -1 : 1;
  const band = n ? plotW / n : 0;
  const step = n > 1 ? (plotW - LINE_INSET * 2) / (n - 1) : 0;

  const yAt = (v) => baseY - (top ? (v / top) * plotH : 0);
  const xAt = (i) => (line ? start + dir * (LINE_INSET + i * step) : start + dir * (i + 0.5) * band);
  const clamp = (i) => Math.min(n - 1, Math.max(0, i));

  // Axis labels must not touch: switch to the short labels, and if they still
  // don't fit, label every other period (the tooltip always names it).
  const spacing = line ? step : band;
  const fits = (key) => categories.every((c) => labelWidth(c[key] ?? c.axisLabel) + 8 <= spacing);
  const labelKey = fits("axisLabel") || !categories.some((c) => c.shortLabel) ? "axisLabel" : "shortLabel";
  const labelEvery = n < 2 || fits(labelKey) ? 1 : 2;

  function indexAt(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const along = (event.clientX - rect.left - start) * dir;
    return clamp(line ? Math.round((along - LINE_INSET) / (step || 1)) : Math.floor(along / (band || 1)));
  }

  function onKeyDown(event) {
    const move = stepFromKey(event, rtl);
    if (!move) return;
    event.preventDefault();
    setActive((i) => clamp((i ?? n - 1) + move));
  }

  // Columns sit side by side inside their period, first series on the axis side.
  const k = series.length;
  const barW = Math.min(BAR_MAX, Math.max(4, (band * 0.62 - BAR_GAP * (k - 1)) / k));
  const groupW = k * barW + (k - 1) * BAR_GAP;
  const barX = (i, j) =>
    rtl ? xAt(i) + groupW / 2 - (j + 1) * barW - j * BAR_GAP : xAt(i) - groupW / 2 + j * (barW + BAR_GAP);

  // End labels only when they sit well apart; otherwise the legend and tooltip carry them.
  const labelled = line && endLabels ? series.filter((s) => !s.muted) : [];
  const endYs = labelled.map((s) => yAt(s.values[n - 1]));
  const showEndLabels = endYs.every((y, i) => endYs.every((other, j) => i === j || Math.abs(y - other) >= 14));

  const x = active == null ? 0 : xAt(active);
  // The tooltip sits on whichever side of the period has more room. The SVG is
  // drawn in physical pixels, so it is placed with `left`.
  const tipStyle = x > width / 2
    ? { left: x - 12, top: PAD.top, transform: "translateX(-100%)" }
    : { left: x + 12, top: PAD.top };

  return (
    <div ref={ref} className="min-w-0">
      <div
        className="chart-frame"
        role="img"
        aria-label={label}
        tabIndex={0}
        style={{ height }}
        onKeyDown={onKeyDown}
        onFocus={() => setActive((i) => i ?? n - 1)}
        onBlur={() => setActive(null)}
      >
        {width > 0 && (
          <svg
            className="chart-svg"
            width={width}
            height={height}
            direction="ltr"
            aria-hidden="true"
            onPointerMove={(e) => setActive(indexAt(e))}
            onPointerLeave={() => setActive(null)}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line className={t === 0 ? "chart-baseline" : "chart-grid"} x1={start} x2={start + dir * plotW} y1={yAt(t)} y2={yAt(t)} />
                <text x={start - dir * 8} y={yAt(t)} dy="0.32em" textAnchor={rtl ? "start" : "end"}>
                  {formatTick(t, top)}
                </text>
              </g>
            ))}

            {!line && active != null && (
              <rect
                x={xAt(active) - band / 2}
                y={PAD.top}
                width={band}
                height={plotH}
                rx={6}
                fill="var(--color-base-content)"
                opacity={0.05}
              />
            )}

            {categories.map((c, i) =>
              (n - 1 - i) % labelEvery === 0 || i === active ? (
                <text
                  key={c.key}
                  x={xAt(i)}
                  y={height - 8}
                  textAnchor="middle"
                  style={i === active ? { fill: "var(--color-base-content)", fontWeight: 700 } : undefined}
                >
                  {c[labelKey] ?? c.axisLabel}
                </text>
              ) : null,
            )}

            {!line &&
              series.map((s, j) =>
                s.values.map((v, i) => (
                  <path
                    key={`${s.key}-${i}`}
                    className="chart-col"
                    d={columnPath(barX(i, j), yAt(v), barW, baseY - yAt(v))}
                    fill={s.color}
                    style={{ transformOrigin: `0 ${baseY}px` }}
                  />
                )),
              )}

            {line && active != null && (
              <line className="chart-crosshair" x1={x} x2={x} y1={PAD.top} y2={baseY} />
            )}

            {line &&
              series.map((s, j) => {
                const points = s.values.map((v, i) => `${xAt(i)},${yAt(v)}`);
                return (
                  <g key={s.key}>
                    {j === 0 && (
                      <path
                        d={`M${points.join("L")}L${xAt(n - 1)},${baseY}L${xAt(0)},${baseY}Z`}
                        fill={s.color}
                        opacity={0.1}
                      />
                    )}
                    <path
                      className="chart-line"
                      d={`M${points.join("L")}`}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      pathLength={1}
                    />
                    {s.values.map((v, i) => (
                      <circle
                        key={i}
                        cx={xAt(i)}
                        cy={yAt(v)}
                        r={i === active ? 5 : 4}
                        fill={s.color}
                        stroke="var(--color-base-100)"
                        strokeWidth={2}
                      />
                    ))}
                  </g>
                );
              })}

            {showEndLabels &&
              labelled.map((s, i) => (
                <text
                  key={s.key}
                  className="chart-end-label"
                  x={xAt(n - 1) + dir * 10}
                  y={endYs[i]}
                  dy="0.32em"
                  textAnchor={rtl ? "end" : "start"}
                >
                  {formatTick(s.values[n - 1])}
                </text>
              ))}
          </svg>
        )}

        {active != null && width > 0 && (
          <div className="chart-tooltip" style={tipStyle} aria-hidden="true">
            <div className="chart-tooltip__title">{categories[active].fullLabel}</div>
            {series.map((s) => (
              <div key={s.key} className="chart-tooltip__row">
                <span className="chart-key" data-shape={line ? "line" : "box"} style={{ "--key": s.color }} />
                <strong>
                  {formatValue(s.values[active])}
                  {unit && ` ${unit}`}
                </strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{categoryHeader}</th>
            {series.map((s) => <th key={s.key} scope="col">{s.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {categories.map((c, i) => (
            <tr key={c.key}>
              <th scope="row">{c.fullLabel}</th>
              {series.map((s) => (
                <td key={s.key}>{formatValue(s.values[i])}{unit && ` ${unit}`}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
