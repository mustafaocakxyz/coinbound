/** Four fighters. Skills are plain data; the engine resolves them. */

const bleed = (amount, turns) => [amount, turns];

export const CHARACTERS = [
  {
    id: "warrior",
    name: "Warrior",
    title: "Warrior",
    style: "Warrior",
    personality: "aggressive",
    color: "#c44536",
    ink: "#2a1212",
    hp: 100,
    purse: 6,
    passive: { id: "none", name: "", text: "" },
    lore: "",
    skills: [
      { id: "jab", name: "Jab", pattern: "H", tier: 1, damage: 7 },
      { id: "slash", name: "Slash", pattern: "T", tier: 1, damage: 8 },
      { id: "cleave", name: "Cleave", pattern: "HT", tier: 2, damage: 14, foe: { bleed: bleed(4, 2) } },
      { id: "execute", name: "Execute", pattern: "THTH", tier: 4, damage: 24 },
    ],
  },
  {
    id: "tank",
    name: "Tank",
    title: "Tank",
    style: "Tank",
    personality: "safe",
    color: "#3d8f86",
    ink: "#10201e",
    hp: 140,
    purse: 4,
    passive: { id: "none", name: "", text: "" },
    lore: "",
    skills: [
      { id: "bash", name: "Bash", pattern: "H", tier: 1, damage: 8 },
      { id: "brace", name: "Brace", pattern: "T", tier: 1, armor: 14 },
      { id: "wall", name: "Wall", pattern: "HH", tier: 2, armor: 20 },
      { id: "crush", name: "Crush", pattern: "TT", tier: 2, damage: 16 },
    ],
  },
  {
    id: "mage",
    name: "Mage",
    title: "Mage",
    style: "Mage",
    personality: "cunning",
    color: "#7a8cff",
    ink: "#12141f",
    hp: 88,
    purse: 5,
    passive: { id: "none", name: "", text: "" },
    lore: "",
    skills: [
      { id: "spark", name: "Spark", pattern: "H", tier: 1, damage: 6, foe: { burn: 3 } },
      { id: "hex", name: "Hex", pattern: "T", tier: 1, damage: 5, foe: { weak: 1 } },
      { id: "bolt", name: "Bolt", pattern: "HT", tier: 2, damage: 13 },
      { id: "nova", name: "Nova", pattern: "HHH", tier: 3, damage: 18, foe: { burn: 5 } },
    ],
  },
  {
    id: "archer",
    name: "Archer",
    title: "Archer",
    style: "Archer",
    personality: "greedy",
    color: "#7dce8a",
    ink: "#142016",
    hp: 96,
    purse: 5,
    passive: { id: "none", name: "", text: "" },
    lore: "",
    skills: [
      { id: "shot", name: "Shot", pattern: "H", tier: 1, damage: 8 },
      { id: "pin", name: "Pin", pattern: "T", tier: 1, damage: 5, foe: { expose: 1 } },
      { id: "volley", name: "Volley", pattern: "TT", tier: 2, damage: 14 },
      { id: "snipe", name: "Snipe", pattern: "HTH", tier: 3, damage: 18 },
    ],
  },
];

const BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

export function getCharacter(id) {
  const found = BY_ID[id];
  if (!found) throw new Error(`Unknown fighter ${id}`);
  return found;
}

export function storyRoster() {
  return CHARACTERS.slice();
}

export function skirmishRoster() {
  return CHARACTERS.slice();
}

export function asEcho(def) {
  const copy = structuredClone(def);
  copy.hp += 12;
  copy.echo = true;
  return copy;
}
