import { useState } from "react";
import PageHead from "../components/PageHead.jsx";
import PasswordForm from "../components/PasswordForm.jsx";

export default function PasswordPage() {
  const [done, setDone] = useState(false);
  return (
    <div className="stack narrow">
      <PageHead title="Change password" sub="Pick a password only you know." />
      {done && (
        <div className="msg ok" role="status">
          Your password was changed.
        </div>
      )}
      <div className="card">
        <PasswordForm onDone={() => setDone(true)} />
      </div>
    </div>
  );
}
