import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import PageHead from "../components/PageHead.jsx";

const PAGE = 50;

const ACTIONS = {
  login_success: ["Signed in", "ok"],
  login_failed: ["Failed sign-in", "bad"],
  password_changed: ["Changed own password", "info"],
  password_reset: ["Reset a password", "info"],
  user_created: ["Added a user", "info"],
  user_updated: ["Changed a user", "info"],
  service_created: ["Recorded a service", "ok"],
  service_updated: ["Edited a service", "warn"],
  service_deleted: ["Deleted a service", "bad"],
  withdrawal_created: ["Recorded a withdrawal", "ok"],
  withdrawal_updated: ["Edited a withdrawal", "warn"],
  withdrawal_deleted: ["Deleted a withdrawal", "bad"],
};

const LABELS = {
  service_date: "Date",
  withdrawal_date: "Date",
  amount: "Amount",
  purpose: "For",
  category: "Category",
  approved_by: "Approved by",
  receipt_no: "Receipt no.",
  offering: "Offering",
  thanksgiving: "Thanksgiving",
  tithe: "Tithe",
  sunday_school: "Sunday School",
  note: "Note",
  role: "Role",
  is_active: "Active",
  full_name: "Name",
  reason: "Reason",
};

const show = (v) => (v === true ? "yes" : v === false ? "no" : v === "" ? "(empty)" : String(v));

function describe(raw) {
  if (!raw) return [];
  let d;
  try {
    d = JSON.parse(raw);
  } catch {
    return [raw];
  }
  const lines = [];
  const snap = (obj) =>
    Object.entries(obj)
      .filter(([k, v]) => k !== "service_date" && k !== "withdrawal_date" && v && v !== "0.00")
      .map(([k, v]) => `${LABELS[k] || k} ${v}`)
      .join(" · ");
  if (d.changes) {
    Object.entries(d.changes).forEach(([k, [a, b]]) => lines.push(`${LABELS[k] || k}: ${show(a)} → ${show(b)}`));
  }
  if (d.after) lines.push(snap(d.after));
  if (d.before) lines.push(`Was: ${snap(d.before)}`);
  Object.entries(d).forEach(([k, v]) => {
    if (["changes", "after", "before"].includes(k)) return;
    lines.push(`${LABELS[k] || k}: ${show(v)}`);
  });
  return lines.filter(Boolean);
}

const when = (iso) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function AuditPage() {
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(
    async (append) => {
      setLoading(true);
      try {
        const page = await api.audit({ category, q: term, limit: PAGE, offset: append ? items.length : 0 });
        setItems((prev) => (append ? [...prev, ...page.items] : page.items));
        setTotal(page.total);
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [category, term, items.length]
  );

  useEffect(() => {
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, term]);

  return (
    <div className="stack wide">
      <PageHead title="Audit log" sub="Who did what, and when. Entries cannot be edited or deleted from the app." />

      <div className="card row filters">
        <label htmlFor="a-cat" className="inline">
          Show
          <select id="a-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All activity</option>
            <option value="money">Money records</option>
            <option value="signin">Sign-ins</option>
            <option value="password">Passwords</option>
            <option value="users">Users</option>
          </select>
        </label>
        <label htmlFor="a-q" className="inline grow">
          Search
          <input id="a-q" type="search" placeholder="Name, username or date" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      {error && (
        <div className="msg err" role="alert">
          {error}
        </div>
      )}

      {!loading && !items.length && !error ? (
        <div className="card empty">Nothing recorded for this filter yet.</div>
      ) : (
        <div className="tablewrap">
          <table className="stacked audit">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>Action</th>
                <th>About</th>
                <th>Details</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => {
                const [label, tone] = ACTIONS[i.action] || [i.action, "info"];
                return (
                  <tr key={i.id}>
                    <td data-label="When" className="nowrap">{when(i.created_at)}</td>
                    <td data-label="Who" className="mono">{i.username || "unknown"}</td>
                    <td data-label="Action">
                      <span className={`badge ${tone}`}>{label}</span>
                    </td>
                    <td data-label="About" className="mono">{i.target || "–"}</td>
                    <td data-label="Details" className="details">
                      {describe(i.details).map((l, n) => (
                        <div key={n}>{l}</div>
                      ))}
                    </td>
                    <td data-label="IP" className="mono muted">{i.ip || "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="row between">
        <span className="muted">
          {loading ? "Loading…" : `Showing ${items.length} of ${total}`}
        </span>
        {items.length < total && (
          <button onClick={() => load(true)} disabled={loading}>
            Load more
          </button>
        )}
      </div>
    </div>
  );
}
