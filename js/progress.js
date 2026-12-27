/** Purse coins and per-fighter skill levels. Level 1 is the printed skill. */

import { price } from "./prices.js?v=110007";

export const MAX_SKILL_LEVEL = 5;

export function skillLevel(levels, characterId, skillId) {
  const found = levels?.[characterId]?.[skillId];
  return found > 1 ? found : 1;
}

export function upgradeCost(level) {
  return price(level * 10);
}

function step(base, min) {
  return Math.max(min, Math.round((base || 0) * 0.2));
}

export function scaleSkill(skill, level) {
  const ranks = Math.max(0, (level || 1) - 1);
  const next = structuredClone(skill);
  next.level = level || 1;
  if (!ranks) return next;
  if (next.damage) next.damage += step(skill.damage, 2) * ranks;
  if (next.armor) next.armor += step(skill.armor, 2) * ranks;
  if (next.heal) next.heal += step(skill.heal, 1) * ranks;
  if (next.foe) {
    if (next.foe.burn) next.foe.burn += step(skill.foe.burn, 1) * ranks;
    if (next.foe.weak) next.foe.weak += step(skill.foe.weak, 1) * ranks;
    if (next.foe.expose) next.foe.expose += step(skill.foe.expose, 1) * ranks;
    if (next.foe.bleed) next.foe.bleed = [skill.foe.bleed[0] + step(skill.foe.bleed[0], 1) * ranks, skill.foe.bleed[1]];
    if (next.foe.poison) next.foe.poison += step(skill.foe.poison, 1) * ranks;
  }
  if (next.self?.thorns) {
    next.self.thorns = [skill.self.thorns[0] + step(skill.self.thorns[0], 1) * ranks, skill.self.thorns[1]];
  }
  if (next.self?.regen) {
    next.self.regen = [skill.self.regen[0] + step(skill.self.regen[0], 1) * ranks, skill.self.regen[1]];
  }
  return next;
}

export function trainCharacter(def, levels) {
  const copy = structuredClone(def);
  copy.skills = copy.skills.map((skill) => scaleSkill(skill, skillLevel(levels, def.id, skill.id)));
  return copy;
}

export function bodyRank(training, characterId, key) {
  const found = training?.[characterId]?.[key];
  return found > 0 ? found : 0;
}

/** First purchase is 30. Each one after costs 10 more. */
export function bodyCost(rank) {
  return price(30 + 10 * (rank || 0));
}

export function trainedHp(def, training) {
  return def.hp + bodyRank(training, def.id, "hp") * 10;
}

export function trainedFlips(def, training) {
  return def.purse + bodyRank(training, def.id, "flips");
}
