import { supabase } from "./supabase.js";

// Same functions the screens already use, now talking to Supabase instead of a Python server.
// People sign in with a username; Supabase wants an email, so we add a fixed fake domain.
const EMAIL_DOMAIN = "sic-ledger.app";
const emailFor = (username) => `${username.trim().toLowerCase()}@${EMAIL_DOMAIN}`;

// The first password handed out. Nobody may keep it as their real password.
const DEFAULT_PASSWORD = "Sic-Ledger-2026";

const CATEGORIES = {
  signin: ["login_success", "login_failed"],
  password: ["password_changed", "password_reset"],
  users: ["user_created", "user_updated"],
  money: [
    "service_created",
    "service_updated",
    "service_deleted",
    "withdrawal_created",
    "withdrawal_updated",
    "withdrawal_deleted",
  ],
};

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

// Turn a Supabase error into a sentence a church treasurer can read.
function problem(error, fallback = "Something went wrong. Try again.") {
  const msg = error?.message || "";
  if (error?.code === "23505") return new Error("A service on that date is already recorded.");
  if (error?.code === "42501" || /row-level security|permission denied/i.test(msg)) {
    return new Error("You do not have permission to do this.");
  }
  if (error?.code === "23514") {
    return new Error("Please check what you entered: the amount must be above zero and the purpose cannot be blank.");
  }
  if (error?.status === 401 || /jwt/i.test(msg)) {
    onUnauthorized();
    return new Error("Please sign in again.");
  }
  if (/failed to fetch|networkerror|network request failed/i.test(msg)) {
    return new Error("Cannot reach the server. Check your internet connection.");
  }
  return new Error(msg || fallback);
}

function passwordProblem(password, username) {
  if (password.length < 8) return "Your new password must have at least 8 characters.";
  if (password.toLowerCase() === DEFAULT_PASSWORD.toLowerCase()) {
    return "Choose a password of your own, not the one you were given.";
  }
  if (password.toLowerCase() === username.toLowerCase()) return "Your password cannot be the same as your username.";
  if (/^\d+$/.test(password)) return "Add some letters to your password, not only numbers.";
  return null;
}

const cents = (v) => Math.round(Number(v || 0) * 100);
const fromCents = (c) => c / 100;
const withTotal = (s) => ({
  ...s,
  total: fromCents(cents(s.offering) + cents(s.thanksgiving) + cents(s.tithe) + cents(s.sunday_school)),
});

async function me() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Please sign in again.");
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, full_name, role, is_active, must_change_password")
    .eq("id", session.user.id)
    .maybeSingle();
  if (error) throw problem(error);
  if (!data || !data.is_active) {
    await supabase.auth.signOut();
    throw new Error("Please sign in again.");
  }
  return data;
}

