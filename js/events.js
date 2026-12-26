/** "?" stops: a short scene and a choice with a price. Every option says what it costs before you pick it.
 *  An option is { id, label, hint, can(run) -> true | "reason", go(ctx) -> outcome text }.
 *  ctx = { run, profile, rand }. An outcome may set ctx.reward to send the run to the reward screen.
 */

import { gainRelic, rollRelics, rollSkills, campTrain, liveSkill, coinOpen } from "./run.js?v=110004";
import { getRelic, COINS } from "./relics.js?v=110004";
import { MAX_SKILL_LEVEL } from "./progress.js?v=110004";

const hurt = (run, n) => {
  run.hp = Math.max(1, run.hp - n);
};
const heal = (run, n) => {
  run.hp = Math.min(run.maxHp, run.hp + n);
};
const pay = (run, n) => {
  run.gold -= n;
};
const gold = (run, n) => {
  run.gold += n;
  run.stats.goldEarned += n;
};
const needGold = (n) => (run) => run.gold >= n || `Needs ${n} gold`;
const trainable = (run) => run.skills.map((e, i) => [e, i]).filter(([e]) => (e.level || 1) < MAX_SKILL_LEVEL);
const longestIndex = (run) => {
  const list = trainable(run).sort((a, b) => b[0].base.pattern.length - a[0].base.pattern.length || (a[0].level || 1) - (b[0].level || 1));
  return list.length ? list[0][1] : -1;
};
const skillName = (run, i) => liveSkill(run.skills[i]).name;
const relicPick = (ctx, kinds, rareOdds) => {
  const ids = rollRelics(ctx.profile, ctx.run, 1, { rareOdds }, ctx.rand);
  if (!ids[0]) return null;
  gainRelic(ctx.run, ids[0]);
  return getRelic(ids[0]);
};

