import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// False until the two values are in the .env file; App.jsx then shows a clear message.
export const configured = Boolean(url && key);

export const supabase = createClient(url || "http://localhost:54321", key || "not-set", {
  auth: { persistSession: true, autoRefreshToken: true },
});
