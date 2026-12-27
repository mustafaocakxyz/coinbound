/** Coinbound rules. A call is live only when the ribbon ends in its pattern. */

const ARMOR_CAP = 40;
const BLEED_CAP = 14;
const POISON_CAP = 12;
const BURN_CAP = 18;
const WEAK_MULT = 0.5;
const EXPOSE_MULT = 1.5;
const FOCUS_MULT = 2;

function log(battle, line) {
  battle.log.push(line);
  if (battle.log.length > 80) battle.log.shift();
}

function active(battle) {
  return battle.phase === "enemy" ? battle.enemy : battle.player;
}

function inactive(battle) {
  return battle.phase === "enemy" ? battle.player : battle.enemy;
}

function over(battle) {
  return battle.phase === "victory" || battle.phase === "defeat";
}

function resting(skill, round) {
  return (skill.restUntil || 0) > round;
}

export function endsWithPattern(ribbon, pattern) {
  if (!pattern || !ribbon || ribbon.length < pattern.length) return false;
  for (let i = 0; i < pattern.length; i += 1) {
    if (ribbon[ribbon.length - pattern.length + i] !== pattern[i]) return false;
  }
  return true;
}

export function mirrorPattern(pattern) {
  return (pattern || "").replace(/H/g, "x").replace(/T/g, "H").replace(/x/g, "T");
}

/** Does the ribbon fire this pattern for this unit? Cracked Mirror also accepts the mirrored pattern. */
export function fits(unit, ribbon, pattern) {
  if (endsWithPattern(ribbon, pattern)) return true;
  return !!unit?.mods?.mirrorMatch && endsWithPattern(ribbon, mirrorPattern(pattern));
}

/** Combo: every cast after the first in one turn hits harder. */
export const COMBO_STEP = 0.25;

export function patternOdds(pattern) {
  return `1 in ${2 ** pattern.length}`;
}

export function skillRestLabel(skill, round) {
  if (!resting(skill, round)) return "";
  const left = skill.restUntil - round;
  return left === 1 ? "rests 1" : `rests ${left}`;
}

function pairText(label, tuple) {
  if (!tuple) return "";
  return `${label} ${tuple[0]} for ${tuple[1]}`;
}

export function describeSkill(skill) {
  const bits = [];
  if (skill.damageFromArmor) {
    bits.push(`strike for ${Math.round(skill.damageFromArmor.ratio * 100)}% of your armor (at least ${skill.damageFromArmor.min})`);
  } else if (skill.damage) bits.push(`${skill.damage} damage`);
  if (skill.lifesteal) bits.push("heals for the damage dealt");
  if (skill.heal) bits.push(`heal ${skill.heal}`);
  if (skill.armor) bits.push(`armor ${skill.armor}`);
  for (const [kind, each] of Object.entries(skill.consume || {})) bits.push(`spends all ${kind} for +${each} each`);
  const per = skill.damagePer || {};
  if (per.burn) bits.push(`+${per.burn} for each burn on the foe`);
  if (per.bleed) bits.push(`+${per.bleed} for each bleed on the foe`);
  if (per.poison) bits.push(`+${per.poison} for each poison on the foe`);
  if (per.armor) bits.push(`+${per.armor} for each armor you hold`);
  if (per.thorns) bits.push(`+${per.thorns} for each thorns you hold`);
  if (skill.bonusIfBleeding) bits.push(`+${skill.bonusIfBleeding} if bleeding`);
  if (skill.bonusIfExposed) bits.push(`+${skill.bonusIfExposed} if exposed`);
  if (skill.bonusIfRegen) bits.push(`+${skill.bonusIfRegen} while you have regen`);
  if (skill.bonusHealIfBleeding) bits.push(`heal +${skill.bonusHealIfBleeding} if bleeding`);
  if (skill.bonusIfRerolled) bits.push(`+${skill.bonusIfRerolled} if you rerolled this turn`);
  if (skill.bonusIfBurn) bits.push(`+${skill.bonusIfBurn.damage} and heal ${skill.bonusIfBurn.heal} if burn is ${skill.bonusIfBurn.at}+`);
  if (skill.stripArmor) bits.push("strip armor, then strike");
  if (skill.selfCleanse) bits.push(`cleanse ${skill.selfCleanse}`);
  const foe = skill.foe || {};
  if (foe.bleed) bits.push(pairText("bleed", foe.bleed));
  if (foe.burn) bits.push(`burn ${foe.burn}`);
  if (foe.poison) bits.push(`poison ${foe.poison}`);
  if (foe.weak) bits.push(`weak ${foe.weak}`);
  if (foe.expose) bits.push(`expose ${foe.expose}`);
  const self = skill.self || {};
  if (self.regen) bits.push(pairText("regen", self.regen));
  if (self.thorns) bits.push(pairText("thorns", self.thorns));
  if (self.focus) bits.push("focus");
  return bits.join(", ") || "a called edge";
}

function copySkill(skill) {
  return {
    ...skill,
    foe: skill.foe ? { ...skill.foe } : undefined,
    self: skill.self ? { ...skill.self } : undefined,
    damageFromArmor: skill.damageFromArmor ? { ...skill.damageFromArmor } : undefined,
    bonusIfBurn: skill.bonusIfBurn ? { ...skill.bonusIfBurn } : undefined,
    damagePer: skill.damagePer ? { ...skill.damagePer } : undefined,
    consume: skill.consume ? { ...skill.consume } : undefined,
    restUntil: 0,
  };
}

