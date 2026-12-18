/** The effect pool, and which class may carry which effect.
 *  Shop skills and items are built from this map, so a class only ever sees its own effects.
 */

export const EFFECTS = {
  burn: { name: "Burn", rule: "Ignores armor. Deals its number at the start of the turn, then shrinks by 1. New burn adds on." },
  bleed: { name: "Bleed", rule: "Ignores armor. Deals a fixed amount each turn for a set number of turns. New bleed adds to the amount." },
  poison: { name: "Poison", rule: "Ignores armor. Deals its number at the start of the turn, then grows by 1. It lasts the whole fight. New poison adds on." },
  weak: { name: "Weak", rule: "Hits deal half for a number of turns." },
  expose: { name: "Expose", rule: "Hits taken deal half again as much for a number of turns." },
  armor: { name: "Armor", rule: "Absorbs hits until the wearer's next turn starts, then drops to zero." },
  thorns: { name: "Thorns", rule: "Each attack that lands on the wearer deals a fixed amount back, ignoring armor, for a number of turns." },
  heal: { name: "Heal", rule: "Restores health on cast." },
  regen: { name: "Regen", rule: "Restores a fixed amount at the start of each turn for a number of turns." },
  focus: { name: "Focus", rule: "The next attack deals double. It does not stack." },
  lifesteal: { name: "Lifesteal", rule: "The attack heals its caster for the damage it deals." },
};

/** Core effects define the class. Minor effects each open a side build. */
export const CLASS_EFFECTS = {
  mage: { core: ["burn"], minor: ["weak", "heal", "regen"] },
  warrior: { core: ["bleed"], minor: ["expose", "focus", "armor", "thorns", "lifesteal"] },
  tank: { core: ["armor"], minor: ["thorns", "regen", "heal", "poison", "weak"] },
  archer: { core: ["expose", "focus"], minor: ["poison"] },
};

/** Builds are for design only. The player never sees these names. */
export const BUILDS = {
  mage: [
    { id: "fire", name: "Firemage", effects: ["burn"] },
    { id: "mender", name: "Self-healer", effects: ["heal", "regen"] },
  ],
  warrior: [
    { id: "bleeder", name: "Bleeder", effects: ["bleed"] },
    { id: "attacker", name: "Attacker", effects: ["expose", "focus"] },
    { id: "offtank", name: "Off-tank", effects: ["armor", "thorns"] },
    { id: "paladin", name: "Paladin", effects: ["lifesteal"] },
  ],
  tank: [
    { id: "untouchable", name: "Untouchable", effects: ["armor"] },
    { id: "reflect", name: "Reflecting", effects: ["thorns"] },
    { id: "sustain", name: "Sustain", effects: ["regen", "heal"] },
    { id: "slowkill", name: "Kill slowly", effects: ["poison"] },
  ],
  archer: [
    { id: "marksman", name: "Marksman", effects: ["expose", "focus"] },
    { id: "venom", name: "Poisonous", effects: ["poison"] },
  ],
};

export function classEffects(classId) {
  const map = CLASS_EFFECTS[classId];
  return map ? map.core.concat(map.minor) : [];
}

export function skillEffectIds(skill) {
  const found = new Set();
  const foe = skill.foe || {};
  const self = skill.self || {};
  const per = { ...(skill.damagePer || {}), ...(skill.consume || {}) };
  for (const id of ["burn", "bleed", "poison", "weak", "expose"]) if (foe[id] || per[id]) found.add(id);
  if (skill.armor || skill.damageFromArmor || per.armor) found.add("armor");
  for (const id of ["thorns", "regen", "focus"]) if (self[id] || per[id]) found.add(id);
  if (skill.bonusIfBleeding) found.add("bleed");
  if (skill.bonusIfExposed) found.add("expose");
  if (skill.bonusIfRegen) found.add("regen");
  if (skill.heal) found.add("heal");
  if (skill.lifesteal) found.add("lifesteal");
  return [...found];
}

/** Effects on a skill that the class does not own. Empty means the skill fits. */
export function offMapEffects(classId, skill) {
  const allowed = classEffects(classId);
  return skillEffectIds(skill).filter((id) => !allowed.includes(id));
}
