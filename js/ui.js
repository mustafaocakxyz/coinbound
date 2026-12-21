import { CHARACTERS, getCharacter, skirmishRoster, asEcho } from "./characters.js?v=6";
import { dealRoad, getFoe, scaleFoe } from "./foes.js?v=6";
import { LAYERS, chamberGrid, layerById } from "./dungeon.js?v=1";
import {
  availableSkills,
  cast,
  chooseEnemySkill,
  commitFlip,
  createUnit,
  describeSkill,
  endTurn,
  enemyIntent,
  endsWithPattern,
  forecast,
  hedge,
  patternOdds,
  rerollLast,
  rollFace,
  skillRestLabel,
  startBattle,
  statusView,
  wantReroll,
} from "./engine.js?v=10";
import { isMuted, setMuted, sfx } from "./audio.js?v=1";
import { portrait } from "./portraits.js?v=9";
import { coinUrl, doorUrl, markUrl } from "./pixels.js?v=13";
import { MAX_SKILL_LEVEL, bodyCost, bodyRank, scaleSkill, skillLevel, trainCharacter, trainedFlips, trainedHp, upgradeCost } from "./progress.js?v=5";
import { bindClassSkills, buyItem, buySkill, findItem, findSkillDef, gearMods, itemOffersFor, placeItem, placeSkill, settleLoadout, skillOffersFor } from "./loadout.js?v=8";
import { addMods, boonCost, boonText, getBoon, rollOffers, runMods, runRules, runTags, takeBoon } from "./boons.js?v=2";
import {
  blessingById,
  chapterCount,
  drawBlessings,
  ENDINGS,
  epilogueBody,
  getChapter,
  isBlessingGate,
  materializeFoe,
} from "./story.js";
import { pullSave, pushSave, sessionUser, signInAccount, signInGoogle, signInGuest, signOutAccount, signUpAccount } from "./account.js?v=2";

const SAVE_KEY = "coinbound-v1";
const SCENE_FOR = {
  lira: "alley",
  pell: "yard",
  joss: "alley",
  halden: "temple",
  vesper: "house",
  orrin: "gate",
  nyx: "crypt",
  brassa: "forge",
  sable: "docks",
  cael: "throne",
  aesther: "mint",
};

const state = {
  screen: "title",
  mute: false,
  bestGauntlet: 0,
  epitaph: null,
  run: null,
  fightMode: null,
  battle: null,
  skirmish: { player: "warrior", enemy: "tank" },
  codexId: "warrior",
  selectId: "warrior",
  toy: { ribbon: [], spent: [] },
  selected: null,
  spin: null,
  lastFace: "H",
  lock: false,
  sheet: null,
  floats: [],
  shake: null,
  coachSeen: {},
  result: null,
  coins: 0,
  levels: {},
  training: {},
  reach: 1,
  cleared: 0,
  pendingLayer: 1,
  trainee: null,
  slots: [null, null, null, null],
  heroId: null,
  namingSlot: 0,
  draftName: "",
  accountEmail: null,
  accountGuest: false,
  accountStep: "choose",
  accountError: "",
  accountBusy: false,
  savedAt: 0,
  nameNeed: false,
  storePick: false,
  trainOpen: null,
  kitPick: null,
  confirm: null,
  endingChoice: null,
  movesOpen: false,
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const motion = (ms) => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 50 : ms);

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function faceImg(face) {
  const name = face === "H" ? "Heads" : "Tails";
  return `<img class="px" alt="${name}" src="${coinUrl(face)}" draggable="false">`;
}

function coinPrice(amount) {
  return `<span class="coin-price"><b>${amount}</b>${faceImg("H")}</span>`;
}

const gridCache = new Map();
function gridUrl(key, grid) {
  if (gridCache.has(key)) return gridCache.get(key);
  const h = grid.length;
  const w = grid[0].length;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(w, h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const c = grid[y][x];
      if (!c) continue;
      const i = (y * w + x) * 4;
      image.data[i] = c[0];
      image.data[i + 1] = c[1];
      image.data[i + 2] = c[2];
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const url = canvas.toDataURL();
  gridCache.set(key, url);
  return url;
}

function pips(pattern) {
  if (!pattern) return "";
  return [...pattern].map((face) => faceImg(face)).join("");
}

function coin(face, spinning) {
  if (!spinning && face !== "H" && face !== "T") {
    return `<div class="coin3d is-ready settled land-heads" aria-hidden="true"><div class="face front">${faceImg("H")}</div></div>`;
  }
  const tails = spinning === "T" || (!spinning && face === "T");
  const spin = spinning ? (tails ? "spin-t" : "spin-h") : "settled";
  return `<div class="coin3d ${spin} ${tails ? "land-tails" : "land-heads"}" aria-hidden="true"><div class="face front">${faceImg("H")}</div><div class="face back">${faceImg("T")}</div></div>`;
}

function shortSkill(skill) {
  const bits = [];
  if (skill.damageFromArmor) bits.push("armor strike");
  else if (skill.damage) bits.push(`${skill.damage} dmg`);
  if (skill.lifesteal) bits.push("lifesteal");
  if (skill.heal) bits.push(`heal ${skill.heal}`);
  if (skill.armor) bits.push(`armor ${skill.armor}`);
  const foe = skill.foe || {};
  if (foe.bleed) bits.push("bleed");
  if (foe.burn) bits.push("burn");
  if (foe.poison) bits.push("poison");
  if (foe.weak) bits.push("weak");
  if (foe.expose) bits.push("expose");
  if (skill.stripArmor) bits.push("strip armor");
  if (skill.selfCleanse) bits.push("cleanse");
  if (skill.self?.regen) bits.push("regen");
  if (skill.self?.thorns) bits.push("thorns");
  if (skill.self?.focus) bits.push("focus");
  if (skill.shade) bits.push("shade");
  return bits.join(" · ") || "a call";
}

const FX_WORD = {
  dmg: "DMG",
  burn: "BURN",
  bleed: "BLEED",
  armor: "ARMOR",
  weak: "WEAK",
  expose: "EXPOSE",
  thorns: "THORNS",
  poison: "POISON",
  regen: "REGEN",
  heal: "HEAL",
  focus: "FOCUS",
  lifesteal: "LIFESTEAL",
  pierce: "PIERCE",
  rise: "RISES",
};

/** Effects that are on or off carry no number. */
function fxPill(kind, n) {
  const word = FX_WORD[kind] || kind.toUpperCase();
  const amount = n == null ? "" : `<b>${n}</b>`;
  return `<span class="fxpill ${kind}"><i>${word}</i>${amount}</span>`;
}

function skillEffects(skill) {
  const out = [];
  const foe = skill.foe || {};
  const self = skill.self || {};
  if (foe.bleed) out.push(["bleed", foe.bleed[0]]);
  if (foe.burn) out.push(["burn", foe.burn]);
  if (foe.poison) out.push(["poison", foe.poison]);
  if (foe.weak) out.push(["weak", foe.weak]);
  if (foe.expose) out.push(["expose", foe.expose]);
  if (skill.pierce) out.push(["pierce", null]);
  if (skill.lifesteal) out.push(["lifesteal", null]);
  if (skill.armor) out.push(["armor", skill.armor]);
  if (self.thorns) out.push(["thorns", self.thorns[0]]);
  if (self.regen) out.push(["regen", self.regen[0]]);
  if (skill.heal) out.push(["heal", skill.heal]);
  if (self.focus) out.push(["focus", null]);
  return out;
}

function skillMarks(skill) {
  const hit = skill.damage ? fxPill("dmg", skill.damage) : "";
  const fx = skillEffects(skill)
    .map(([kind, n]) => fxPill(kind, n))
    .join("");
  return `${hit}<span class="fx">${fx}</span>`;
}

const ON_FOE = ["burn", "bleed", "poison"];

/** Payoffs are told in words: spend the stacks, count the stacks, or meet a condition. */
function skillNote(skill) {
  const lines = [];
  const each = (n) => `${n} DMG`;
  for (const [kind, n] of Object.entries(skill.consume || {})) {
    const word = FX_WORD[kind] || kind.toUpperCase();
    lines.push(
      ON_FOE.includes(kind)
        ? `Consume all ${word} stacks on the enemy. Deal ${each(n)} for every ${word} stack consumed.`
        : `Consume all your ${word}. Deal ${each(n)} for every ${word} consumed.`
    );
  }
  for (const [kind, n] of Object.entries(skill.damagePer || {})) {
    const word = FX_WORD[kind] || kind.toUpperCase();
    lines.push(
      ON_FOE.includes(kind)
        ? `Deal ${n} more DMG for every ${word} stack on the enemy. The stacks stay.`
        : `Deal ${n} more DMG for every ${word} you have. Your ${word} stays.`
    );
  }
  if (skill.bonusIfBleeding) lines.push(`Deal ${skill.bonusIfBleeding} more DMG if the enemy has BLEED.`);
  if (skill.bonusIfExposed) lines.push(`Deal ${skill.bonusIfExposed} more DMG if the enemy has EXPOSE.`);
  if (skill.bonusIfRegen) lines.push(`Deal ${skill.bonusIfRegen} more DMG while you have REGEN.`);
  return lines.join(" ");
}

function turns(n) {
  return n === 1 ? "1 turn" : `${n} turns`;
}

/** Each effect on a skill, spelled out with its own numbers. Shown when a skill is opened in a fight. */
function effectLines(skill) {
  const foe = skill.foe || {};
  const self = skill.self || {};
  const lines = [];
  if (foe.bleed) lines.push(["bleed", foe.bleed[0], `The enemy takes ${foe.bleed[0]} at the start of its turn for ${turns(foe.bleed[1])}. Ignores armor.`]);
  if (foe.burn) lines.push(["burn", foe.burn, `The enemy takes ${foe.burn} at the start of its turn, then the burn shrinks by 1. Ignores armor.`]);
  if (foe.poison) lines.push(["poison", foe.poison, `The enemy takes ${foe.poison} at the start of its turn, then the poison grows by 1. Ignores armor.`]);
  if (foe.weak) lines.push(["weak", foe.weak, `The enemy's attacks deal half for ${turns(foe.weak)}.`]);
  if (foe.expose) lines.push(["expose", foe.expose, `Attacks on the enemy deal half again as much for ${turns(foe.expose)}.`]);
  if (skill.lifesteal) lines.push(["lifesteal", null, "Heals you for the damage this attack deals."]);
  if (skill.armor) lines.push(["armor", skill.armor, `Blocks ${skill.armor} damage until your next turn starts.`]);
  if (self.thorns) lines.push(["thorns", self.thorns[0], `Each attack that hits you deals ${self.thorns[0]} back for ${turns(self.thorns[1])}. Ignores armor.`]);
  if (self.regen) lines.push(["regen", self.regen[0], `Heals ${self.regen[0]} at the start of your turn for ${turns(self.regen[1])}.`]);
  if (skill.heal) lines.push(["heal", skill.heal, `Restores ${skill.heal} health.`]);
  if (self.focus) lines.push(["focus", null, "Your next attack deals double."]);
  return lines
    .map(([kind, n, text]) => `<div class="about-line">${fxPill(kind, n)}<span>${esc(text)}</span></div>`)
    .join("");
}

/** Top line: coins, name, damage, then effects on the right. Under it, the payoff in words.
 *  shown is the skill with fight bonuses added to its numbers.
 *  The fight grid has fixed rows, so it leaves the words out; the info button beside each skill opens them.
 */
function skillBody(skill, { extra = "", shown = skill, words = true } = {}) {
  const coins = skill.pattern ? `<span class="pips">${pips(skill.pattern)}</span>` : "";
  const note = words ? skillNote(skill) : "";
  return `<span class="skill-top">${coins}<span class="who">${esc(skill.name)}${extra}</span>${skillMarks(shown)}</span>${
    note ? `<span class="line skill-note">${esc(note)}</span>` : ""
  }`;
}

function knownClass(id) {
  return CHARACTERS.some((caller) => caller.id === id);
}

function normalizeHero(raw) {
  if (!raw || !raw.id || !knownClass(raw.classId)) return null;
  const name = String(raw.name || "").trim().replace(/\s+/g, " ").slice(0, 16);
  if (!name) return null;
  const hero = {
    id: String(raw.id),
    name,
    classId: raw.classId,
    coins: raw.coins || 0,
    levels: raw.levels && typeof raw.levels === "object" ? raw.levels : {},
    training: raw.training && typeof raw.training === "object" ? raw.training : {},
    reach: raw.reach > 0 ? raw.reach : 1,
    cleared: raw.cleared || 0,
    run: raw.run?.mode === "road" ? raw.run : null,
    skills: raw.skills,
    deck: raw.deck,
    items: raw.items,
    gear: raw.gear,
  };
  return { ...hero, ...settleLoadout(hero) };
}

function migrateSlots(data) {
  const classIds = [];
  const add = (id) => {
    if (knownClass(id) && !classIds.includes(id)) classIds.push(id);
  };
  add(data.trainee);
  add(data.run?.characterId);
  Object.keys(data.levels || {}).forEach(add);
  Object.keys(data.training || {}).forEach(add);
  const primary = knownClass(data.trainee) ? data.trainee : classIds[0];
  const slots = [null, null, null, null];
  classIds.slice(0, 4).forEach((classId, index) => {
    const lead = classId === primary;
    slots[index] = {
      id: `legacy-${classId}`,
      name: getCharacter(classId).name,
      classId,
      coins: lead ? data.coins || 0 : 0,
      levels: { ...(data.levels?.[classId] || {}) },
      training: { ...(data.training?.[classId] || {}) },
      reach: lead && data.reach > 0 ? data.reach : 1,
      cleared: lead ? data.cleared || 0 : 0,
      run: lead && data.run?.mode === "road" && data.run.characterId === classId ? data.run : null,
    };
  });
  return slots;
}

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state.mute = !!data.mute;
    state.savedAt = data.savedAt || 0;
    state.bestGauntlet = data.bestGauntlet || 0;
    state.epitaph = data.epitaph || null;
    state.slots = Array.isArray(data.slots)
      ? [0, 1, 2, 3].map((index) => normalizeHero(data.slots[index]))
      : migrateSlots(data);
    state.heroId = null;
    state.run = null;
    state.coins = 0;
    state.levels = {};
    state.training = {};
    state.reach = 1;
    state.cleared = 0;
    state.trainee = null;
    setMuted(state.mute);
  } catch {
    /* a bad save should not brick the mint */
  }
}

