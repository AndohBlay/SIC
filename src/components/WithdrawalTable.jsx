import { useState } from "react";
import { formatDate, money, num } from "../format.js";

export default function WithdrawalTable({ rows, canWrite, onEdit, onDelete }) {
  const [armed, setArmed] = useState(null);

  if (!rows.length) {
    return (
      <div className="card empty">
        {canWrite ? "No withdrawals yet. Fill in the form above when money is taken out." : "No withdrawals recorded yet."}
      </div>
    );
  }

  function del(id) {
    if (armed === id) {
      setArmed(null);
      onDelete(id);
    } else {
      setArmed(id);
      setTimeout(() => setArmed((a) => (a === id ? null : a)), 4000);
    }
  }

  return (
    <div className="tablewrap">
      <table className="stacked">
        <thead>
          <tr>
            <th>Date</th>
            <th>Used for</th>
            <th>Category</th>
            <th>Approved by</th>
            <th>Amount</th>
            {canWrite && <th />}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td data-label="Date">{formatDate(r.withdrawal_date)}</td>
              <td data-label="Used for">
                {r.purpose}
                {r.receipt_no && <span className="flag">Receipt {r.receipt_no}</span>}
              </td>
              <td data-label="Category">{r.category}</td>
              <td data-label="Approved by">{r.approved_by || "–"}</td>
              <td data-label="Amount" className="tot">{money(r.amount)}</td>
              {canWrite && (
                <td data-label="Actions" className="act">
                  <button className="link" onClick={() => onEdit(r)}>
                    Edit
                  </button>
                  <button className="link danger" onClick={() => del(r.id)}>
                    {armed === r.id ? "Confirm delete" : "Delete"}
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>All withdrawals shown</td>
            <td />
            <td />
            <td />
            <td>{money(rows.reduce((s, r) => s + num(r.amount), 0))}</td>
            {canWrite && <td />}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