export function createUnit(def, side = "player") {
  const maxHp = def.hp;
  return {
    side,
    id: def.id,
    name: def.name,
    title: def.title || "",
    hp: maxHp,
    maxHp,
    armor: 0,
    purseMax: def.purse ?? 5,
    personality: def.personality || "safe",
    passive: def.passive?.id || "none",
    passiveName: def.passive?.name || "",
    passiveText: def.passive?.text || "",
    echo: !!def.echo,
    color: def.color || (side === "enemy" ? "#ff6d5c" : "#3dce8e"),
    skills: (def.skills || []).map(copySkill),
    gear: Array.isArray(def.gear) ? def.gear.slice(0, 3) : [null, null, null],
    deckLocked: !!def.deckLocked,
    mods: def.mods ? { ...def.mods } : {},
    bleed: null,
    burn: 0,
    poison: 0,
    regen: null,
    thorns: null,
    weak: 0,
    expose: 0,
    focus: 0,
    rises: def.rises || 0,
    perk: def.perk || null,
    might: 0,
    bonusToss: 0,
  };
}

export function statusView(unit) {
  const pills = [];
  if (unit.armor > 0) {
    pills.push({ id: "armor", label: `Armor ${unit.armor}`, hint: "Absorbs strikes until your next turn begins, then falls." });
  }
  if (unit.bleed) {
    pills.push({
      id: "bleed",
      label: `Bleed ${unit.bleed.amount}`,
      hint: `Takes ${unit.bleed.amount} at the start of the turn, ${unit.bleed.turns} left. Ignores armor.`,
    });
  }
  if (unit.burn > 0) {
    pills.push({
      id: "burn",
      label: `Burn ${unit.burn}`,
      hint: "Deals this much at the start of the turn, then cools by 1. Ignores armor.",
    });
  }
  if (unit.poison > 0) {
    pills.push({
      id: "poison",
      label: `Poison ${unit.poison}`,
      hint: "Deals this much at the start of the turn, then grows by 1. Ignores armor.",
    });
  }
  if (unit.regen) {
    pills.push({
      id: "regen",
      label: `Regen ${unit.regen.amount}`,
      hint: `Heals ${unit.regen.amount} at the start of the turn, ${unit.regen.turns} left.`,
    });
  }
  if (unit.thorns) {
    pills.push({
      id: "thorns",
      label: `Thorns ${unit.thorns.amount}`,
      hint: `Strikes against this caller return ${unit.thorns.amount}. ${unit.thorns.turns} left.`,
    });
  }
  if (unit.weak > 0) pills.push({ id: "weak", label: `Weak ${unit.weak}`, hint: "Outgoing strikes deal half while this lasts." });
  if (unit.expose > 0) pills.push({ id: "expose", label: `Expose ${unit.expose}`, hint: "Incoming strikes deal half again as much while this lasts." });
  if (unit.focus > 0) pills.push({ id: "focus", label: "Focus", hint: "The next attack deals double." });
  if (unit.rises > 0) pills.push({ id: "rise", label: unit.perk === "splitting" ? "Splits" : "Rises", hint: `Returns once with ${unit.rises} health and sheds every effect.` });
  if (unit.perk === "armored") pills.push({ id: "armored", label: "Armored", hint: "Gains 7 armor at the start of each of its turns." });
  if (unit.perk === "frenzied") pills.push({ id: "frenzied", label: unit.might ? `Frenzy +${unit.might}` : "Frenzied", hint: "Its hits grow 2 stronger every turn." });
  if (unit.perk === "thieving") pills.push({ id: "thieving", label: "Thief", hint: "Steals one of your coins every turn." });
  return pills;
}

function blankTurnFlags(battle) {
  battle.ribbon = [];
  battle.castsThisTurn = 0;
  battle.damagingCasts = 0;
  battle.rerollUsed = false;
  battle.rerolledThisTurn = false;
  battle.secondCutUsed = false;
  battle.shade = false;
  battle.lastLean = false;
  battle.flipsThisTurn = 0;
  battle.fateEyeArmed = null;
}

function purseFor(battle, unit) {
  let purse = unit.purseMax;
  if (unit.side === "player") purse = battle.playerPurse;
  purse += unit.bonusToss || 0;
  unit.bonusToss = 0;
  return purse;
}

function mend(battle, unit, raw, events, cause = null) {
  const amount = Math.max(0, Math.round(raw || 0));
  if (amount <= 0 || unit.hp <= 0) return 0;
  const gained = Math.min(amount, unit.maxHp - unit.hp);
  if (gained > 0) {
    unit.hp += gained;
    if (unit.side === "player") battle.stats.healing += gained;
    if (events) events.push({ type: "heal", target: unit.side, amount: gained, cause });
  }
  if (unit.mods.overhealArmor && amount > gained) bolster(unit, amount - gained, events);
  if (unit.mods.healHarm) {
    const foe = unit.side === "player" ? battle.enemy : battle.player;
    const dealt = hurt(battle, foe, Math.floor(amount * unit.mods.healHarm), events, { pierce: true });
    if (unit.side === "player") battle.stats.damage += dealt;
  }
  return gained;
}

function bolster(unit, raw, events) {
  const amount = Math.max(0, Math.round(raw || 0));
  if (amount <= 0 || unit.hp <= 0) return 0;
  const before = unit.armor;
  unit.armor = Math.min(ARMOR_CAP, unit.armor + amount);
  const gained = unit.armor - before;
  if (gained > 0 && events) events.push({ type: "armor", target: unit.side, amount: gained });
  return gained;
}

