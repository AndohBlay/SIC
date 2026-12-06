import { useState } from "react";
import { formatDate, money, num } from "../format.js";

const sum = (rows, k) => rows.reduce((s, r) => s + num(r[k]), 0);

export default function ServiceTable({ rows, canWrite, onEdit, onDelete }) {
  const [armed, setArmed] = useState(null);

  if (!rows.length) {
    return (
      <div className="card empty">
        {canWrite ? "No services recorded yet. Fill in the form above and save the first Sunday." : "No services recorded yet."}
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
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Offering</th>
            <th>Thanksgiving</th>
            <th>Tithe</th>
            <th>Sunday School</th>
            <th>Total</th>
            {canWrite && <th />}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                {formatDate(r.service_date)}
                {r.note && <span className="flag">{r.note}</span>}
              </td>
              {["offering", "thanksgiving", "tithe", "sunday_school"].map((k) => (
                <td key={k}>{num(r[k]) ? money(r[k]) : "–"}</td>
              ))}
              <td className="tot">{money(r.total)}</td>
              {canWrite && (
                <td className="act">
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
            <td>All services shown</td>
            <td>{money(sum(rows, "offering"))}</td>
            <td>{money(sum(rows, "thanksgiving"))}</td>
            <td>{money(sum(rows, "tithe"))}</td>
            <td>{money(sum(rows, "sunday_school"))}</td>
            <td>{money(sum(rows, "total"))}</td>
            {canWrite && <td />}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
