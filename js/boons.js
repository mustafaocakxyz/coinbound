/** Camp offers. After a fight the hero is shown three and may buy one. What is bought lasts for the run.
 *
 *  group  heal   mends the hero now
 *         build  sharpens something the hero's deck already does (offered only when it fits)
 *         body   helps any deck
 *         coin   a bet on finishing the layer
 *  max    how many times one run can hold it
 *  mods   added numbers, the same ones gear uses
 *  engine a rule the fight engine switches on
 */

import { price } from "./prices.js?v=2";

export const MIGHT_STEP = 3;
export const VIGOR_HP = 15;
export const WAGER_RETURN = 3;

const onFoe = (kind) => (skills) => skills.some((skill) => skill.foe?.[kind]);
const onSelf = (kind) => (skills) => skills.some((skill) => skill.self?.[kind]);

export const BOONS = [
  { id: "bandage", name: "Bandage", group: "heal", cost: 8, text: "Heal 30% of your health." },
  { id: "feast", name: "Feast", group: "heal", cost: 18, text: "Heal to full health." },

  { id: "might", name: "Might", group: "body", cost: 15, max: 3, text: `Your hits deal ${MIGHT_STEP} more DMG.` },
  { id: "vigor", name: "Vigor", group: "body", cost: 12, max: 3, text: `Gain ${VIGOR_HP} max health and heal ${VIGOR_HP}.` },
  { id: "luckyCoin", name: "Lucky Coin", group: "body", cost: 30, max: 1, text: "Flip 1 more coin every turn." },
  { id: "ironStart", name: "Iron Start", group: "body", cost: 12, max: 1, engine: "ironStart", text: "Start every fight with 12 ARMOR." },
  { id: "thrift", name: "Thrift", group: "body", cost: 10, max: 1, engine: "scatterPurse", text: "End your turn with 2 or more unflipped coins to gain 6 ARMOR." },
  { id: "leech", name: "Leech", group: "body", cost: 25, max: 1, engine: "bloodFavor", text: "Heal for a quarter of the damage your hits deal." },
  { id: "secondWind", name: "Second Wind", group: "body", cost: 25, max: 1, engine: "secondWind", text: "Once per fight, a killing blow leaves you at 1 health." },

  {
    id: "keenEdge", name: "Keen Edge", group: "build", cost: 12, max: 1, engine: "keenEdge",
    text: "Your skills of 3 coins or more deal 4 more DMG.",
    fits: (skills) => skills.some((skill) => skill.damage && (skill.pattern || "").length >= 3),
  },
  { id: "tinder", name: "Tinder", group: "build", cost: 14, max: 1, mods: { burnPlus: 2 }, text: "Your BURN applies 2 more.", fits: onFoe("burn") },
  { id: "barbs", name: "Barbs", group: "build", cost: 14, max: 1, mods: { bleedPlus: 2 }, text: "Your BLEED applies 2 more.", fits: onFoe("bleed") },
  { id: "venom", name: "Venom", group: "build", cost: 14, max: 1, mods: { poisonPlus: 1 }, text: "Your POISON applies 1 more.", fits: onFoe("poison") },
  { id: "longHex", name: "Long Hex", group: "build", cost: 14, max: 1, mods: { weakPlus: 1 }, text: "Your WEAK lasts 1 more turn.", fits: onFoe("weak") },
  { id: "deepMark", name: "Deep Mark", group: "build", cost: 14, max: 1, mods: { exposePlus: 1 }, text: "Your EXPOSE lasts 1 more turn.", fits: onFoe("expose") },
  { id: "plating", name: "Plating", group: "build", cost: 14, max: 1, mods: { armorPlus: 4 }, text: "Your ARMOR skills grant 4 more.", fits: (skills) => skills.some((skill) => skill.armor) },
  { id: "spines", name: "Spines", group: "build", cost: 14, max: 1, mods: { thornsPlus: 2 }, text: "Your THORNS return 2 more.", fits: onSelf("thorns") },
  { id: "balm", name: "Balm", group: "build", cost: 14, max: 1, mods: { healPlus: 4 }, text: "Your HEAL skills restore 4 more.", fits: (skills) => skills.some((skill) => skill.heal) },
  { id: "dew", name: "Dew", group: "build", cost: 14, max: 1, mods: { regenPlus: 2 }, text: "Your REGEN heals 2 more.", fits: onSelf("regen") },
  { id: "thirst", name: "Thirst", group: "build", cost: 14, max: 1, mods: { stealPlus: 4 }, text: "Your LIFESTEAL heals 4 more.", fits: (skills) => skills.some((skill) => skill.lifesteal) },

  { id: "wager", name: "Wager", group: "coin", cost: 10, max: 2 },
];

