/** The creature pool. Foes never flip: a skill is just a cast, then it rests.
 *
 *  A creature belongs to a span of layers (from..to), so a layer deals its fights out of
 *  whatever lives at that depth. New content is a new row here: a name, a span, a twist,
 *  a kit, and an art line that picks a shape and its tints from creature-art.js.
 *
 *  twist  one sentence the player reads before the fight
 *  rises  comes back once with this much health
 *  skill  damage, armor, heal, lifesteal, pierce (the hit passes through armor),
 *         foe: { burn, bleed, poison, weak, expose }, self: { regen, thorns, focus }
 */

const pair = (amount, turns) => [amount, turns];

export const FOES = [
  {
    id: "slime",
    name: "Slime",
    art: ["slime", "moss"],
    color: "#6fc45c",
    from: 1,
    to: 4,
    hp: 80,
    twist: "Regrows health every turn.",
    skills: [
      { id: "slap", name: "Slap", damage: 9, rest: 1 },
      { id: "reform", name: "Reform", self: { regen: pair(5, 3) }, rest: 3 },
      { id: "engulf", name: "Engulf", damage: 13, rest: 2 },
    ],
  },
  {
    id: "bat",
    name: "Cave Bat",
    art: ["bat", "dusk", "amber"],
    color: "#8a6a9a",
    from: 1,
    to: 5,
    hp: 56,
    twist: "Heals from the damage its bites deal.",
    skills: [
      { id: "bite", name: "Bite", damage: 7, lifesteal: true, rest: 1 },
      { id: "screech", name: "Screech", damage: 4, foe: { weak: 1 }, rest: 3 },
      { id: "swoop", name: "Swoop", damage: 12, rest: 2 },
    ],
  },
  {
    id: "rook",
    name: "Cutpurse",
    art: ["rat", "ash", "dusk"],
    color: "#d08a45",
    from: 1,
    to: 5,
    hp: 72,
    twist: "Picks your purse: you flip one coin fewer next turn.",
    skills: [
      { id: "nick", name: "Nick", damage: 7, rest: 1 },
      { id: "pickpocket", name: "Pickpocket", damage: 4, foe: { steal: 1 }, rest: 2 },
      { id: "slice", name: "Slice", damage: 6, foe: { bleed: pair(3, 2) }, rest: 1 },
      { id: "hook", name: "Hook", damage: 12, rest: 2 },
    ],
  },
  {
    id: "shroom",
    name: "Sporecap",
    art: ["shroom", "plum", "cream"],
    color: "#b06ad0",
    from: 1,
    to: 6,
    hp: 74,
    twist: "Its POISON grows every turn. Long fights favor it.",
    skills: [
      { id: "spores", name: "Spores", damage: 5, foe: { poison: 2 }, rest: 3 },
      { id: "thump", name: "Thump", damage: 8, rest: 1 },
      { id: "root", name: "Root", heal: 12, rest: 3 },
    ],
  },
  {
    id: "skeleton",
    name: "Skeleton",
    art: ["skeleton", "bone", "venom"],
    color: "#d8d0b4",
    from: 2,
    to: 7,
    hp: 54,
    rises: 30,
    twist: "Rises once after it falls.",
    skills: [
      { id: "jab", name: "Jab", damage: 7, rest: 1 },
      { id: "cleave", name: "Cleave", damage: 12, rest: 2 },
      { id: "brace", name: "Bone Guard", armor: 10, rest: 3 },
    ],
  },
  {
    id: "cinder",
    name: "Cinder Imp",
    art: ["imp", "blood", "amber"],
    color: "#e07a3a",
    from: 2,
    to: 7,
    hp: 78,
    twist: "Stacks BURN and saps your hits with WEAK.",
    skills: [
      { id: "scorch", name: "Scorch", damage: 6, foe: { burn: 3 }, rest: 1 },
      { id: "hex", name: "Hex", damage: 5, foe: { weak: 2 }, rest: 1 },
      { id: "pyre", name: "Pyre", damage: 12, foe: { burn: 4 }, rest: 2 },
    ],
  },
  {
    id: "eye",
    name: "Watcher",
    art: ["watcher", "flesh", "amber"],
    color: "#e0a03a",
    from: 3,
    to: 8,
    hp: 66,
    twist: "Gathers FOCUS, then its next hit lands double.",
    skills: [
      { id: "stare", name: "Stare", self: { focus: true }, rest: 2 },
      { id: "beam", name: "Beam", damage: 9, rest: 1 },
      { id: "blink", name: "Blink", armor: 8, rest: 3 },
    ],
  },
  {
    id: "asp",
    name: "Asp",
    art: ["snake", "venom", "amber"],
    color: "#3d9a62",
    from: 3,
    to: 8,
    hp: 80,
    twist: "Its stare JINXES your first coin. It also poisons.",
    skills: [
      { id: "hypnotize", name: "Hypnotize", damage: 3, foe: { jinx: "T" }, rest: 2 },
      { id: "bite", name: "Bite", damage: 6, foe: { poison: 2 }, rest: 1 },
      { id: "fang", name: "Fang", damage: 14, foe: { poison: 1 }, rest: 2 },
    ],
  },
  {
    id: "gore",
    name: "Gore Brute",
    art: ["brute", "blood", "stone"],
    color: "#c45a4a",
    from: 4,
    to: 9,
    hp: 104,
    twist: "Hides behind ARMOR between heavy blows.",
    skills: [
      { id: "slam", name: "Slam", damage: 10, rest: 1 },
      { id: "shell", name: "Shell", armor: 16, rest: 2 },
      { id: "break", name: "Break", damage: 15, rest: 2 },
    ],
  },
  {
    id: "ghost",
    name: "Ghost",
    art: ["ghost", "mist", "royal"],
    color: "#9cc4e8",
    from: 4,
    to: 10,
    hp: 62,
    twist: "Its touch passes through ARMOR.",
    skills: [
      { id: "chill", name: "Chill", damage: 6, pierce: true, foe: { weak: 1 }, rest: 3 },
      { id: "touch", name: "Touch", damage: 8, pierce: true, rest: 1 },
      { id: "wail", name: "Wail", damage: 12, pierce: true, rest: 2 },
    ],
  },
  {
    id: "magmaSlime",
    name: "Magma Slime",
    art: ["slime", "magma"],
    color: "#f08a2c",
    from: 5,
    to: 10,
    hp: 86,
    twist: "Stacks BURN and regrows health.",
    skills: [
      { id: "sear", name: "Sear", damage: 6, foe: { burn: 3 }, rest: 1 },
      { id: "reform", name: "Reform", self: { regen: pair(5, 3) }, rest: 3 },
      { id: "erupt", name: "Erupt", damage: 12, foe: { burn: 4 }, rest: 2 },
    ],
  },
  {
    id: "golem",
    name: "Stone Golem",
    art: ["golem", "stone", "royal"],
    color: "#8ea0b4",
    from: 5,
    to: 10,
    hp: 110,
    twist: "Wears THORNS: every hit on it hurts you back.",
    skills: [
      { id: "quake", name: "Quake", armor: 8, self: { thorns: pair(3, 3) }, rest: 3 },
      { id: "fist", name: "Fist", damage: 9, rest: 1 },
      { id: "boulder", name: "Boulder", damage: 16, rest: 3 },
    ],
  },
  {
    id: "bloodBat",
    name: "Blood Bat",
    art: ["bat", "blood", "amber"],
    color: "#d0485a",
    from: 6,
    to: 10,
    hp: 64,
    twist: "Opens wounds that BLEED and heals from its bites.",
    skills: [
      { id: "gnash", name: "Gnash", damage: 6, foe: { bleed: pair(3, 2) }, rest: 1 },
      { id: "drain", name: "Drain", damage: 9, lifesteal: true, rest: 2 },
      { id: "dive", name: "Dive", damage: 13, rest: 2 },
    ],
  },
  {
    id: "boneKnight",
    name: "Bone Knight",
    art: ["boneKnight", "bone", "blood"],
    color: "#b8bcc8",
    from: 7,
    to: 10,
    hp: 70,
    rises: 35,
    twist: "Rises once after it falls. Raises ARMOR between blows.",
    skills: [
      { id: "strike", name: "Strike", damage: 9, rest: 1 },
      { id: "shield", name: "Shield", armor: 12, rest: 2 },
      { id: "cleave", name: "Cleave", damage: 14, rest: 2 },
    ],
  },
  {
    id: "abyssEye",
    name: "Abyss Eye",
    art: ["watcher", "void", "venom"],
    color: "#8a6ad8",
    from: 8,
    to: 10,
    hp: 76,
    twist: "Marks you with EXPOSE, gathers FOCUS, then fires.",
    skills: [
      { id: "stare", name: "Stare", self: { focus: true }, rest: 2 },
      { id: "ray", name: "Ray", damage: 8, rest: 1 },
      { id: "glare", name: "Glare", damage: 5, foe: { expose: 2 }, rest: 3 },
    ],
  },
  {
    id: "slimeKing",
    name: "Slime King",
    art: ["slimeKing", "royal"],
    color: "#5aa0ec",
    boss: true,
    from: 1,
    to: 3,
    hp: 130,
    twist: "Regrows health every turn and walls up with ARMOR.",
    skills: [
      { id: "squash", name: "Squash", damage: 9, rest: 1 },
      { id: "jelly", name: "Royal Jelly", self: { regen: pair(6, 3) }, rest: 3 },
      { id: "crush", name: "Crush", damage: 16, rest: 2 },
      { id: "gel", name: "Gel Wall", armor: 12, rest: 3 },
    ],
  },
  {
    id: "warden",
    name: "Coin Warden",
    art: ["warden", "stone", "amber"],
    color: "#e0b84a",
    boss: true,
    from: 2,
    to: 6,
    hp: 140,
    twist: "SEALS your longest skill for a turn, brands with BURN, and hides behind ARMOR.",
    skills: [
      { id: "toll", name: "Toll", damage: 10, rest: 1 },
      { id: "seal", name: "Royal Seal", damage: 6, foe: { seal: 1 }, rest: 3 },
      { id: "bastion", name: "Bastion", armor: 16, rest: 2 },
      { id: "brand", name: "Brand", damage: 8, foe: { burn: 4 }, rest: 1 },
      { id: "verdict", name: "Verdict", damage: 18, rest: 2 },
    ],
  },
  {
    id: "lich",
    name: "Lich",
    art: ["lich", "bone", "venom", "night"],
    color: "#7ad05a",
    boss: true,
    from: 4,
    to: 8,
    hp: 110,
    rises: 60,
    twist: "Rises once after it falls. Drinks your health and curses you with WEAK.",
    skills: [
      { id: "drain", name: "Soul Drain", damage: 9, lifesteal: true, rest: 1 },
      { id: "curse", name: "Curse", damage: 6, foe: { weak: 2 }, rest: 3 },
      { id: "spear", name: "Bone Spear", damage: 15, foe: { bleed: pair(4, 2) }, rest: 2 },
      { id: "ward", name: "Grave Ward", armor: 14, rest: 3 },
    ],
  },
  {
    id: "gazer",
    name: "Gazer",
    art: ["gazer", "void", "venom"],
    color: "#9a7ae8",
    boss: true,
    from: 7,
    to: 10,
    hp: 150,
    twist: "Gathers FOCUS for a ray through ARMOR, and its glare SEALS a skill.",
    skills: [
      { id: "stare", name: "Stare", armor: 8, self: { focus: true }, rest: 3 },
      { id: "petrify", name: "Petrify", damage: 6, foe: { seal: 1 }, rest: 3 },
      { id: "ray", name: "Death Ray", damage: 12, pierce: true, rest: 2 },
      { id: "glare", name: "Glare", damage: 7, foe: { expose: 2 }, rest: 3 },
      { id: "lash", name: "Lash", damage: 10, rest: 1 },
    ],
  },
  {
    id: "sporeMother",
    name: "Spore Mother",
    art: ["shroom", "blood", "cream", "crown"],
    color: "#d0505a",
    boss: true,
    from: 1,
    to: 3,
    hp: 124,
    twist: "Her spores POISON you, and she feeds on the rot to heal.",
    skills: [
      { id: "spores", name: "Spore Cloud", damage: 5, foe: { poison: 3 }, rest: 2 },
      { id: "thump", name: "Cap Slam", damage: 10, rest: 1 },
      { id: "rot", name: "Rot Feast", heal: 14, rest: 3 },
      { id: "burst", name: "Burst", damage: 15, rest: 2 },
    ],
  },
  {
    id: "ratBaron",
    name: "Rat Baron",
    art: ["rat", "dusk", "royal", "crown"],
    color: "#5a8ae0",
    boss: true,
    from: 1,
    to: 3,
    hp: 118,
    twist: "Picks your purse and cuts deep: fewer flips, and BLEED.",
    skills: [
      { id: "swipe", name: "Swipe", damage: 9, rest: 1 },
      { id: "pilfer", name: "Pilfer", damage: 5, foe: { steal: 1 }, rest: 2 },
      { id: "shank", name: "Shank", damage: 6, foe: { bleed: pair(3, 2) }, rest: 1 },
      { id: "ambush", name: "Ambush", damage: 17, rest: 3 },
    ],
  },
  {
    id: "colossus",
    name: "Molten Colossus",
    art: ["golem", "magma", "amber", "crown"],
    color: "#e0703a",
    boss: true,
    from: 4,
    to: 6,
    hp: 158,
    twist: "Thick plating and molten THORNS: every hit you land burns back.",
    skills: [
      { id: "fist", name: "Magma Fist", damage: 11, foe: { burn: 2 }, rest: 1 },
      { id: "plating", name: "Plating", armor: 18, rest: 2 },
      { id: "molten", name: "Molten Skin", armor: 8, self: { thorns: pair(4, 3) }, rest: 3 },
      { id: "avalanche", name: "Avalanche", damage: 20, rest: 3 },
    ],
  },
  {
    id: "wraithQueen",
    name: "Wraith Queen",
    art: ["ghost", "night", "royal", "crown"],
    color: "#7a6ae0",
    boss: true,
    from: 7,
    to: 10,
    hp: 138,
    twist: "Every touch passes through ARMOR, and her dread makes you WEAK.",
    skills: [
      { id: "touch", name: "Cold Touch", damage: 10, pierce: true, rest: 1 },
      { id: "dread", name: "Dread", damage: 6, pierce: true, foe: { weak: 2 }, rest: 3 },
      { id: "shriek", name: "Shriek", damage: 16, pierce: true, rest: 2 },
      { id: "veil", name: "Veil", armor: 12, self: { regen: pair(5, 2) }, rest: 3 },
    ],
  },
  {
    id: "tyrant",
    name: "Iron Tyrant",
    art: ["brute", "blood", "stone", "crown"],
    color: "#c84040",
    boss: true,
    perk: "frenzied",
    from: 7,
    to: 10,
    hp: 168,
    twist: "FRENZIED: his blows grow stronger every turn. End it fast.",
    skills: [
      { id: "slam", name: "Slam", damage: 11, rest: 1 },
      { id: "roar", name: "War Roar", armor: 10, self: { focus: true }, rest: 3 },
      { id: "break", name: "Break", damage: 17, rest: 2 },
      { id: "crush", name: "Crush", damage: 23, rest: 3 },
    ],
  },
].map((foe) => ({ personality: "safe", purse: 0, ...foe }));