function hurt(battle, unit, raw, events, { pierce = false, credit = null, cause = null } = {}) {
  let amount = Math.max(0, Math.round(raw || 0));
  if (amount <= 0 || unit.hp <= 0) return 0;
  let blocked = 0;
  if (!pierce && unit.armor > 0) {
    blocked = Math.min(unit.armor, amount);
    unit.armor -= blocked;
    amount -= blocked;
  }
  if (amount > 0) unit.hp -= amount;
  if (credit === "player" && amount > 0) {
    battle.stats.damage += amount;
    if (battle.boons.includes("bloodFavor")) {
      const back = Math.round(amount * 0.25);
      if (back > 0) mend(battle, battle.player, back, events);
    }
  }
  if ((amount > 0 || blocked > 0) && events) {
    events.push({ type: "damage", target: unit.side, amount, blocked, big: amount >= 15, cause });
  }
  if (unit.hp <= 0) {
    if (unit.rises > 0) {
      unit.hp = Math.min(unit.maxHp, unit.rises);
      unit.rises = 0;
      unit.bleed = null;
      unit.burn = 0;
      unit.burnHeld = false;
      unit.poison = 0;
      unit.weak = 0;
      unit.expose = 0;
      if (events) events.push({ type: "rise", target: unit.side });
      log(battle, `${unit.name} rises again.`);
    } else if (unit.side === "player" && battle.boons.includes("secondWind") && !battle.secondWindUsed) {
      unit.hp = 1;
      battle.secondWindUsed = true;
      if (events) events.push({ type: "secondWind" });
      log(battle, `${unit.name} is still standing.`);
    } else {
      unit.hp = 0;
      battle.phase = unit.side === "player" ? "defeat" : "victory";
    }
  }
  return amount;
}

function addPair(current, tuple, cap) {
  const [amount, turns] = tuple;
  if (!current) return { amount: Math.min(cap, amount), turns };
  return {
    amount: Math.min(cap, current.amount + amount),
    turns: Math.max(current.turns, turns),
  };
}

function tickPair(battle, unit, key, events) {
  const dot = unit[key];
  if (!dot || unit.hp <= 0) return;
  hurt(battle, unit, dot.amount, events, { pierce: true, cause: key });
  dot.turns -= 1;
  if (dot.turns <= 0) unit[key] = null;
}

function openTurn(battle, events, first) {
  const me = active(battle);
  const other = inactive(battle);
  blankTurnFlags(battle);
  me.armor = me.mods.armorKeep ? Math.floor(me.armor * me.mods.armorKeep) : 0;
  battle.fray = battle.round >= 12 ? battle.round - 11 : 0;
  if (!first && battle.phase === "player" && battle.fray > 0) {
    log(battle, `The fray takes ${battle.fray} from both callers.`);
    hurt(battle, battle.player, battle.fray, events, { pierce: true, cause: "fray" });
    if (battle.enemy.hp > 0) hurt(battle, battle.enemy, battle.fray, events, { pierce: true, cause: "fray" });
  }
  if (!first && me.hp > 0) {
    tickPair(battle, me, "bleed", events);
    if (me.burn > 0 && me.hp > 0) {
      hurt(battle, me, me.burn, events, { pierce: true, cause: "burn" });
      me.burnHeld = other.mods.burnSlow ? !me.burnHeld : false;
      if (!me.burnHeld) me.burn = Math.max(0, me.burn - 1);
    }
    if (me.poison > 0 && me.hp > 0) {
      const dealt = hurt(battle, me, me.poison, events, { pierce: true, cause: "poison" });
      if (other.mods.poisonArmor) bolster(other, dealt, events);
      me.poison = Math.min(me.side === "player" ? PLAYER_CAPS.poison : POISON_CAP, me.poison + (other.mods.poisonGrow || 1));
    }
    if (me.hp > 0 && me.regen) {
      mend(battle, me, me.regen.amount, events, "regen");
      me.regen.turns -= 1;
      if (me.regen.turns <= 0) me.regen = null;
    }
  }
  if (me.hp > 0 && me.passive === "shieldwall") bolster(me, 6, events);
  if (!first && me.side === "player" && me.hp > 0 && battle.coin === "cursed") {
    hurt(battle, me, 3, events, { pierce: true, cause: "curse" });
  }
  if (me.side === "player" && battle.carried && battle.carried.length) {
    battle.ribbon = battle.carried.slice();
    battle.carried = null;
  }
  if (first && me.side === "player" && battle.boons.includes("ironStart")) bolster(me, 12, events);
  if (first && me.side === "player" && me.mods.startArmor) bolster(me, me.mods.startArmor, events);
  if (first && me.side === "player" && me.mods.startFocus) me.focus = 1;
  if (me.side === "enemy" && me.perk && me.hp > 0) {
    if (me.perk === "armored") bolster(me, 7, events);
    if (me.perk === "frenzied" && !first) me.might += 2;
    if (me.perk === "thieving") battle.player.stolen = Math.max(battle.player.stolen || 0, 1);
  }
  battle.purse = Math.max(0, purseFor(battle, me) - (me.stolen || 0));
  me.stolen = 0;
  battle.reflipsLeft = me.side === "player" ? me.mods.reflip || 0 : 0;
  if (me.side === "player") prepNext(battle);
}

const COIN_LEAN = { sun: ["H", 0.65], moon: ["T", 0.65] };

