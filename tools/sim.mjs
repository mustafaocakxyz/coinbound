// Plays whole runs with a simple bot, to check the balance targets in the game direction doc.
// node tools/sim.mjs [runs] [fresh|full] [hero]

import { startBattle, rollFace, commitFlip, availableSkills, cast, endTurn, chooseEnemySkill } from "../js/engine.js?v=218";
import * as R from "../js/run.js?v=218";
import { openLanes } from "../js/map.js?v=218";
import * as E from "../js/events.js?v=218";
import { freshProfile } from "../js/meta.js?v=218";
import { RELICS, COINS, getRelic } from "../js/relics.js?v=218";

const N = Number(process.argv[2] || 400);
const mode = process.argv[3] || "fresh";
const heroArg = process.argv[4] || "all";
const ASC = Number(process.argv[5] || 0);

function profileFor() {
  const p = freshProfile();
  if (mode === "full") {
    p.unlocked.heroes = ["warrior", "mage", "tank", "archer"];
    p.unlocked.relics = RELICS.map((r) => r.id);
    p.unlocked.coins = COINS.map((c) => c.id);
  }
  return p;
}

function score(s, b = null) {
  const foe = b?.enemy;
  const me = b?.player;
  let dmg = s.damage || 0;
  for (const per of [s.damagePer, s.consume]) {
    if (!per || !foe) continue;
    dmg += (per.burn || 0) * foe.burn + (per.poison || 0) * foe.poison + (per.bleed || 0) * (foe.bleed?.amount || 0);
    dmg += (per.armor || 0) * (me?.armor || 0) + (per.thorns || 0) * (me?.thorns?.amount || 0);
  }
  if (foe?.expose > 0 && s.bonusIfExposed) dmg += s.bonusIfExposed;
  if (foe?.bleed && s.bonusIfBleeding) dmg += s.bonusIfBleeding;
  if (me?.focus && dmg) dmg *= 2;
  let v = dmg + (s.armor || 0) * 0.6 + (s.heal || 0) * (me && me.hp < me.maxHp * 0.6 ? 1 : 0.4);
  const f = s.foe || {};
  v += (f.burn || 0) * 2.5 + (f.poison || 0) * 3 + (f.bleed ? f.bleed[0] * f.bleed[1] * 0.8 : 0) + (f.weak ? 5 : 0) + (f.expose ? 6 : 0);
  const self = s.self || {};
  v += (self.focus ? (me?.focus ? -5 : 10) : 0) + (self.thorns ? self.thorns[0] * 2.5 : 0) + (self.regen ? self.regen[0] * self.regen[1] * 0.6 : 0);
  if (s.lifesteal) v += dmg * 0.3;
  return v + s.pattern.length;
}

const loss = {};
function fight(run, foe) {
  const before = run.hp;
  const key = `a${run.act}${foe.boss ? "B" : foe.elite ? "E" : "f"}`;
  const b = startBattle(R.battleSetup(run, foe));
  let turns = 0;
  let gold = 0;
  while (b.phase === "player" || b.phase === "enemy") {
    if (b.phase === "player") {
      turns += 1;
      for (let guard = 0; guard < 30 && b.phase === "player"; guard += 1) {
        if (b.purse > 0) commitFlip(b, rollFace(b, "player"));
        const ready = availableSkills(b).sort((a, c) => score(c, b) - score(a, b));
        const open = b.player.skills.filter((s) => !(s.restUntil > b.round));
        const longest = Math.max(1, ...open.map((s) => s.pattern.length));
        const best = ready[0];
        if (best && (b.purse === 0 || best.pattern.length >= Math.min(3, longest) || Math.random() < 0.2)) {
          cast(b, best.id);
          continue;
        }
        if (b.purse === 0) break;
      }
      if (b.phase === "victory" || b.phase === "defeat") break;
      gold += R.mintGold(run, b.purse + b.ribbon.length);
      endTurn(b);
    } else {
      const id = chooseEnemySkill(b);
      if (id) cast(b, id);
      if (b.phase === "victory" || b.phase === "defeat") break;
      endTurn(b);
    }
    if (turns > 60) break;
  }
  (loss[key] ||= []).push(before - b.player.hp);
  return { won: b.phase === "victory", hp: b.player.hp, turns, gold };
}

function pickLane(run) {
  const lanes = openLanes(run.map, run.pos);
  const row = run.pos ? run.pos.row + 1 : 0;
  const types = lanes.map((l) => [l, run.map.rows[row][l].type]);
  const hpPct = run.hp / run.maxHp;
  const pref = (t) =>
    t === "camp" ? (hpPct < 0.55 ? 5 : 1) : t === "elite" ? (hpPct > 0.65 ? 4 : -2) : t === "shop" ? (run.gold > 70 ? 4 : 0) : t === "treasure" ? 4 : t === "fight" ? 2 : 2;
  types.sort((a, b) => pref(b[1]) - pref(a[1]) + (Math.random() - 0.5));
  return types[0][0];
}

