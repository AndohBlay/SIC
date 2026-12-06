import { formatMonth, money, num } from "../format.js";

const CATS = [
  ["offering", "Offering", "var(--c-offering)"],
  ["thanksgiving", "Thanksgiving", "var(--c-thanks)"],
  ["tithe", "Tithe", "var(--c-tithe)"],
  ["sunday_school", "Sunday School", "var(--c-school)"],
];

export default function Summary({ summary, balance }) {
  if (!summary) return null;
  const total = num(summary.total);
  const months = summary.by_month;
  const thisMonth = months.length ? months[months.length - 1] : null;

  return (
    <section aria-label="Totals" className="stack">
      <div className="tiles">
        {balance && (
          <div className="tile">
            <div className="k">Money on hand</div>
            <div className="v" style={balance.balance < 0 ? { color: "var(--danger)" } : undefined}>
              GH₵ {money(balance.balance)}
            </div>
            <div className="n">
              received {money(balance.received)} · withdrawn {money(balance.withdrawn)}
            </div>
          </div>
        )}
        <div className="tile">
          <div className="k">Total recorded</div>
          <div className="v">GH₵ {money(summary.total)}</div>
          <div className="n">
            {summary.services} {summary.services === 1 ? "service" : "services"}
          </div>
        </div>
        <div className="tile">
          <div className="k">Average per service</div>
          <div className="v">GH₵ {money(summary.average_per_service)}</div>
          <div className="n">across the period shown</div>
        </div>
        <div className="tile">
          <div className="k">{thisMonth ? formatMonth(thisMonth.month) : "Latest month"}</div>
          <div className="v">GH₵ {money(thisMonth ? thisMonth.total : 0)}</div>
          <div className="n">
            {thisMonth ? `${thisMonth.services} ${thisMonth.services === 1 ? "service" : "services"}` : "no records yet"}
          </div>
        </div>
      </div>

      {total > 0 && (
        <div className="card">
          <h2 className="eyebrow">Where the money comes from</h2>
          <div className="bar" role="img" aria-label="Share of each category">
            {CATS.map(([key, label, color]) => {
              const v = num(summary.by_category[key]);
              return v ? <span key={key} title={label} style={{ width: `${(v / total) * 100}%`, background: color }} /> : null;
            })}
          </div>
          <div className="legend">
            {CATS.map(([key, label, color]) => {
              const v = num(summary.by_category[key]);
              if (!v) return null;
              return (
                <div key={key}>
                  <i style={{ background: color }} />
                  {label} <b>{money(v)} ({Math.round((v / total) * 100)}%)</b>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {months.length > 0 && (
        <div className="card">
          <h2 className="eyebrow">By month</h2>
          <div className="tablewrap flat">
            <table className="small">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Services</th>
                  <th>Total (GH₵)</th>
                </tr>
              </thead>
              <tbody>
                {[...months].reverse().map((m) => (
                  <tr key={m.month}>
                    <td>{formatMonth(m.month)}</td>
                    <td>{m.services}</td>
                    <td className="tot">{money(m.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