function activeHero() {
  return state.slots.find((hero) => hero && hero.id === state.heroId) || null;
}

function heroName(fallback) {
  const hero = activeHero();
  return hero?.name || fallback;
}

function commitHero() {
  const hero = activeHero();
  if (!hero) return;
  hero.coins = state.coins || 0;
  hero.levels = { ...(state.levels?.[hero.classId] || {}) };
  hero.training = { ...(state.training?.[hero.classId] || {}) };
  hero.reach = state.reach || 1;
  hero.cleared = state.cleared || 0;
  hero.run = state.run?.mode === "road" ? state.run : null;
}

function applyHero(hero) {
  state.heroId = hero.id;
  state.trainee = hero.classId;
  state.coins = hero.coins || 0;
  state.levels = { [hero.classId]: { ...(hero.levels || {}) } };
  state.training = { [hero.classId]: { ...(hero.training || {}) } };
  state.reach = hero.reach > 0 ? hero.reach : 1;
  state.cleared = hero.cleared || 0;
  state.run = hero.run?.mode === "road" ? structuredClone(hero.run) : null;
  state.pendingLayer = state.run?.layer || 1;
  state.trainOpen = null;
  state.confirm = null;
  state.codexId = hero.classId;
  state.kitPick = null;
  const kit = settleLoadout(hero);
  hero.skills = kit.skills;
  hero.deck = kit.deck;
  hero.items = kit.items;
  hero.gear = kit.gear;
}

let accountReady = false;
let accountDirty = false;
let pushTimer = 0;
let cloudQuiet = false;

function cloudPayload() {
  return {
    mute: state.mute,
    bestGauntlet: state.bestGauntlet,
    epitaph: state.epitaph,
    heroId: state.heroId,
    slots: state.slots,
    savedAt: state.savedAt,
  };
}

function writeLocal(payload) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
}

function save() {
  commitHero();
  state.savedAt = Date.now();
  const payload = cloudPayload();
  writeLocal(payload);
  if (cloudQuiet) return;
  if ((state.accountEmail || state.accountGuest) && accountReady) schedulePush(payload);
  else if (!accountReady) accountDirty = true;
}

function schedulePush(payload) {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushSave(payload, payload.savedAt).catch(() => {
      state.accountError = "The account could not be reached.";
    });
  }, 700);
}

function applyCloud(payload) {
  cloudQuiet = true;
  state.mute = !!payload.mute;
  state.bestGauntlet = payload.bestGauntlet || 0;
  state.epitaph = payload.epitaph || null;
  state.slots = Array.isArray(payload.slots)
    ? [0, 1, 2, 3].map((index) => normalizeHero(payload.slots[index]))
    : [null, null, null, null];
  state.savedAt = payload.savedAt || Date.now();
  state.heroId = null;
  state.run = null;
  state.coins = 0;
  state.levels = {};
  state.training = {};
  state.reach = 1;
  state.cleared = 0;
  state.trainee = null;
  setMuted(state.mute);
  writeLocal(cloudPayload());
  cloudQuiet = false;
}

function clearPhone() {
  cloudQuiet = true;
  state.slots = [null, null, null, null];
  state.heroId = null;
  state.run = null;
  state.coins = 0;
  state.levels = {};
  state.training = {};
  state.reach = 1;
  state.cleared = 0;
  state.trainee = null;
  state.savedAt = Date.now();
  writeLocal(cloudPayload());
  cloudQuiet = false;
}

async function adoptGuest() {
  const raw = sessionStorage.getItem("coinbound-guest");
  if (!raw) return;
  sessionStorage.removeItem("coinbound-guest");
  let guest;
  try {
    guest = JSON.parse(raw);
  } catch {
    return;
  }
  const remote = await pullSave();
  const remoteHas = !!remote?.payload?.slots?.some(Boolean);
  if (!remoteHas && guest?.slots?.some(Boolean)) {
    applyCloud(guest);
    await pushSave(cloudPayload(), state.savedAt || Date.now());
  }
}

async function reconcile() {
  const remote = await pullSave();
  const remoteAt = remote ? Date.parse(remote.updated_at) : 0;
  const remoteHas = !!remote?.payload?.slots?.some(Boolean);
  const localHas = state.slots.some(Boolean);
  if (remoteHas && (!localHas || remoteAt > (state.savedAt || 0))) {
    applyCloud(remote.payload);
    accountDirty = false;
    return;
  }
  if (localHas && (state.accountEmail || state.accountGuest)) await pushSave(cloudPayload(), state.savedAt || Date.now());
  accountDirty = false;
}

async function settleAccount() {
  try {
    const user = await sessionUser();
    state.accountGuest = !!user?.is_anonymous;
    state.accountEmail = user && !user.is_anonymous ? user.email || "Signed in" : null;
    if (user && !user.is_anonymous) await adoptGuest();
    if (user) await reconcile();
    if (user) state.screen = "roster";
  } catch {
    state.accountError = "The account could not be reached.";
  }
  accountReady = true;
  if (accountDirty && (state.accountEmail || state.accountGuest)) {
    accountDirty = false;
    schedulePush(cloudPayload());
  }
  if (state.screen === "roster" || state.screen === "create" || state.screen === "account") render();
}

function playerMax(run) {
  return getCharacter(run.characterId).hp + (run.hpBonus || 0);
}

function playerPurse(run) {
  return Math.min(8, getCharacter(run.characterId).purse + (run.purseBonus || 0));
}

export function boot() {
  bindClassSkills((classId) => getCharacter(classId).skills);
  load();
  state.screen = "account";
  const app = document.getElementById("app");
  app.addEventListener("click", onClick);
  window.addEventListener("keydown", onKey);
  let touchX = null;
  app.addEventListener("touchstart", (event) => {
    if (state.screen !== "pick" && state.screen !== "create") return;
    touchX = event.changedTouches[0].clientX;
  }, { passive: true });
  app.addEventListener("touchend", (event) => {
    if ((state.screen !== "pick" && state.screen !== "create") || touchX == null) return;
    const dx = event.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) < 36) return;
    stepPick(dx < 0 ? 1 : -1);
  }, { passive: true });
  render();
  settleAccount();
}

const IRIS_SHUT = 240;
const IRIS_HOLD = 70;
const IRIS_OPEN = 300;
let paintedScreen = null;
let iris = null;

/** A change of page closes a black circle over the old scene and opens it on the new one. */
function render() {
  if (iris === "closing") return;
  const moved = paintedScreen !== null && state.screen !== paintedScreen;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (moved && !iris && !still) {
    irisTo();
    return;
  }
  draw();
}

async function irisTo() {
  const box = document.getElementById("app").getBoundingClientRect();
  const veil = document.createElement("div");
  veil.className = "iris";
  veil.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
  const hole = document.createElement("i");
  veil.appendChild(hole);
  document.body.appendChild(veil);
  const reach = `${Math.ceil(Math.hypot(box.width, box.height)) + 8}px`;
  const wide = { width: reach, height: reach };
  const shut = { width: "0px", height: "0px" };
  iris = "closing";
  try {
    await hole.animate([wide, shut], { duration: IRIS_SHUT, easing: "ease-in", fill: "forwards" }).finished;
    iris = "opening";
    draw();
    await wait(IRIS_HOLD);
    await hole.animate([shut, wide], { duration: IRIS_OPEN, easing: "ease-out", fill: "forwards" }).finished;
  } catch {
    if (iris === "closing") {
      iris = "opening";
      draw();
    }
  } finally {
    veil.remove();
    iris = null;
  }
}

function draw() {
  paintedScreen = state.screen;
  const app = document.getElementById("app");
  const skills = app.querySelector(".skills");
  const story = app.querySelector(".screen");
  const skillTop = skills ? skills.scrollTop : 0;
  const storyTop = story && state.screen !== "battle" ? story.scrollTop : 0;
  try {
    app.innerHTML = paint() + campChrome() + soundToggle() + turnHint();
  } catch (error) {
    console.error(error);
    app.innerHTML = `<div class="screen"><h2>The die cracked</h2><p class="boot-error">${esc(error.message)}</p></div>`;
    return;
  }
  const nextSkills = app.querySelector(".skills");
  if (nextSkills) nextSkills.scrollTop = skillTop;
  const nextStory = app.querySelector(".screen");
  if (nextStory && state.screen !== "battle") nextStory.scrollTop = storyTop;
}

function campChrome() {
  if (state.screen !== "camp") return "";
  return `<div class="camp-purse">${faceImg("H")}<b>${state.coins}</b></div>
    <button class="corner-home" data-act="title" aria-label="Home">
      <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true">
        <polygon points="8,2 14,7 11.5,7 11.5,14 4.5,14 4.5,7 2,7"/>
        <rect x="7" y="9" width="2" height="5"/>
      </svg>
    </button>`;
}