const BY_ID = Object.fromEntries(FOES.map((foe) => [foe.id, foe]));

export function getFoe(id) {
  const found = BY_ID[id];
  if (!found) throw new Error(`Unknown foe ${id}`);
  return found;
}

export function findFoe(id) {
  return BY_ID[id] || null;
}

function shuffle(list, rand) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Everything that lives at a depth. */
export function creaturesAt(layer, boss = false) {
  return FOES.filter((foe) => !!foe.boss === boss && layer >= (foe.from || 1) && layer <= (foe.to || 99));
}

/** Four fights and a boss for one layer. Creatures that first appear at this depth get in first. */
export function dealRoad(layer = 1, rand = Math.random) {
  const pool = shuffle(creaturesAt(layer), rand);
  const fresh = pool.filter((foe) => foe.from === layer);
  const known = pool.filter((foe) => foe.from !== layer);
  const four = shuffle([...fresh.slice(0, 2), ...known, ...fresh.slice(2)].slice(0, 4), rand);
  const bosses = shuffle(creaturesAt(layer, true), rand);
  const boss = bosses.find((foe) => foe.from === layer) || bosses[0] || getFoe("warden");
  return four.map((foe) => foe.id).concat(boss.id);
}

function grow(value, scale) {
  return Math.max(1, Math.round((value || 0) * scale));
}

