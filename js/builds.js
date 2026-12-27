/** Builds the game recognises. A build is found by what a kit does, not by which items were bought,
 *  so any route into it counts. Names are rewards: they stay hidden until a run assembles the build.
 */

import { liveSkill } from "./run.js?v=110007";
import { getRelic, relicTotals } from "./relics.js?v=110007";

export const BUILDS = [
  { id: "paladin", hero: "warrior", name: "Vampire", blurb: "Every hit drinks. You heal faster than they can hurt you.", need: (k) => k.lifesteal >= 3 },
  { id: "bleeder", hero: "warrior", name: "Bleeder", blurb: "Open wounds and let them run.", need: (k) => k.bleed >= 4 },
  { id: "attacker", hero: "warrior", name: "Executioner", blurb: "Expose them, wind up, end it in one swing.", need: (k) => k.expose >= 2 && k.focus >= 1 && k.big >= 1 },
  { id: "offtank", hero: "warrior", name: "Thornguard", blurb: "Plate and spikes. Their attacks pay you back.", need: (k) => k.armor >= 2 && k.thorns >= 1 && k.thornsPay >= 1 },
  { id: "fire", hero: "mage", name: "Firemage", blurb: "Stack the flames until the foe is a torch.", need: (k) => k.burn >= 4 && (k.burnPay >= 1 || k.burnBoost >= 2) },
  { id: "mender", hero: "mage", name: "Lifebinder", blurb: "Mend, regrow, and turn life into a weapon.", need: (k) => k.heal + k.regen >= 4 },
  { id: "reflect", hero: "tank", name: "Reflecting Tank", blurb: "Stand still. Everything that hits you, hits back.", need: (k) => k.thorns >= 2 && (k.thornsPay >= 1 || k.thornsBoost >= 1) },
  { id: "untouchable", hero: "tank", name: "Bulwark", blurb: "Armor that never quite comes off, and a slam built from it.", need: (k) => k.armor >= 5 || (k.armor >= 4 && k.armorPay >= 1) },
  { id: "sustain", hero: "tank", name: "Undying", blurb: "Heal through anything. Outlast them.", need: (k) => k.heal + k.regen >= 4 },
  { id: "slowkill", hero: "tank", name: "Plaguebearer", blurb: "Poison that grows while you wait behind armor.", need: (k) => k.poison >= 4 },
  { id: "marksman", hero: "archer", name: "One-Shot", blurb: "Mark the target, steady the aim, one arrow.", need: (k) => k.expose >= 2 && k.focus >= 1 && k.big >= 2 },
  { id: "venom", hero: "archer", name: "Venomancer", blurb: "Every arrow poisons; the poison does the rest.", need: (k) => k.poison >= 4 },

];

export function buildById(id) {
  return BUILDS.find((b) => b.id === id) || null;
}

/** What a run's skills and relics do, counted. */
export function kitOf(run) {
  const k = { lifesteal: 0, bleed: 0, expose: 0, focus: 0, big: 0, armor: 0, thorns: 0, burn: 0, burnPay: 0, burnBoost: 0, heal: 0, regen: 0, thornsPay: 0, thornsBoost: 0, armorPay: 0, poison: 0 };
  for (const entry of run.skills) {
    const s = liveSkill(entry);
    const per = { ...(s.damagePer || {}), ...(s.consume || {}) };
    if (s.lifesteal) k.lifesteal += 1;
    if (s.foe?.bleed || s.bonusIfBleeding) k.bleed += 1;
    if (s.foe?.expose || s.bonusIfExposed) k.expose += 1;
    if (s.self?.focus) k.focus += 1;
    if ((s.damage || 0) >= 18 || s.bonusIfExposed) k.big += 1;
    if (s.armor) k.armor += 1;
    if (s.self?.thorns) k.thorns += 1;
    if (s.foe?.burn) k.burn += 1;
    if (per.burn) k.burnPay += 1;
    if (s.heal) k.heal += 1;
    if (s.self?.regen || s.bonusIfRegen) k.regen += 1;
    if (per.thorns) k.thornsPay += 1;
    if (per.armor || s.damageFromArmor) k.armorPay += 1;
    if (s.foe?.poison || per.poison) k.poison += 1;
  }
  for (const id of run.relics) {
    const { mods, boons } = relicTotals([id]);
    countRelic(k, mods, boons);
  }
  return k;
}

function countRelic(k, mods, boons) {
  if (mods.vamp || mods.stealPlus || mods.stealMult || boons.includes("bloodFavor")) k.lifesteal += 1;
  if (mods.bleedPlus || mods.bleedOnHit) k.bleed += 1;
  if (mods.burnPlus || mods.burnMult || mods.burnSlow) k.burnBoost += 1;
  if (mods.thornsPlus || mods.thornsReflect) k.thornsBoost += 1;
  if (mods.armorPlus || mods.armorKeep || mods.startArmor) k.armor += 1;
  if (mods.healPlus || mods.overhealArmor || mods.healHarm) k.heal += 1;
  if (mods.regenPlus) k.regen += 1;
  if (mods.poisonPlus || mods.poisonGrow || mods.poisonArmor) k.poison += 1;
  if (mods.focusMult || mods.exposeFocus) k.focus += 1;
  if (mods.exposeMult || mods.exposePlus) k.expose += 1;
}

/** Builds this run has assembled that the profile has not seen yet. Marks them found. */
export function discover(profile, run) {
  profile.discovered = profile.discovered || [];
  run.builds = run.builds || [];
  const kit = kitOf(run);
  const fresh = [];
  for (const b of BUILDS) {
    if (b.hero !== run.hero || run.builds.includes(b.id) || !b.need(kit)) continue;
    run.builds.push(b.id);
    if (!profile.discovered.includes(b.id)) {
      profile.discovered.push(b.id);
      fresh.push(b);
    }
  }
  return fresh;
}

export const DISCOVERY_MARKS = 20;
export const HYBRID_MARKS = 30;

export function keystoneFor(buildId) {
  return ["vampireFang", "openWound", "killersEye", "mirrorMail", "emberCrown", "sunIdol", "mirrorBastion", "bastionCore", "aegis", "toxicHide", "deadeyeScope", "blackVial"]
    .map(getRelic)
    .find((r) => r?.build === buildId) || null;
}