const BY_ID = Object.fromEntries(BOONS.map((boon) => [boon.id, boon]));

export function getBoon(id) {
  return BY_ID[id] || null;
}

export function boonCost(boon) {
  return price(boon.cost);
}

export function boonText(boon) {
  if (boon.id === "wager") return `Clear this layer to win ${boonCost(boon) * WAGER_RETURN} coins.`;
  return boon.text;
}

export function boonCount(run, id) {
  if (id === "might") return Math.round((run.might || 0) / MIGHT_STEP);
  return run.boons?.[id] || 0;
}

/** Can this be offered to this hero right now? */
export function boonOpen(boon, run, skills) {
  if (boon.id === "bandage") return run.hp < run.maxHp;
  if (boon.id === "feast") return run.hp <= run.maxHp * 0.6;
  if (boon.max && boonCount(run, boon.id) >= boon.max) return false;
  return boon.fits ? boon.fits(skills) : true;
}

/** Three offers: a heal when the hero is hurt, one that fits the deck when there is one, the rest for anyone. */
export function rollOffers(run, skills, rand = Math.random) {
  const open = BOONS.filter((boon) => boonOpen(boon, run, skills));
  const of = (group) => open.filter((boon) => boon.group === group);
  const draw = (list) => (list.length ? list.splice(Math.floor(rand() * list.length), 1)[0] : null);
  const heals = of("heal");
  const build = of("build");
  const rest = of("body").concat(of("coin"));
  const out = [];
  if (heals.length) out.push(heals.length > 1 && rand() < 0.5 ? BY_ID.feast : BY_ID.bandage);
  const fit = draw(build);
  if (fit) out.push(fit);
  while (out.length < 3 && rest.length) out.push(draw(rest));
  while (out.length < 3 && build.length) out.push(draw(build));
  return out.map((boon) => boon.id);
}

/** Puts a bought offer on the run. The caller has already taken the coins. */
export function takeBoon(run, id) {
  const boon = BY_ID[id];
  if (!boon) return false;
  if (id === "bandage") run.hp = Math.min(run.maxHp, run.hp + Math.ceil(run.maxHp * 0.3));
  else if (id === "feast") run.hp = run.maxHp;
  else if (id === "might") run.might = (run.might || 0) + MIGHT_STEP;
  else {
    run.boons = { ...(run.boons || {}), [id]: boonCount(run, id) + 1 };
    if (id === "vigor") {
      run.hpBonus = (run.hpBonus || 0) + VIGOR_HP;
      run.maxHp += VIGOR_HP;
      run.hp += VIGOR_HP;
    }
    if (id === "luckyCoin") run.flipBonus = (run.flipBonus || 0) + 1;
    if (id === "wager") run.bounty = (run.bounty || 0) + boonCost(boon) * WAGER_RETURN;
  }
  return true;
}

/** Numbers the run adds on top of gear. */
export function runMods(run) {
  const mods = {};
  for (const boon of BOONS) {
    const count = boon.mods ? boonCount(run, boon.id) : 0;
    for (const [key, value] of Object.entries(count ? boon.mods : {})) mods[key] = (mods[key] || 0) + value * count;
  }
  return mods;
}

export function addMods(base, extra) {
  const out = { ...(base || {}) };
  for (const [key, value] of Object.entries(extra || {})) {
    out[key] = typeof value === "number" ? (typeof out[key] === "number" ? out[key] : 0) + value : value;
  }
  return out;
}

/** Fight rules the run has switched on. */
export function runRules(run) {
  return BOONS.filter((boon) => boon.engine && boonCount(run, boon.id) > 0).map((boon) => boon.engine);
}

/** What the run carries, for a short line on the camp screen. */
export function runTags(run) {
  const tags = [];
  for (const boon of BOONS) {
    const count = boonCount(run, boon.id);
    if (!count) continue;
    if (boon.id === "might") tags.push(`Might +${run.might}`);
    else if (boon.id === "vigor") tags.push(`Vigor +${run.hpBonus || 0}`);
    else if (boon.id === "wager") tags.push(`Wager ${run.bounty || 0}`);
    else tags.push(boon.name);
  }
  return tags;
}
