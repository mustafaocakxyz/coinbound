/** A run: one hero, three acts, gold that may become marks. Plain data in, plain data out, so it saves. */

import { getCharacter } from "./characters.js?v=110004";
import { SKILL_OFFERS } from "./catalog.js?v=110004";
import { getFoe, creaturesAt, scaleFoe, FOES } from "./foes.js?v=110004";
import { scaleSkill, MAX_SKILL_LEVEL } from "./progress.js?v=110004";
import { RELICS, getRelic, relicFits, relicTotals, COINS, getCoin } from "./relics.js?v=110004";
import { makeAct, openLanes, ROWS } from "./map.js?v=110004";

export const DECK_MAX = 6;
export const ACTS = 3;
export const RATES = { vault: [0.5, 0.68], win: 0.85, lap: 0.85, loss: 0.33 };
const BOSSES = [["slimeKing", "sporeMother", "ratBaron"], ["warden", "lich", "colossus"], ["gazer", "wraithQueen", "tyrant"]];

/** Ascension: win with a hero to open the next level for that hero. Each level keeps the ones below it. */
export const ASC_MAX = 5;
export const ASC_MARKS = 0.15;
export const ASCENSION = [
  { level: 0, name: "Standard", text: "The run as it was made." },
  { level: 1, name: "Sharp Elites", text: "Elites have 15% more health and hit 20% harder." },
  { level: 2, name: "Lean Purse", text: "Shop wares cost 25% more. Fights pay 15% less gold." },
  { level: 3, name: "Thick Hides", text: "Every foe has 12% more health." },
  { level: 4, name: "Short Breath", text: "You recover less after fights, and camps heal less." },
  { level: 5, name: "Second Phase", text: "Bosses rise again with 30% of their health." },
];
/** Elite modifiers. Every elite rolls one. */
export const ELITE_PERKS = {
  armored: { name: "Armored", text: "Starts with 14 armor and gains 7 each turn." },
  splitting: { name: "Splitting", text: "Splits on death: comes back with 45% health." },
  thieving: { name: "Thieving", text: "Steals one of your coins every turn." },
  frenzied: { name: "Frenzied", text: "Its hits grow 2 stronger every turn." },
};