function takeReward(p, run, reward) {
  if (reward.relics.length) {
    const key = reward.relics.find((id) => getRelic(id).kind === "keystone");
    R.gainRelic(run, key || reward.relics[0]);
  }
  if (reward.skills.length) {
    const s = reward.skills.find((x) => x.base.build === run.target) || reward.skills[0];
    if (run.skills.length < R.DECK_MAX) R.takeSkill(run, s);
    else {
      const weakest = run.skills.map((e, i) => [score(R.liveSkill(e)), i]).sort((a, b) => a[0] - b[0])[0][1];
      if (score(s.base) > score(R.liveSkill(run.skills[weakest]))) R.takeSkill(run, s, weakest);
    }
  }
  R.afterReward(run);
}

const out = { runs: 0, deaths: [0, 0, 0, 0], wins: 0, marks: [], marksWin: [], marksLossAct3: [], turns: [], keystone: 0, keySeen: 0, fights: 0 };

for (let n = 0; n < N; n += 1) {
  const p = profileFor();
  const heroes = heroArg === "all" ? p.unlocked.heroes : [heroArg];
  const hero = heroes[n % heroes.length];
  const starters = R.starterChoices(p, hero);
  const run = R.newRun(p, hero, starters[0], "plain", Math.random, ASC);
  let dead = false;
  let fightTurns = 0;
  while (!dead) {
    if (run.at === "map") {
      if (R.bossReady(run)) {
        run.node = { type: "boss" };
        const f = fight(run, R.foeFor(run, "boss"));
        fightTurns += f.turns;
        if (!f.won) { dead = true; break; }
        takeReward(p, run, R.winFight(p, run, "boss", f.hp));
        if (run.at === "vault") R.nextAct(run);
        else if (run.at === "victory") break;
        continue;
      }
      const type = R.enter(run, pickLane(run));
      if (type === "fight" || type === "elite") {
        const f = fight(run, R.foeFor(run, type));
        out.fights += 1;
        fightTurns += f.turns;
        if (!f.won) { dead = true; break; }
        takeReward(p, run, R.winFight(p, run, type, f.hp));
      } else if (type === "camp") {
        if (run.hp / run.maxHp < 0.7) R.campRest(run);
        else R.campTrain(run, run.skills.length - 1);
        run.at = "map";
      } else if (type === "treasure") {
        const ids = R.rollRelics(p, run, 2, { rareOdds: 0.5 });
        if (ids[0]) R.gainRelic(run, ids[0]);
        run.at = "map";
      } else if (type === "shop") {
        const stock = R.shopStock(p, run);
        for (const r of stock.relics) if (run.gold - r.price >= 20) { run.gold -= r.price; R.gainRelic(run, r.id); }
        if (run.hp / run.maxHp < 0.5 && run.gold >= R.SERVICES.heal) { run.gold -= R.SERVICES.heal; run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.25)); }
        run.at = "map";
      } else if (type === "event") {
        run.node.event = E.rollEvent(p, run);
        const def = E.getEvent(run.node.event.id);
        const opts = def.options.filter((o) => E.optionState(run, run.node.event, o).ok);
        const o = opts[Math.floor(Math.random() * opts.length)];
        const ev = E.chooseEvent(p, run, o.id);
        out.events = (out.events || 0) + 1;
        if (ev?.reward) { run.at = "reward"; takeReward(p, run, ev.reward); }
        run.at = "map";
      } else {
        run.at = "map";
      }
    }
  }
  out.runs += 1;
  out.turns.push(fightTurns);
  if (run.relics.some((id) => getRelic(id).kind === "keystone")) out.keystone += 1;
  if (run.keySeen) out.keySeen += 1;
  if (dead) {
    out.deaths[run.act] += 1;
    const s = R.settle(run, "lost");
    out.marks.push(s.total);
    if (run.act === 3) out.marksLossAct3.push(s.total);
  } else {
    out.wins += 1;
    const s = R.settle(run, "won");
    out.marks.push(s.total);
    out.marksWin.push(s.total);
  }
}

const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
console.log(`${mode} ${heroArg} runs=${out.runs}`);
console.log(`win ${((out.wins / out.runs) * 100).toFixed(1)}%  died in act1 ${out.deaths[1]} act2 ${out.deaths[2]} act3 ${out.deaths[3]}`);
console.log(`marks avg ${avg(out.marks)}  win ${avg(out.marksWin)}  loss-in-act3 ${avg(out.marksLossAct3)}`);
console.log(`fight turns per run avg ${avg(out.turns)}  keystone owned ${((out.keystone / out.runs) * 100).toFixed(0)}%  seen ${((out.keySeen / out.runs) * 100).toFixed(0)}%`);

console.log(`events/run ${((out.events||0)/out.runs).toFixed(2)}`);
console.log(Object.entries(loss).sort().map(([k, v]) => `${k}:${avg(v)}(${v.length})`).join(" "));
