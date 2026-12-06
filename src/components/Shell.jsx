import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";
import { ROLE_LABEL, isStaff } from "../roles.js";
import LedgerPage from "../pages/LedgerPage.jsx";
import WithdrawalsPage from "../pages/WithdrawalsPage.jsx";
import UsersPage from "../pages/UsersPage.jsx";
import AuditPage from "../pages/AuditPage.jsx";
import PasswordPage from "../pages/PasswordPage.jsx";

const NAV = [
  { id: "ledger", label: "Ledger", icon: "ledger", staffOnly: false },
  { id: "withdrawals", label: "Withdrawals", icon: "out", staffOnly: false },
  { id: "users", label: "Users", icon: "users", staffOnly: true },
  { id: "audit", label: "Audit log", icon: "audit", staffOnly: true },
  { id: "password", label: "Change password", icon: "key", staffOnly: false },
];

const readRoute = () => window.location.hash.replace(/^#\/?/, "");

export default function Shell({ user, onSignOut }) {
  const items = NAV.filter((n) => !n.staffOnly || isStaff(user));
  const [hash, setHash] = useState(readRoute());
  const [open, setOpen] = useState(false);
  const route = items.some((n) => n.id === hash) ? hash : "ledger";
  const current = items.find((n) => n.id === route);

  useEffect(() => {
    const onHash = () => {
      setHash(readRoute());
      setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("hashchange", onHash);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <div className="shell">
      <aside className={`sidebar${open ? " open" : ""}`} id="sidebar" aria-label="Main menu">
        <div className="sb-brand">
          <img src="/logo.png" alt="" />
          <div>
            <strong>S.I.C Family Chapel</strong>
            <span>Church Ledger</span>
          </div>
        </div>
        <nav className="sb-nav">
          {items.map((n) => (
            <a
              key={n.id}
              href={`#/${n.id}`}
              className={n.id === route ? "active" : ""}
              aria-current={n.id === route ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <Icon name={n.icon} />
              {n.label}
            </a>
          ))}
        </nav>
        <div className="sb-foot">
          <div className="sb-user">
            <b>{user.full_name || user.username}</b>
            <span>{ROLE_LABEL[user.role] || user.role}</span>
          </div>
          <button className="sb-out" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <div className="mobilebar">
          <button className="iconbtn" aria-label="Open menu" aria-expanded={open} aria-controls="sidebar" onClick={() => setOpen(true)}>
            <Icon name="menu" />
          </button>
          <img src="/logo.png" alt="" />
          <span>{current ? current.label : "Ledger"}</span>
        </div>
        <div className="content">
          {route === "ledger" && <LedgerPage user={user} />}
          {route === "withdrawals" && <WithdrawalsPage user={user} />}
          {route === "users" && <UsersPage user={user} />}
          {route === "audit" && <AuditPage />}
          {route === "password" && <PasswordPage />}
        </div>
      </div>
    </div>
  );
}