function rint(n, rand = Math.random) {
  return Math.floor(rand() * n);
}
function shuffle(list, rand = Math.random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rint(i + 1, rand);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ---------- Skills

function cleanSkill(offer) {
  const { classes, builds, cost, ...rest } = offer;
  return { ...structuredClone(rest), build: builds?.[0] || null };
}

export function skillById(heroId, id) {
  const base = getCharacter(heroId).skills.find((s) => s.id === id);
  if (base) return structuredClone(base);
  const offer = SKILL_OFFERS.find((o) => o.id === id);
  return offer ? cleanSkill(offer) : null;
}

export function liveSkill(entry) {
  return scaleSkill(entry.base, entry.level || 1);
}

export function skillPrice(entry) {
  return 15 * (entry.base?.pattern || entry.pattern).length + 10;
}

export function skillOpen(profile, offer) {
  return !offer.unlock || (profile.unlocked.skills || []).includes(offer.id);
}

/** The highest Ascension the player has won with any hero. */
export function ascBest(profile) {
  return profile?.stats?.ascBest || 0;
}

export function isUnlocked(profile, relic) {
  if (relic.kind === "event") return false;
  if (relic.asc && ascBest(profile) < relic.asc) return false;
  return !relic.unlock || profile.unlocked.relics.includes(relic.id);
}

function skillPool(profile, run) {
  const owned = new Set(run.skills.map((s) => s.base.id));
  return SKILL_OFFERS.filter((o) => o.classes.includes(run.hero) && !owned.has(o.id) && skillOpen(profile, o));
}

/** Three skills, leaning toward the target build. */
export function rollSkills(profile, run, count = 3, rand = Math.random, { minLen = 0 } = {}) {
  let pool = skillPool(profile, run).filter((o) => o.pattern.length >= minLen);
  // After the first act, short skills mostly drop out of the offers: long patterns are where runs grow.
  if (run.act >= 2 && !minLen) {
    const long = pool.filter((o) => o.pattern.length >= 3);
    const short = pool.filter((o) => o.pattern.length < 3 && rand() < 0.25);
    if (long.length >= count) pool = long.concat(short);
  }
  const lean = shuffle(pool.filter((o) => o.builds.includes(run.target)), rand);
  const rest = shuffle(pool.filter((o) => !o.builds.includes(run.target)), rand);
  const out = [];
  while (out.length < count && (lean.length || rest.length)) {
    const fromLean = lean.length && (!rest.length || rand() < 0.6);
    out.push((fromLean ? lean : rest).shift());
  }
  return out.map((o) => ({ base: cleanSkill(o), level: 1 }));
}

// ---------- Relics

function relicPool(profile, run, kinds) {
  const owned = new Set(run.relics);
  return RELICS.filter((r) => kinds.includes(r.kind) && !owned.has(r.id) && relicFits(r, run.hero) && isUnlocked(profile, r));
}

export function targetKeystone(profile, run) {
  const key = RELICS.find((r) => r.kind === "keystone" && r.build === run.target && r.classes?.includes(run.hero));
  if (!key || run.relics.includes(key.id) || !isUnlocked(profile, key)) return null;
  return key;
}

export function rollRelics(profile, run, count, { rareOdds = 0.35, keystone = false } = {}, rand = Math.random) {
  const out = [];
  const key = targetKeystone(profile, run);
  if (keystone && key) out.push(key);
  const rares = shuffle(relicPool(profile, run, ["rare"]), rand);
  const commons = shuffle(relicPool(profile, run, ["common"]), rand);
  const leanFirst = (list) => list.sort((a, b) => (b.build === run.target) - (a.build === run.target) || rand() - 0.5);
  leanFirst(rares);
  leanFirst(commons);
  while (out.length < count && (rares.length || commons.length)) {
    const rare = rares.length && (!commons.length || rand() < rareOdds);
    const next = (rare ? rares : commons).shift();
    if (!out.includes(next)) out.push(next);
  }
  if (key && out.includes(key)) run.keySeen = true;
  return out.map((r) => r.id);
}

export function relicPrice(id) {
  const r = getRelic(id);
  return r.kind === "keystone" ? 130 : r.kind === "rare" ? 80 : 45;
}

// ---------- Making a run

export function starterChoices(profile, heroId, rand = Math.random) {
  const own = RELICS.filter((r) => r.kind === "starter" && r.classes?.includes(heroId) && isUnlocked(profile, r));
  const general = RELICS.filter((r) => r.kind === "starter" && !r.classes && isUnlocked(profile, r));
  const picks = shuffle(own, rand).slice(0, 3);
  for (const g of shuffle(general, rand)) if (picks.length < 3) picks.push(g);
  return picks.map((r) => r.id);
}

export function newRun(profile, heroId, starterId, coinId = "plain", rand = Math.random, asc = 0) {
  const hero = getCharacter(heroId);
  const starter = getRelic(starterId);
  const run = {
    hero: heroId,
    target: starter?.build || null,
    skills: hero.skills.map((s) => ({ base: structuredClone(s), level: 1 })),
    relics: [starterId],
    coin: coinId,
    gold: 0,
    act: 1,
    map: makeAct(1, rand),
    pos: null,
    at: "map",
    keySeen: false,
    challenge: false,
    asc: Math.max(0, Math.min(ASC_MAX, asc || 0)),
    lap: 0,
    banked: 0,
    bonusMarks: 0,
    stats: { fights: 0, elites: 0, bosses: 0, goldEarned: 0, bestHit: 0 },
    rerollsFree: 0,
    started: Date.now(),
  };
  const totals = relicTotals(run.relics);
  run.maxHp = hero.hp + (totals.run.maxHp || 0);
  run.hp = run.maxHp;
  run.gold = totals.run.gold || 0;
  run.rerollsFree = totals.run.rerolls || 0;
  return run;
}

export function runTotals(run) {
  return relicTotals(run.relics);
}

export function gainRelic(run, id) {
  if (run.relics.includes(id)) return;
  run.relics.push(id);
  const r = getRelic(id);
  if (r.run.maxHp) {
    run.maxHp = Math.max(20, run.maxHp + r.run.maxHp);
    run.hp = Math.max(1, Math.min(run.maxHp, run.hp + r.run.maxHp));
  }
  if (r.run.rerolls) run.rerollsFree += r.run.rerolls;
}

export function flipsPerTurn(run) {
  const hero = getCharacter(run.hero);
  return Math.min(9, hero.purse + (runTotals(run).run.flips || 0));
}

export function goldBoost(run) {
  return 1 + (runTotals(run).run.goldPct || 0) / 100;
}

// ---------- Foes

function layerFor(act, row) {
  if (act === 1) return 1 + Math.floor(row / 2);
  if (act === 2) return 4 + Math.floor(row / 2);
  return Math.min(10, 7 + Math.floor(row * 0.6));
}

/** Act difficulty: early foes are softer so a run can breathe; act 3 is the printed foe. */
export const TUNE = { hp: [0.88, 0.95, 1.0], hit: [0.94, 0.97, 1.0], afterFight: 0.2, boss: 0.97 };

function ascAt(run, level) {
  return (run.asc || 0) >= level;
}

function soften(def, act) {
  const hp = TUNE.hp[act - 1] ?? 1;
  const hit = TUNE.hit[act - 1] ?? 1;
  const out = structuredClone(def);
  out.hp = Math.max(20, Math.round(out.hp * hp));
  if (out.rises) out.rises = Math.round(out.rises * hp);
  out.skills = out.skills.map((s) => {
    const n = { ...s };
    if (n.damage) n.damage = Math.max(2, Math.round(n.damage * hit));
    if (n.foe?.burn) n.foe = { ...n.foe, burn: Math.max(1, Math.round(n.foe.burn * hit)) };
    if (n.foe?.poison) n.foe = { ...n.foe, poison: Math.max(1, Math.round(n.foe.poison * hit)) };
    if (n.foe?.bleed) n.foe = { ...n.foe, bleed: [Math.max(1, Math.round(n.foe.bleed[0] * hit)), n.foe.bleed[1]] };
    return n;
  });
  return out;
}

export function foeFor(run, kind, rand = Math.random) {
  const out = shapeFoe(run, kind, rand);
  if (ascAt(run, 3) && kind !== "lap") {
    out.hp = Math.round(out.hp * 1.12);
    if (out.rises) out.rises = Math.round(out.rises * 1.12);
  }
  if (ascAt(run, 5) && out.boss && !out.rises) out.rises = Math.round(out.hp * 0.3);
  return out;
}

function shapeFoe(run, kind, rand) {
  const def = rawFoe(run, kind, rand);
  if (kind === "boss") {
    const soft = soften(def, run.act);
    soft.hp = Math.round(soft.hp * TUNE.boss);
    if (soft.rises) soft.rises = Math.round(soft.rises * TUNE.boss);
    if (run.challenge) {
      soft.hp = Math.round(soft.hp * CHALLENGE.hp);
      if (soft.rises) soft.rises = Math.round(soft.rises * CHALLENGE.hp);
      soft.skills = soft.skills.map((s) => (s.damage ? { ...s, damage: Math.round(s.damage * CHALLENGE.hit) } : s));
      return { ...soft, name: `Fierce ${soft.name}`, boss: true, challenge: true };
    }
    return { ...soft, boss: true };
  }
  if (kind === "elite") {
    const soft = soften(def, run.act);
    const perks = Object.keys(ELITE_PERKS);
    const perk = perks[rint(perks.length, rand)];
    const out = { ...soft, name: `${ELITE_PERKS[perk].name} ${soft.name}`, elite: true, perk };
    if (perk === "splitting") out.rises = Math.round(out.hp * 0.45);
    if (ascAt(run, 1)) {
      out.hp = Math.round(out.hp * 1.15);
      if (out.rises) out.rises = Math.round(out.rises * 1.15);
      out.skills = out.skills.map((s) => (s.damage ? { ...s, damage: Math.round(s.damage * 1.2) } : s));
    }
    return out;
  }
  if (kind !== "lap") return { ...soften(def, run.act), boss: def.boss, elite: def.elite };
  return def;
}

function rawFoe(run, kind, rand) {
  const row = run.pos?.row ?? 0;
  if (kind === "boss") {
    const id = BOSSES[run.act - 1][rint(BOSSES[run.act - 1].length, rand)];
    return { ...scaleFoe(getFoe(id), [3, 6, 10][run.act - 1]), boss: true };
  }
  if (kind === "lap") {
    const pool = FOES.filter((f) => !f.boss);
    const def = scaleFoe(pool[rint(pool.length, rand)], 10);
    const k = 1 + run.lap * 0.18;
    def.hp = Math.round(def.hp * (1.2 + run.lap * 0.2));
    def.skills = def.skills.map((s) => (s.damage ? { ...s, damage: Math.round(s.damage * k) } : s));
    return def;
  }
  const layer = layerFor(run.act, row);
  if (kind === "elite") {
    const pool = creaturesAt(Math.min(10, layer + 2));
    const def = scaleFoe(pool[rint(pool.length, rand)], Math.min(10, layer + 2));
    def.hp = Math.round(def.hp * 1.12);
    def.elite = true;
    return def;
  }
  const pool = creaturesAt(layer);
  const fresh = run.lastFoe ? pool.filter((f) => f.id !== run.lastFoe) : pool;
  const pickFrom = fresh.length ? fresh : pool;
  return scaleFoe(pickFrom[rint(pickFrom.length, rand)], layer);
}

/** What the fight engine needs from the run. */
export function battleSetup(run, foeDef) {
  const hero = getCharacter(run.hero);
  const totals = runTotals(run);
  return {
    playerDef: { ...hero, purse: flipsPerTurn(run), skills: run.skills.map(liveSkill) },
    enemyDef: foeDef,
    playerMaxHp: run.maxHp,
    playerHp: run.hp,
    playerPurse: flipsPerTurn(run),
    playerMods: totals.mods,
    boons: totals.boons,
    coin: run.coin,
    title: foeDef.boss ? "Boss" : foeDef.elite ? "Elite" : "Fight",
  };
}

// ---------- Moving

export function canEnter(run, lane) {
  return run.at === "map" && openLanes(run.map, run.pos).includes(lane) && (!run.pos || run.pos.row < ROWS - 1);
}

export function bossReady(run) {
  return run.at === "map" && run.pos && run.pos.row === ROWS - 1;
}

export function enter(run, lane) {
  const row = run.pos ? run.pos.row + 1 : 0;
  run.pos = { row, lane };
  const node = run.map.rows[row][lane];
  run.at = node.type;
  run.node = { type: node.type, used: false };
  return node.type;
}

// ---------- After a fight

export function fightGold(run, kind) {
  let base = kind === "boss" ? 30 + run.act * 10 : kind === "elite" ? 15 + run.act * 4 : kind === "lap" ? 25 + run.lap * 4 : 6 + run.act * 2;
  if ((kind === "boss" || kind === "elite") && runTotals(run).run.bigGold) base *= 1 + runTotals(run).run.bigGold / 100;
  if (ascAt(run, 2)) base *= 0.85;
  return Math.round(base * goldBoost(run));
}

export function winFight(profile, run, kind, battleHp, rand = Math.random) {
  run.hp = Math.max(1, battleHp);
  const breath = Math.round(run.maxHp * (ascAt(run, 4) ? TUNE.afterFight * 0.6 : TUNE.afterFight));
  run.hp = Math.min(run.maxHp, run.hp + breath);
  const gold = fightGold(run, kind);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const extra = runTotals(run).run.extraChoice || 0;
  const reward = { kind, gold, skills: [], relics: [] };
  if (kind === "fight") {
    run.stats.fights += 1;
    reward.skills = rollSkills(profile, run, 3 + extra, rand);
  } else if (kind === "elite") {
    run.stats.elites += 1;
    run.bonusMarks += 3;
    reward.relics = rollRelics(profile, run, 3, { rareOdds: 0.5, keystone: run.act >= 2 && !run.keySeen && rand() < 0.5 }, rand);
  } else if (kind === "boss") {
    run.stats.bosses += 1;
    run.bonusMarks += 10;
    const keystone = run.act >= 2 || rand() < 0.5;
    reward.relics = rollRelics(profile, run, 3, { rareOdds: 0.7, keystone }, rand);
    reward.skills = rollSkills(profile, run, 3, rand);
    if (run.challenge) {
      const bonus = CHALLENGE.gold[run.act - 1];
      reward.challenge = bonus;
      run.gold += bonus;
      run.stats.goldEarned += bonus;
      run.challenge = false;
    }
    const heal = Math.round(run.maxHp * 0.4);
    run.hp = Math.min(run.maxHp, run.hp + heal);
    reward.heal = heal;
  } else if (kind === "lap") {
    run.lap += 1;
    run.bonusMarks += 4;
  }
  run.at = "reward";
  run.reward = reward;
  return reward;
}

/** Gold minted during a fight: every coin left unflipped at the end of a turn. */
export function mintGold(run, coins) {
  const mult = run.coin === "cursed" ? 2 : 1;
  const gold = Math.round(coins * mult * goldBoost(run));
  run.gold += gold;
  run.stats.goldEarned += gold;
  return gold;
}

export function takeSkill(run, entry, replaceIndex = null) {
  if (run.skills.length >= DECK_MAX) {
    if (replaceIndex == null) return false;
    run.skills.splice(replaceIndex, 1, entry);
  } else run.skills.push(entry);
  return true;
}

export function afterReward(run) {
  run.reward = null;
  if (run.at === "reward" && run.node?.type === "boss") {
    if (run.act < ACTS) run.at = "vault";
    else run.at = "victory";
    return;
  }
  run.at = run.lap > 0 ? "lap" : "map";
}

// ---------- Stops

export function campRest(run) {
  const pct = (ascAt(run, 4) ? 0.2 : 0.3) + (runTotals(run).run.campHeal || 0) / 100;
  const heal = Math.round(run.maxHp * pct);
  run.hp = Math.min(run.maxHp, run.hp + heal);
  return heal;
}

export function campTrain(run, index) {
  const entry = run.skills[index];
  if (!entry || (entry.level || 1) >= MAX_SKILL_LEVEL) return false;
  entry.level = (entry.level || 1) + 1;
  return true;
}

export function shopMult(run) {
  return ascAt(run, 2) ? 1.25 : 1;
}

export function coinOpen(profile, c) {
  if (c.asc && ascBest(profile) < c.asc) return false;
  return c.unlock === 0 || profile.unlocked.coins.includes(c.id);
}

export function shopStock(profile, run, rand = Math.random) {
  const m = shopMult(run);
  const skills = rollSkills(profile, run, 3, rand).map((s) => ({ ...s, price: Math.round(skillPrice(s) * m) }));
  const relics = rollRelics(profile, run, 3, { rareOdds: 0.4, keystone: run.act >= 2 && rand() < 0.4 }, rand).map((id) => ({ id, price: Math.round(relicPrice(id) * m) }));
  const coins = COINS.filter((c) => c.id !== run.coin && coinOpen(profile, c) && c.id !== "plain");
  const coin = coins.length ? { id: coins[rint(coins.length, rand)].id, price: Math.round(50 * m) } : null;
  return { skills, relics, coin, sold: [] };
}

export const SERVICES = { heal: 25, remove: 35, reroll: 15 };


/** The Mint: two skills become one. The longer pattern carries, and each effect adds up, slightly trimmed. */
export function fuse(a, b) {
  const A = liveSkill(a);
  const B = liveSkill(b);
  const [long, short] = A.pattern.length >= B.pattern.length ? [A, B] : [B, A];
  let pattern = long.pattern;
  if (pattern.length < 5) pattern += short.pattern[short.pattern.length - 1];
  const trim = (x, y) => (x || y ? Math.round(((x || 0) + (y || 0)) * 0.85) : undefined);
  const merge = (p, q) => {
    if (!p && !q) return undefined;
    const out = { ...(p || {}) };
    for (const [k, v] of Object.entries(q || {})) {
      if (Array.isArray(v)) out[k] = out[k] ? [out[k][0] + v[0], Math.max(out[k][1], v[1])] : v.slice();
      else if (typeof v === "number") out[k] = (out[k] || 0) + v;
      else out[k] = out[k] || v;
    }
    return out;
  };
  const base = {
    id: `fused-${A.id}-${B.id}-${Date.now() % 100000}`,
    name: `${A.name.split(" ")[0]}${B.name.split(" ")[0].toLowerCase()}`.slice(0, 14),
    pattern,
    fused: [A.name, B.name],
  };
  const fields = {
    damage: trim(A.damage, B.damage),
    armor: trim(A.armor, B.armor),
    heal: trim(A.heal, B.heal),
    foe: merge(A.foe, B.foe),
    self: merge(A.self, B.self),
    damagePer: merge(A.damagePer, B.damagePer),
    consume: merge(A.consume, B.consume),
    lifesteal: A.lifesteal || B.lifesteal || undefined,
    bonusIfExposed: Math.max(A.bonusIfExposed || 0, B.bonusIfExposed || 0) || undefined,
    bonusIfBleeding: Math.max(A.bonusIfBleeding || 0, B.bonusIfBleeding || 0) || undefined,
    bonusIfRegen: Math.max(A.bonusIfRegen || 0, B.bonusIfRegen || 0) || undefined,
  };
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) base[k] = v;
  return { base, level: 1 };
}