/** The face that moves the row toward the longest skill ready to fire. */
export function wantedFace(battle) {
  const me = battle.player;
  const ribbon = battle.ribbon;
  const open = me.skills.filter((skill) => !resting(skill, battle.round) && skill.pattern).sort((a, b) => b.pattern.length - a.pattern.length);
  for (const skill of open) {
    const p = skill.pattern;
    for (let k = Math.min(p.length - 1, ribbon.length); k >= 0; k -= 1) {
      if (k === 0 || endsWithPattern(ribbon, p.slice(0, k))) {
        if (p.length - k <= battle.purse) return p[k];
        break;
      }
    }
  }
  return null;
}

function coinFace(battle) {
  const kind = battle.coin || "plain";
  const prev = battle.prevFace;
  const me = battle.player;
  if (battle.phase === "player" && me) {
    if (me.mods.firstFace && battle.flipsThisTurn === 0) return me.mods.firstFace;
    if (me.mods.echoThird && prev && (battle.flipsThisTurn + 1) % 3 === 0) return prev;
  }
  if (kind === "seeker" || kind === "fate") {
    const want = wantedFace(battle);
    const odds = kind === "fate" ? 0.72 : 0.6;
    if (want) return Math.random() < odds ? want : want === "H" ? "T" : "H";
  }
  if (COIN_LEAN[kind]) {
    const [face, odds] = COIN_LEAN[kind];
    return Math.random() < odds ? face : face === "H" ? "T" : "H";
  }
  if (kind === "twin" && prev) return Math.random() < 0.65 ? prev : prev === "H" ? "T" : "H";
  if (kind === "swing" && prev) return Math.random() < 0.65 ? (prev === "H" ? "T" : "H") : prev;
  return Math.random() < 0.5 ? "H" : "T";
}

/** The player's next face is decided ahead, so a peek can show it. */
function prepNext(battle) {
  if (battle.phase !== "player") return;
  const me = battle.player;
  if (me.jinx) {
    battle.nextFace = me.jinx;
    battle.nextJinxed = true;
    me.jinx = null;
    return;
  }
  battle.nextJinxed = false;
  battle.nextFace = coinFace(battle);
}

export function startBattle(opts) {
  const player = createUnit(opts.playerDef, "player");
  const enemy = createUnit(opts.enemyDef, "enemy");
  if (opts.playerMaxHp) {
    player.maxHp = opts.playerMaxHp;
    player.hp = opts.playerMaxHp;
  }
  if (opts.playerHp != null) player.hp = Math.max(0, Math.min(player.maxHp, opts.playerHp));
  const battle = {
    player,
    enemy,
    phase: "player",
    round: 1,
    purse: 0,
    ribbon: [],
    boons: opts.boons ? opts.boons.slice() : [],
    scene: opts.scene || "yard",
    title: opts.title || "Duel",
    kicker: opts.kicker || "",
    coach: !!opts.coach,
    log: [],
    stats: { flips: 0, casts: 0, damage: 0, healing: 0, longest: 0, chains: 0, combo: 0 },
    castsThisTurn: 0,
    damagingCasts: 0,
    rerollUsed: false,
    rerolledThisTurn: false,
    houseBonus: 0,
    lastLean: false,
    fray: 0,
    fateEyeUsed: false,
    fateEyeArmed: null,
    flipsThisTurn: 0,
    secondCutUsed: false,
    shade: false,
    secondWindUsed: false,
    playerPurse: opts.playerPurse || player.purseMax,
    might: opts.might || 0,
    coin: opts.coin || "plain",
    prevFace: null,
    nextFace: null,
    nextJinxed: false,
    reflipsLeft: 0,
    carried: null,
  };
  if (opts.playerMods) player.mods = { ...player.mods, ...opts.playerMods };
  if (enemy.perk === "armored") enemy.armor = 14;
  log(battle, `${battle.title}. ${player.name} faces ${enemy.name}.`);
  openTurn(battle, null, true);
  battle.intent = pickEnemySkill(battle);
  return battle;
}

function readySkills(unit, ribbon, round) {
  return unit.skills.filter((skill) => !resting(skill, round) && fits(unit, ribbon, skill.pattern));
}

export function availableSkills(battle, unit = active(battle)) {
  return readySkills(unit, battle.ribbon, battle.round);
}

function skillScore(skill, unit) {
  let score = skill.pattern.length * 2;
  if (skill.damage) score += skill.damage;
  if (skill.damageFromArmor) score += Math.max(skill.damageFromArmor.min, Math.round(unit.armor * skill.damageFromArmor.ratio));
  if (skill.heal) score += skill.heal * 0.8;
  if (skill.armor) score += skill.armor * 0.55;
  if (skill.foe) score += 4;
  return score;
}

function bestSkill(skills, unit) {
  if (!skills.length) return null;
  return skills.slice().sort((a, b) => b.pattern.length - a.pattern.length || skillScore(b, unit) - skillScore(a, unit))[0];
}

export function forecast(battle) {
  const unit = active(battle);
  const ready = availableSkills(battle, unit);
  const current = bestSkill(ready, unit);
  const project = (face) => {
    const next = battle.ribbon.concat(face);
    const skills = readySkills(unit, next, battle.round);
    const skill = bestSkill(skills, unit);
    const breaks = !!(current && !endsWithPattern(next, current.pattern));
    const upgrades = !!(skill && (!current || skill.pattern.length > current.pattern.length));
    let tone = "";
    if (upgrades) tone = "good";
    else if (breaks) tone = "bad";
    const shown = upgrades || (skill && current && skill.id !== current.id) ? skill : null;
    return { face, skill: shown, tone };
  };
  const H = project("H");
  const T = project("T");
  const danger = !!(current && H.tone === "bad" && T.tone === "bad");
  return { H, T, danger, current, ready };
}