async function callAdminFunction(body) {
  const { data, error } = await supabase.functions.invoke("admin-users", { body });
  if (error) {
    throw new Error("Could not reach the account service. Check that the admin-users function is deployed.");
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export const api = {
  async login(username, password) {
    const name = username.trim().toLowerCase();
    const { error } = await supabase.auth.signInWithPassword({ email: emailFor(name), password });
    if (error) {
      if (error.status === 400 || /invalid login/i.test(error.message)) {
        await supabase.rpc("log_failed_login", { p_username: name });
        throw new Error("Wrong username or password.");
      }
      throw problem(error);
    }
    let user;
    try {
      user = await me();
    } catch {
      await supabase.rpc("log_failed_login", { p_username: name, p_reason: "inactive account" });
      await supabase.auth.signOut();
      throw new Error("Wrong username or password.");
    }
    await supabase.rpc("record_login");
    return user;
  },

  me,

  async changePassword(current_password, new_password) {
    const user = await me();
    const bad = passwordProblem(new_password, user.username);
    if (bad) throw new Error(bad);
    if (new_password === current_password) {
      throw new Error("The new password must be different from the current one.");
    }
    const check = await supabase.auth.signInWithPassword({ email: emailFor(user.username), password: current_password });
    if (check.error) throw new Error("Your current password is wrong.");
    const { error } = await supabase.auth.updateUser({ password: new_password });
    if (error) throw new Error(error.message || "Could not change the password. Try again.");
    await supabase.rpc("log_password_changed");
    return me();
  },

  async services(year) {
    let q = supabase.from("services").select("*").order("service_date", { ascending: false });
    if (year) q = q.gte("service_date", `${year}-01-01`).lte("service_date", `${year}-12-31`);
    const { data, error } = await q;
    if (error) throw problem(error);
    return data.map(withTotal);
  },

  async summary(year) {
    const rows = await this.services(year);
    const sum = (key) => rows.reduce((t, r) => t + cents(r[key]), 0);
    const cat = {
      offering: sum("offering"),
      thanksgiving: sum("thanksgiving"),
      tithe: sum("tithe"),
      sunday_school: sum("sunday_school"),
    };
    const grand = cat.offering + cat.thanksgiving + cat.tithe + cat.sunday_school;
    const months = {};
    rows.forEach((r) => {
      const key = r.service_date.slice(0, 7);
      months[key] = months[key] || { month: key, services: 0, total: 0 };
      months[key].services += 1;
      months[key].total += cents(r.total);
    });
    return {
      services: rows.length,
      total: fromCents(grand),
      average_per_service: rows.length ? fromCents(Math.round(grand / rows.length)) : 0,
      by_category: {
        offering: fromCents(cat.offering),
        thanksgiving: fromCents(cat.thanksgiving),
        tithe: fromCents(cat.tithe),
        sunday_school: fromCents(cat.sunday_school),
      },
      by_month: Object.values(months)
        .sort((a, b) => a.month.localeCompare(b.month))
        .map((m) => ({ ...m, total: fromCents(m.total) })),
    };
  },

  async createService(s) {
    const { data, error } = await supabase.from("services").insert(s).select().single();
    if (error) throw problem(error);
    return withTotal(data);
  },

  async updateService(id, s) {
    const { data, error } = await supabase.from("services").update(s).eq("id", id).select().maybeSingle();
    if (error) throw problem(error);
    if (!data) throw new Error("Service not found, or you do not have permission to change it.");
    return withTotal(data);
  },

  async deleteService(id) {
    const { data, error } = await supabase.from("services").delete().eq("id", id).select();
    if (error) throw problem(error);
    if (!data.length) throw new Error("Service not found, or you do not have permission to delete it.");
    return null;
  },

  async withdrawals(year) {
    let q = supabase
      .from("withdrawals")
      .select("*")
      .order("withdrawal_date", { ascending: false })
      .order("id", { ascending: false });
    if (year) q = q.gte("withdrawal_date", `${year}-01-01`).lte("withdrawal_date", `${year}-12-31`);
    const { data, error } = await q;
    if (error) throw problem(error);
    return data;
  },

  async createWithdrawal(w) {
    const { data, error } = await supabase.from("withdrawals").insert(w).select().single();
    if (error) throw problem(error);
    return data;
  },

  async updateWithdrawal(id, w) {
    const { data, error } = await supabase.from("withdrawals").update(w).eq("id", id).select().maybeSingle();
    if (error) throw problem(error);
    if (!data) throw new Error("Withdrawal not found, or you do not have permission to change it.");
    return data;
  },

  async deleteWithdrawal(id) {
    const { data, error } = await supabase.from("withdrawals").delete().eq("id", id).select();
    if (error) throw problem(error);
    if (!data.length) throw new Error("Withdrawal not found, or you do not have permission to delete it.");
    return null;
  },

  // Money on hand, counting every service and every withdrawal ever recorded.
  async balance() {
    const [s, w] = await Promise.all([
      supabase.from("services").select("offering, thanksgiving, tithe, sunday_school"),
      supabase.from("withdrawals").select("amount"),
    ]);
    if (s.error) throw problem(s.error);
    if (w.error) throw problem(w.error);
    const received = s.data.reduce(
      (t, r) => t + cents(r.offering) + cents(r.thanksgiving) + cents(r.tithe) + cents(r.sunday_school),
      0
    );
    const withdrawn = w.data.reduce((t, r) => t + cents(r.amount), 0);
    return {
      received: fromCents(received),
      withdrawn: fromCents(withdrawn),
      balance: fromCents(received - withdrawn),
    };
  },

  async users() {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username, full_name, role, is_active, must_change_password")
      .order("role")
      .order("username");
    if (error) throw problem(error);
    return data;
  },

  createUser: (b) => callAdminFunction({ action: "create", ...b }),

  async updateUser(id, b) {
    const patch = {};
    ["role", "is_active", "full_name"].forEach((k) => {
      if (b[k] !== undefined) patch[k] = k === "full_name" ? String(b[k]).trim() : b[k];
    });
    const { data, error } = await supabase.from("profiles").update(patch).eq("id", id).select().maybeSingle();
    if (error) throw problem(error);
    if (!data) throw new Error("You do not have permission to change this account.");
    return data;
  },

  resetPassword: (id, new_password) => callAdminFunction({ action: "reset", user_id: id, new_password }),

  async audit({ category, q, limit = 50, offset = 0 } = {}) {
    let query = supabase.from("audit_logs").select("*", { count: "exact" });
    if (category && CATEGORIES[category]) query = query.in("action", CATEGORIES[category]);
    const term = (q || "").replace(/[,()%*\\]/g, " ").trim();
    if (term) query = query.or(`username.ilike.%${term}%,target.ilike.%${term}%`);
    const { data, count, error } = await query
      .order("id", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw problem(error);
    return { total: count ?? 0, items: data };
  },
};
