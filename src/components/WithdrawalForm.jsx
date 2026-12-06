import { useEffect, useState } from "react";
import { api } from "../api.js";
import { WITHDRAWAL_CATEGORIES, formatDate, money, num, today } from "../format.js";

const EMPTY = () => ({ withdrawal_date: today(), amount: "", purpose: "", category: "Other", approved_by: "", receipt_no: "" });

export default function WithdrawalForm({ editing, available, onSaved, onCancel }) {
  const [f, setF] = useState(EMPTY());
  const [msg, setMsg] = useState({ text: "", err: false });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (editing) {
      setF({
        withdrawal_date: editing.withdrawal_date,
        amount: num(editing.amount) || "",
        purpose: editing.purpose,
        category: editing.category,
        approved_by: editing.approved_by || "",
        receipt_no: editing.receipt_no || "",
      });
      setMsg({ text: "", err: false });
    } else {
      setF(EMPTY());
    }
  }, [editing]);

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const amount = num(f.amount);
  // When editing, the old amount goes back into the pot before the new one is taken out.
  const room = num(available) + (editing ? num(editing.amount) : 0);
  const over = amount > 0 && amount > room;

  async function submit(e) {
    e.preventDefault();
    if (!f.withdrawal_date) return setMsg({ text: "Pick the date.", err: true });
    if (amount <= 0) return setMsg({ text: "Enter the amount taken out.", err: true });
    if (!f.purpose.trim()) return setMsg({ text: "Say what the money was used for.", err: true });
    const body = {
      withdrawal_date: f.withdrawal_date,
      amount,
      purpose: f.purpose.trim(),
      category: f.category,
      approved_by: f.approved_by.trim(),
      receipt_no: f.receipt_no.trim(),
    };
    setBusy(true);
    try {
      if (editing) await api.updateWithdrawal(editing.id, body);
      else await api.createWithdrawal(body);
      setMsg({ text: `Saved ${formatDate(body.withdrawal_date)}.`, err: false });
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
      <h2 className="eyebrow">{editing ? `Editing ${formatDate(editing.withdrawal_date)}` : "Record a withdrawal"}</h2>
      <div className="grid">
        <label htmlFor="w-date">
          Date
          <input id="w-date" type="date" value={f.withdrawal_date} onChange={set("withdrawal_date")} required />
        </label>
        <label htmlFor="w-amount">
          Amount (GH₵)
          <input
            id="w-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={f.amount}
            onChange={set("amount")}
          />
        </label>
        <label htmlFor="w-cat">
          Category
          <select id="w-cat" value={f.category} onChange={set("category")}>
            {WITHDRAWAL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="w-approved">
          Approved by
          <input id="w-approved" type="text" maxLength={120} placeholder="e.g. Pastor" value={f.approved_by} onChange={set("approved_by")} />
        </label>
        <label htmlFor="w-receipt">
          Receipt no. (optional)
          <input id="w-receipt" type="text" maxLength={60} value={f.receipt_no} onChange={set("receipt_no")} />
        </label>
      </div>
      <label htmlFor="w-purpose">
        What the money was used for
        <input
          id="w-purpose"
          type="text"
          maxLength={200}
          placeholder="e.g. Fuel for the generator"
          value={f.purpose}
          onChange={set("purpose")}
          required
        />
      </label>
      {over && (
        <div className="msg err" role="status">
          This is more than the money on hand (GH₵ {money(room)}). You can still save it, but check the amount.
        </div>
      )}
      <div className="row between">
        <div className="live">
          Money on hand <b>GH₵ {money(room)}</b>
        </div>
        <div className="row">
          {editing && (
            <button type="button" onClick={onCancel}>
              Cancel edit
            </button>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Saving…" : editing ? "Save changes" : "Save withdrawal"}
          </button>
        </div>
      </div>
      <div className={`msg${msg.err ? " err" : ""}`} role="status">
        {msg.text}
      </div>
    </form>
  );
}