function soundToggle() {
  const off = state.mute;
  const waves = off
    ? `<path d="M11 3.5 L15 12.5" fill="none" stroke="currentColor" stroke-width="1.6"/>`
    : `<path d="M11.2 5.2 v5.6M13.2 3.4 v9.2" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
  return `<button class="sound-toggle${off ? " off" : ""}" data-act="mute" aria-label="${off ? "Sound off" : "Sound on"}">
    <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true">
      <rect x="1" y="6" width="3" height="4"/>
      <polygon points="4,6 9,3 9,13 4,10"/>
      ${waves}
    </svg>
  </button>`;
}

function turnHint() {
  return `<div class="turn-hint"><div><p class="kicker">Portrait duel</p><h2>Turn the phone upright</h2><p class="small muted" style="margin-top:8px">The sequence reads left to right, and the coin needs the tall screen.</p></div></div>`;
}

function paint() {
  switch (state.screen) {
    case "store":
      return screenStore();
    case "skill-shop":
      return screenSkillShop();
    case "item-shop":
      return screenItemShop();
    case "kit":
      return screenKit();
    case "roster":
      return screenRoster();
    case "account":
      return screenAccount();
    case "create":
      return screenCreate();
    case "dungeon":
      return screenDungeon();
    case "pick":
      return screenPick();
    case "gate":
      return screenGate();
    case "camp":
      return screenCamp();
    case "battle":
      return screenBattle();
    case "result":
      return screenResult();
    default:
      return screenTitle();
  }
}

function screenRoster() {
  const rows = state.slots
    .map((hero, index) => {
      if (!hero) {
        const glow = !state.slots.some(Boolean) && index === 0 ? " glow" : "";
        return `<button class="slot empty${glow}" data-act="slot-new" data-slot="${index}"><span class="slot-plus">+</span><span>New hero</span></button>`;
      }
      const def = getCharacter(hero.classId);
      const hp = def.hp + (hero.training?.hp || 0) * 10;
      const flips = def.purse + (hero.training?.flips || 0);
      return `<div class="slot-row">
        <button class="slot" data-act="slot-enter" data-slot="${index}">
          <span class="portrait sm">${portrait(hero.classId)}</span>
          <span class="slot-copy">
            <span class="slot-top"><strong>${esc(hero.name)}</strong><small>${esc(def.name)}</small></span>
            <span class="hall-stats slot-stats">
              <span>${faceImg("H")}<b>${hero.coins || 0}</b></span>
              <i aria-hidden="true">|</i>
              <span>${markImg("heart", "Health")}<b>${hp}</b></span>
              <i aria-hidden="true">|</i>
              <span>${markImg("plus", "Flips")}<b>${flips}</b></span>
            </span>
          </span>
        </button>
        <button class="btn btn-ghost slot-retire" data-act="slot-retire" data-slot="${index}">Retire</button>
      </div>`;
    })
    .join("");
  const pending = state.confirm?.kind === "retire" ? state.slots[state.confirm.slot] : null;
  return `<div class="screen roster">
    <div class="brand">
      <p class="kicker">Coinbound</p>
      <h2>Your heroes</h2>
      <button class="btn btn-ghost" data-act="account">${state.accountEmail ? "Account" : "Sign in"}</button>
    </div>
    <div class="slot-list">${rows}</div>
    ${
      pending
        ? `<div class="sheet"><div class="panel stack">
            <h3>Retire ${esc(pending.name)}?</h3>
            <p class="small">The purse, the training, and the dungeon go with them.</p>
            <button class="btn btn-danger btn-block" data-act="really-retire">Retire</button>
            <button class="btn btn-ghost btn-block" data-act="close">Stay</button>
          </div></div>`
        : ""
    }
  </div>`;
}

function screenAccount() {
  if (state.accountEmail) {
    return `<div class="screen centered">
      <div class="stack pick-step">
        <button class="btn btn-ghost" data-act="roster">Back</button>
        <h2>Account</h2>
        <p class="small">${esc(state.accountEmail)}</p>
        <p class="small muted">The heroes are kept on this account. Signing out clears them from this phone.</p>
        <button class="btn btn-danger btn-block" data-act="account-out" ${state.accountBusy ? "disabled" : ""}>Sign out</button>
      </div>
    </div>`;
  }
  const mark = `<p class="wordmark">Coinbound</p>`;
  const fields = `<input id="account-email" class="name-ink" type="email" autocomplete="username" placeholder="Email" value="${esc(state.accountDraft || "")}">
      <input id="account-pass" class="name-ink" type="password" autocomplete="current-password" placeholder="Password">
      ${state.accountError ? `<p class="small">${esc(state.accountError)}</p>` : ""}`;
  if (state.accountStep === "email") {
    return `<div class="screen centered">
      <div class="stack pick-step">
        ${mark}
        <h2>Sign in</h2>
        ${fields}
        <button class="btn btn-gold btn-block" data-act="account-in" ${state.accountBusy ? "disabled" : ""}>Sign in</button>
        <button class="text-link" data-act="account-create">Create an account</button>
      </div>
    </div>`;
  }
  if (state.accountStep === "create") {
    return `<div class="screen centered">
      <div class="stack pick-step">
        ${mark}
        <h2>Create an account</h2>
        ${fields}
        <button class="btn btn-gold btn-block" data-act="account-up" ${state.accountBusy ? "disabled" : ""}>Create account</button>
        <button class="text-link" data-act="account-email">Sign in</button>
      </div>
    </div>`;
  }
  const guest = state.accountGuest
    ? ""
    : `<button class="btn btn-ghost btn-block" data-act="account-guest" ${state.accountBusy ? "disabled" : ""}>Play as Guest</button>`;
  return `<div class="screen centered">
    <div class="stack pick-step">
      ${mark}
      <h2>Sign in</h2>
      <button class="btn btn-gold btn-block" data-act="account-google" ${state.accountBusy ? "disabled" : ""}>Sign in with Google</button>
      <button class="btn btn-ghost btn-block" data-act="account-email" ${state.accountBusy ? "disabled" : ""}>Sign in with email</button>
      ${guest}
    </div>
  </div>`;
}

function readAccountForm() {
  const email = document.querySelector("#account-email");
  if (email) state.accountDraft = email.value.trim();
  const pass = document.querySelector("#account-pass");
  return { email: state.accountDraft || "", password: pass ? pass.value : "" };
}

function accountMessage(error) {
  const text = String(error?.message || "");
  if (/password/i.test(text) && /least|short|weak/i.test(text)) return "Use a password of at least 6 characters.";
  if (/invalid login/i.test(text)) return "That email and password do not match.";
  if (/valid email/i.test(text)) return "That email does not look right.";
  return "The account could not be reached.";
}

async function enterAccount(kind) {
  const { email, password } = readAccountForm();
  if (!email || password.length < 6) {
    state.accountError = "Use an email and a password of at least 6 characters.";
    render();
    return;
  }
  state.accountBusy = true;
  state.accountError = "";
  render();
  try {
    const result = kind === "up" ? await signUpAccount(email, password) : await signInAccount(email, password);
    const user = result.session?.user || result.user;
    if (!result.session) {
      state.accountError = user ? "That email already has an account. Sign in." : "Check the email to finish signing up.";
      state.accountBusy = false;
      render();
      return;
    }
    state.accountEmail = result.session.user.email || email;
    await reconcile();
    state.accountBusy = false;
    state.accountGuest = false;
    state.screen = "roster";
    render();
  } catch (error) {
    state.accountError = accountMessage(error);
    state.accountBusy = false;
    render();
  }
}

function readDraftName() {
  const input = document.querySelector("#hero-name");
  if (input) state.draftName = input.value;
}

function screenCreate() {
  const raw = CHARACTERS[state.pick || 0];
  const dots = CHARACTERS.map(
    (item, index) => `<i class="${index === (state.pick || 0) ? "on" : ""}"></i>`
  ).join("");
  const skills = raw.skills.map((skill) => skillLine(skill)).join("");
  const back = state.slots.some(Boolean)
    ? `<button class="btn btn-ghost" data-act="roster">Heroes</button>`
    : "";
  return `<div class="screen centered">
    <div class="stack pick-step reel">
      ${back}
      <button class="btn btn-ghost" data-act="account">${state.accountEmail ? "Account" : "Sign in"}</button>
      <p class="kicker">A new hero</p>
      <h2>Who are you</h2>
      <div class="reel-nav">
        <button class="btn btn-ghost reel-arrow" data-act="pick-prev" aria-label="Previous class">‹</button>
        <span class="portrait lg">${portrait(raw.id)}</span>
        <button class="btn btn-ghost reel-arrow" data-act="pick-next" aria-label="Next class">›</button>
      </div>
      <h3>${esc(raw.name)}</h3>
      <p class="small muted">${raw.hp} hp · ${raw.purse} flips</p>
      <div class="dots">${dots}</div>
      <div class="reel-skills">${skills}</div>
      <input id="hero-name" class="name-ink" maxlength="16" placeholder="Name" autocomplete="off" enterkeyhint="done" value="${esc(state.draftName)}">
      ${state.nameNeed ? `<p class="small">Give them a name.</p>` : ""}
      <button class="btn btn-gold btn-block" data-act="hero-forge">Take up the purse</button>
    </div>
  </div>`;
}

/** An item shows its name and, under it, what it does. Rare items wear gold. */
function itemCopy(item) {
  if (!item) return `<span class="who">Empty</span>`;
  return `<span class="item-copy"><span class="who${item.rare ? " rare" : ""}">${esc(item.name)}</span><span class="line">${esc(item.text || "")}</span></span>`;
}

function shopRows(offers, act) {
  if (!offers.length) return `<p class="small muted">Nothing stocked.</p>`;
  return offers
    .map((offer) => {
      const cost = offer.cost || 0;
      const afford = state.coins >= cost;
      const body = offer.pattern
        ? skillBody(offer)
        : itemCopy(offer);
      return `<article class="train-skill"><div class="train-head">
        <div class="skill shown train-static${offer.pattern ? " stacked" : ""}">${body}</div>
        <button class="btn btn-gold train-buy" data-act="${act}" data-id="${esc(offer.id)}" ${afford ? "" : "disabled"} aria-label="${cost} coins">${coinPrice(cost)}</button>
      </div></article>`;
    })
    .join("");
}

function screenSkillShop() {
  const hero = activeHero();
  if (!hero) return screenRoster();
  return `<div class="screen centered">
    <div class="stack pick-step train-step">
      <button class="btn btn-ghost" data-act="title">Back</button>
      <h2>Skill shop</h2>
      <p class="purse-line">${coinPrice(state.coins)}</p>
      <section class="train-box">${shopRows(skillOffersFor(hero), "buy-skill")}</section>
    </div>
  </div>`;
}

function screenItemShop() {
  const hero = activeHero();
  if (!hero) return screenRoster();
  return `<div class="screen centered">
    <div class="stack pick-step train-step">
      <button class="btn btn-ghost" data-act="title">Back</button>
      <h2>Item shop</h2>
      <p class="purse-line">${coinPrice(state.coins)}</p>
      <section class="train-box">${shopRows(itemOffersFor(hero), "buy-item")}</section>
    </div>
  </div>`;
}

function kitSkillButton(skill, kind, slot, selected) {
  const slotAttr = slot == null ? "" : ` data-slot="${slot}"`;
  return `<button class="skill shown stacked kit-row ${selected ? "selected" : ""}" data-act="kit-tap" data-kind="${kind}" data-id="${esc(skill.id)}"${slotAttr}>
    ${skillBody(skill, { extra: levelTag(skill) })}
  </button>`;
}

function screenKit() {
  const hero = activeHero();
  if (!hero) return screenRoster();
  const kit = settleLoadout(hero);
  const picked = state.kitPick;
  const deck = kit.deck
    .map((id, index) => {
      const skill = scaleSkill(findSkillDef(hero.classId, id), skillLevel(state.levels, hero.classId, id));
      const selected = picked?.kind === "deck" && picked.slot === index;
      return kitSkillButton(skill, "deck", index, selected);
    })
    .join("");
  const spare = kit.skills
    .filter((id) => !kit.deck.includes(id))
    .map((id) => {
      const skill = scaleSkill(findSkillDef(hero.classId, id), skillLevel(state.levels, hero.classId, id));
      const selected = picked?.kind === "spare" && picked.id === id;
      return kitSkillButton(skill, "spare", null, selected);
    })
    .join("");
  const gear = kit.gear
    .map((id, index) => {
      const selected = picked?.kind === "gear" && picked.slot === index;
      return `<button class="skill shown kit-row ${selected ? "selected" : ""}" data-act="kit-tap" data-kind="gear" data-slot="${index}" ${id ? `data-id="${esc(id)}"` : ""}>
        ${itemCopy(id ? findItem(id) : null)}
      </button>`;
    })
    .join("");
  const bag = kit.items
    .filter((id) => !kit.gear.includes(id))
    .map((id) => {
      const selected = picked?.kind === "bag" && picked.id === id;
      return `<button class="skill shown kit-row ${selected ? "selected" : ""}" data-act="kit-tap" data-kind="bag" data-id="${esc(id)}">${itemCopy(findItem(id))}</button>`;
    })
    .join("");
  const mastered = spare || `<p class="small muted">None</p>`;
  const held = bag || `<p class="small muted">None</p>`;
  return `<div class="screen centered">
    <div class="stack pick-step train-step">
      <button class="btn btn-ghost" data-act="title">Back</button>
      <h2>SPECIALIZE</h2>
      <section class="train-box"><p class="kicker">Deck</p>${deck}</section>
      <section class="train-box"><p class="kicker">Mastered skills</p>${mastered}</section>
      <section class="train-box"><p class="kicker">Gear</p>${gear}</section>
      <section class="train-box"><p class="kicker">Inventory</p>${held}</section>
    </div>
  </div>`;
}

function gateButton(act, kind, label, lead) {
  return `<button class="btn gate gate-${kind}${lead ? " lead" : ""}" data-act="${act}">
    <span class="mark"><img class="px" alt="" src="${doorUrl(kind)}" draggable="false"></span>
    <b>${esc(label)}</b>
  </button>`;
}

function screenTitle() {
  const hero = activeHero();
  if (!hero) return screenRoster();
  const def = getCharacter(hero.classId);
  const hp = trainedHp(def, state.training);
  const flips = trainedFlips(def, state.training);
  return `<div class="screen title-screen centered">
    <div class="brand">
      <p class="kicker">${esc(def.name)}</p>
      <h1>${esc(hero.name)}</h1>
    </div>
    <span class="portrait lg">${portrait(hero.classId)}</span>
    <p class="hall-stats">
      <span>${faceImg("H")}<b>${state.coins}</b></span>
      <i aria-hidden="true">|</i>
      <span>${markImg("heart", "Health")}<b>${hp}</b></span>
      <i aria-hidden="true">|</i>
      <span>${markImg("plus", "Flips")}<b>${flips}</b></span>
    </p>
    <div class="stack">
      ${gateButton("dungeon", "dungeon", "The dungeon", true)}
      <div class="gate-grid">
        ${gateButton("store", "upgrade", "UPGRADE")}
        ${gateButton("kit", "specialize", "Specialize")}
        ${gateButton("skill-shop", "skills", "Skill shop")}
        ${gateButton("item-shop", "items", "Item shop")}
      </div>
      ${gateButton("roster", "heroes", "Heroes")}
    </div>
  </div>`;
}

function stepPick(dir) {
  readDraftName();
  const count = CHARACTERS.length;
  state.pick = ((state.pick || 0) + dir + count) % count;
  render();
}

function floorMode(id) {
  if (id > (state.reach || 1)) return "sealed";
  if (state.run?.mode === "road" && (state.run.layer || 1) === id) return "here";
  if (id <= (state.cleared || 0)) return "cleared";
  return "open";
}

function screenDungeon() {
  const floors = LAYERS.map((layer) => {
    const mode = floorMode(layer.id);
    const src = gridUrl(`room-${layer.id}-${mode}`, chamberGrid(layer.id, mode));
    const label = mode === "sealed" ? "Sealed" : mode === "cleared" ? "Cleared" : mode === "here" ? "In progress" : "Open";
    return `<button class="floor ${mode}" data-act="enter-layer" data-layer="${layer.id}" ${mode === "sealed" ? "disabled" : ""}>
      <img class="chamber" alt="" src="${src}" draggable="false">
      <span class="floor-meta"><b>${String(layer.id).padStart(2, "0")}</b><span><strong>${esc(layer.name)}</strong><small>${label}</small></span></span>
    </button>${layer.id < LAYERS.length ? `<div class="riser" aria-hidden="true"></div>` : ""}`;
  }).join("");
  const pending = state.confirm?.kind === "layer" ? layerById(state.confirm.layer) : null;
  const current = state.run ? layerById(state.run.layer || 1) : null;
  return `<div class="screen shaft">
    <div class="shaft-head">
      <button class="btn btn-ghost" data-act="title">Title</button>
      <div>
        <p class="kicker">Ten layers</p>
        <h2>The dungeon</h2>
      </div>
      <p class="purse-line"><b>${state.coins}</b></p>
    </div>
    <div class="mine">${floors}</div>
    ${
      pending
        ? `<div class="sheet"><div class="panel stack">
            <h3>Leave ${esc(current?.name || "this descent")}?</h3>
            <p class="small">The walk underway ends. ${esc(pending.name)} starts from the first fight.</p>
            <button class="btn btn-gold btn-block" data-act="really-enter">Enter ${esc(pending.name)}</button>
            <button class="btn btn-ghost btn-block" data-act="close">Stay</button>
          </div></div>`
        : ""
    }
  </div>`;
}

function screenPick() {
  const raw = CHARACTERS[state.pick || 0];
  const caller = trainCharacter(raw, state.levels);
  const hp = trainedHp(raw, state.training);
  const flips = trainedFlips(raw, state.training);
  const layer = layerById(state.pendingLayer || 1);
  const dots = CHARACTERS.map(
    (item, index) => `<i class="${index === (state.pick || 0) ? "on" : ""}"></i>`
  ).join("");
  const skills = caller.skills.map((skill) => skillLine(skill)).join("");
  return `<div class="screen centered">
    <div class="stack pick-step reel">
      <button class="btn btn-ghost" data-act="dungeon">Back</button>
      <p class="kicker">${esc(layer.name)}</p>
      <h2>Who walks</h2>
      <div class="reel-nav">
        <button class="btn btn-ghost reel-arrow" data-act="pick-prev" aria-label="Previous fighter">‹</button>
        <span class="portrait lg">${portrait(caller.id)}</span>
        <button class="btn btn-ghost reel-arrow" data-act="pick-next" aria-label="Next fighter">›</button>
      </div>
      <h3>${esc(caller.name)}</h3>
      <p class="small muted">${hp} hp · ${flips} flips</p>
      <div class="dots">${dots}</div>
      <div class="reel-skills">${skills}</div>
      <button class="btn btn-gold btn-block" data-act="pick-begin">Begin as ${esc(caller.name)}</button>
    </div>
  </div>`;
}

function skillLine(skill, might = 0) {
  const shown = might && skill.damage ? { ...skill, damage: skill.damage + might } : skill;
  return `<div class="skill shown stacked">${skillBody(skill, { extra: levelTag(skill), shown })}</div>`;
}

function screenGate() {
  const run = state.run;
  if (!run) return screenTitle();
  const foe = scaleFoe(getFoe(run.foes[run.fight]), run.layer || 1);
  const you = getCharacter(run.characterId);
  const layer = layerById(run.layer || 1);
  const kicker = foe.boss ? `${layer.name} · Boss` : `${layer.name} · Fight ${run.fight + 1} of 5`;
  const skills = foe.skills.map((skill) => skillLine(skill)).join("");
  return `<div class="screen centered">
    <div class="stack pick-step reel">
      <button class="btn btn-ghost" data-act="title">Back</button>
      <p class="kicker">${kicker}</p>
      <span class="portrait lg">${portrait(foe.id)}</span>
      <h2>${esc(foe.name)}</h2>
      <p class="small muted">${foe.hp} hp</p>
      ${foe.twist ? `<p class="small twist">${esc(foe.twist)}</p>` : ""}
      <p class="small muted">You · ${esc(heroName(you.name))} · ${run.hp}/${run.maxHp} hp${run.might ? ` · hits +${run.might}` : ""}</p>
      <div class="reel-skills">${skills}</div>
      <button class="btn btn-gold btn-block" data-act="road-fight">Fight</button>
    </div>
  </div>`;
}

function markImg(kind, alt) {
  return `<img class="px mark" alt="${alt}" src="${markUrl(kind)}" draggable="false">`;
}

function trainPrice(act, id, cost, afford, maxed) {
  if (maxed) return `<span class="train-full">Full</span>`;
  const skill = id ? ` data-skill="${esc(id)}"` : "";
  return `<button class="btn btn-gold train-buy" data-act="${act}"${skill} ${afford ? "" : "disabled"} aria-label="${cost} coins">${coinPrice(cost)}</button>`;
}

function trainDrop(lines) {
  return `<div class="train-drop">${lines
    .map(([label, body]) => `<div class="train-line"><span class="train-tag">${label}</span><span class="train-bits">${body}</span></div>`)
    .join("")}</div>`;
}

function trainHead(id, icon, name, level) {
  const open = state.trainOpen === id;
  return `<button type="button" class="skill shown train-toggle" data-act="train-open" data-id="${esc(id)}" aria-expanded="${open ? "true" : "false"}">
    <span class="pips">${icon}</span>
    <span class="who">${esc(name)}</span>
    <i class="lv">${level}</i>
    <i class="chev" aria-hidden="true"></i>
  </button>`;
}

function bodyTrainRow(characterId, key) {
  const base = getCharacter(characterId);
  const rank = bodyRank(state.training, base.id, key);
  const cost = bodyCost(rank);
  const health = key === "hp";
  const now = health ? trainedHp(base, state.training) : trainedFlips(base, state.training);
  const next = now + (health ? 10 : 1);
  const name = health ? "Health" : "Flips";
  return `<article class="train-skill train-body">
    <div class="train-head">
      <div class="skill shown train-static">
        <span class="pips">${markImg(health ? "heart" : "plus", name)}</span>
        <span class="who">${name}</span>
        <span class="train-gain"><b>${now}</b> -> <b>${next}</b></span>
      </div>
      ${trainPrice(health ? "train-hp" : "train-flips", "", cost, state.coins >= cost, false)}
    </div>
  </article>`;
}

function upgradeRows(characterId, act, fold, skills) {
  const base = getCharacter(characterId);
  const list = skills || base.skills;
  return list
    .map((skill) => {
      const level = skillLevel(state.levels, base.id, skill.id);
      const current = scaleSkill(skill, level);
      const maxed = level >= MAX_SKILL_LEVEL;
      const cost = upgradeCost(level);
      const next = maxed ? null : scaleSkill(skill, level + 1);
      const afford = state.coins >= cost;
      if (!fold) {
        return `<article class="train-skill">
        <div class="skill shown stacked">
          ${skillBody(current, { extra: `<i class="lv">LV${level}</i>` })}
        </div>
        ${
          maxed
            ? `<p class="train-max">Fully raised</p>`
            : `<div class="train-offer">
                <div class="train-preview">${skillMarks(next)}</div>
                <button class="btn btn-gold train-buy" data-act="${act}" data-skill="${esc(skill.id)}" ${afford ? "" : "disabled"} aria-label="${cost} coins">${coinPrice(cost)}</button>
              </div>`
        }
      </article>`;
      }
      const open = state.trainOpen === skill.id;
      const lines = [["Now", skillMarks(current)]];
      if (next) lines.push(["Next", skillMarks(next)]);
      return `<article class="train-skill${open ? " open" : ""}">
        <div class="train-head">
          ${trainHead(skill.id, pips(skill.pattern), skill.name, `LV${level}`)}
          ${trainPrice(act, skill.id, cost, afford, maxed)}
        </div>
        ${open ? trainDrop(lines) : ""}
        ${open && skillNote(skill) ? `<p class="skill-note train-note">${esc(skillNote(skill))}</p>` : ""}
      </article>`;
    })
    .join("");
}

/** The deck the run fights with, for offers that have to fit it. */
function runDeck(run) {
  return dressPlayer(getCharacter(run.characterId)).skills;
}

/** A stop without offers gets three. They are kept on the run, so a reload shows the same three. */
function stockCamp(run) {
  if (Array.isArray(run.offers)) return;
  run.offers = rollOffers(run, runDeck(run));
  run.picked = null;
}

function campRow(run, id) {
  const boon = getBoon(id);
  if (!boon) return "";
  const cost = boonCost(boon);
  const taken = run.picked === id;
  const shut = !!run.picked && !taken;
  const afford = state.coins >= cost;
  const side = taken
    ? `<span class="train-full">Taken</span>`
    : `<button class="btn btn-gold train-buy" data-act="camp-buy" data-id="${esc(id)}" ${shut || !afford ? "disabled" : ""} aria-label="${esc(boon.name)} for ${cost} coins">${coinPrice(cost)}</button>`;
  return `<article class="train-skill camp-row${taken ? " taken" : ""}${shut ? " shut" : ""}"><div class="train-head">
    <div class="skill shown train-static">${itemCopy({ name: boon.name, text: boonText(boon) })}</div>
    ${side}
  </div></article>`;
}

function screenCamp() {
  const run = state.run;
  if (!run) return screenTitle();
  stockCamp(run);
  const fighter = getCharacter(run.characterId);
  const nextBoss = run.fight >= run.foes.length - 1;
  const hpPct = Math.max(0, (run.hp / run.maxHp) * 100);
  const tags = runTags(run);
  return `<div class="screen centered camp-screen">
    <div class="stack pick-step train-step">
      <span class="portrait lg">${portrait(fighter.id)}</span>
      <h2>${esc(heroName(fighter.name))}</h2>
      <div class="camp-hp">
        <span class="tiny">${run.hp}/${run.maxHp}</span>
        <div class="hp player ${run.hp / run.maxHp <= 0.3 ? "low" : ""}"><i style="width:${hpPct}%"></i></div>
      </div>
      ${tags.length ? `<p class="camp-tags">${tags.map((tag) => `<span>${esc(tag)}</span>`).join("")}</p>` : ""}
      <p class="kicker">${run.picked ? "Taken for this run" : "Buy one for this run"}</p>
      <div class="camp-offers">
        ${run.offers.map((id) => campRow(run, id)).join("")}
      </div>
      <button class="btn btn-gold btn-block" data-act="camp-next">${nextBoss ? "Face the boss" : "Next fight"}</button>
    </div>
  </div>`;
}

function epitaphLine(epitaph) {
  const name = getCharacter(epitaph.characterId).name;
  return epitaph.choice === "truth"
    ? `${name} published the truth. The city is still arguing, which means the coin is still falling.`
    : `${name} set a new weight. The peace holds, and the thumb on it has a name.`;
}

function screenRules() {
  const unit = toyUnit();
  const ready = unit.skills.filter(
    (skill) => !state.toy.spent.includes(skill.id) && endsWithPattern(state.toy.ribbon, skill.pattern)
  );
  const ribbon = state.toy.ribbon.length
    ? state.toy.ribbon
        .map((face, index) => `<span class="seq-coin ${index === state.toy.ribbon.length - 1 ? "edge" : ""}">${faceImg(face)}</span>`)
        .join("")
    : `<span class="bare">Empty. Flip the coin.</span>`;
  const practiceMove = ready.slice().sort((a, b) => b.pattern.length - a.pattern.length)[0];
  return `<div class="screen stack">
    <div class="spread"><p class="kicker">Rules</p><button class="btn btn-ghost" data-act="title" style="min-height:40px">Back</button></div>
    <h2>How a fight works</h2>
    <article class="panel stack">
      <h3>1. You and one opponent</h3>
      <p class="small">Their portrait is marked Fighting. Yours is marked You. Bring their health to zero before they do the same to you.</p>
    </article>
    <article class="panel stack">
      <h3>2. Flip the coin</h3>
      <p class="small">Each turn you get a few flips. Gold is Heads. Silver is Tails. Each flip adds one coin to your sequence, on the right. Flips you do not use are lost when you end the turn.</p>
    </article>
    <article class="panel stack">
      <h3>3. Match the end, then strike</h3>
      <p class="small">A move can be used only when the sequence <b>ends</b> in its pattern. One Tails can be a small hit. Tails, Heads, Tails is a rarer, harder hit. Using a move spends exactly those ending coins. Coins to the left stay.</p>
      <p class="small">The line under the sequence tells you what the next Heads would unlock, and what the next Tails would unlock. A red flip means both faces would break your best ready move.</p>
    </article>
    <article class="panel stack">
      <h3>4. Then give them the turn</h3>
      <p class="small">End the turn and they flip the same coin. A second hit in your turn deals +3, and later hits deal +6. From round 12 the pit itself hurts both of you.</p>
    </article>
    <article class="panel stack">
      <h3>Try it · no damage</h3>
      <p class="small muted">Flip until a move lights up, then use it. Watch the matching coins leave the right side.</p>
      <div class="ribbon">${ribbon}</div>
      <div class="btn-grid">
        <button class="btn btn-copper" data-act="toy-flip"><b>Flip</b><small>Heads or Tails</small></button>
        <button class="btn btn-gold" data-act="toy-cast" ${ready.length ? "" : "disabled"}><b>${practiceMove ? `Use ${esc(practiceMove.name)}` : "Use move"}</b></button>
        <button class="btn btn-ghost" data-act="toy-reset">Reset</button>
      </div>
      <div class="skills" style="max-height:240px">
        ${unit.skills
          .map((skill) => {
            const isReady = ready.some((item) => item.id === skill.id);
            const spent = state.toy.spent.includes(skill.id);
            return `<button class="skill ${isReady ? "ready" : ""} ${state.toy.armed === skill.id ? "selected" : ""}" data-act="toy-skill" data-skill="${skill.id}">
              <span class="pips">${pips(skill.pattern, true)}</span>
              <span class="who">${esc(skill.name)}${spent ? `<i class="rest">spent</i>` : ""}</span>
              ${skillMarks(skill)}
            </button>`;
          })
          .join("")}
      </div>
      <p class="tiny">In a real fight you only get a few flips. Chasing a rare pattern can waste the turn.</p>
    </article>
  </div>`;
}

function toyUnit() {
  if (!state._toyUnit) state._toyUnit = createUnit(getCharacter("lira"), "player");
  return state._toyUnit;
}

function levelTag(skill) {
  return skill.level > 1 ? `<i class="lv">LV${skill.level}</i>` : "";
}

function screenTrainPick() {
  const grid = CHARACTERS.map(
    (caller) => `<button class="pick" data-act="train-pick" data-id="${caller.id}">
      <span class="portrait">${portrait(caller.id)}</span>
      <strong>${esc(caller.name)}</strong>
      <small>${caller.hp} hp · ${caller.purse} flips</small>
    </button>`
  ).join("");
  return `<div class="screen centered">
    <div class="stack pick-step">
      <button class="btn btn-ghost" data-act="${state.trainee && state.storePick ? "store-back" : "title"}">Back</button>
      <h2>Who do you train</h2>
      <p class="purse-line"><b>${state.coins}</b> coins</p>
      <div class="pick-grid">${grid}</div>
    </div>
  </div>`;
}

function screenStore() {
  if (!state.trainee) return screenRoster();
  const base = getCharacter(state.trainee);
  const fighter = trainCharacter(base, state.levels);
  const extras = (activeHero()?.classId === base.id ? activeHero().skills : [])
    .filter((id) => !base.skills.some((skill) => skill.id === id))
    .map((id) => findSkillDef(base.id, id))
    .filter(Boolean);
  const body = `${bodyTrainRow(base.id, "hp")}${bodyTrainRow(base.id, "flips")}`;
  const skills = `${upgradeRows(base.id, "raise", true)}${extras.length ? upgradeRows(base.id, "raise", true, extras) : ""}`;
  return `<div class="screen centered">
    <div class="stack pick-step train-step">
      <button class="btn btn-ghost" data-act="title">Back</button>
      <span class="portrait lg">${portrait(fighter.id)}</span>
      <p class="kicker">${esc(heroName(fighter.name))}</p>
      <h2>UPGRADE</h2>
      <p class="purse-line">${coinPrice(state.coins)}</p>
      <section class="train-box">${body}</section>
      <section class="train-box"><p class="kicker">Skills</p>${skills}</section>
    </div>
  </div>`;
}

function screenCodex() {
  const selected = getCharacter(state.codexId);
  return `<div class="screen centered">
    <div class="stack pick-step">
    <button class="btn btn-ghost" data-act="title" style="min-height:40px">Back</button>
    <h2>Fighters</h2>
    <div class="card-list">
      ${CHARACTERS.map(
        (caller) => `<button class="caller ${caller.id === selected.id ? "selected" : ""}" data-act="codex-open" data-id="${caller.id}">
          <span class="portrait">${portrait(caller.id)}</span>
          <span>
            <strong>${esc(caller.name)}</strong><br>
            <small>${caller.hp} hp · ${caller.purse} flips</small>
          </span>
        </button>`
      ).join("")}
    </div>
    ${callerDossier(trainCharacter(selected, state.levels))}
    </div>
  </div>`;
}

function callerDossier(caller) {
  return `<article class="panel stack lore">
    <div class="row">
      <span class="portrait lg">${portrait(caller.id)}</span>
      <div>
        <h3>${esc(caller.name)}</h3>
        <p class="small" style="margin-top:6px">${caller.hp} hp · ${caller.purse} flips</p>
      </div>
    </div>
    ${caller.skills
      .map(
        (skill) => `<div class="skill shown stacked">
          ${skillBody(skill, { extra: levelTag(skill) })}
        </div>`
      )
      .join("")}
  </article>`;
}

function screenSelect(mode) {
  const roster = storyRoster();
  const selected = getCharacter(state.selectId);
  const title = mode === "gauntlet" ? "Who fights the gauntlet?" : "Who do you play?";
  const act = mode === "gauntlet" ? "confirm-gauntlet" : "confirm-story";
  return `<div class="screen stack">
    <div class="spread"><p class="kicker">${mode === "gauntlet" ? "Gauntlet" : "Circuit"}</p><button class="btn btn-ghost" data-act="title" style="min-height:40px">Back</button></div>
    <h2>${title}</h2>
    <p class="small muted">${mode === "gauntlet" ? "Five fights, then the warden. You keep one health bar. A bonus arrives after the second and fourth win." : "Nine fights, then the warden. Health carries over. Three times you pick a bonus."}</p>
    <div class="card-list">
      ${roster
        .map(
          (caller) => `<button class="caller ${caller.id === selected.id ? "selected" : ""}" data-act="pick" data-id="${caller.id}">
            <span class="portrait">${portrait(caller.id, "pick")}</span>
            <span>
              <strong>${esc(caller.name)}</strong><br>
              <small>${esc(caller.title)}</small><br>
              <small>${esc(caller.style)} · ${caller.hp} health · ${caller.purse} flips</small>
            </span>
          </button>`
        )
        .join("")}
    </div>
    ${callerDossier(selected, "pick-face")}
    <button class="btn btn-gold btn-block" data-act="${act}">Fight as ${esc(selected.name)}</button>
    ${state.confirm ? confirmBox() : ""}
  </div>`;
}

function confirmBox() {
  return `<div class="sheet"><div class="panel stack">
    <h3>Abandon the current run?</h3>
    <p class="small">${esc(state.confirm.text)}</p>
    <button class="btn btn-danger btn-block" data-act="${esc(state.confirm.act)}">Abandon and start</button>
    <button class="btn btn-ghost btn-block" data-act="close">Keep the current run</button>
  </div></div>`;
}

function screenSkirmish() {
  const roster = skirmishRoster();
  const step = state.skirmish.step || "you";
  if (step === "preview") {
    const you = getCharacter(state.skirmish.player);
    const foe = getCharacter(state.skirmish.enemy);
    return `<div class="screen centered">
      <div class="stack pick-step">
        <button class="btn btn-ghost" data-act="skirmish-back">Back</button>
        <div class="title-stage">
          <div class="title-fighter you"><span class="portrait lg">${portrait(you.id)}</span><span>${esc(you.name)}</span><small>${you.hp} hp</small></div>
          <div class="hero-coin">${coin("H")}</div>
          <div class="title-fighter foe"><span class="portrait lg">${portrait(foe.id)}</span><span>${esc(foe.name)}</span><small>${foe.hp} hp</small></div>
        </div>
        <button class="btn btn-gold btn-block" data-act="duel">Fight</button>
      </div>
    </div>`;
  }
  const heading = step === "foe" ? "Opponent" : "Your fighter";
  const grid = roster
    .map(
      (caller) => `<button class="pick" data-act="skirmish-pick" data-id="${caller.id}">
        <span class="portrait">${portrait(caller.id)}</span>
        <strong>${esc(caller.name)}</strong>
        <small>${caller.hp} hp · ${caller.purse} flips</small>
      </button>`
    )
    .join("");
  return `<div class="screen centered">
    <div class="stack pick-step">
      <button class="btn btn-ghost" data-act="skirmish-back">Back</button>
      <h2>${heading}</h2>
      <div class="pick-grid">${grid}</div>
    </div>
  </div>`;
}

function screenStory() {
  const run = state.run;
  if (!run) return screenTitle();
  let kicker = "";
  let title = "";
  let paragraphs = [];
  let foeId = run.characterId;
  let echo = false;
  if (run.mode === "story") {
    if (run.pendingEpilogue) return screenEpilogue();
    const chapter = getChapter(run.chapter);
    kicker = chapter.kicker;
    title = chapter.title;
    paragraphs = chapter.story(run.characterId);
    foeId = chapter.foe;
    echo = foeId === run.characterId;
  } else {
    if (run.foeIndex >= run.foes.length) return screenTitle();
    foeId = run.foes[run.foeIndex];
    const foe = getCharacter(foeId);
    kicker = foeId === "aesther" ? "Mintkeep" : `Bout ${run.foeIndex + 1} of ${run.foes.length}`;
    title = foe.name;
    echo = foeId === run.characterId;
    paragraphs = [
      `${echo ? "An echo" : foe.name}, ${foe.title.toLowerCase()}, is already counting coins.`,
      foe.lore,
      run.foeIndex === run.foes.length - 1
        ? "Last bout. The warden does not lend the Mint to a lucky streak."
        : "Blessings wait after the second and fourth wins. A loss keeps the score and ends the night.",
    ];
  }
  const foeDef = getCharacter(foeId);
  const foeName = echo ? `Echo of ${foeDef.name}` : foeDef.name;
  const max = playerMax(run);
  const hp = Math.min(max, run.hp ?? max);
  return `<div class="screen stack">
    <div class="spread"><button class="btn btn-ghost" data-act="title" style="min-height:40px">Back</button><p class="kicker">${esc(kicker)}</p></div>
    <article class="fight-card">
      <span class="portrait lg ${echo ? "echo" : ""}">${portrait(foeId, "story-foe")}</span>
      <div>
        <p class="role" style="color:var(--foe)">You are fighting</p>
        <h2>${esc(foeName)}</h2>
        <p class="small muted">${esc(foeDef.style)} · ${esc(foeDef.title)}</p>
        <p class="small" style="margin-top:6px">You have <b>${hp}</b> / ${max} health and ${playerPurse(run)} flips each turn.</p>
      </div>
    </article>
    <h3>${esc(title)}</h3>
    ${run.boons?.length ? `<div class="boons">${run.boons.map((id) => `<span class="pill">${esc(blessingById(id).name)}</span>`).join("")}</div>` : ""}
    <article class="panel lore">${paragraphs.map((line) => `<p class="small">${esc(line)}</p>`).join("")}</article>
    <button class="btn btn-gold btn-block" data-act="fight">Start the fight</button>
  </div>`;
}

function screenBlessing() {
  const run = state.run;
  if (!run) return screenTitle();
  if (!run.offer || !run.offer.length) {
    run.offer = drawBlessings(run.boons);
    save();
  }
  return `<div class="screen stack">
    <p class="kicker">Bonus</p>
    <h2>Pick one advantage</h2>
    <p class="small muted">It lasts for the rest of this run. Then you walk into the next fight.</p>
    ${run.offer
      .map((id) => {
        const boon = blessingById(id);
        return `<button class="boon" data-act="boon" data-id="${id}"><h3>${esc(boon.name)}</h3><p class="small muted" style="margin-top:6px">${esc(boon.text)}</p></button>`;
      })
      .join("")}
  </div>`;
}

function fourSkills(skills) {
  const len = (skill) => skill.pattern?.length || 0;
  const picked = [];
  const add = (skill) => {
    if (skill && !picked.includes(skill)) picked.push(skill);
  };
  add(skills.find((skill) => len(skill) === 1));
  add(skills.filter((skill) => len(skill) === 1)[1]);
  add(skills.find((skill) => len(skill) === 2));
  add(skills.slice().sort((a, b) => len(b) - len(a))[0]);
  for (const skill of skills) add(skill);
  return picked.slice(0, 4).sort((a, b) => len(a) - len(b) || a.name.localeCompare(b.name));
}

function trimToFour(battle) {
  if (!battle || battle._four) return;
  if (!battle.player.deckLocked) battle.player.skills = fourSkills(battle.player.skills);
  battle.enemy.skills = fourSkills(battle.enemy.skills);
  battle._four = true;
}

function dressPlayer(def) {
  const player = trainCharacter(def, state.levels);
  const hero = activeHero();
  if (!hero || hero.classId !== def.id) return player;
  const kit = settleLoadout(hero);
  hero.skills = kit.skills;
  hero.deck = kit.deck;
  hero.items = kit.items;
  hero.gear = kit.gear;
  player.skills = kit.deck.map((id) => scaleSkill(findSkillDef(def.id, id), skillLevel(state.levels, def.id, id)));
  player.gear = kit.gear.slice();
  player.mods = gearMods(kit.gear);
  player.deckLocked = true;
  return player;
}

function intentHtml(battle) {
  const plan = enemyIntent(battle);
  if (!plan) return `<div class="intent" aria-hidden="true"></div>`;
  const effects = skillEffects(plan.skill);
  const pills = (kinds) =>
    effects
      .filter(([kind]) => kinds.includes(kind))
      .map(([kind, n]) => fxPill(kind, n))
      .join("");
  const onYou = pills(ON_FOE.concat("weak", "expose"));
  const onSelf = pills(["armor", "thorns", "regen", "heal", "focus", "lifesteal"]);
  const parts = [];
  if (plan.damage) {
    parts.push(`<i>deal</i><span class="intent-hit">${markImg("sword", "damage")}<b>${plan.damage}</b></span>${plan.skill.pierce ? fxPill("pierce", null) : ""}`);
  }
  if (onYou) parts.push(`<i>apply</i>${onYou}`);
  if (onSelf) parts.push(`<i>gain</i>${onSelf}`);
  if (!parts.length) return "";
  return `<div class="intent" aria-label="Next move"><i>The enemy will</i>${parts.join("<i>and</i>")}</div>`;
}

function screenBattle() {
  const battle = state.battle;
  if (!battle) return screenTitle();
  trimToFour(battle);
  const foe = battle.enemy;
  const you = battle.player;
  const yourTurn = battle.phase === "player";
  const readyIds = new Set((yourTurn ? availableSkills(battle, you) : []).map((skill) => skill.id));
  const hitFoe = state.hitFoe;
  const hitYou = state.hitYou;
  state.hitFoe = false;
  state.hitYou = false;
  state.shake = null;
  const fore = yourTurn ? forecast(battle) : null;
  const flipTone = fore?.danger ? "btn-danger" : "btn-copper";
  const edge = battle.ribbon.at(-1);
  const flipLabel = state.spin ? "…" : battle.fateEyeArmed === "H" ? "Heads" : battle.fateEyeArmed === "T" ? "Tails" : "Flip";
  const foeColor = foe.color || "#ff6d5c";
  const floats = liveFloats();
  return `<section class="battle ${state.lock ? "locked" : ""} ${yourTurn ? "" : "their-turn"}">
    <header class="topbar">
      ${hoardHtml(battle)}
      <button class="btn btn-ghost" data-act="menu" ${state.lock ? "disabled" : ""}>Menu</button>
    </header>
    <article class="enemy-stage ${hitFoe ? "struck" : ""}" style="--foe:${foeColor}">
      ${intentHtml(battle)}
      <div class="boss-wrap">
        <span class="portrait boss ${foe.echo ? "echo" : ""}">${portrait(foe.id, "foe")}</span>
      </div>
      <div class="boss-meta">
        <div class="nameplate">
          <div>
            <strong>${esc(foe.name)}</strong>
          </div>
          <span>${foe.hp}<small>/${foe.maxHp}</small></span>
        </div>
        <div class="hp ${foe.hp / foe.maxHp <= 0.3 ? "low" : ""}"><i style="width:${Math.max(0, (foe.hp / foe.maxHp) * 100)}%"></i></div>
        <div class="pills">${pillsHtml(foe)}</div>
      </div>
      <div class="floats">${floatHtml(floats, "foe")}</div>
    </article>
    <div class="seq-dock">
      ${ribbonHtml(battle)}
      <div class="flip-row">
        <button class="btn ${flipTone} flip-btn" data-act="flip" ${!yourTurn || battle.purse <= 0 ? "disabled" : ""}>
          <span class="mini-coin">${coin(state.spin || edge || "H", state.spin)}</span>
          <span><b>${flipLabel}</b><small>×${battle.purse}</small></span>
        </button>
        <button class="btn btn-ghost" data-act="end" ${yourTurn ? "" : "disabled"}><b>${state.confirmEnd ? "Sure?" : "End"}</b></button>
      </div>
    </div>
    <div class="skill-grid">${skillGrid(you, battle, readyIds)}</div>
    <footer class="you-bar ${hitYou ? "struck" : ""}">
      <span class="portrait sm">${portrait(you.id, "you")}</span>
      <div class="meta">
        <div class="nameplate"><strong>You · ${esc(heroName(you.name))}</strong><span>${you.hp}<small>/${you.maxHp}</small></span></div>
        <div class="hp player ${you.hp / you.maxHp <= 0.3 ? "low" : ""}"><i style="width:${Math.max(0, (you.hp / you.maxHp) * 100)}%"></i></div>
        <div class="pills">${pillsHtml(you)}</div>
      </div>
      <div class="floats">${floatHtml(floats, "player")}</div>
    </footer>
    ${sheetHtml()}
  </section>`;
}

function roleLine(unit) {
  const found = getCharacter(unit.id);
  const habit = {
    aggressive: "hits with short patterns",
    safe: "builds a shield first",
    greedy: "chases long patterns",
    cunning: "waits, then punishes",
  }[found?.personality];
  return `${found?.style || "Fighter"}${habit ? ` · ${habit}` : ""}`;
}

function duelist(unit, isYou) {
  const found = getCharacter(unit.id);
  const color = found?.color || "#f0c14b";
  return `<article class="duelist ${isYou ? "you" : "foe"}">
    <span class="portrait sm ${unit.echo ? "echo" : ""}" style="box-shadow:0 0 0 2px ${color}">${portrait(unit.id, isYou ? "you" : "foe")}</span>
    <div class="meta">
      <p class="role">${isYou ? "You" : "Fighting"}</p>
      <div class="nameplate"><strong>${esc(unit.name)}</strong><span>${unit.hp}<small>/${unit.maxHp}</small></span></div>
      <div class="hp ${isYou ? "player" : ""} ${unit.hp / unit.maxHp <= 0.3 ? "low" : ""}"><i style="width:${Math.max(0, (unit.hp / unit.maxHp) * 100)}%"></i></div>
      <p class="tiny">${esc(found?.style || "Fighter")}</p>
      <div class="pills">${pillsHtml(unit)}</div>
    </div>
  </article>`;
}

function pillsHtml(unit) {
  return statusView(unit)
    .map((status) => {
      const n = String(status.label).match(/(\d+)/);
      const body = fxPill(status.id, n ? n[1] : null);
      return `<button class="pill" data-act="hint" data-title="${esc(status.label)}" data-hint="${esc(status.hint)}">${body}</button>`;
    })
    .join("");
}

function ribbonHtml(battle) {
  const coins = battle.ribbon
    .map(
      (face, index) =>
        `<span class="seq-coin ${index === battle.ribbon.length - 1 ? "edge" : ""}">${faceImg(face)}</span>`
    )
    .join("");
  const sockets = Array.from({ length: battle.purse }, () => `<i class="pip empty"></i>`).join("");
  return `<div class="ribbon-line"><div class="ribbon">${coins}<span class="sockets">${sockets}</span></div></div>`;
}

function hoardHtml(battle) {
  const kept = battle.minted || 0;
  const gain = state.hoardGain && performance.now() < (state.hoardUntil || 0) ? state.hoardGain : 0;
  const filled = Math.min(5, kept);
  const pile = Array.from({ length: 5 }, (_, index) => {
    const on = index < filled;
    const fresh = gain && on && index >= filled - Math.min(gain, 5);
    return `<span class="pile-coin ${on ? "" : "ghost"} ${fresh ? "fresh" : ""}">${faceImg("H")}</span>`;
  }).join("");
  return `<div class="hoard"><span class="pile">${pile}</span><b>${state.coins}</b>${gain ? `<em>+${gain}</em>` : ""}</div>`;
}

function skillGrid(unit, battle, readyIds) {
  const might = unit.side === "player" ? battle.might || 0 : 0;
  const skills = unit.deckLocked ? unit.skills : fourSkills(unit.skills);
  return skills
    .map((skill) => {
      const ready = readyIds.has(skill.id);
      const rest = skillRestLabel(skill, battle.round);
      const shown = might && skill.damage ? { ...skill, damage: skill.damage + might } : skill;
      const extra = `${levelTag(skill)}${rest ? `<i class="rest">${esc(rest)}</i>` : ""}`;
      return `<div class="skill-slot">
        <button class="skill stacked ${ready ? "ready" : ""}" data-act="skill" data-skill="${skill.id}">
          ${skillBody(skill, { extra, shown, words: false })}
        </button>
        <button class="skill-info" data-act="skill-info" data-skill="${skill.id}" aria-label="About ${esc(skill.name)}">?</button>
      </div>`;
    })
    .join("");
}

function liveFloats() {
  const now = performance.now();
  state.floats = state.floats.filter((item) => item.until > now);
  return state.floats;
}

function floatHtml(floats, target) {
  return floats
    .filter((item) => item.target === target)
    .map((item) => `<b class="float ${item.kind}">${esc(item.text)}</b>`)
    .join("");
}

function sheetHtml() {
  const sheet = state.sheet;
  if (!sheet || !state.battle) return "";
  if (sheet.type === "menu") {
    return `<div class="sheet"><div class="panel stack">
      <h3>Paused</h3>
      <button class="btn btn-gold btn-block" data-act="close">Resume</button>
      <button class="btn btn-danger btn-block" data-act="concede">Give up this fight</button>
    </div></div>`;
  }
  if (sheet.type === "log") {
    const lines = state.battle.log.slice().reverse();
    return `<div class="sheet"><div class="panel stack">
      <div class="spread"><h3>Fight log</h3><button class="btn btn-ghost" data-act="close" style="min-height:40px">Close</button></div>
      ${lines.length ? lines.map((line) => `<p class="small">${esc(line)}</p>`).join("") : `<p class="small muted">Nothing has happened yet.</p>`}
    </div></div>`;
  }
  if (sheet.type === "foe") {
    const foe = state.battle.enemy;
    return `<div class="sheet"><div class="panel stack">
      <div class="spread"><h3>${esc(foe.name)}</h3><button class="btn btn-ghost" data-act="close" style="min-height:40px">Close</button></div>
      ${foe.skills.map((skill) => skillLine(skill)).join("")}
    </div></div>`;
  }
  if (sheet.type === "hint") {
    return `<div class="sheet"><div class="panel stack">
      <h3>${esc(sheet.title)}</h3>
      <p class="small">${esc(sheet.hint)}</p>
      <button class="btn btn-gold btn-block" data-act="close">Back to the fight</button>
    </div></div>`;
  }
  if (sheet.type === "skill") {
    const unit = state.battle.player;
    const skill = unit.skills.find((item) => item.id === sheet.id);
    if (!skill) return "";
    return `<div class="sheet"><div class="panel stack">
      <div class="spread"><h3>${esc(skill.name)}</h3><button class="btn btn-ghost" data-act="close" style="min-height:40px">Close</button></div>
      <div class="skill shown stacked">
        ${skillBody(skill)}
      </div>
      ${effectLines(skill)}
    </div></div>`;
  }
  return "";
}

function passiveText(unit) {
  const found = CHARACTERS.find((caller) => caller.id === unit.id);
  return found ? found.passive.text : "";
}

function screenResult() {
  const result = state.result;
  if (!result) return screenTitle();
  const road = result.mode === "road";
  const place = result.layerName || "The layer";
  const heading = road ? (result.won ? `${place} is clear` : `${place} turns you back`) : result.won ? "You won" : "You lost";
  return `<div class="screen centered">
    <div class="stack pick-step">
      <h2>${heading}</h2>
      ${result.minted ? `<p class="purse-line">Kept <b>${result.minted}</b> · purse <b>${result.coins}</b></p>` : `<p class="purse-line">Purse <b>${state.coins}</b></p>`}
      ${result.bounty ? `<p class="purse-line">Wager paid <b>${result.bounty}</b></p>` : ""}
      ${
        road
          ? gateButton("dungeon", "dungeon", "The dungeon", true)
          : `<button class="btn btn-gold btn-block" data-act="result-next">Fight again</button>`
      }
      <button class="btn btn-ghost btn-block" data-act="title">Title</button>
    </div>
  </div>`;
}

function screenEpilogue() {
  const run = state.run;
  const characterId = state.epitaph?.characterId || run?.characterId;
  if (!characterId) return screenTitle();
  if (!state.endingChoice) {
    return `<div class="screen stack">
      <p class="kicker">After the warden</p>
      <h2>The weight is in your hand</h2>
      <article class="panel"><p class="small">${esc(getChapter(chapterCount() - 1).win(characterId))}</p></article>
      <button class="choice boon" data-act="ending" data-choice="truth"><h3>${esc(ENDINGS.truth.name)}</h3><p class="small muted" style="margin-top:6px">${esc(ENDINGS.truth.tease)}</p></button>
      <button class="choice boon" data-act="ending" data-choice="weight"><h3>${esc(ENDINGS.weight.name)}</h3><p class="small muted" style="margin-top:6px">${esc(ENDINGS.weight.tease)}</p></button>
    </div>`;
  }
  const body = epilogueBody(characterId, state.endingChoice);
  return `<div class="screen stack">
    <p class="kicker">Epilogue</p>
    <h2>${state.endingChoice === "truth" ? "A true fall" : "A named thumb"}</h2>
    <article class="panel lore">${body.map((line) => `<p class="small">${esc(line)}</p>`).join("")}</article>
    <button class="btn btn-gold btn-block" data-act="title">Return to the Mint</button>
  </div>`;
}

function activeSkill() {
  if (!state.battle || state.battle.phase !== "player") return null;
  const ready = availableSkills(state.battle);
  if (!ready.length) return null;
  if (state.selected && ready.some((skill) => skill.id === state.selected)) {
    return ready.find((skill) => skill.id === state.selected);
  }
  return ready
    .slice()
    .sort((a, b) => b.pattern.length - a.pattern.length || (b.damage || 0) - (a.damage || 0))[0];
}

function pushFloat(target, text, kind) {
  state.floats.push({
    target: target === "enemy" ? "foe" : "player",
    text,
    kind,
    left: 18 + Math.round(Math.random() * 28),
    until: performance.now() + 900,
  });
}

function note(events = []) {
  sfx.fromEvents(events);
  for (const ev of events) {
    if (ev.type === "damage") {
      if (ev.amount > 0) pushFloat(ev.target, `−${ev.amount}`, "dmg");
      else if (ev.blocked) pushFloat(ev.target, `blocked ${ev.blocked}`, "block");
      if ((ev.amount || 0) > 0 || ev.blocked > 0) {
        if (ev.target === "enemy") state.hitFoe = true;
        else state.hitYou = true;
      }
    } else if (ev.type === "heal" && ev.amount) pushFloat(ev.target, `+${ev.amount}`, "heal");
    else if (ev.type === "armor") pushFloat(ev.target, `+${ev.amount}`, "armor");
    else if (ev.type === "secondWind") pushFloat("player", "Still standing", "heal");
    else if (ev.type === "rise") pushFloat(ev.target, "Rises", "heal");
  }
}

function canAct() {
  return state.screen === "battle" && state.battle && state.battle.phase === "player" && !state.lock;
}

function isOver() {
  return state.battle && (state.battle.phase === "victory" || state.battle.phase === "defeat");
}

async function doFlip() {
  if (!canAct() || state.battle.purse <= 0) return;
  state.confirmEnd = false;
  state.sheet = null;
  state.lock = true;
  const face = rollFace(state.battle, "player");
  state.spin = face;
  render();
  sfx.coin(face);
  await wait(motion(640));
  if (!state.battle) return;
  state.spin = null;
  state.lastFace = face;
  commitFlip(state.battle, face);
  state.battle.playerActed = true;
  state.lock = false;
  render();
}

async function doReroll() {
  if (!canAct()) return;
  state.lock = true;
  const result = rerollLast(state.battle);
  if (!result.ok) {
    state.lock = false;
    render();
    return;
  }
  state.spin = result.face;
  render();
  sfx.coin(result.face);
  await wait(motion(560));
  state.spin = null;
  state.lastFace = result.face;
  note(result.events);
  state.lock = false;
  render();
}

async function doCast() {
  if (!canAct()) return;
  const skill = activeSkill();
  if (!skill) return;
  state.confirmEnd = false;
  state.sheet = null;
  state.lock = true;
  state.battle.playerActed = true;
  const result = cast(state.battle, skill.id);
  state.selected = null;
  note(result.events);
  render();
  if (isOver()) {
    state.lock = false;
    finish();
    return;
  }
  await wait(motion(280));
  if (!state.battle) return;
  await passTurn();
}

async function doHedge() {
  if (!canAct() || state.battle.purse <= 0) return;
  state.confirmEnd = false;
  const result = hedge(state.battle);
  note(result.events);
  sfx.guard();
  render();
}

async function doEnd() {
  if (!canAct()) return;
  const ready = availableSkills(state.battle);
  if (!state.confirmEnd && ready.some((skill) => skill.pattern.length >= 3)) {
    state.confirmEnd = true;
    render();
    return;
  }
  state.confirmEnd = false;
  state.sheet = null;
  state.lock = true;
  await passTurn();
}

async function passTurn() {
  if (!state.battle) return;
  keepCoins(state.battle);
  const result = endTurn(state.battle);
  note(result.events);
  if (isOver()) {
    state.lock = false;
    finish();
    return;
  }
  await playEnemy();
}

async function playEnemy() {
  state.lock = true;
  render();
  await wait(motion(360));
  if (!state.battle || state.battle.phase !== "enemy") {
    state.lock = false;
    render();
    return;
  }
  const skillId = chooseEnemySkill(state.battle);
  if (skillId) {
    const result = cast(state.battle, skillId);
    note(result.events);
    render();
    await wait(motion(480));
  }
  if (!state.battle) return;
  if (isOver()) {
    state.lock = false;
    finish();
    return;
  }
  const ended = endTurn(state.battle);
  note(ended.events);
  if (isOver()) {
    state.lock = false;
    finish();
    return;
  }
  state.lock = false;
  render();
}

function keepCoins(battle) {
  if (!battle?.playerActed || battle.forfeit) return;
  const gained = (battle.purse || 0) + (battle.ribbon?.length || 0);
  battle.playerActed = false;
  if (gained <= 0) return;
  battle.minted = (battle.minted || 0) + gained;
  state.coins += gained;
  state.hoardGain = gained;
  state.hoardUntil = performance.now() + 1200;
}

function finish() {
  const battle = state.battle;
  if (!battle) return;
  if (battle.forfeit) {
    state.coins = Math.max(0, state.coins - (battle.minted || 0));
    battle.minted = 0;
  } else keepCoins(battle);
  const won = battle.phase === "victory";
  if (won) sfx.win();
  else sfx.lose();
  if (state.fightMode === "road") {
    settleRoad(battle, won);
    return;
  }
  const stats = { ...battle.stats, rounds: battle.round };
  if (state.fightMode === "skirmish" || !state.run) {
    state.result = {
      won,
      stats,
      title: battle.title,
      quote: won ? `${battle.enemy.name} yields the edge.` : `${battle.enemy.name} keeps the last word.`,
      mode: "skirmish",
      final: false,
    };
  } else if (!won) {
    state.result = {
      won: false,
      stats,
      title: battle.title,
      quote: "You fall. The Circuit keeps your place in line, and the body you had before this door.",
      mode: state.fightMode,
      final: false,
    };
  } else {
    state.result = claimWin(battle, stats);
  }
  if (state.result && battle.minted && !battle.forfeit) {
    state.result.minted = battle.minted;
    state.result.coins = state.coins;
  }
  state.screen = "result";
  state.lock = false;
  state.sheet = null;
  state.confirmEnd = false;
  save();
  render();
}

function settleRoad(battle, won) {
  const run = state.run;
  state.lock = false;
  state.sheet = null;
  state.confirmEnd = false;
  state.spin = null;
  state.battle = null;
  const minted = battle.forfeit ? 0 : battle.minted || 0;
  const layer = run?.layer || 1;
  const layerName = layerById(layer).name;
  if (!run || battle.forfeit || !won) {
    state.run = null;
    state.result = { won: false, mode: "road", final: true, minted, coins: state.coins, layer, layerName };
    state.screen = "result";
  } else {
    run.hp = Math.max(1, battle.player.hp);
    run.maxHp = battle.player.maxHp;
    const last = run.fight >= run.foes.length - 1;
    if (last) {
      state.cleared = Math.max(state.cleared || 0, layer);
      if (layer < LAYERS.length) state.reach = Math.max(state.reach || 1, layer + 1);
      const bounty = run.bounty || 0;
      state.coins += bounty;
      state.run = null;
      state.result = { won: true, mode: "road", final: true, minted, coins: state.coins, layer, layerName, bounty };
      state.screen = "result";
    } else {
      run.fight += 1;
      run.at = "camp";
      run.kept = minted;
      run.offers = null;
      stockCamp(run);
      state.screen = "camp";
    }
  }
  save();
  render();
}

function claimWin(battle, stats) {
  const run = state.run;
  const left = battle.player.hp;
  const max = battle.player.maxHp;
  if (run.mode === "story") {
    const chapter = getChapter(run.chapter);
    const last = run.chapter === chapterCount() - 1;
    const mended = last ? left : Math.min(max, left + Math.round((max - left) * 0.55));
    run.hp = last ? left : mended;
    const quote = chapter.win(run.characterId);
    if (last) {
      run.pendingEpilogue = true;
      run.pendingGate = false;
      return { won: true, stats, title: chapter.title, quote, mode: "story", final: true, left, mended: left };
    }
    const cleared = run.chapter;
    run.chapter += 1;
    if (isBlessingGate(cleared)) {
      run.pendingGate = true;
      run.offer = drawBlessings(run.boons || []);
    } else {
      run.pendingGate = false;
      run.offer = null;
    }
    return { won: true, stats, title: chapter.title, quote, mode: "story", final: false, left, mended };
  }
  const mended = Math.min(max, left + Math.round((max - left) * 0.55));
  run.hp = mended;
  const cleared = run.foeIndex;
  run.foeIndex += 1;
  run.wins = run.foeIndex;
  if (run.wins > state.bestGauntlet) state.bestGauntlet = run.wins;
  const done = run.foeIndex >= run.foes.length;
  const quote = done
    ? "The gauntlet goes quiet. Tonight the die has nothing left it is willing to spend on you."
    : "Someone further down the line is already warming a coin.";
  if (done) {
    run.cleared = true;
    run.pendingGate = false;
    return { won: true, stats, title: battle.enemy.name, quote, mode: "gauntlet", final: true, left, mended };
  }
  if (cleared === 1 || cleared === 3) {
    run.pendingGate = true;
    run.offer = drawBlessings(run.boons || []);
  } else {
    run.pendingGate = false;
    run.offer = null;
  }
  return { won: true, stats, title: battle.enemy.name, quote, mode: "gauntlet", final: false, left, mended };
}

function startStory(mode) {
  const caller = getCharacter(state.selectId);
  if (mode === "gauntlet") {
    const pool = ["lira", "halden", "vesper", "orrin", "nyx", "brassa", "cael", "sable", "joss", "pell"].filter(
      (id) => id !== caller.id
    );
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    state.run = {
      mode: "gauntlet",
      characterId: caller.id,
      foes: pool.slice(0, 5).concat("aesther"),
      foeIndex: 0,
      wins: 0,
      hp: caller.hp,
      hpBonus: 0,
      purseBonus: 0,
      boons: [],
      pendingGate: false,
      offer: null,
    };
  } else {
    state.run = {
      mode: "story",
      characterId: caller.id,
      chapter: 0,
      hp: caller.hp,
      hpBonus: 0,
      purseBonus: 0,
      boons: [],
      pendingGate: false,
      pendingEpilogue: false,
      offer: null,
    };
  }
  state.endingChoice = null;
  state.confirm = null;
  save();
  state.screen = "story";
  render();
}

function startFight() {
  const run = state.run;
  const player = dressPlayer(getCharacter(run.characterId));
  const maxHp = playerMax(run);
  const purse = playerPurse(run);
  let foeDef;
  let scene = "yard";
  let title = "Duel";
  let kicker = "";
  let coach = false;
  if (run.mode === "story") {
    const chapter = getChapter(run.chapter);
    foeDef = materializeFoe(chapter, run.characterId);
    scene = chapter.scene;
    title = chapter.title;
    kicker = chapter.kicker;
    coach = !!chapter.coach;
  } else {
    const foeId = run.foes[run.foeIndex];
    foeDef = structuredClone(getCharacter(foeId));
    if (foeDef.id === run.characterId) foeDef = asEcho(getCharacter(foeId));
    const scale = foeId === "aesther" ? 1.08 : 1 + run.foeIndex * 0.08;
    foeDef.hp = Math.round(foeDef.hp * scale);
    scene = SCENE_FOR[foeId] || "yard";
    title = foeDef.name;
    kicker = foeId === "aesther" ? "Mintkeep" : `Bout ${run.foeIndex + 1}`;
  }
  state.battle = startBattle({
    playerDef: player,
    playerMaxHp: maxHp,
    playerHp: Math.min(maxHp, run.hp ?? maxHp),
    playerPurse: purse,
    enemyDef: foeDef,
    boons: run.boons || [],
    scene,
    title,
    kicker,
    coach,
  });
  state.fightMode = run.mode;
  openBattle();
}

function openLayer(layer) {
  state.pendingLayer = layer;
  state.confirm = null;
  beginRun();
}

function beginRun() {
  const caller = getCharacter(state.trainee);
  const layer = state.pendingLayer || 1;
  const max = trainedHp(caller, state.training);
  state.run = {
    mode: "road",
    layer,
    characterId: caller.id,
    hp: max,
    maxHp: max,
    might: 0,
    boons: {},
    fight: 0,
    foes: dealRoad(layer),
    at: "gate",
    kept: 0,
  };
  state.battle = null;
  state.result = null;
  save();
  state.screen = "gate";
  render();
}

function startRoadFight() {
  const run = state.run;
  if (!run) return;
  const def = getCharacter(run.characterId);
  const max = trainedHp(def, state.training) + (run.hpBonus || 0);
  run.maxHp = max;
  run.hp = Math.min(max, run.hp ?? max);
  const player = dressPlayer(def);
  player.purse = trainedFlips(def, state.training) + (run.flipBonus || 0);
  player.mods = addMods(player.mods, runMods(run));
  const foe = scaleFoe(getFoe(run.foes[run.fight]), run.layer || 1);
  const layer = layerById(run.layer || 1);
  run.at = "gate";
  state.battle = startBattle({
    playerDef: player,
    playerMaxHp: run.maxHp,
    playerHp: run.hp,
    enemyDef: foe,
    might: run.might || 0,
    boons: runRules(run),
    title: foe.name,
    kicker: foe.boss ? `${layer.name} · Boss` : `${layer.name} · Fight ${run.fight + 1} of 5`,
  });
  state.fightMode = "road";
  save();
  openBattle();
}

function startSkirmish() {
  const player = trainCharacter(getCharacter(state.skirmish.player), state.levels);
  const enemy = getCharacter(state.skirmish.enemy);
  const enemyDef = player.id === enemy.id ? asEcho(enemy) : structuredClone(enemy);
  state.battle = startBattle({
    playerDef: player,
    enemyDef,
    boons: [],
    scene: SCENE_FOR[enemy.id] || "yard",
    title: enemyDef.name,
    kicker: "Skirmish",
    coach: false,
  });
  state.fightMode = "skirmish";
  openBattle();
}

function openBattle() {
  state.screen = "battle";
  state.lock = false;
  state.sheet = null;
  state.selected = null;
  state.confirmEnd = false;
  state.spin = null;
  state.lastFace = "H";
  state.coachSeen = {};
  state.floats = [];
  render();
}

function goResultNext() {
  const result = state.result;
  if (!result) return;
  if (!result.won) {
    if (result.mode === "skirmish") {
      startSkirmish();
      return;
    }
    state.screen = "story";
    render();
    return;
  }
  if (result.mode === "skirmish") {
    startSkirmish();
    return;
  }
  if (result.final && result.mode === "story") {
    state.endingChoice = null;
    state.screen = "epilogue";
    render();
    return;
  }
  if (result.final && result.mode === "gauntlet") {
    state.run = null;
    save();
    state.screen = "title";
    render();
    return;
  }
  if (state.run?.pendingGate) {
    state.screen = "blessing";
    render();
    return;
  }
  state.screen = "story";
  render();
}

function takeBlessing(id) {
  const run = state.run;
  run.boons = run.boons || [];
  if (!run.boons.includes(id)) run.boons.push(id);
  run.pendingGate = false;
  run.offer = null;
  if (id === "vitality") {
    run.hpBonus = (run.hpBonus || 0) + 14;
    const max = playerMax(run);
    run.hp = Math.min(max, (run.hp ?? max) + 14);
  }
  if (id === "heavyPurse") run.purseBonus = Math.min(2, (run.purseBonus || 0) + 1);
  save();
  state.screen = "story";
  render();
}

function continueRoad() {
  const run = state.run;
  if (!run || run.mode !== "road") {
    state.screen = "title";
    render();
    return;
  }
  if (run.at === "camp" && !Array.isArray(run.offers)) {
    stockCamp(run);
    save();
  }
  state.screen = run.at === "camp" ? "camp" : "gate";
  render();
}

function onClick(event) {
  const button = event.target.closest("[data-act]");
  if (!button || button.disabled) return;
  const act = button.dataset.act;
  if (!["flip", "cast", "reroll", "toy-flip"].includes(act)) sfx.click();
  if (act === "title") {
    state.confirm = null;
    state.sheet = null;
    state.screen = "title";
    render();
    return;
  }
  if (act === "mute") {
    state.mute = !state.mute;
    setMuted(state.mute);
    save();
    render();
    return;
  }
  if (act === "continue" || act === "continue-run") return continueRoad();
  if (act === "new-story") {
    state.screen = "select";
    render();
    return;
  }
  if (act === "gauntlet") {
    state.screen = "gselect";
    render();
    return;
  }
  if (act === "account") {
    state.accountError = "";
    state.accountStep = "choose";
    state.screen = "account";
    render();
    return;
  }
  if (act === "account-email" || act === "account-create") {
    readAccountForm();
    state.accountError = "";
    state.accountStep = act === "account-create" ? "create" : "email";
    state.screen = "account";
    render();
    return;
  }
  if (act === "account-google") {
    state.accountBusy = true;
    state.accountError = "";
    render();
    signInGoogle().catch((error) => {
      state.accountError = /provider/i.test(error?.message || "") ? "Google sign-in is not ready yet." : accountMessage(error);
      state.accountBusy = false;
      render();
    });
    return;
  }
  if (act === "account-guest") {
    state.accountBusy = true;
    state.accountError = "";
    render();
    signInGuest()
      .then(async () => {
        state.accountGuest = true;
        state.accountEmail = null;
        await reconcile();
      })
      .catch(() => {
        state.accountError = "Guest play could not reach the account. You can still play on this phone.";
      })
      .finally(() => {
        state.accountBusy = false;
        state.screen = "roster";
        render();
      });
    return;
  }
  if (act === "account-up" || act === "account-in") {
    enterAccount(act === "account-up" ? "up" : "in");
    return;
  }
  if (act === "account-out") {
    clearTimeout(pushTimer);
    state.accountBusy = true;
    render();
    signOutAccount()
      .then(() => {
        state.accountEmail = null;
        state.accountGuest = false;
        state.accountBusy = false;
        clearPhone();
        state.screen = "account";
        render();
      })
      .catch(() => {
        state.accountError = "The account could not be reached.";
        state.accountBusy = false;
        render();
      });
    return;
  }
  if (act === "roster") {
    readDraftName();
    save();
    state.heroId = null;
    state.confirm = null;
    state.nameNeed = false;
    state.screen = state.slots.some(Boolean) ? "roster" : "create";
    save();
    render();
    return;
  }
  if (act === "slot-enter") {
    const hero = state.slots[Number(button.dataset.slot)];
    if (!hero) return;
    applyHero(hero);
    state.screen = "title";
    save();
    render();
    return;
  }
  if (act === "slot-new") {
    const index = Number(button.dataset.slot);
    if (state.slots[index]) return;
    state.namingSlot = index;
    state.pick = 0;
    state.draftName = "";
    state.nameNeed = false;
    state.screen = "create";
    render();
    return;
  }
  if (act === "slot-retire") {
    const index = Number(button.dataset.slot);
    if (!state.slots[index]) return;
    state.confirm = { kind: "retire", slot: index };
    render();
    return;
  }
  if (act === "really-retire") {
    const index = state.confirm?.slot;
    const hero = state.slots[index];
    if (!hero) return;
    if (state.heroId === hero.id) {
      state.heroId = null;
      state.trainee = null;
      state.coins = 0;
      state.levels = {};
      state.training = {};
      state.run = null;
      state.reach = 1;
      state.cleared = 0;
    }
    state.slots[index] = null;
    state.confirm = null;
    if (!state.slots.some(Boolean)) {
      state.namingSlot = 0;
      state.pick = 0;
      state.draftName = "";
      state.screen = "create";
    } else {
      state.screen = "roster";
    }
    save();
    render();
    return;
  }
  if (act === "hero-forge") {
    readDraftName();
    const name = state.draftName.trim().replace(/\s+/g, " ").slice(0, 16);
    const slot = state.namingSlot;
    if (!name) {
      state.nameNeed = true;
      render();
      return;
    }
    if (state.slots[slot]) return;
    commitHero();
    const classId = CHARACTERS[state.pick || 0].id;
    const hero = {
      id: `h-${Date.now().toString(36)}-${slot}`,
      name,
      classId,
      coins: 0,
      levels: {},
      training: {},
      reach: 1,
      cleared: 0,
      run: null,
    };
    state.slots[slot] = hero;
    state.nameNeed = false;
    state.draftName = "";
    applyHero(hero);
    state.screen = "title";
    save();
    render();
    return;
  }
  if (act === "dungeon") {
    state.confirm = null;
    state.screen = "dungeon";
    render();
    return;
  }
  if (act === "enter-layer") {
    const layer = Number(button.dataset.layer);
    if (layer > (state.reach || 1)) return;
    if (state.run?.mode === "road" && (state.run.layer || 1) === layer) return continueRoad();
    if (state.run?.mode === "road") {
      state.confirm = { kind: "layer", layer };
      render();
      return;
    }
    return openLayer(layer);
  }
  if (act === "really-enter") {
    const layer = state.confirm?.layer || state.pendingLayer || 1;
    return openLayer(layer);
  }
  if (act === "train-open") {
    const id = button.dataset.id;
    state.trainOpen = state.trainOpen === id ? null : id;
    render();
    return;
  }
  if (act === "train-hp" || act === "train-flips") {
    const id = state.trainee;
    const key = act === "train-hp" ? "hp" : "flips";
    const rank = bodyRank(state.training, id, key);
    const cost = bodyCost(rank);
    if (!id || state.coins < cost) return;
    state.coins -= cost;
    state.training[id] = { ...(state.training[id] || {}), [key]: rank + 1 };
    save();
    render();
    return;
  }
  if (act === "pick-prev") return stepPick(-1);
  if (act === "pick-next") return stepPick(1);
  if (act === "pick-begin") return beginRun();
  if (act === "road-fight") return startRoadFight();
  if (act === "camp-next") {
    if (!state.run) return;
    state.run.at = "gate";
    state.run.kept = 0;
    state.run.offers = null;
    state.run.picked = null;
    save();
    state.screen = "gate";
    render();
    return;
  }
  if (act === "camp-buy") {
    const run = state.run;
    const boon = getBoon(button.dataset.id);
    if (!run || !boon || run.picked || !run.offers?.includes(boon.id)) return;
    const cost = boonCost(boon);
    if (state.coins < cost) return;
    state.coins -= cost;
    takeBoon(run, boon.id);
    run.picked = boon.id;
    save();
    render();
    return;
  }
  if (act === "skirmish") {
    state.skirmish = { player: null, enemy: null, step: "you" };
    state.screen = "skirmish";
    render();
    return;
  }
  if (act === "rules") {
    state.screen = "rules";
    render();
    return;
  }
  if (act === "store") {
    state.storePick = false;
    state.screen = "store";
    render();
    return;
  }
  if (act === "skill-shop" || act === "item-shop" || act === "kit") {
    state.kitPick = null;
    state.screen = act;
    render();
    return;
  }
  if (act === "buy-skill" || act === "buy-item") {
    const hero = activeHero();
    const next = act === "buy-skill" ? buySkill(hero, button.dataset.id, state.coins) : buyItem(hero, button.dataset.id, state.coins);
    if (!next) return;
    hero.skills = next.skills;
    hero.deck = next.deck;
    hero.items = next.items;
    hero.gear = next.gear;
    state.coins = next.coins;
    save();
    render();
    return;
  }
  if (act === "kit-tap") {
    const hero = activeHero();
    if (!hero) return;
    const kind = button.dataset.kind;
    const pick = state.kitPick;
    const slot = button.dataset.slot == null || button.dataset.slot === "" ? null : Number(button.dataset.slot);
    const id = button.dataset.id;
    let next = null;
    if (kind === "deck") {
      if (pick?.kind === "spare") next = placeSkill(hero, slot, pick.id);
      else if (pick?.kind === "deck" && pick.slot !== slot) next = placeSkill(hero, pick.slot, hero.deck[slot]);
      state.kitPick = next || (pick?.kind === "deck" && pick.slot === slot) ? null : { kind: "deck", slot };
    } else if (kind === "spare") {
      if (pick?.kind === "deck") next = placeSkill(hero, pick.slot, id);
      state.kitPick = next || (pick?.kind === "spare" && pick.id === id) ? null : { kind: "spare", id };
    } else if (kind === "gear") {
      if (pick?.kind === "bag") next = placeItem(hero, slot, pick.id);
      else if (pick?.kind === "gear" && pick.slot === slot) next = placeItem(hero, slot, null);
      else if (pick?.kind === "gear" && hero.gear[pick.slot]) next = placeItem(hero, slot, hero.gear[pick.slot]);
      state.kitPick = next || (pick?.kind === "gear" && pick.slot === slot) ? null : { kind: "gear", slot };
    } else if (kind === "bag") {
      if (pick?.kind === "gear") next = placeItem(hero, pick.slot, id);
      state.kitPick = next || (pick?.kind === "bag" && pick.id === id) ? null : { kind: "bag", id };
    }
    if (next) {
      hero.skills = next.skills;
      hero.deck = next.deck;
      hero.items = next.items;
      hero.gear = next.gear;
      save();
    }
    render();
    return;
  }
  if (act === "store-switch") {
    state.storePick = true;
    render();
    return;
  }
  if (act === "store-back") {
    state.storePick = false;
    render();
    return;
  }
  if (act === "train-pick") {
    state.trainee = button.dataset.id;
    state.trainOpen = null;
    state.storePick = false;
    state.screen = "store";
    save();
    render();
    return;
  }
  if (act === "raise" || act === "camp-raise") {
    const id = act === "camp-raise" ? state.run?.characterId : state.trainee;
    const skillId = button.dataset.skill;
    const level = skillLevel(state.levels, id, skillId);
    const cost = upgradeCost(level);
    if (!id || level >= MAX_SKILL_LEVEL || state.coins < cost) return;
    state.coins -= cost;
    state.levels[id] = { ...(state.levels[id] || {}), [skillId]: level + 1 };
    save();
    render();
    return;
  }
  if (act === "codex-open" || act === "pick") {
    if (act === "pick") state.selectId = button.dataset.id;
    else state.codexId = button.dataset.id;
    render();
    return;
  }
  if (act === "confirm-story" || act === "confirm-gauntlet") {
    const mode = act === "confirm-gauntlet" ? "gauntlet" : "story";
    if (state.run && !state.confirm) {
      state.confirm = {
        text: "A run is already written into the Mint. Starting another abandons that body, those blessings, and that door.",
        act: mode === "gauntlet" ? "really-gauntlet" : "really-story",
      };
      render();
      return;
    }
    startStory(mode);
    return;
  }
  if (act === "really-story") return startStory("story");
  if (act === "really-gauntlet") return startStory("gauntlet");
  if (act === "close") {
    state.sheet = null;
    state.confirm = null;
    render();
    return;
  }
  if (act === "skirmish-back") {
    if (state.skirmish.step === "preview") state.skirmish.step = "foe";
    else if (state.skirmish.step === "foe") state.skirmish.step = "you";
    else state.screen = "title";
    render();
    return;
  }
  if (act === "skirmish-pick") {
    if (state.skirmish.step === "foe") {
      state.skirmish.enemy = button.dataset.id;
      state.skirmish.step = "preview";
    } else {
      state.skirmish.player = button.dataset.id;
      state.skirmish.step = "foe";
    }
    render();
    return;
  }
  if (act === "skirmish-set") {
    state.skirmish[button.dataset.side] = button.dataset.id;
    render();
    return;
  }
  if (act === "duel" || act === "rematch") return startSkirmish();
  if (act === "fight") return startFight();
  if (act === "boon") return takeBlessing(button.dataset.id);
  if (act === "result-next") return goResultNext();
  if (act === "ending") {
    const choice = button.dataset.choice;
    const characterId = state.run?.characterId || state.epitaph?.characterId;
    state.endingChoice = choice;
    state.epitaph = { characterId, choice };
    state.run = null;
    save();
    render();
    return;
  }
  if (act === "toy-flip") {
    state.toy.ribbon.push(Math.random() < 0.5 ? "H" : "T");
    sfx.coin(state.toy.ribbon.at(-1));
    render();
    return;
  }
  if (act === "toy-reset") {
    state.toy = { ribbon: [], spent: [] };
    render();
    return;
  }
  if (act === "toy-skill") {
    state.toy.armed = button.dataset.skill;
    render();
    return;
  }
  if (act === "toy-cast") {
    const unit = toyUnit();
    const ready = unit.skills.filter(
      (skill) => !state.toy.spent.includes(skill.id) && endsWithPattern(state.toy.ribbon, skill.pattern)
    );
    const skill =
      ready.find((item) => item.id === state.toy.armed) ||
      ready.slice().sort((a, b) => b.pattern.length - a.pattern.length)[0];
    if (!skill) return;
    state.toy.ribbon.splice(state.toy.ribbon.length - skill.pattern.length, skill.pattern.length);
    state.toy.spent.push(skill.id);
    state.toy.armed = null;
    render();
    return;
  }
  if (act === "menu") {
    if (state.lock || state.battle?.phase !== "player") return;
    state.sheet = { type: "menu" };
    render();
    return;
  }
  if (act === "concede") {
    if (!state.battle) return;
    state.battle.forfeit = true;
    state.battle.phase = "defeat";
    state.sheet = null;
    finish();
    return;
  }
  if (act === "log") {
    state.sheet = { type: "log" };
    render();
    return;
  }
  if (act === "foe-calls") {
    state.sheet = { type: "foe" };
    render();
    return;
  }
  if (act === "hint") {
    state.sheet = { type: "hint", title: button.dataset.title, hint: button.dataset.hint };
    render();
    return;
  }
  if (act === "coach") {
    state.coachSeen[button.dataset.id] = true;
    render();
    return;
  }
  if (act === "moves") {
    state.movesOpen = !state.movesOpen;
    render();
    return;
  }
  if (act === "skill-info") {
    if (!state.battle) return;
    state.confirmEnd = false;
    state.sheet = { type: "skill", id: button.dataset.skill };
    render();
    return;
  }
  if (act === "skill") {
    if (!canAct()) return;
    const id = button.dataset.skill;
    const ready = availableSkills(state.battle).some((skill) => skill.id === id);
    state.confirmEnd = false;
    if (!ready) {
      state.sheet = { type: "skill", id };
      render();
      return;
    }
    state.selected = id;
    doCast();
    return;
  }
  if (act === "fate") {
    if (!canAct() || state.battle.fateEyeUsed) return;
    state.battle.fateEyeArmed = state.battle.fateEyeArmed === button.dataset.face ? null : button.dataset.face;
    render();
    return;
  }
  if (act === "flip") return void doFlip();
  if (act === "cast") return void doCast();
  if (act === "end") return void doEnd();
  if (act === "reroll") return void doReroll();
}

function onKey(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (state.screen !== "battle" || state.sheet) return;
  const key = event.key.toLowerCase();
  if (key === "f" || key === " ") {
    event.preventDefault();
    doFlip();
  } else if (key === "c") doCast();
  else if (key === "e") doEnd();
  else if (key === "r") doReroll();
}