function leanFace(battle, unit) {
  let pick = "H";
  let best = -1;
  for (const face of ["H", "T"]) {
    const next = battle.ribbon.concat(face);
    const skill = bestSkill(readySkills(unit, next, battle.round), unit);
    const score = skill ? skillScore(skill, unit) + skill.pattern.length * 3 : 0;
    if (score > best) {
      best = score;
      pick = face;
    }
  }
  return pick;
}

export function rollFace(battle, side) {
  const unit = battle[side];
  if (side === "player" && battle.fateEyeArmed) {
    const face = battle.fateEyeArmed;
    battle.fateEyeArmed = null;
    battle.fateEyeUsed = true;
    battle.lastLean = false;
    return face;
  }
  const upcoming = battle.flipsThisTurn + 1;
  if (unit && unit.passive === "unfair" && upcoming % 3 === 0) {
    battle.lastLean = true;
    return leanFace(battle, unit);
  }
  battle.lastLean = false;
  if (side === "player") return battle.nextFace || coinFace(battle);
  return Math.random() < 0.5 ? "H" : "T";
}

export function commitFlip(battle, face) {
  if (!face || battle.purse <= 0 || over(battle)) return { ok: false, events: [] };
  battle.ribbon.push(face);
  battle.purse -= 1;
  battle.flipsThisTurn += 1;
  battle.prevFace = face;
  if (active(battle).side === "player") prepNext(battle);
  if (active(battle).side === "player") battle.stats.flips += 1;
  return { ok: true, events: [] };
}

export function wantReroll(battle) {
  const me = active(battle);
  if (me.passive !== "houseEdge" || battle.rerollUsed || battle.ribbon.length === 0 || over(battle)) return false;
  const last = battle.ribbon[battle.ribbon.length - 1];
  const other = last === "H" ? "T" : "H";
  const now = bestSkill(availableSkills(battle, me), me);
  const altRibbon = battle.ribbon.slice(0, -1).concat(other);
  const alt = bestSkill(readySkills(me, altRibbon, battle.round), me);
  const nowScore = now ? skillScore(now, me) : 0;
  const altScore = alt ? skillScore(alt, me) : 0;
  return altScore > nowScore + 4;
}

/** A relic's re-flip: the last coin is thrown again. No cost, no bonus. */
export function reflipLast(battle) {
  if (battle.phase !== "player" || !battle.reflipsLeft || !battle.ribbon.length || over(battle)) return { ok: false };
  const face = coinFace(battle);
  battle.ribbon[battle.ribbon.length - 1] = face;
  battle.prevFace = face;
  battle.reflipsLeft -= 1;
  prepNext(battle);
  return { ok: true, face };
}

export function rerollLast(battle) {
  const me = active(battle);
  if (me.passive !== "houseEdge" || battle.rerollUsed || battle.ribbon.length === 0 || over(battle)) {
    return { ok: false, events: [] };
  }
  const old = battle.ribbon[battle.ribbon.length - 1];
  const face = Math.random() < 0.5 ? "H" : "T";
  battle.ribbon[battle.ribbon.length - 1] = face;
  battle.rerollUsed = true;
  battle.rerolledThisTurn = true;
  if (face === old) {
    battle.houseBonus = 8;
    log(battle, `${me.name} rerolls ${old}. It repeats.`);
  } else {
    battle.purse = Math.max(0, battle.purse - 1);
    log(battle, `${me.name} rerolls ${old} into ${face} and loses a toss.`);
  }
  return { ok: true, face, events: [] };
}

export function hedge(battle) {
  if (battle.purse <= 0 || over(battle)) return { ok: false, events: [] };
  const me = active(battle);
  battle.purse -= 1;
  const amount = 8 + (me.side === "player" && battle.boons.includes("highHedge") ? 6 : 0);
  const events = [];
  bolster(me, amount, events);
  log(battle, `${me.name} hedges for ${amount} armor.`);
  return { ok: true, events };
}

function alternating(pattern) {
  if (!pattern || pattern.length < 3) return false;
  for (let i = 1; i < pattern.length; i += 1) {
    if (pattern[i] === pattern[i - 1]) return false;
  }
  return true;
}

/** mods are the caster's gear: each one adds to what the cast applies. */
const PLAYER_CAPS = { burn: 8, poison: 6, bleed: 8 };

function applyFoeSpec(foe, spec, kiln, mods = {}) {
  if (!spec) return 0;
  let count = 0;
  const soft = foe.side === "player";
  if (spec.bleed) {
    foe.bleed = addPair(foe.bleed, [spec.bleed[0] + (mods.bleedPlus || 0), spec.bleed[1]], soft ? PLAYER_CAPS.bleed : BLEED_CAP);
    count += 1;
  }
  if (spec.burn) {
    foe.burn = Math.min(soft ? PLAYER_CAPS.burn : BURN_CAP * (mods.burnMult || 1), foe.burn + (spec.burn + (mods.burnPlus || 0) + (kiln ? 1 : 0)) * (mods.burnMult || 1));
    count += 1;
  }
  if (spec.poison) {
    foe.poison = Math.min(soft ? PLAYER_CAPS.poison : POISON_CAP, foe.poison + spec.poison + (mods.poisonPlus || 0));
    count += 1;
  }
  if (spec.weak) {
    foe.weak = Math.max(foe.weak, spec.weak + (mods.weakPlus || 0));
    count += 1;
  }
  if (spec.expose) {
    foe.expose = Math.max(foe.expose, spec.expose + (mods.exposePlus || 0));
    foe.exposeFresh = true;
    count += 1;
  }
  if (spec.steal) {
    foe.stolen = (foe.stolen || 0) + spec.steal;
    count += 1;
  }
  if (spec.jinx) {
    foe.jinx = spec.jinx;
    count += 1;
  }
  if (spec.seal) {
    foe.sealNext = (foe.sealNext || 0) + spec.seal;
    count += 1;
  }
  return count;
}