export const FORGE = { trim: 30, mirror: 10 };

export function forge(run, index, action) {
  const entry = run.skills[index];
  if (!entry) return false;
  const p = entry.base.pattern;
  if (action === "trim") {
    if (p.length < 2 || run.gold < FORGE.trim) return false;
    entry.base = { ...entry.base, pattern: p.slice(1) };
    run.gold -= FORGE.trim;
  } else if (action === "mirror") {
    if (run.gold < FORGE.mirror) return false;
    entry.base = { ...entry.base, pattern: p.replace(/H/g, "x").replace(/T/g, "H").replace(/x/g, "T") };
    run.gold -= FORGE.mirror;
  }
  return true;
}

// ---------- Between acts

export function bank(run, pct) {
  const rate = RATES.vault[run.act - 1] ?? 1;
  const gold = Math.floor(run.gold * pct);
  run.gold -= gold;
  const marks = Math.floor(gold * rate);
  run.banked += marks;
  return { gold, marks, rate };
}

export function nextAct(run, rand = Math.random) {
  run.act += 1;
  run.map = makeAct(run.act, rand);
  run.pos = null;
  run.at = "map";
}

/** The boss challenge: a tougher keeper for a fixed gold bonus. Nothing is staked. */
export const CHALLENGE = { hp: 1.4, hit: 1.25, gold: [45, 75, 110] };

