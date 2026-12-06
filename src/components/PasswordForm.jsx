import { useState } from "react";
import { api } from "../api.js";

export default function PasswordForm({ onDone }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (next.length < 8) return setError("Your new password must have at least 8 characters.");
    if (next !== again) return setError("The two new passwords do not match.");
    setBusy(true);
    try {
      const updated = await api.changePassword(cur, next);
      setCur("");
      setNext("");
      setAgain("");
      await onDone(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const type = show ? "text" : "password";
  return (
    <form className="stack" onSubmit={submit}>
      <label htmlFor="pw-cur">
        Current password
        <input id="pw-cur" type={type} value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" required />
      </label>
      <label htmlFor="pw-new">
        New password
        <input id="pw-new" type={type} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={8} required />
      </label>
      <label htmlFor="pw-again">
        Type the new password again
        <input id="pw-again" type={type} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" minLength={8} required />
      </label>
      <label className="check" htmlFor="pw-show">
        <input id="pw-show" type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Show passwords
      </label>
      <p className="muted">Use at least 8 characters with some letters. Do not use your username or the password you were given.</p>
      {error && (
        <div className="msg err" role="alert">
          {error}
        </div>
      )}
      <button className="primary" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}
