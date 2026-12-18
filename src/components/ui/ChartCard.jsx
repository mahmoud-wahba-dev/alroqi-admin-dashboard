/**
 * The frame of every chart: title and subtitle, an optional legend on its own
 * line under them (so two chart cards in a row keep the same header height,
 * whatever their width), then the chart.
 */
export default function ChartCard({ title, subtitle, legend, loading, className = "", children }) {
  return (
    <section className={`surface flex min-w-0 flex-col ${className}`}>
      <header className="min-w-0 px-5 pt-4">
        <h2 className="text-base font-bold">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-base-content/70">{subtitle}</p>}
        {legend && !loading && <div className="chart-legend mt-3">{legend}</div>}
      </header>
      <div className="min-w-0 grow px-5 pt-4 pb-5">
        {loading ? (
          <div role="status" aria-label="جارٍ التحميل" className="space-y-3 pt-2">
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-5/6" />
            <div className="skeleton h-3 w-2/3" />
            <div className="skeleton h-3 w-3/4" />
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

/** One legend entry: a key shaped like the mark (a line for lines, a square for bars). */
export function LegendItem({ color, shape = "box", children }) {
  return (
    <span className="chart-legend__item">
      <span className="chart-key" data-shape={shape} style={{ "--key": color }} aria-hidden="true" />
      {children}
    </span>
  );
}