/** Layer 1 is the printed foe. Each step down adds health, then a little force. */
export function scaleFoe(def, layer) {
  const depth = Math.max(0, (layer || 1) - 1);
  if (!depth) return structuredClone(def);
  const hpScale = 1 + depth * 0.1;
  const hitScale = 1 + depth * 0.06;
  const copy = structuredClone(def);
  copy.hp = Math.round(copy.hp * hpScale);
  if (copy.rises) copy.rises = Math.round(copy.rises * hpScale);
  copy.skills = copy.skills.map((skill) => {
    const next = structuredClone(skill);
    if (next.damage) next.damage = grow(next.damage, hitScale);
    if (next.armor) next.armor = grow(next.armor, 1 + depth * 0.04);
    if (next.heal) next.heal = grow(next.heal, hitScale);
    if (next.foe?.burn) next.foe.burn = grow(next.foe.burn, hitScale);
    if (next.foe?.bleed) next.foe.bleed = [grow(next.foe.bleed[0], hitScale), next.foe.bleed[1]];
    if (next.foe?.poison) next.foe.poison = grow(next.foe.poison, hitScale);
    if (next.self?.regen) next.self.regen = [grow(next.self.regen[0], hitScale), next.self.regen[1]];
    if (next.self?.thorns) next.self.thorns = [grow(next.self.thorns[0], hitScale), next.self.thorns[1]];
    return next;
  });
  return copy;
}
