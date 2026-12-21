/** Skills and items for sale. Every offer names the classes it is sold to.
 *
 *  A skill offer is { id, name, classes, builds, pattern, ...what it does }. Its price is 15 per coin in the sequence.
 *    damage, armor, heal          numbers
 *    lifesteal                    true: the attack heals for the damage it deals
 *    foe                          burn, poison, weak, expose as numbers; bleed as [amount, turns]
 *    self                         thorns and regen as [amount, turns]; focus as true
 *
 *  Three kinds of payoff. Each one is explained in words under the skill, never as a pill.
 *    consume                      spends every stack and deals damage for each one spent
 *    damagePer                    deals extra damage for each stack and leaves the stacks alone
 *    bonusIfBleeding, bonusIfExposed, bonusIfRegen   extra damage while the condition holds
 *  consume and damagePer count burn, bleed, poison on the foe, or armor, thorns on the caster.
 *
 *  An item offer is { id, name, cost, classes, builds, rare?, text, mods }. Plain items are 30, rare (gold) items are 50.
 *    Plain items add a number to what the hero applies. Rare items change a rule.
 *    The engine reads mods; see the list at the bottom of this file.
 *
 *  builds names the builds in effects.js that a piece belongs to. Players never see it.
 *  This pool is wide on purpose so every build can be tried. The real shops will stock less.
 */

const SKILL_PER_COIN = 15;
/** Skills of these builds come with the game; every other skill is unlocked with marks. */
export const FREE_BUILDS = ["paladin", "fire", "reflect", "marksman"];
const PLAIN = 30;
const RARE = 50;

