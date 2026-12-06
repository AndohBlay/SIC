import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { canWrite as roleCanWrite } from "../roles.js";
import PageHead from "../components/PageHead.jsx";
import Summary from "../components/Summary.jsx";
import ServiceForm from "../components/ServiceForm.jsx";
import ServiceTable from "../components/ServiceTable.jsx";

export default function LedgerPage({ user }) {
  const canWrite = roleCanWrite(user);
  const [year, setYear] = useState("");
  const [years, setYears] = useState([]);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [balance, setBalance] = useState(null);
  const [editing, setEditing] = useState(null);
  const [state, setState] = useState({ loading: true, error: "" });

  const load = useCallback(async () => {
    try {
      const [list, sum, all, bal] = await Promise.all([
        api.services(year),
        api.summary(year),
        api.services(), // used only to build the year list
        api.balance().catch(() => null), // the ledger still works if withdrawals are not set up yet
      ]);
      setRows(list);
      setSummary(sum);
      setBalance(bal);
      setYears([...new Set(all.map((s) => s.service_date.slice(0, 4)))].sort().reverse());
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
      await api.deleteService(id);
      if (editing && editing.id === id) setEditing(null);
      await load();
    } catch (err) {
      setState((s) => ({ ...s, error: err.message }));
    }
  }

  return (
    <div className="stack wide">
      <PageHead title="Sunday offering ledger" sub="Amounts are in Ghana cedis (GH₵)">
        <label htmlFor="year" className="inline">
          Show
          <select id="year" value={year} onChange={(e) => setYear(e.target.value)}>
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
          {state.error}
        </div>
      )}

      {state.loading ? <div className="muted">Loading records…</div> : <Summary summary={summary} balance={balance} />}

      {canWrite ? (
        <ServiceForm
          editing={editing}
          onSaved={async () => {
            setEditing(null);
            await load();
          }}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <p className="muted">View only. The treasurer records new services.</p>
      )}

      {!state.loading && (
        <ServiceTable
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
