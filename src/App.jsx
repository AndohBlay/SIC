import { useCallback, useEffect, useState } from "react";
import { api, setUnauthorizedHandler } from "./api.js";
import { configured, supabase } from "./supabase.js";
import Login from "./components/Login.jsx";
import Shell from "./components/Shell.jsx";
import ForcePassword from "./components/ForcePassword.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(configured);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    window.location.hash = "";
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
  }, [signOut]);

  useEffect(() => {
    if (!configured) return;
    api
      .me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setUser(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!configured) {
    return (
      <main className="login">
        <div className="login-card" style={{ textAlign: "left" }}>
          <h1>Almost ready</h1>
          <p className="muted">
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to the <code>.env</code> file in
            the frontend folder, then restart the app.
          </p>
        </div>
      </main>
    );
  }
  if (checking) return <div className="center muted">Loading…</div>;
  if (!user) return <Login onLoggedIn={setUser} />;
  if (user.must_change_password) return <ForcePassword user={user} onChanged={setUser} onSignOut={signOut} />;
  return <Shell user={user} onSignOut={signOut} />;
}
