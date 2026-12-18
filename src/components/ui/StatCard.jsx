import { Link } from "react-router-dom";

/**
 * One headline number: its title and icon, the value with its unit, and a
 * caption under a hairline. With `to`, the whole card links to the list
 * behind the number.
 */
export default function StatCard({ title, icon: Icon, tone, value, unit, caption, to, loading }) {
  const body = (
    <>
      <div className="stat-card__head">
        <span className="stat-card__title">{title}</span>
        {Icon && (
          <span className="icon-chip" data-tone={tone} aria-hidden="true">
            <Icon size={19} />
          </span>
        )}
      </div>
      <div className="stat-card__value">
        {loading ? (
          <span className="skeleton h-8 w-20" />
        ) : (
          <>
            <span className="stat-card__number">{value}</span>
            {unit && <span className="stat-card__unit">{unit}</span>}
          </>
        )}
      </div>
      <p className="stat-card__caption">
        {loading ? <span className="skeleton block h-3.5 w-3/4" /> : caption}
      </p>
    </>
  );

  return to ? (
    <Link to={to} className="surface stat-card">{body}</Link>
  ) : (
    <div className="surface stat-card">{body}</div>
  );
}