export const SKILL_OFFERS = [
  // Mage
  { id: "kindle", name: "Kindle", classes: ["mage"], builds: ["fire"], pattern: "TT", foe: { burn: 7 } },
  { id: "blast", name: "Blast", classes: ["mage"], builds: ["fire"], pattern: "THT", damage: 8, consume: { burn: 2 } },
  { id: "mend", name: "Mend", classes: ["mage"], builds: ["mender"], pattern: "HH", heal: 14 },
  { id: "renew", name: "Renew", classes: ["mage"], builds: ["mender"], pattern: "TH", self: { regen: [5, 3] } },
  { id: "bloom", name: "Bloom", classes: ["mage"], builds: ["mender"], pattern: "TTH", damage: 12, bonusIfRegen: 10 },
  { id: "fireball", name: "Fireball", classes: ["mage"], builds: ["fire"], pattern: "HHT", damage: 10, foe: { burn: 4 } },
  { id: "inferno", name: "Inferno", classes: ["mage"], builds: ["fire"], pattern: "THTH", damage: 8, damagePer: { burn: 2 } },
  { id: "wither", name: "Wither", classes: ["mage"], builds: [], pattern: "HTT", damage: 8, foe: { weak: 2 } },

  // Warrior
  { id: "rend", name: "Rend", classes: ["warrior"], builds: ["bleeder"], pattern: "TT", damage: 6, foe: { bleed: [5, 3] } },
  { id: "gut", name: "Gut", classes: ["warrior"], builds: ["bleeder"], pattern: "HTH", damage: 12, bonusIfBleeding: 12 },
  { id: "sunder", name: "Sunder", classes: ["warrior"], builds: ["attacker"], pattern: "TH", damage: 6, foe: { expose: 2 } },
  { id: "roar", name: "Roar", classes: ["warrior"], builds: ["attacker"], pattern: "HH", armor: 6, self: { focus: true } },
  { id: "bristle", name: "Bristle", classes: ["warrior"], builds: ["offtank"], pattern: "HHT", armor: 10, self: { thorns: [4, 2] } },
  { id: "riposte", name: "Riposte", classes: ["warrior"], builds: ["offtank"], pattern: "TTH", damage: 8, damagePer: { thorns: 2 } },
  { id: "drain", name: "Drain", classes: ["warrior"], builds: ["paladin"], pattern: "THH", damage: 10, lifesteal: true },
  { id: "bloodlust", name: "Bloodlust", classes: ["warrior"], builds: ["paladin"], pattern: "TH", damage: 7, lifesteal: true },
  { id: "feast", name: "Crimson Feast", classes: ["warrior"], builds: ["paladin"], pattern: "THTH", damage: 26, lifesteal: true },
  { id: "lacerate", name: "Lacerate", classes: ["warrior"], builds: ["bleeder"], pattern: "HTT", damage: 8, foe: { bleed: [6, 3] } },
  { id: "smite", name: "Smite", classes: ["warrior"], builds: ["paladin"], pattern: "HTT", damage: 16, lifesteal: true },

  // Tank
  { id: "slam", name: "Slam", classes: ["tank"], builds: ["untouchable"], pattern: "HT", damage: 4, damagePer: { armor: 2 } },
  { id: "spikes", name: "Spikes", classes: ["tank"], builds: ["reflect"], pattern: "TH", armor: 8, self: { thorns: [4, 2] } },
  { id: "spite", name: "Spite", classes: ["tank"], builds: ["reflect"], pattern: "HHT", damage: 8, consume: { thorns: 3 } },
  { id: "bramble", name: "Bramble", classes: ["tank"], builds: ["reflect"], pattern: "HH", armor: 10, self: { thorns: [5, 3] } },
  { id: "retaliate", name: "Retaliate", classes: ["tank"], builds: ["reflect"], pattern: "THT", damage: 6, damagePer: { thorns: 3 } },
  { id: "recover", name: "Recover", classes: ["tank"], builds: ["sustain"], pattern: "THH", heal: 16 },
  { id: "endure", name: "Endure", classes: ["tank"], builds: ["sustain"], pattern: "TTH", armor: 6, self: { regen: [5, 3] } },
  { id: "toxin", name: "Toxin", classes: ["tank"], builds: ["slowkill"], pattern: "HTH", armor: 8, foe: { poison: 2 } },
  { id: "fester", name: "Fester", classes: ["tank"], builds: ["slowkill"], pattern: "THT", damage: 6, damagePer: { poison: 2 } },
  { id: "taunt", name: "Taunt", classes: ["tank"], builds: [], pattern: "HTT", armor: 8, foe: { weak: 2 } },

  // Archer
  { id: "aim", name: "Aim", classes: ["archer"], builds: ["marksman"], pattern: "HH", damage: 4, self: { focus: true } },
  { id: "tag", name: "Tag", classes: ["archer"], builds: ["marksman"], pattern: "TH", damage: 6, foe: { expose: 2 } },
  { id: "pierce", name: "Pierce", classes: ["archer"], builds: ["marksman"], pattern: "THT", damage: 14, bonusIfExposed: 10 },
  { id: "steady", name: "Steady", classes: ["archer"], builds: ["marksman"], pattern: "T", armor: 4, self: { focus: true } },
  { id: "headshot", name: "Headshot", classes: ["archer"], builds: ["marksman"], pattern: "HTHT", damage: 22, bonusIfExposed: 14 },
  { id: "toxicCloud", name: "Toxic Cloud", classes: ["archer"], builds: ["venom"], pattern: "TTH", foe: { poison: 4 } },
  { id: "dart", name: "Dart", classes: ["archer"], builds: ["venom"], pattern: "HT", damage: 5, foe: { poison: 2 } },
  { id: "blight", name: "Blight", classes: ["archer"], builds: ["venom"], pattern: "HHT", damage: 6, consume: { poison: 3 } },
].map((offer) => ({
  ...offer,
  cost: SKILL_PER_COIN * offer.pattern.length,
  unlock: offer.builds.length === 0 || offer.builds.some((b) => FREE_BUILDS.includes(b)) ? 0 : 10 + 6 * offer.pattern.length,
}));

