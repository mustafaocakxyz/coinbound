import { ITEM_OFFERS, SKILL_OFFERS } from "./catalog.js?v=6";
import { offMapEffects } from "./effects.js?v=3";
import { price } from "./prices.js?v=2";

export const DECK_SIZE = 4;
export const GEAR_SLOTS = 3;

let classSkills = () => [];

/** The page binds this to the live fighter list so the shop and the fight use one copy. */
export function bindClassSkills(fn) {
  classSkills = fn;
}

/** A shop only sells an offer to the classes it names. */
function soldTo(offer, classId) {
  return Array.isArray(offer.classes) && offer.classes.includes(classId);
}

function priced(offer) {
  return { ...offer, cost: price(offer.cost) };
}

/** What the worn gear adds up to. Numbers add, rules switch on. The fight reads the result. */
export function gearMods(gear) {
  const mods = {};
  (gear || []).forEach((id) => {
    const item = id ? findItem(id) : null;
    Object.entries(item?.mods || {}).forEach(([key, value]) => {
      mods[key] = typeof value === "number" ? (mods[key] || 0) + value : value;
    });
  });
  return mods;
}

/** Skill offers that carry an effect their class does not own. */
export function catalogProblems() {
  const found = [];
  for (const offer of SKILL_OFFERS) {
    for (const classId of offer.classes || []) {
      const stray = offMapEffects(classId, offer);
      if (stray.length) found.push(`${offer.name} gives ${classId} ${stray.join(", ")}`);
    }
  }
  return found;
}

/** Something a hero already owns stays theirs, whatever the shop sells today. */
export function findSkillDef(classId, skillId) {
  const base = classSkills(classId).find((skill) => skill.id === skillId);
  if (base) return base;
  return SKILL_OFFERS.find((skill) => skill.id === skillId) || null;
}

function uniqueOwned(classId, ids, resolve) {
  const owned = [];
  (ids || []).forEach((id) => {
    if (id && resolve(classId, id) && !owned.includes(id)) owned.push(id);
  });
  return owned;
}

/** Class skills are always owned. The deck is four owned skills. Gear is three owned items, each used once. */
export function settleLoadout(hero) {
  const base = classSkills(hero.classId).map((skill) => skill.id);
  const skills = uniqueOwned(hero.classId, base.concat(hero.skills || []), findSkillDef);
  const deck = [];
  const take = (id) => {
    if (deck.length >= DECK_SIZE) return;
    if (skills.includes(id) && !deck.includes(id)) deck.push(id);
  };
  (hero.deck || []).forEach(take);
  base.forEach(take);
  const items = uniqueOwned(hero.classId, hero.items || [], (_classId, id) => ITEM_OFFERS.find((item) => item.id === id));
  const used = new Set();
  const gear = Array.from({ length: GEAR_SLOTS }, (_slot, index) => {
    const id = hero.gear?.[index] || null;
    if (!id || !items.includes(id) || used.has(id)) return null;
    used.add(id);
    return id;
  });
  return { skills, deck, items, gear };
}

export function skillOffersFor(hero) {
  const owned = new Set(settleLoadout(hero).skills);
  return SKILL_OFFERS.filter((offer) => soldTo(offer, hero.classId) && !owned.has(offer.id)).map(priced);
}

export function findItem(id) {
  return ITEM_OFFERS.find((item) => item.id === id) || null;
}

export function itemOffersFor(hero) {
  const owned = new Set(settleLoadout(hero).items);
  return ITEM_OFFERS.filter((offer) => soldTo(offer, hero.classId) && !owned.has(offer.id)).map(priced);
}

export function buySkill(hero, skillId, coins) {
  const offer = SKILL_OFFERS.find((skill) => skill.id === skillId);
  if (!offer || !soldTo(offer, hero.classId)) return null;
  const kit = settleLoadout(hero);
  if (kit.skills.includes(skillId)) return null;
  const cost = price(offer.cost);
  if (coins < cost) return null;
  return { ...kit, skills: kit.skills.concat(skillId), coins: coins - cost };
}

export function buyItem(hero, itemId, coins) {
  const offer = ITEM_OFFERS.find((item) => item.id === itemId);
  if (!offer || !soldTo(offer, hero.classId)) return null;
  const kit = settleLoadout(hero);
  if (kit.items.includes(itemId)) return null;
  const cost = price(offer.cost);
  if (coins < cost) return null;
  return { ...kit, items: kit.items.concat(itemId), coins: coins - cost };
}

export function placeSkill(hero, slot, skillId) {
  const kit = settleLoadout(hero);
  if (slot < 0 || slot >= DECK_SIZE || !kit.skills.includes(skillId)) return null;
  const deck = kit.deck.slice();
  const from = deck.indexOf(skillId);
  if (from === slot) return kit;
  if (from >= 0) {
    const displaced = deck[slot];
    deck[slot] = skillId;
    deck[from] = displaced;
  } else {
    deck[slot] = skillId;
  }
  return { ...kit, deck };
}

export function placeItem(hero, slot, itemId) {
  const kit = settleLoadout(hero);
  if (slot < 0 || slot >= GEAR_SLOTS) return null;
  if (itemId && !kit.items.includes(itemId)) return null;
  const gear = kit.gear.slice();
  if (!itemId) {
    gear[slot] = null;
    return { ...kit, gear };
  }
  const from = gear.indexOf(itemId);
  if (from === slot) return kit;
  if (from >= 0) gear[from] = gear[slot];
  gear[slot] = itemId;
  return { ...kit, gear };
}