export function chooseChallenge(run, on) {
  run.challenge = !!on;
}

/** Older saves may still hold a boss bet or a Gamble Table stop. Refund the one, swap the other. */
export function migrateRun(run) {
  if (!run) return;
  if (run.asc == null) run.asc = 0;
  if (run.bet) { run.gold += run.bet; run.bet = 0; }
  if ("bet" in run) delete run.bet;
  for (const row of run.map?.rows || []) for (const n of row) if (n.type === "gamble") n.type = n.lane % 2 ? "forger" : "mint";
  if (run.at === "gamble") { run.at = "map"; run.node = null; }
  if (run.at === "bet") run.at = "challenge";
}

/** How a run ends. Returns the marks it pays. */
export function settle(run, how) {
  let rate = RATES.loss;
  if (how === "won" || how === "lap") rate = RATES.win;
  if (how === "left") rate = RATES.vault[run.act - 1] ?? 1;
  const fromGold = Math.floor(run.gold * rate);
  return {
    how,
    gold: run.gold,
    rate,
    fromGold,
    banked: run.banked,
    bonus: run.bonusMarks,
    asc: run.asc || 0,
    ascBonus: Math.round((fromGold + run.banked + run.bonusMarks) * ASC_MARKS * (run.asc || 0)),
    total: Math.round((fromGold + run.banked + run.bonusMarks) * (1 + ASC_MARKS * (run.asc || 0))),
  };
}
