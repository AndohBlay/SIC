import { useEffect, useState } from "react";
import { api } from "../api.js";
import { formatDate, lastSunday, money, num } from "../format.js";

const EMPTY = () => ({
  service_date: lastSunday(),
  offering: "",
  thanksgiving: "",
  tithe: "",
  sunday_school: "",
  note: "",
});

export default function ServiceForm({ editing, onSaved, onCancel }) {
  const [f, setF] = useState(EMPTY());
  const [msg, setMsg] = useState({ text: "", err: false });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (editing) {
      setF({
        service_date: editing.service_date,
        offering: num(editing.offering) || "",
        thanksgiving: num(editing.thanksgiving) || "",
        tithe: num(editing.tithe) || "",
        sunday_school: num(editing.sunday_school) || "",
        note: editing.note || "",
      });
      setMsg({ text: "", err: false });
    } else {
      setF(EMPTY());
    }
  }, [editing]);

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const total = num(f.offering) + num(f.thanksgiving) + num(f.tithe) + num(f.sunday_school);

  async function submit(e) {
    e.preventDefault();
    if (!f.service_date) return setMsg({ text: "Pick the service date.", err: true });
    if (total <= 0) return setMsg({ text: "Enter at least one amount.", err: true });
    const body = {
      service_date: f.service_date,
      offering: num(f.offering),
      thanksgiving: num(f.thanksgiving),
      tithe: num(f.tithe),
      sunday_school: num(f.sunday_school),
      note: f.note.trim(),
    };
    setBusy(true);
    try {
      if (editing) await api.updateService(editing.id, body);
      else await api.createService(body);
      setMsg({ text: `Saved ${formatDate(body.service_date)}.`, err: false });
      setF(EMPTY());
      await onSaved();
    } catch (err) {
      setMsg({ text: err.message, err: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card stack" onSubmit={submit} autoComplete="off">
      <h2 className="eyebrow">{editing ? `Editing ${formatDate(editing.service_date)}` : "Record a service"}</h2>
      <div className="grid">
        <label htmlFor="f-date">
          Service date
          <input id="f-date" type="date" value={f.service_date} onChange={set("service_date")} required />
        </label>
        {[
          ["offering", "Offering"],
          ["thanksgiving", "Thanksgiving"],
          ["tithe", "Tithe"],
          ["sunday_school", "Sunday School"],
        ].map(([k, label]) => (
          <label key={k} htmlFor={`f-${k}`}>
            {label}
            <input
              id={`f-${k}`}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={f[k]}
              onChange={set(k)}
            />
          </label>
        ))}
      </div>
      <label htmlFor="f-note">
        Note (optional)
        <input
          id="f-note"
          type="text"
          maxLength={300}
          placeholder="e.g. special service, counted by two people"
          value={f.note}
          onChange={set("note")}
        />
      </label>
      <div className="row between">
        <div className="live">
          Total <b>GH₵ {money(total)}</b>
        </div>
        <div className="row">
          {editing && (
            <button type="button" onClick={onCancel}>
              Cancel edit
            </button>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Saving…" : editing ? "Save changes" : "Save service"}
          </button>
        </div>
      </div>
      <div className={`msg${msg.err ? " err" : ""}`} role="status">
        {msg.text}
      </div>
    </form>
  );
}