function applySelf(me, self) {
  if (!self) return;
  if (self.regen) me.regen = addPair(me.regen, [self.regen[0] + (me.mods.regenPlus || 0), self.regen[1]], 12);
  if (self.thorns) {
    const next = addPair(me.thorns, [self.thorns[0] + (me.mods.thornsPlus || 0), self.thorns[1]], 12);
    me.thorns = { ...next, fresh: true };
  }
  if (self.focus) me.focus = 1;
}

function cleanse(unit, count) {
  const order = ["bleed", "burn", "poison", "weak", "expose"];
  let left = count;
  for (const key of order) {
    if (left <= 0) break;
    const value = unit[key];
    const present = value && (typeof value === "number" ? value > 0 : true);
    if (!present) continue;
    unit[key] = typeof value === "number" ? 0 : null;
    left -= 1;
  }
}

function endOwnStatuses(unit) {
  if (unit.weak > 0) unit.weak -= 1;
  if (unit.expose > 0) {
    if (unit.exposeFresh) unit.exposeFresh = false;
    else unit.expose -= 1;
  }
  if (unit.thorns) {
    if (unit.thorns.fresh) unit.thorns.fresh = false;
    else {
      unit.thorns.turns -= 1;
      if (unit.thorns.turns <= 0) unit.thorns = null;
    }
  }
}

function thornsAgainst(battle, defender, attacker, events, blocked = 0) {
  if (!defender.thorns || defender.hp <= 0 || attacker.hp <= 0) return;
  const mirrored = Math.floor(blocked * (defender.mods.thornsReflect || 0));
  hurt(battle, attacker, defender.thorns.amount + mirrored, events, {
    pierce: true,
    cause: "thorns",
    credit: defender.side === "player" ? "player" : null,
  });
}

