/** The profile: marks, what they have opened, settings, and the run underway. Saved on the phone and, when signed in, on the account. */

import { SKILL_OFFERS } from "./catalog.js?v=737633";
import { RELICS, COINS, HERO_UNLOCKS } from "./relics.js?v=737633";

export const SAVE_KEY = "coinbound-v2";
const OLD_KEY = "coinbound-v1";

export function freshProfile() {
  return {
    v: 2,
    marks: 0,
    unlocked: { heroes: Object.keys(HERO_UNLOCKS).filter((h) => !HERO_UNLOCKS[h]), relics: [], coins: [], skills: [] },
    stats: { runs: 0, wins: 0, bestAct: 0, marksEarned: 0, laps: 0 },
    settings: { sfx: 0.8, music: 0.45 },
    run: null,
    legacy: 0,
    savedAt: 0,
  };
}

function sane(p) {
  const base = freshProfile();
  if (!p || p.v !== 2) return base;
  if (p.unlocked && !p.unlocked.skills) {
    // Before skills were sold on their own, a starter opened its build's skills. Keep what was paid for.
    const builds = RELICS.filter((r) => r.kind === "starter" && r.build && p.unlocked.relics?.includes(r.id)).map((r) => r.build);
    p.unlocked.skills = SKILL_OFFERS.filter((o) => o.unlock && o.builds.some((b) => builds.includes(b))).map((o) => o.id);
  }
  return {
    ...base,
    ...p,
    unlocked: { ...base.unlocked, ...(p.unlocked || {}) },
    stats: { ...base.stats, ...(p.stats || {}) },
    settings: { ...base.settings, ...(p.settings || {}) },
  };
}

/** Heroes from the old version pay into the first profile: half their coins, at most 150 marks. */
function legacyMarks() {
  try {
    const old = JSON.parse(localStorage.getItem(OLD_KEY) || "null");
    const coins = (old?.slots || []).filter(Boolean).reduce((sum, hero) => sum + (hero.coins || 0), 0);
    return Math.min(150, Math.floor(coins / 2));
  } catch {
    return 0;
  }
}

export function loadProfile() {
  let p = null;
  try {
    p = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
  } catch {
    p = null;
  }
  const profile = sane(p);
  if (!p) {
    const gift = legacyMarks();
    if (gift > 0) {
      profile.marks += gift;
      profile.legacy = gift;
    }
    profile.legacyClaimed = gift > 0;
  }
  return profile;
}

export function storeProfile(profile) {
  profile.savedAt = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(profile));
  } catch {
    /* storage can be full or blocked; the run still plays */
  }
}

export function adoptRemote(payload) {
  return sane(payload);
}

// ---------- Unlocks

export function unlockList(profile) {
  const groups = [];
  const heroRows = Object.entries(HERO_UNLOCKS)
    .filter(([, cost]) => cost > 0)
    .map(([id, cost]) => ({ kind: "hero", id, cost, owned: profile.unlocked.heroes.includes(id) }));
  groups.push({ title: "Heroes", rows: heroRows });
  for (const hero of ["warrior", "mage", "tank", "archer"]) {
    const rows = RELICS.filter((r) => r.classes?.includes(hero) && r.unlock > 0 && (r.kind === "starter" || r.kind === "keystone"))
      .map((r) => ({ kind: "relic", id: r.id, cost: r.unlock, owned: profile.unlocked.relics.includes(r.id), relic: r, hero }))
      .sort((a, b) => (a.relic.build || "").localeCompare(b.relic.build || "") || (a.relic.kind === "starter" ? -1 : 1));
    const skills = SKILL_OFFERS.filter((o) => o.classes.includes(hero) && o.unlock > 0)
      .map((o) => ({ kind: "skill", id: o.id, cost: o.unlock, owned: profile.unlocked.skills.includes(o.id), skill: o, hero }));
    groups.push({ title: hero, hero, rows, skills });
  }
  groups.push({ title: "Coins", rows: COINS.filter((c) => c.unlock > 0).map((c) => ({ kind: "coin", id: c.id, cost: c.unlock, owned: profile.unlocked.coins.includes(c.id), coin: c })) });
  groups.push({ title: "Relics", rows: RELICS.filter((r) => !r.classes && r.unlock > 0 && r.kind !== "starter").map((r) => ({ kind: "relic", id: r.id, cost: r.unlock, owned: profile.unlocked.relics.includes(r.id), relic: r })) });
  return groups;
}

export function buyUnlock(profile, kind, id, cost) {
  if (profile.marks < cost) return false;
  const list = kind === "hero" ? profile.unlocked.heroes : kind === "coin" ? profile.unlocked.coins : kind === "skill" ? profile.unlocked.skills : profile.unlocked.relics;
  if (list.includes(id)) return false;
  list.push(id);
  profile.marks -= cost;
  return true;
}

export function heroOpen(profile, id) {
  return profile.unlocked.heroes.includes(id);
}
