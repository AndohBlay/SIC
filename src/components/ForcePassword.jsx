import PasswordForm from "./PasswordForm.jsx";

export default function ForcePassword({ user, onChanged, onSignOut }) {
  return (
    <main className="login">
      <div className="login-card" style={{ textAlign: "left" }}>
        <img src="/logo.png" alt="S.I.C Family Chapel logo" className="login-logo" />
        <h1 style={{ textAlign: "center" }}>Choose your own password</h1>
        <p className="muted" style={{ textAlign: "center" }}>
          Welcome, {user.full_name || user.username}. You signed in with a password someone else gave you. Set your own
          before you continue.
        </p>
        <PasswordForm onDone={onChanged} />
        <button className="link" type="button" onClick={onSignOut} style={{ alignSelf: "center" }}>
          Sign out
        </button>
      </div>
    </main>
  );
}