export function cast(battle, skillId) {
  if (over(battle)) return { ok: false, events: [] };
  const me = active(battle);
  const foe = inactive(battle);
  const skill = me.skills.find((item) => item.id === skillId);
  const free = me.side === "enemy";
  if (!skill || resting(skill, battle.round)) return { ok: false, events: [] };
  if (!free && !fits(me, battle.ribbon, skill.pattern)) return { ok: false, events: [] };
  const events = [];
  const hadBleed = !!foe.bleed;
  const even =
    me.passive === "evenHands" &&
    battle.ribbon.length >= 2 &&
    battle.ribbon.filter((face) => face === "H").length === battle.ribbon.filter((face) => face === "T").length;

  const span = skill.pattern ? skill.pattern.length : 0;
  if (free) battle.intent = null;
  if (!free && span) battle.ribbon.splice(battle.ribbon.length - span, span);
  if (!free && me.side === "player" && !battle.nextJinxed && (battle.coin === "seeker" || battle.coin === "fate")) prepNext(battle);
  const rest = skill.rest ?? (span >= 4 ? 2 : 1);
  const memory = me.side === "player" && battle.boons.includes("longMemory") && skill.pattern.length >= 4;
  skill.restUntil = battle.round + Math.max(1, rest - (memory ? 1 : 0));
  battle.castsThisTurn += 1;
  if (me.side === "player") {
    battle.stats.casts += 1;
    battle.stats.longest = Math.max(battle.stats.longest, skill.pattern.length);
  }

  let damage = skill.damage || 0;
  if (skill.damageFromArmor) {
    damage = Math.max(skill.damageFromArmor.min, Math.round(me.armor * skill.damageFromArmor.ratio));
  }
  let heal = skill.heal || 0;
  for (const [stacks, spend] of [[skill.damagePer, false], [skill.consume, true]]) {
    if (!stacks) continue;
    if (stacks.burn) {
      damage += stacks.burn * foe.burn;
      if (spend) {
        foe.burn = 0;
        foe.burnHeld = false;
      }
    }
    if (stacks.bleed) {
      damage += stacks.bleed * (foe.bleed?.amount || 0);
      if (spend) foe.bleed = null;
    }
    if (stacks.poison) {
      damage += stacks.poison * foe.poison;
      if (spend) foe.poison = 0;
    }
    if (stacks.armor) {
      damage += stacks.armor * me.armor;
      if (spend) me.armor = 0;
    }
    if (stacks.thorns) {
      damage += stacks.thorns * (me.thorns?.amount || 0);
      if (spend) me.thorns = null;
    }
  }
  if (foe.expose > 0 && skill.bonusIfExposed) damage += skill.bonusIfExposed;
  if (me.regen && skill.bonusIfRegen) damage += skill.bonusIfRegen;
  if (hadBleed && skill.bonusIfBleeding) damage += skill.bonusIfBleeding;
  if (hadBleed && skill.bonusHealIfBleeding) heal += skill.bonusHealIfBleeding;
  if (battle.rerolledThisTurn && skill.bonusIfRerolled) damage += skill.bonusIfRerolled;
  if (skill.bonusIfBurn && foe.burn >= skill.bonusIfBurn.at) {
    damage += skill.bonusIfBurn.damage || 0;
    heal += skill.bonusIfBurn.heal || 0;
  }
  if (damage > 0 && me.passive === "kiln" && foe.burn >= 8) damage += 5;
  if (damage > 0 && battle.houseBonus) {
    damage += battle.houseBonus;
    battle.houseBonus = 0;
  }
  if (damage > 0 && me.side === "player" && battle.might) damage += battle.might;
  if (damage > 0 && me.mods.hitPlus) damage += me.mods.hitPlus;
  if (heal > 0 && me.mods.healPlus) heal += me.mods.healPlus;
  if (damage > 0) {
    battle.damagingCasts += 1;
    if (me.side === "player" && battle.boons.includes("keenEdge") && span >= 3) damage += 4;
  }
  if (damage > 0 && me.focus) {
    damage *= me.mods.focusMult || FOCUS_MULT;
    me.focus = 0;
  }
  if (damage > 0 && me.side === "player") {
    if (battle.savedHit) {
      damage += battle.savedHit;
      battle.savedHit = 0;
    }
    if (span >= 5 && me.mods.fiveMult) damage *= me.mods.fiveMult;
    const combo = battle.castsThisTurn - 1;
    if (combo > 0) {
      damage = Math.round(damage * (1 + (me.mods.comboStep || COMBO_STEP) * combo));
      battle.stats.combo = Math.max(battle.stats.combo || 0, combo + 1);
      events.push({ type: "combo", target: "enemy", n: combo + 1 });
    }
    if (span >= 4) events.push({ type: "big", target: "enemy", span, finisher: combo > 0 });
    else if (combo >= 2) events.push({ type: "big", target: "enemy", span, finisher: true });
  }
  if (damage > 0 && me.side === "enemy" && me.might) damage += me.might;
  if (damage > 0 && me.weak > 0) damage = Math.max(1, Math.round(damage * WEAK_MULT));
  if (damage > 0 && foe.expose > 0) damage = Math.round(damage * (me.mods.exposeMult || EXPOSE_MULT));

  if (skill.stripArmor) foe.armor = 0;
  const credit = me.side === "player" ? "player" : null;
  const foeHpBefore = foe.hp;
  const foeArmorBefore = foe.armor;
  const foeRises = foe.rises;
  if (damage > 0 && foe.hp > 0) hurt(battle, foe, damage, events, { credit, pierce: !!skill.pierce });
  const taken = foe.rises === foeRises ? foeHpBefore - Math.max(0, foe.hp) : foeHpBefore;
  const blocked = foeArmorBefore - foe.armor;
  if (me.mods.bleedOnHit && hadBleed && foe.bleed && damage > 0 && foe.hp > 0) {
    hurt(battle, foe, foe.bleed.amount, events, { pierce: true, credit });
  }
  if (skill.lifesteal && taken > 0 && me.hp > 0) mend(battle, me, (Math.round(taken * 0.4) + (me.mods.stealPlus || 0)) * (me.mods.stealMult || 1), events, "steal");
  if (!skill.lifesteal && me.mods.vamp && taken > 0 && me.hp > 0) mend(battle, me, Math.round(taken * me.mods.vamp), events, "steal");
  if (foe.hp > 0 && damage > 0) thornsAgainst(battle, foe, me, events, blocked);

  if (me.hp > 0 && heal > 0) mend(battle, me, heal, events);
  if (me.hp > 0 && skill.armor) bolster(me, skill.armor + (me.mods.armorPlus || 0), events);
  if (me.hp > 0) applySelf(me, skill.self);
  if (me.hp > 0 && skill.selfCleanse) cleanse(me, skill.selfCleanse);
  if (even && me.hp > 0) mend(battle, me, 5, events);

  if (foe.hp > 0 && foe.rises === foeRises) {
    let debuffs = applyFoeSpec(foe, skill.foe, me.passive === "kiln", me.mods);
    if (me.mods.exposeFocus && skill.foe?.expose && me.hp > 0) me.focus = 1;
    if (me.passive === "umbra" && alternating(skill.pattern) && !skill.foe?.expose) {
      foe.expose = Math.max(foe.expose, 1);
      debuffs += 1;
    }
    if (me.passive === "umbra" && debuffs > 0) {
      const chip = Math.min(6, debuffs * 2);
      hurt(battle, foe, chip, events, { pierce: true, credit });
    }
  }

  if (me.hp > 0 && me.passive === "secondCut" && skill.pattern.length <= 2 && !battle.secondCutUsed) {
    battle.purse += 1;
    battle.secondCutUsed = true;
  }
  if (me.hp > 0 && me.passive === "echo" && skill.pattern.length >= 4 && !battle.shade) battle.shade = true;
  if (me.hp > 0 && me.side === "player" && me.mods.longRefund && span >= 4) battle.purse += me.mods.longRefund;
  if (me.hp > 0 && me.passive === "shieldwall" && (skill.pattern.includes("HH") || skill.pattern.includes("TT"))) {
    bolster(me, 5, events);
  }

  log(battle, `${me.name} calls ${skill.name}.`);
  return { ok: true, events };
}

