/** The phone app's extras. On the web every function here quietly does nothing.
 *  Capacitor puts its plugins on window.Capacitor.Plugins inside the app, so no build step is needed.
 */

const cap = () => window.Capacitor;

export function isApp() {
  return !!cap()?.isNativePlatform?.();
}

/** A test build on the web: saves stay on this device only, under their own key, and no account is used. */
export function testBuild() {
  return typeof window !== "undefined" && !!window.COINBOUND_TEST;
}

export function localOnly() {
  return isApp() || testBuild();
}

function plugin(name) {
  return isApp() ? cap().Plugins?.[name] || null : null;
}

// ---------- Saves: the phone's own app storage, which the system never clears on its own.

export async function readSaved(key) {
  const prefs = plugin("Preferences");
  if (!prefs) return null;
  try {
    const { value } = await prefs.get({ key });
    return value ?? null;
  } catch {
    return null;
  }
}

let pending = null;
let writing = false;

/** Writes are queued so only the newest copy is written, one at a time. */
export function writeSaved(key, value) {
  const prefs = plugin("Preferences");
  if (!prefs) return;
  pending = { key, value };
  if (writing) return;
  writing = true;
  (async () => {
    while (pending) {
      const next = pending;
      pending = null;
      try {
        await prefs.set(next);
      } catch {
        /* the copy in the web view still holds it */
      }
    }
    writing = false;
  })();
}

// ---------- Haptics

const STYLE = { light: "LIGHT", medium: "MEDIUM", heavy: "HEAVY" };

export function buzz(kind = "light") {
  const h = plugin("Haptics");
  if (!h) return;
  try {
    if (kind === "win") h.notification({ type: "SUCCESS" });
    else if (kind === "lose") h.notification({ type: "ERROR" });
    else h.impact({ style: STYLE[kind] || "LIGHT" });
  } catch {
    /* haptics are a nicety */
  }
}

// ---------- App shell

export function hideSplash() {
  const s = plugin("SplashScreen");
  if (s) s.hide().catch?.(() => {});
}

/** Android's back button: close a sheet or go back a step, and leave the app only from home. */
export function onBack(handler) {
  const app = plugin("App");
  if (!app) return;
  app.addListener("backButton", () => {
    if (!handler()) app.exitApp();
  });
}

/** Pause music when the app goes to the background. */
export function onPause(handler) {
  const app = plugin("App");
  if (!app) {
    document.addEventListener("visibilitychange", () => handler(document.hidden));
    return;
  }
  app.addListener("appStateChange", ({ isActive }) => handler(!isActive));
}