export const ITEM_OFFERS = [
  // Plain: a number added to what the hero applies.
  { id: "emberRing", name: "Ember ring", cost: PLAIN, classes: ["mage"], builds: ["fire"], text: "Burn you apply +2.", mods: { burnPlus: 2 } },
  { id: "herbPouch", name: "Herb pouch", cost: PLAIN, classes: ["mage", "tank"], builds: ["mender", "sustain"], text: "Your heals +4.", mods: { healPlus: 4 } },
  { id: "dewVial", name: "Dew vial", cost: PLAIN, classes: ["mage", "tank"], builds: ["mender", "sustain"], text: "Regen you gain +2.", mods: { regenPlus: 2 } },
  { id: "hexDoll", name: "Hex doll", cost: PLAIN, classes: ["mage", "tank"], builds: [], text: "Weak you apply lasts 1 more turn.", mods: { weakPlus: 1 } },
  { id: "barbedEdge", name: "Barbed edge", cost: PLAIN, classes: ["warrior"], builds: ["bleeder"], text: "Bleed you apply +2.", mods: { bleedPlus: 2 } },
  { id: "whetstone", name: "Whetstone", cost: PLAIN, classes: ["warrior", "archer"], builds: ["attacker", "marksman"], text: "Your attacks +3 damage.", mods: { hitPlus: 3 } },
  { id: "spyglass", name: "Spyglass", cost: PLAIN, classes: ["warrior", "archer"], builds: ["attacker", "marksman"], text: "Expose you apply lasts 1 more turn.", mods: { exposePlus: 1 } },
  { id: "ironPlate", name: "Iron plate", cost: PLAIN, classes: ["warrior", "tank"], builds: ["offtank", "untouchable"], text: "Armor you gain +4.", mods: { armorPlus: 4 } },
  { id: "spikedCollar", name: "Spiked collar", cost: PLAIN, classes: ["warrior", "tank"], builds: ["offtank", "reflect"], text: "Thorns you gain +2.", mods: { thornsPlus: 2 } },
  { id: "bloodChalice", name: "Blood chalice", cost: PLAIN, classes: ["warrior"], builds: ["paladin"], text: "Lifesteal heals 4 more.", mods: { stealPlus: 4 } },
  { id: "venomSac", name: "Venom sac", cost: PLAIN, classes: ["tank", "archer"], builds: ["slowkill", "venom"], text: "Poison you apply +1.", mods: { poisonPlus: 1 } },

  // Rare: a rule changes.
  { id: "coalHeart", name: "Coal heart", cost: RARE, rare: true, classes: ["mage"], builds: ["fire"], text: "Burn on your foe fades every second turn.", mods: { burnSlow: true } },
  { id: "sunIdol", name: "Sun idol", cost: RARE, rare: true, classes: ["mage"], builds: ["mender"], text: "Your healing also damages the foe for half the amount.", mods: { healHarm: 0.5 } },
  { id: "openWound", name: "Open wound", cost: RARE, rare: true, classes: ["warrior"], builds: ["bleeder"], text: "Your attacks make a bleeding foe bleed at once.", mods: { bleedOnHit: true } },
  { id: "killersEye", name: "Killer's eye", cost: RARE, rare: true, classes: ["warrior"], builds: ["attacker"], text: "Exposed foes take double from you.", mods: { exposeMult: 2 } },
  { id: "mirrorShield", name: "Mirror shield", cost: RARE, rare: true, classes: ["warrior", "tank"], builds: ["offtank", "reflect"], text: "Thorns also returns half of what your armor blocks.", mods: { thornsReflect: 0.5 } },
  { id: "aegis", name: "Aegis", cost: RARE, rare: true, classes: ["warrior", "tank"], builds: ["paladin", "sustain"], text: "Healing above full health becomes armor.", mods: { overhealArmor: true } },
  { id: "bastionCore", name: "Bastion core", cost: RARE, rare: true, classes: ["tank"], builds: ["untouchable"], text: "Keep half your armor when your turn starts.", mods: { armorKeep: 0.5 } },
  { id: "toxicHide", name: "Toxic hide", cost: RARE, rare: true, classes: ["tank"], builds: ["slowkill"], text: "When poison hurts your foe, gain that much armor.", mods: { poisonArmor: true } },
  { id: "deadeye", name: "Deadeye", cost: RARE, rare: true, classes: ["archer"], builds: ["marksman"], text: "Focus triples the attack.", mods: { focusMult: 3 } },
  { id: "blackVial", name: "Black vial", cost: RARE, rare: true, classes: ["archer"], builds: ["venom"], text: "Poison on your foe grows by 2 each turn.", mods: { poisonGrow: 2 } },
];

/** Every mod the engine understands.
 *  Added to what you apply:  burnPlus, bleedPlus, poisonPlus, weakPlus, exposePlus,
 *                            armorPlus, thornsPlus, regenPlus, healPlus, stealPlus, hitPlus
 *  Rules:  burnSlow, healHarm, bleedOnHit, exposeMult, focusMult, thornsReflect,
 *          overhealArmor, armorKeep, poisonArmor, poisonGrow
 */
