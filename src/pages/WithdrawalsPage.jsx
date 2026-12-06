import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { canWrite as roleCanWrite } from "../roles.js";
import { WITHDRAWAL_CATEGORIES, money, num } from "../format.js";
import PageHead from "../components/PageHead.jsx";
import WithdrawalForm from "../components/WithdrawalForm.jsx";
import WithdrawalTable from "../components/WithdrawalTable.jsx";

export default function WithdrawalsPage({ user }) {
  const canWrite = roleCanWrite(user);
  const [year, setYear] = useState("");
  const [years, setYears] = useState([]);
  const [rows, setRows] = useState([]);
  const [balance, setBalance] = useState(null);
  const [editing, setEditing] = useState(null);
  const [state, setState] = useState({ loading: true, error: "" });

  const load = useCallback(async () => {
    try {
      const [list, all, bal] = await Promise.all([api.withdrawals(year), api.withdrawals(), api.balance()]);
      setRows(list);
      setBalance(bal);
      setYears([...new Set(all.map((w) => w.withdrawal_date.slice(0, 4)))].sort().reverse());
      setState({ loading: false, error: "" });
    } catch (err) {
      setState({ loading: false, error: err.message });
    }
  }, [year]);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(id) {
    try {
      await api.deleteWithdrawal(id);
      if (editing && editing.id === id) setEditing(null);
      await load();
    } catch (err) {
      setState((s) => ({ ...s, error: err.message }));
    }
  }

  const totalShown = rows.reduce((s, r) => s + num(r.amount), 0);
  const byCategory = WITHDRAWAL_CATEGORIES.map((c) => [c, rows.filter((r) => r.category === c).reduce((s, r) => s + num(r.amount), 0)]).filter(
    ([, v]) => v > 0
  );

  return (
    <div className="stack wide">
      <PageHead title="Withdrawals" sub="Money taken out of the church funds, in Ghana cedis (GH₵)">
        <label htmlFor="w-year" className="inline">
          Show
          <select id="w-year" value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="">All years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </PageHead>

      {state.error && (
        <div className="msg err" role="alert">
          {state.error.includes("withdrawals")
            ? "Withdrawals are not set up in the database yet. Run withdrawals.sql in Supabase."
            : state.error}
        </div>
      )}

      {!state.loading && balance && (
        <section className="tiles" aria-label="Totals">
          <div className="tile">
            <div className="k">Withdrawn {year ? `in ${year}` : "so far"}</div>
            <div className="v">GH₵ {money(totalShown)}</div>
            <div className="n">
              {rows.length} {rows.length === 1 ? "withdrawal" : "withdrawals"}
            </div>
          </div>
          <div className="tile">
            <div className="k">Money on hand</div>
            <div className="v" style={balance.balance < 0 ? { color: "var(--danger)" } : undefined}>
              GH₵ {money(balance.balance)}
            </div>
            <div className="n">
              received {money(balance.received)} · withdrawn {money(balance.withdrawn)}
            </div>
          </div>
        </section>
      )}

      {canWrite ? (
        <WithdrawalForm
          editing={editing}
          available={balance ? balance.balance : 0}
          onSaved={async () => {
            setEditing(null);
            await load();
          }}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <p className="muted">View only. The treasurer records withdrawals.</p>
      )}

      {byCategory.length > 0 && (
        <div className="card">
          <h2 className="eyebrow">Where it went</h2>
          <div className="tablewrap flat">
            <table className="small">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Total (GH₵)</th>
                </tr>
              </thead>
              <tbody>
                {byCategory.map(([c, v]) => (
                  <tr key={c}>
                    <td>{c}</td>
                    <td className="tot">{money(v)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!state.loading && (
        <WithdrawalTable
          rows={rows}
          canWrite={canWrite}
          onEdit={(r) => {
            setEditing(r);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onDelete={remove}
        />
      )}
    </div>
  );
}