export function endTurn(battle) {
  if (over(battle)) return { ok: false, events: [] };
  const events = [];
  const me = active(battle);
  if (me.side === "player" && battle.boons.includes("scatterPurse") && battle.purse >= 2) {
    bolster(me, 6, events);
    log(battle, "Unspent coins scatter into armor.");
  }
  if (battle.shade && inactive(battle).hp > 0 && me.hp > 0) {
    const foe = inactive(battle);
    log(battle, `A shade of ${me.name} strikes.`);
    hurt(battle, foe, 8, events, { credit: me.side === "player" ? "player" : null });
    if (foe.hp > 0) thornsAgainst(battle, foe, me, events);
    battle.shade = false;
  }
  if (over(battle)) return { ok: true, events };
  if (me.side === "player" && me.mods.carryFace && battle.ribbon.length) battle.carried = battle.ribbon.slice(-me.mods.carryFace);
  if (me.side === "player" && me.mods.saveHit && battle.purse > 0) battle.savedHit = (battle.savedHit || 0) + battle.purse * me.mods.saveHit;
  endOwnStatuses(me);
  if (me.side === "player") battle.fateEyeArmed = null;
  battle.phase = me.side === "player" ? "enemy" : "player";
  if (battle.phase === "player") battle.round += 1;
  openTurn(battle, events, false);
  if (battle.phase === "player") {
    battle.intent = pickEnemySkill(battle);
    const me2 = battle.player;
    if (me2.sealNext) {
      const open = me2.skills.filter((skill) => !resting(skill, battle.round)).sort((a, b) => b.pattern.length - a.pattern.length);
      for (let i = 0; i < me2.sealNext && i < open.length; i += 1) {
        open[i].restUntil = battle.round + 1;
        open[i].sealed = true;
        events.push({ type: "seal", target: "player", skill: open[i].id });
      }
      me2.sealNext = 0;
    }
  }
  return { ok: true, events };
}

function reachable(ribbon, pattern, purse) {
  if (purse >= pattern.length) return true;
  const text = ribbon.join("");
  for (let k = 1; k <= purse; k += 1) {
    const keep = pattern.length - k;
    if (keep <= 0) return true;
    if (text.endsWith(pattern.slice(0, keep))) return true;
  }
  return false;
}

function killing(skill, unit, foe) {
  if (skill.damageFromArmor) {
    const estimate = Math.max(skill.damageFromArmor.min, Math.round(unit.armor * skill.damageFromArmor.ratio));
    return estimate >= foe.hp + foe.armor;
  }
  return (skill.damage || 0) >= foe.hp + Math.floor(foe.armor * 0.5);
}

export function chooseEnemySkill(battle) {
  if (battle.phase !== "enemy" || over(battle)) return null;
  const told = battle.enemy.skills.find((skill) => skill.id === battle.intent);
  if (told && !resting(told, battle.round)) return told.id;
  return pickEnemySkill(battle);
}

/** What the enemy has announced, with the hit as it will land on the current statuses. */
export function enemyIntent(battle) {
  if (!battle || over(battle) || !battle.intent) return null;
  const me = battle.enemy;
  const foe = battle.player;
  const skill = me.skills.find((item) => item.id === battle.intent);
  if (!skill) return null;
  let damage = skill.damage || 0;
  if (damage > 0 && me.focus) damage *= FOCUS_MULT;
  if (damage > 0 && me.weak > 0) damage = Math.max(1, Math.round(damage * WEAK_MULT));
  const stillOpen = (battle.phase === "enemy" || foe.exposeFresh) ? foe.expose > 0 : foe.expose > 1;
  if (damage > 0 && stillOpen) damage = Math.round(damage * EXPOSE_MULT);
  return { skill, damage };
}

function pickEnemySkill(battle) {
  if (over(battle)) return null;
  const me = battle.enemy;
  const foe = battle.player;
  const ready = me.skills.filter((skill) => !resting(skill, battle.round));
  if (!ready.length) return null;
  const hurt = me.hp / me.maxHp;
  const wall = ready.find((skill) => skill.armor && !skill.damage);
  if (wall && hurt < 0.45) return wall.id;
  let best = ready[0];
  let bestScore = -Infinity;
  for (const skill of ready) {
    let score = skill.damage || 0;
    if (skill.armor) score += hurt < 0.6 ? skill.armor * 0.6 : skill.armor * 0.15;
    const spec = skill.foe || {};
    if (spec.burn && foe.burn < 3) score += spec.burn * 2;
    if (spec.bleed && !foe.bleed) score += spec.bleed[0] * 2;
    if (spec.poison && !foe.poison) score += spec.poison * 2;
    if (spec.weak && foe.weak <= 0) score += 8;
    if (spec.expose && foe.expose <= 0) score += 8;
    const self = skill.self || {};
    if (self.focus) score += me.focus ? -99 : 12;
    if (self.regen && !me.regen) score += self.regen[0] * 2;
    if (self.thorns && !me.thorns) score += self.thorns[0] * 3;
    if (skill.heal) score += hurt < 0.7 ? skill.heal : -99;
    if (skill.lifesteal && hurt < 0.8) score += 3;
    if (me.focus && skill.damage) score += skill.damage;
    if ((skill.damage || 0) >= foe.hp + foe.armor) score += 50;
    if (score > bestScore) {
      best = skill;
      bestScore = score;
    }
  }
  return best.id;
}

export function chooseAiAction(battle) {
  if (battle.phase !== "enemy" || over(battle)) return { type: "end" };
  const skillId = chooseEnemySkill(battle);
  return skillId ? { type: "cast", skillId } : { type: "end" };
}
