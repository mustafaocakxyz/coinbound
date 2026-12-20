/** The hero purse on the account. The publishable key is meant for the browser; row rules keep each save private. */

const URL = "https://wdvfmngpufwylksxgokf.supabase.co";
const KEY = "sb_publishable_VROqzZkyalUkJdxZNbBDPg_4cD-gpwZ";

let client = null;

async function cloud() {
  if (client) return client;
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2.120.1");
  client = createClient(URL, KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return client;
}

export async function sessionUser() {
  const db = await cloud();
  const { data, error } = await db.auth.getSession();
  if (error) throw error;
  return data.session?.user || null;
}

export async function signUpAccount(email, password) {
  const db = await cloud();
  const { data, error } = await db.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signInAccount(email, password) {
  const db = await cloud();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

function here() {
  return location.origin + location.pathname;
}

export async function signInGuest() {
  const db = await cloud();
  const { data, error } = await db.auth.signInAnonymously();
  if (error) throw error;
  return data;
}

export async function signInGoogle() {
  const db = await cloud();
  const redirectTo = here();
  const user = await sessionUser();
  if (user?.is_anonymous) {
    sessionStorage.setItem("coinbound-guest", localStorage.getItem("coinbound-v1") || "");
    const linked = await db.auth.linkIdentity({ provider: "google", options: { redirectTo } });
    if (!linked.error) return;
  }
  const { error } = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  if (error) throw error;
}

export async function signOutAccount() {
  const db = await cloud();
  const { error } = await db.auth.signOut();
  if (error) throw error;
}

export async function pullSave() {
  const user = await sessionUser();
  if (!user) return null;
  const db = await cloud();
  const { data, error } = await db.from("saves").select("payload, updated_at").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function pushSave(payload, savedAt) {
  const db = await cloud();
  const user = await sessionUser();
  if (!user) return;
  const { error } = await db.from("saves").upsert({
    user_id: user.id,
    payload,
    updated_at: new Date(savedAt).toISOString(),
  });
  if (error) throw error;
}
