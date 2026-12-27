/** Relics: everything a run can carry besides skills.
 *
 *  kind     starter   picked at the start; seeds a build and hands over one of its skills
 *           keystone  turns a build on; one per build
 *           rare      changes a rule
 *           common    adds a number
 *  classes  who can find it; null means anyone
 *  build    the build it belongs to (see effects.js); a run leans its offers toward its target build
 *  mods     numbers and rules the fight engine reads (see the list at the bottom of catalog.js)
 *  boons    older engine switches (ironStart, secondWind, bloodFavor, scatterPurse, keenEdge, longMemory)
 *  run      things the run applies outside a fight: maxHp, flips, goldPct, campHeal
 *  unlock   marks to unlock it; 0 means it is there from the first run
 *  icon     the pixel icon drawn for it (icons.js)
 */

const R = (o) => ({ classes: null, build: null, mods: {}, boons: [], run: {}, unlock: 0, ...o });

export const RELICS = [
  // ---- Starters: one per build. The headline build of each hero is free.
  R({ id: "bloodRosary", kind: "starter", classes: ["warrior"], build: "paladin", name: "Blood Rosary", icon: "rosary", tint: "#d8434e", text: "Lifesteal heals 2 more.", mods: { stealPlus: 2, hitPlus: 1 } }),
  R({ id: "rustyHook", kind: "starter", classes: ["warrior"], build: "bleeder", name: "Rusty Hook", icon: "hook", tint: "#c0523e", text: "Bleed you apply +2.", mods: { bleedPlus: 2 }, unlock: 40 }),
  R({ id: "warHorn", kind: "starter", classes: ["warrior"], build: "attacker", name: "War Horn", icon: "horn", tint: "#e0a548", text: "Your attacks +2 damage.", mods: { hitPlus: 2 }, unlock: 65 }),
  R({ id: "barbedPauldron", kind: "starter", classes: ["warrior"], build: "offtank", name: "Barbed Pauldron", icon: "shield", tint: "#8fa0b8", text: "Armor you gain +2, thorns +1.", mods: { armorPlus: 2, thornsPlus: 1 }, unlock: 65 }),

  R({ id: "emberShard", kind: "starter", classes: ["mage"], build: "fire", name: "Ember Shard", icon: "gem", tint: "#f2803a", text: "Burn you apply +1.", mods: { burnPlus: 1 } }),
  R({ id: "mossCharm", kind: "starter", classes: ["mage"], build: "mender", name: "Moss Charm", icon: "leaf", tint: "#6cc46a", text: "Regen +2, heals +2.", mods: { regenPlus: 2, healPlus: 2 }, unlock: 50 }),

  R({ id: "thornBrooch", kind: "starter", classes: ["tank"], build: "reflect", name: "Thorn Brooch", icon: "thorn", tint: "#7fbf6a", text: "Thorns you gain +2.", mods: { thornsPlus: 2 } }),
  R({ id: "ironRivets", kind: "starter", classes: ["tank"], build: "untouchable", name: "Iron Rivets", icon: "shield", tint: "#9aa6b8", text: "Armor you gain +3.", mods: { armorPlus: 3 }, unlock: 50 }),
  R({ id: "herbSash", kind: "starter", classes: ["tank"], build: "sustain", name: "Herb Sash", icon: "leaf", tint: "#8cc46a", text: "Your heals +3.", mods: { healPlus: 3 }, unlock: 55 }),
  R({ id: "toadGland", kind: "starter", classes: ["tank"], build: "slowkill", name: "Toad Gland", icon: "vial", tint: "#86c23a", text: "Poison you apply +1.", mods: { poisonPlus: 1 }, unlock: 55 }),

  R({ id: "hawkFeather", kind: "starter", classes: ["archer"], build: "marksman", name: "Hawk Feather", icon: "feather", tint: "#e6c36a", text: "Your attacks +2 damage.", mods: { hitPlus: 2 } }),
  R({ id: "viperTooth", kind: "starter", classes: ["archer"], build: "venom", name: "Viper Tooth", icon: "fang", tint: "#7ccf54", text: "Poison you apply +1.", mods: { poisonPlus: 1 }, unlock: 50 }),

  // General starters fill the choice when a hero has fewer than three of its own.
  R({ id: "luckyPenny", kind: "starter", name: "Lucky Penny", icon: "coin", tint: "#f0c14b", text: "Start with 25 gold. Gold from fights +10%.", run: { gold: 25, goldPct: 10 } }),
  R({ id: "travelPack", kind: "starter", name: "Traveler's Pack", icon: "bag", tint: "#b98a5a", text: "Gain 15 max health. Campfires heal 10% more.", run: { maxHp: 15, campHeal: 10 } }),
  R({ id: "oldMap", kind: "starter", name: "Old Map", icon: "map", tint: "#d9c08a", text: "Start with a free shop reroll each act, and 1 extra skill choice after fights.", run: { rerolls: 1, extraChoice: 1 } }),

  // ---- Keystones: the relic that turns a build on.
  R({ id: "vampireFang", kind: "keystone", classes: ["warrior"], build: "paladin", name: "Vampire Fang", icon: "fang", tint: "#e0404e", text: "Every hit heals you for 30% of its damage. Lifesteal heals double. Healing past full becomes armor.", mods: { vamp: 0.3, stealMult: 2, overhealArmor: true }, unlock: 75 }),
  R({ id: "openWound", kind: "keystone", classes: ["warrior"], build: "bleeder", name: "Open Wound", icon: "hook", tint: "#d0383e", text: "Your attacks make a bleeding foe bleed again at once. Bleed you apply +2.", mods: { bleedOnHit: true, bleedPlus: 2 }, unlock: 85 }),
  R({ id: "killersEye", kind: "keystone", classes: ["warrior"], build: "attacker", name: "Killer's Eye", icon: "eye", tint: "#e0a548", text: "Exposed foes take double damage from you.", mods: { exposeMult: 2 }, unlock: 85 }),
  R({ id: "mirrorMail", kind: "keystone", classes: ["warrior"], build: "offtank", name: "Mirror Mail", icon: "shield", tint: "#bcd0e8", text: "Thorns also return half of what your armor blocks. Thorns +2.", mods: { thornsReflect: 0.5, thornsPlus: 2 }, unlock: 85 }),

  R({ id: "emberCrown", kind: "keystone", classes: ["mage"], build: "fire", name: "Ember Crown", icon: "crown", tint: "#ff7a2e", text: "Burn you apply is doubled, and burn on your foe fades every second turn.", mods: { burnMult: 2, burnSlow: true }, unlock: 75 }),
  R({ id: "sunIdol", kind: "keystone", classes: ["mage"], build: "mender", name: "Sun Idol", icon: "sun", tint: "#ffd45a", text: "Your healing also hits the foe for half the amount. Heals +3.", mods: { healHarm: 0.5, healPlus: 3 }, unlock: 85 }),

  R({ id: "mirrorBastion", kind: "keystone", classes: ["tank"], build: "reflect", name: "Mirror Bastion", icon: "mirror", tint: "#9fe0e8", text: "Thorns return everything your armor blocks, and thorns +3.", mods: { thornsReflect: 1, thornsPlus: 3 }, unlock: 75 }),
  R({ id: "bastionCore", kind: "keystone", classes: ["tank"], build: "untouchable", name: "Bastion Core", icon: "core", tint: "#8fa6c8", text: "Keep half your armor when your turn starts. Armor +3.", mods: { armorKeep: 0.5, armorPlus: 3 }, unlock: 85 }),
  R({ id: "aegis", kind: "keystone", classes: ["tank"], build: "sustain", name: "Aegis", icon: "shield", tint: "#f0d27a", text: "Healing past full becomes armor. Heals +4.", mods: { overhealArmor: true, healPlus: 4 }, unlock: 85 }),
  R({ id: "toxicHide", kind: "keystone", classes: ["tank"], build: "slowkill", name: "Toxic Hide", icon: "vial", tint: "#7ccf54", text: "When poison hurts your foe, gain that much armor. Poison +1.", mods: { poisonArmor: true, poisonPlus: 1 }, unlock: 85 }),

  R({ id: "deadeyeScope", kind: "keystone", classes: ["archer"], build: "marksman", name: "Deadeye Scope", icon: "scope", tint: "#ffe07a", text: "Focus triples your next attack. Applying expose grants focus.", mods: { focusMult: 3, exposeFocus: true }, unlock: 75 }),
  R({ id: "blackVial", kind: "keystone", classes: ["archer"], build: "venom", name: "Black Vial", icon: "vial", tint: "#5a3a7a", text: "Poison on your foe grows by 2 each turn. Poison +1.", mods: { poisonGrow: 2, poisonPlus: 1 }, unlock: 85 }),

  // ---- Rare: a rule changes. Flip-benders live here.
  R({ id: "oracleLens", kind: "rare", name: "Oracle Lens", icon: "eye", tint: "#9fd0ff", text: "You always see the face of your next flip before you throw it.", mods: { peek: true }, unlock: 55 }),
  R({ id: "loadedThumb", kind: "rare", name: "Loaded Thumb", icon: "thumb", tint: "#e8b48a", text: "Once each turn, throw your last coin again.", mods: { reflip: 1 } }),
  R({ id: "keepsakeClasp", kind: "rare", name: "Keepsake Clasp", icon: "clasp", tint: "#d9b55a", text: "The last coin of your row carries over into your next turn.", mods: { carryFace: 1 }, unlock: 55 }),
  R({ id: "secondWind", kind: "rare", name: "Second Wind", icon: "heart", tint: "#ff8a8a", text: "Once per fight, a killing blow leaves you at 1 health.", boons: ["secondWind"] }),
  R({ id: "leechCharm", kind: "rare", name: "Leech Charm", icon: "fang", tint: "#b04050", text: "Heal for a quarter of the damage your hits deal.", boons: ["bloodFavor"], unlock: 40 }),
  R({ id: "luckyCoin", kind: "rare", name: "Lucky Coin", icon: "coin", tint: "#f0c14b", text: "Flip 1 more coin every turn.", run: { flips: 1 } }),
  R({ id: "longMemory", kind: "rare", name: "Long Memory", icon: "hourglass", tint: "#c0a0e0", text: "Skills of 4 coins or more rest one turn less.", boons: ["longMemory"], unlock: 35 }),
  R({ id: "coalHeart", kind: "rare", classes: ["mage"], build: "fire", name: "Coal Heart", icon: "core", tint: "#ff6a3a", text: "Burn you apply +2.", mods: { burnPlus: 2 } }),
  R({ id: "spikedCollar", kind: "rare", classes: ["warrior", "tank"], build: "reflect", name: "Spiked Collar", icon: "thorn", tint: "#9ad08a", text: "Thorns you gain +2.", mods: { thornsPlus: 2 } }),
  R({ id: "bloodChalice", kind: "rare", classes: ["warrior"], build: "paladin", name: "Blood Chalice", icon: "chalice", tint: "#c8384a", text: "Lifesteal heals 4 more.", mods: { stealPlus: 4 } }),
  R({ id: "spyglass", kind: "rare", classes: ["warrior", "archer"], build: "marksman", name: "Spyglass", icon: "scope", tint: "#d8c08a", text: "Expose you apply lasts 1 more turn.", mods: { exposePlus: 1 } }),

  // ---- Rare, added in 1.1: rule-benders. Some open only after an Ascension win.
  R({ id: "lodestone", kind: "rare", name: "Lodestone", icon: "lodestone", tint: "#e05a5a", text: "The first coin of every turn lands heads.", mods: { firstFace: "H" }, unlock: 50, isNew: true }),
  R({ id: "moonstone", kind: "rare", name: "Moonstone", icon: "moonstone", tint: "#8aa8ff", text: "The first coin of every turn lands tails.", mods: { firstFace: "T" }, unlock: 50, isNew: true }),
  R({ id: "rewindWatch", kind: "rare", name: "Rewind Watch", icon: "watch", tint: "#d9c27a", text: "Twice each turn, throw your last coin again.", mods: { reflip: 2 }, unlock: 55, isNew: true }),
  R({ id: "echoBell", kind: "rare", name: "Echo Bell", icon: "bell", tint: "#a8e0d0", text: "Every third coin you flip in a turn copies the coin before it.", mods: { echoThird: true }, unlock: 55, isNew: true }),
  R({ id: "chainRing", kind: "rare", name: "Chain Ring", icon: "chain", tint: "#c0c8d8", text: "Combo grows faster: each cast this turn adds +40% to the next hit, not +25%.", mods: { comboStep: 0.4 }, unlock: 50, isNew: true }),
  R({ id: "tidalCharm", kind: "rare", name: "Tidal Charm", icon: "wave", tint: "#5ac8e8", text: "After a skill of 4 coins or more, flip 1 more coin this turn.", mods: { longRefund: 1 }, unlock: 55, isNew: true }),
  R({ id: "patientPurse", kind: "rare", name: "Patient Purse", icon: "purse", tint: "#c89a5a", text: "Each coin you leave unflipped adds 3 damage to your first hit next turn.", mods: { saveHit: 3 }, unlock: 40, isNew: true }),
  R({ id: "grandFinale", kind: "rare", name: "Grand Finale", icon: "star", tint: "#ffd45a", text: "Skills of 5 coins deal double damage.", mods: { fiveMult: 2 }, unlock: 65, asc: 1, isNew: true }),
  R({ id: "crackedMirror", kind: "rare", name: "Cracked Mirror", icon: "cracked", tint: "#d0b0ff", text: "Your skills also fire on their mirrored pattern (H and T swapped).", mods: { mirrorMatch: true }, unlock: 80, asc: 2, isNew: true }),
  R({ id: "ascendantSigil", kind: "rare", name: "Ascendant Sigil", icon: "sigil", tint: "#ff9ad0", text: "Start every fight with focus: your first hit deals double.", mods: { startFocus: true }, unlock: 75, asc: 3, isNew: true }),
  R({ id: "goldTooth", kind: "common", name: "Gold Tooth", icon: "tooth", tint: "#f0c14b", text: "Elites and bosses pay 50% more gold.", run: { bigGold: 50 }, unlock: 35, isNew: true }),
  R({ id: "heavyIdol", kind: "event", name: "Heavy Idol", icon: "idol", tint: "#9a8a6a", text: "Flip 1 more coin every turn. You carry 12 less max health.", run: { flips: 1, maxHp: -12 } }),

  // ---- Common: a number.
  R({ id: "whetstone", kind: "common", classes: ["warrior", "archer"], build: "attacker", name: "Whetstone", icon: "stone", tint: "#a8b0b8", text: "Your attacks +2 damage.", mods: { hitPlus: 2 } }),
  R({ id: "emberRing", kind: "common", classes: ["mage"], build: "fire", name: "Ember Ring", icon: "ring", tint: "#ff8a3a", text: "Burn you apply +1.", mods: { burnPlus: 1 } }),
  R({ id: "herbPouch", kind: "common", classes: ["mage", "tank"], build: "sustain", name: "Herb Pouch", icon: "bag", tint: "#8cc46a", text: "Your heals +3.", mods: { healPlus: 3 } }),
  R({ id: "dewVial", kind: "common", classes: ["mage", "tank"], build: "mender", name: "Dew Vial", icon: "vial", tint: "#8ad8e8", text: "Regen you gain +2.", mods: { regenPlus: 2 } }),
  R({ id: "barbedEdge", kind: "common", classes: ["warrior"], build: "bleeder", name: "Barbed Edge", icon: "blade", tint: "#c0523e", text: "Bleed you apply +2.", mods: { bleedPlus: 2 } }),
  R({ id: "ironPlate", kind: "common", classes: ["warrior", "tank"], build: "untouchable", name: "Iron Plate", icon: "shield", tint: "#9aa6b8", text: "Armor you gain +3.", mods: { armorPlus: 3 } }),
  R({ id: "venomSac", kind: "common", classes: ["tank", "archer"], build: "venom", name: "Venom Sac", icon: "vial", tint: "#86c23a", text: "Poison you apply +1.", mods: { poisonPlus: 1 } }),
  R({ id: "fangNecklace", kind: "common", classes: ["warrior"], build: "paladin", name: "Fang Necklace", icon: "fang", tint: "#e8d8c8", text: "Lifesteal heals 2 more. Your attacks +1 damage.", mods: { stealPlus: 2, hitPlus: 1 } }),
  R({ id: "hexDoll", kind: "common", classes: ["mage", "tank"], name: "Hex Doll", icon: "doll", tint: "#b07ad0", text: "Weak you apply lasts 1 more turn.", mods: { weakPlus: 1 }, unlock: 20 }),
  R({ id: "ironStart", kind: "common", name: "Iron Buckle", icon: "clasp", tint: "#a8b0b8", text: "Start every fight with 10 armor.", mods: { startArmor: 10 } }),
  R({ id: "thrift", kind: "common", name: "Thrift Purse", icon: "bag", tint: "#d9b55a", text: "End your turn with 2 or more unflipped coins to gain 6 armor.", boons: ["scatterPurse"] }),
  R({ id: "keenEdge", kind: "common", name: "Keen Edge", icon: "blade", tint: "#d8e0e8", text: "Skills of 3 coins or more deal 4 more damage.", boons: ["keenEdge"] }),
  R({ id: "vigorCharm", kind: "common", name: "Vigor Charm", icon: "heart", tint: "#e86a6a", text: "Gain 15 max health.", run: { maxHp: 15 } }),
  R({ id: "fatPurse", kind: "common", name: "Fat Purse", icon: "bag", tint: "#f0c14b", text: "Gold you earn +20%.", run: { goldPct: 20 }, unlock: 30 }),
];

const BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function getRelic(id) {
  return BY_ID[id] || null;
}

export function relicFits(relic, classId) {
  return !relic.classes || relic.classes.includes(classId);
}

/** Everything a set of relics adds up to: engine mods, engine boons, and run numbers. */
export function relicTotals(ids) {
  const mods = {};
  const boons = new Set();
  const run = {};
  for (const id of ids || []) {
    const relic = getRelic(id);
    if (!relic) continue;
    for (const [key, value] of Object.entries(relic.mods)) {
      if (typeof value === "number" && !["vamp", "stealMult", "burnMult", "thornsReflect", "armorKeep", "healHarm", "exposeMult", "focusMult", "comboStep", "fiveMult"].includes(key)) {
        mods[key] = (mods[key] || 0) + value;
      } else if (typeof value === "number") {
        mods[key] = Math.max(mods[key] || 0, value);
      } else mods[key] = value;
    }
    relic.boons.forEach((b) => boons.add(b));
    for (const [key, value] of Object.entries(relic.run)) run[key] = (run[key] || 0) + value;
  }
  return { mods, boons: [...boons], run };
}

/** Coins. A run carries one. */
export const COINS = [
  { id: "plain", name: "Plain Coin", text: "Heads or tails, even odds.", unlock: 0 },
  { id: "sun", name: "Sun Coin", text: "Lands heads 65% of the time.", unlock: 40 },
  { id: "moon", name: "Moon Coin", text: "Lands tails 65% of the time.", unlock: 40 },
  { id: "twin", name: "Twin Coin", text: "Repeats the face before it 65% of the time. Loves HH and TT.", unlock: 65 },
  { id: "swing", name: "Swing Coin", text: "Flips to the other face 65% of the time. Loves HTH.", unlock: 65 },
  { id: "cursed", name: "Cursed Coin", text: "Unflipped coins mint double gold, but it bites you for 3 each turn.", unlock: 85 },
  { id: "seeker", name: "Seeker Coin", text: "Lands on the face your longest ready skill needs 60% of the time.", unlock: 100, isNew: true },
  { id: "fate", name: "Fate Coin", text: "Lands on the face your longest ready skill needs 72% of the time.", unlock: 130, asc: 4, isNew: true },
];

export function getCoin(id) {
  return COINS.find((c) => c.id === id) || COINS[0];
}

/** Heroes and what unlocking them costs. */
export const HERO_UNLOCKS = { warrior: 0, mage: 0, tank: 90, archer: 90 };