export const EVENTS = [
  {
    id: "well",
    title: "The Wishing Well",
    icon: "well",
    text: "Old coins glint at the bottom of a mossy well. Something down there still answers wishes, for a price.",
    options: [
      { id: "toss", label: "Toss in 30 gold", hint: "Gain a relic.", can: needGold(30), go: (c) => { pay(c.run, 30); const r = relicPick(c, ["common", "rare"], 0.3); return r ? `The water shimmers. You fish out ${r.name}.` : "The well is quiet."; } },
      { id: "drink", label: "Drink", hint: "Heal 20% of your health.", go: (c) => { const n = Math.round(c.run.maxHp * 0.2); heal(c.run, n); return `Cold and clean. You heal ${n}.`; } },
    ],
  },
  {
    id: "altar",
    title: "Blood Altar",
    icon: "altar",
    text: "A stone altar, stained dark. A rare relic rests on it, waiting for an offering.",
    options: [
      { id: "bleed", label: "Offer blood", hint: "Lose 10 max health. Gain a rare relic.", can: (run) => run.maxHp > 40 || "Too weak", go: (c) => { c.run.maxHp -= 10; c.run.hp = Math.min(c.run.hp, c.run.maxHp); const r = relicPick(c, ["rare"], 1); return r ? `The altar drinks. ${r.name} is yours.` : "The altar stays silent."; } },
      { id: "leave", label: "Walk away", hint: "Nothing happens.", go: () => "You leave the altar to its thirst." },
    ],
  },
  {
    id: "smith",
    title: "Wandering Smith",
    icon: "anvil",
    text: "A smith has set up her anvil by the road. She eyes your longest skill. \"I can make that sing.\"",
    options: [
      { id: "pay", label: "Pay 40 gold", hint: "Train your longest skill twice.", can: (run) => (run.gold >= 40 && longestIndex(run) >= 0) || "Needs 40 gold", go: (c) => { pay(c.run, 40); const i = longestIndex(c.run); campTrain(c.run, i); campTrain(c.run, i); return `${skillName(c.run, i)} rings true. Two levels.`; } },
      { id: "help", label: "Work the bellows", hint: "Train your longest skill once. Take 10 damage.", can: (run) => longestIndex(run) >= 0 || "Nothing to train", go: (c) => { const i = longestIndex(c.run); campTrain(c.run, i); hurt(c.run, 10); return `Hot work. ${skillName(c.run, i)} gains a level.`; } },
    ],
  },
  {
    id: "shrine",
    title: "Forgotten Shrine",
    icon: "shrine",
    text: "Candles still burn at a shrine nobody visits. Its offering bowl is full of gold.",
    options: [
      { id: "pray", label: "Pray", hint: "Train your longest skill once.", can: (run) => longestIndex(run) >= 0 || "Nothing to train", go: (c) => { const i = longestIndex(c.run); campTrain(c.run, i); return `A warm light. ${skillName(c.run, i)} gains a level.`; } },
      { id: "rob", label: "Take the offering", hint: "Gain 55 gold. Lose 8 max health.", go: (c) => { gold(c.run, 55); c.run.maxHp -= 8; c.run.hp = Math.min(c.run.hp, c.run.maxHp); return "The candles gutter out as you pocket the gold."; } },
    ],
  },
  {
    id: "chest",
    title: "Trapped Chest",
    icon: "chest",
    text: "An iron-bound chest, and a tripwire you almost missed.",
    options: [
      { id: "force", label: "Force it open", hint: "Gain a relic. Take 15 damage.", go: (c) => { hurt(c.run, 15); const r = relicPick(c, ["common", "rare"], 0.4); return r ? `Darts fly, but you get ${r.name}.` : "Darts fly. The chest is empty."; } },
      { id: "pick", label: "Pick the lock", hint: "Gain 30 gold.", go: (c) => { gold(c.run, 30); return "Click. A small purse of gold."; } },
    ],
  },
  {
    id: "hermit",
    title: "The Hermit's Lesson",
    icon: "scroll",
    text: "A hermit draws long coin patterns in the dirt. \"Short tricks win fights. Long ones win wars.\"",
    options: [
      { id: "learn", label: "Study with him", hint: "Choose one of three long skills (4+ coins).", can: (run) => run.skills.length > 0, go: (c) => {
        const skills = rollSkills(c.profile, c.run, 3, c.rand, { minLen: 4 });
        if (!skills.length) return "He has nothing new to teach you.";
        c.reward = { kind: "event", gold: 0, skills, relics: [] };
        return "He hands you three scrolls.";
      } },
      { id: "rest", label: "Rest by his fire", hint: "Heal 15% of your health.", go: (c) => { const n = Math.round(c.run.maxHp * 0.15); heal(c.run, n); return `You sleep well. Heal ${n}.`; } },
    ],
  },
  {
    id: "tithe",
    title: "The Toll Bridge",
    icon: "bridge",
    text: "A troll in a tax collector's hat blocks the bridge. \"Toll's thirty. Or a swim.\"",
    options: [
      { id: "pay", label: "Pay 30 gold", hint: "Cross safely and heal 10%.", can: needGold(30), go: (c) => { pay(c.run, 30); const n = Math.round(c.run.maxHp * 0.1); heal(c.run, n); return `He even offers you tea. Heal ${n}.`; } },
      { id: "swim", label: "Swim across", hint: "Take 12 damage.", go: (c) => { hurt(c.run, 12); return "Freezing. But free."; } },
    ],
  },
  {
    id: "gravedigger",
    title: "The Gravedigger",
    icon: "shovel",
    text: "\"Bury something you love,\" says the gravedigger, \"and something better grows.\"",
    options: [
      { id: "bury", label: "Bury your newest relic", hint: "Lose it. Gain a rare relic.", can: (run) => run.relics.length > 1 || "No relic to spare", go: (c) => { const old = c.run.relics.pop(); const lost = getRelic(old).run.maxHp || 0; if (lost) { c.run.maxHp = Math.max(20, c.run.maxHp - lost); c.run.hp = Math.min(c.run.hp, c.run.maxHp); } const r = relicPick(c, ["rare"], 1); return r ? `${getRelic(old).name} goes in the ground. ${r.name} comes out.` : `${getRelic(old).name} goes in the ground.`; } },
      { id: "leave", label: "Not today", hint: "Nothing happens.", go: () => "He shrugs and keeps digging." },
    ],
  },
  {
    id: "idol",
    title: "The Heavy Idol",
    icon: "idol",
    text: "A squat golden idol, warm to the touch. Holding it, your hands feel quicker and your legs feel slower.",
    options: [
      { id: "take", label: "Take the idol", hint: "Flip 1 more coin every turn. Lose 12 max health.", can: (run) => !run.relics.includes("heavyIdol") || "Already carried", go: (c) => { gainRelic(c.run, "heavyIdol"); return "It is heavy. Your fingers itch to flip."; } },
      { id: "leave", label: "Leave it", hint: "Nothing happens.", go: () => "Some gifts are traps." },
    ],
  },
  {
    id: "dummy",
    title: "Training Yard",
    icon: "dummy",
    text: "An abandoned training yard, the straw dummies still standing.",
    options: [
      { id: "spar", label: "Spar hard", hint: "Train two random skills. Take 12 damage.", can: (run) => trainable(run).length > 0 || "Nothing to train", go: (c) => {
        const list = trainable(c.run).sort(() => c.rand() - 0.5).slice(0, 2);
        list.forEach(([, i]) => campTrain(c.run, i));
        hurt(c.run, 12);
        return `Sore but sharper: ${list.map(([, i]) => skillName(c.run, i)).join(" and ")}.`;
      } },
      { id: "stretch", label: "Stretch and rest", hint: "Heal 15% of your health.", go: (c) => { const n = Math.round(c.run.maxHp * 0.15); heal(c.run, n); return `Heal ${n}.`; } },
    ],
  },
  {
    id: "cart",
    title: "Coin Merchant",
    icon: "cart",
    text: "A merchant rattles a tray of odd coins. \"One swap, cheap. No refunds.\"",
    setup: (c) => {
      const open = COINS.filter((x) => x.id !== c.run.coin && x.id !== "plain" && coinOpen(c.profile, x));
      return { coin: open.length ? open[Math.floor(c.rand() * open.length)].id : null };
    },
    options: [
      { id: "swap", label: "Swap coins for 20 gold", hint: "Your run coin becomes the one on offer.", can: (run, data) => (data.coin && run.gold >= 20) || (data.coin ? "Needs 20 gold" : "No coins to offer"), go: (c, data) => { pay(c.run, 20); c.run.coin = data.coin; return `You now flip the ${COINS.find((x) => x.id === data.coin).name}.`; } },
      { id: "leave", label: "Keep your coin", hint: "Nothing happens.", go: () => "\"Suit yourself.\"" },
    ],
  },
  {
    id: "scholar",
    title: "Lost Scholar",
    icon: "book",
    text: "A scholar is lost, and grateful. She offers to pay you, in coin or in knowledge.",
    options: [
      { id: "marks", label: "Take her notes", hint: "Gain 18 marks when the run ends.", go: (c) => { c.run.bonusMarks += 18; return "Her notes are worth keeping. +18 marks."; } },
      { id: "gold", label: "Take her gold", hint: "Gain 35 gold.", go: (c) => { gold(c.run, 35); return "+35 gold."; } },
    ],
  },
  {
    id: "embers",
    title: "Burning Bridge",
    icon: "fire",
    text: "The path burns. Through the fire you can see a glowing anvil on the far side.",
    options: [
      { id: "through", label: "Run through", hint: "Take 14 damage. Train your longest skill twice.", can: (run) => longestIndex(run) >= 0 || "Nothing to train", go: (c) => { hurt(c.run, 14); const i = longestIndex(c.run); campTrain(c.run, i); campTrain(c.run, i); return `Singed, but ${skillName(c.run, i)} is tempered. Two levels.`; } },
      { id: "around", label: "Go around", hint: "Nothing happens.", go: () => "The long way. Safe." },
    ],
  },
  {
    id: "fountain",
    title: "Moon Fountain",
    icon: "fountain",
    text: "Silver water pours into a basin. It mends, but it takes a little of you with it.",
    options: [
      { id: "bathe", label: "Bathe", hint: "Heal to full. Lose 15 gold.", can: needGold(15), go: (c) => { pay(c.run, 15); c.run.hp = c.run.maxHp; return "Fully healed."; } },
      { id: "fill", label: "Fill a flask", hint: "Gain 6 max health.", go: (c) => { c.run.maxHp += 6; c.run.hp += 6; return "+6 max health."; } },
    ],
  },
];

const BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e]));

export function getEvent(id) {
  return BY_ID[id] || null;
}

/** A fresh event for this stop: not one already met this run, when possible. */
export function rollEvent(profile, run, rand = Math.random) {
  run.seen = run.seen || [];
  let pool = EVENTS.filter((e) => !run.seen.includes(e.id));
  if (!pool.length) pool = EVENTS;
  const e = pool[Math.floor(rand() * pool.length)];
  run.seen.push(e.id);
  const data = e.setup ? e.setup({ run, profile, rand }) : {};
  return { id: e.id, data, result: null };
}

export function optionState(run, ev, option) {
  const ok = option.can ? option.can(run, ev.data || {}) : true;
  return ok === true ? { ok: true } : { ok: false, why: ok === false ? "" : ok };
}

export function chooseEvent(profile, run, optionId, rand = Math.random) {
  const ev = run.node?.event;
  const def = ev && getEvent(ev.id);
  const option = def?.options.find((o) => o.id === optionId);
  if (!option || ev.result) return null;
  if (!optionState(run, ev, option).ok) return null;
  const ctx = { run, profile, rand, reward: null };
  ev.result = option.go(ctx, ev.data || {});
  ev.picked = optionId;
  if (ctx.reward) ev.reward = ctx.reward;
  return ev;
}

