import { Fragment, useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { ROLE_LABEL, canManage, rolesFor } from "../roles.js";
import PageHead from "../components/PageHead.jsx";

function randomPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

const EMPTY = { full_name: "", username: "", password: "", role: "treasurer" };

export default function UsersPage({ user: me }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [resetFor, setResetFor] = useState(null);
  const [resetPw, setResetPw] = useState("");
  const [note, setNote] = useState("");
  const roles = rolesFor(me);

  const load = useCallback(async () => {
    try {
      setUsers(await api.users());
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setCreated(null);
    try {
      const u = await api.createUser({ ...form, username: form.username.trim() });
      setCreated({ username: u.username, password: form.password });
      setForm(EMPTY);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function patch(u, body) {
    setError("");
    setNote("");
    try {
      await api.updateUser(u.id, body);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function doReset(u) {
    setError("");
    setNote("");
    try {
      await api.resetPassword(u.id, resetPw);
      setNote(`Password reset for ${u.username}. Give them the new temporary password. They must change it when they sign in.`);
      setResetFor(null);
      setResetPw("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack wide">
      <PageHead title="Users" sub="People who can sign in. New accounts must choose their own password at first sign-in." />

      {error && (
        <div className="msg err" role="alert">
          {error}
        </div>
      )}
      {note && (
        <div className="msg ok" role="status">
          {note}
        </div>
      )}

      <form className="card stack" onSubmit={create} autoComplete="off">
        <h2 className="eyebrow">Add a user</h2>
        <div className="grid">
          <label htmlFor="u-name">
            Full name
            <input id="u-name" type="text" value={form.full_name} onChange={set("full_name")} placeholder="e.g. Ama Mensah" />
          </label>
          <label htmlFor="u-user">
            Username
            <input id="u-user" type="text" value={form.username} onChange={set("username")} placeholder="e.g. ama" minLength={3} autoCapitalize="none" required />
          </label>
          <label htmlFor="u-role">
            Role
            <select id="u-role" value={form.role} onChange={set("role")}>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="u-pass" className="fullrow">
            Temporary password
            <div className="inputrow">
              <input id="u-pass" type="text" value={form.password} onChange={set("password")} minLength={8} required />
              <button type="button" onClick={() => setForm((f) => ({ ...f, password: randomPassword() }))}>
                Generate
              </button>
            </div>
          </label>
        </div>
        <div className="row between">
          <p className="muted grow">Give this password to the person. They will be asked to replace it right after they sign in.</p>
          <button className="primary" type="submit" disabled={busy}>
            {busy ? "Adding…" : "Add user"}
          </button>
        </div>
        {created && (
          <div className="msg ok" role="status">
            Added <b>{created.username}</b>. Temporary password: <code>{created.password}</code>. Write it down now; it will not be shown again.
          </div>
        )}
      </form>

      {loading ? (
        <div className="muted">Loading users…</div>
      ) : (
        <div className="tablewrap">
          <table className="stacked users">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const self = u.id === me.id;
                const manageable = !self && canManage(me, u.role);
                return (
                  <Fragment key={u.id}>
                    <tr className={u.is_active ? "" : "off"}>
                      <td data-label="Name">{u.full_name || "–"}{self && <span className="tag">You</span>}</td>
                      <td data-label="Username" className="mono">{u.username}</td>
                      <td data-label="Role">
                        {manageable ? (
                          <select
                            aria-label={`Role for ${u.username}`}
                            value={u.role}
                            onChange={(e) => patch(u, { role: e.target.value })}
                          >
                            {[...new Set([u.role, ...roles])].map((r) => (
                              <option key={r} value={r} disabled={!roles.includes(r)}>
                                {ROLE_LABEL[r]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          ROLE_LABEL[u.role]
                        )}
                      </td>
                      <td data-label="Status">
                        {u.is_active ? <span className="badge ok">Active</span> : <span className="badge off">Deactivated</span>}
                        {u.must_change_password && <span className="badge warn">Must change password</span>}
                      </td>
                      <td data-label="Actions" className="act">
                        {manageable ? (
                          <>
                            <button className="link" onClick={() => { setResetFor(resetFor === u.id ? null : u.id); setResetPw(""); }}>
                              Reset password
                            </button>
                            <button className={`link${u.is_active ? " danger" : ""}`} onClick={() => patch(u, { is_active: !u.is_active })}>
                              {u.is_active ? "Deactivate" : "Activate"}
                            </button>
                          </>
                        ) : (
                          <span className="muted">{self ? "Use Change password" : "–"}</span>
                        )}
                      </td>
                    </tr>
                    {resetFor === u.id && (
                      <tr className="resetrow">
                        <td colSpan={5}>
                          <div className="inputrow">
                            <input
                              type="text"
                              aria-label={`New temporary password for ${u.username}`}
                              placeholder="New temporary password (8+ characters)"
                              value={resetPw}
                              onChange={(e) => setResetPw(e.target.value)}
                            />
                            <button type="button" onClick={() => setResetPw(randomPassword())}>Generate</button>
                            <button type="button" className="primary" disabled={resetPw.length < 8} onClick={() => doReset(u)}>
                              Save
                            </button>
                            <button type="button" onClick={() => setResetFor(null)}>Cancel</button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
