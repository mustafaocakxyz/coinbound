/** The fight screen. Built once per fight; each change patches the parts that moved, so sprites keep their place for the motion. */

import {
  startBattle, rollFace, commitFlip, availableSkills, cast, endTurn, chooseEnemySkill,
  enemyIntent, statusView, skillRestLabel, endsWithPattern, reflipLast, fits, COMBO_STEP, mirrorPattern,
} from "./engine.js?v=110011";
import { portrait, coinUrl } from "./pixels.js?v=110011";
import { backdropUrl, actName } from "./backdrop.js?v=110011";
import { esc, face, skillInner, goldTag, hpBar } from "./parts.js?v=110011";
import { sfx, setMusic } from "./sound.js?v=110011";
import { buzz } from "./native.js?v=110011";
import * as fx from "./fx.js?v=110011";
import { battleSetup, mintGold, goldBoost } from "./run.js?v=110011";
import { wideLayout, wideMarkup, statusIcons, intentBadge, slotHtml, skillTip, wireTips } from "./battle-wide.js?v=110011";

let B = null; // { battle, root, ctx, lock, acted }

const $ = (id) => B?.root.querySelector(`#${id}`);

function center(el) {
  if (!el || !B) return { x: 0, y: 0 };
  const a = el.getBoundingClientRect();
  const r = B.root.getBoundingClientRect();
  return { x: a.left - r.left + a.width / 2, y: a.top - r.top + a.height / 2 };
}

export function mountBattle(root, ctx) {
  const battle = startBattle(battleSetup(ctx.run, ctx.foe));
  B = { battle, root, ctx, lock: false, acted: false };
  setMusic(ctx.kind === "boss" ? "boss" : "battle");
  B.label = ctx.kind === "boss" ? "Boss" : ctx.kind === "elite" ? "Elite" : ctx.kind === "lap" ? `Victory lap ${ctx.run.lap + 1}` : "Fight";
  paint();
  fx.pop($("foe"));
  watchTurn();
  if (window.__CB_TEST) Object.assign(window, { __cbB: B, __cbUpdate: update });
  return B;
}

/** Draws the screen for the phone's current way up. A turn of the phone redraws it with the fight as it stands. */
function paint() {
  const { root, ctx, battle, label } = B;
  const act = ctx.kind === "lap" ? 4 : ctx.run.act;
  B.wide = wideLayout();
  B.tips = null;
  if (B.wide) {
    root.innerHTML = wideMarkup(ctx, battle, label, B.wide);
    B.tips = wireTips(root, (id) => {
      const s = B?.battle.player.skills.find((x) => x.id === id);
      return s ? skillTip(s, B.battle.round) : "";
    });
  } else {
    root.innerHTML = `<div class="screen battle ${ctx.kind}">
      <header class="bt-top">
        <span class="bt-where"><b>${esc(label)}</b><small>${esc(actName(act))}</small></span>
        <span id="bt-gold">${goldTag(ctx.run.gold)}</span>
        <button class="icon-btn" data-act="menu" aria-label="Menu">☰</button>
      </header>
      <section class="stage" id="stage" style="background-image:url(${backdropUrl(act)})">
        <div class="intent" id="intent"></div>
        <div class="foe-wrap"><div class="foe" id="foe">${portrait(battle.enemy.id)}</div><div class="foe-shadow"></div></div>
        <div class="foe-meta">
          <div class="nameplate"><strong>${esc(battle.enemy.name)}</strong><button class="twist-btn" data-act="twist" aria-label="About this foe">?</button></div>
          <small class="twist">${esc(ctx.foe.twist || "")}</small>
          <div id="foe-hp"></div>
          <div class="chips" id="foe-st"></div>
        </div>
        <div class="flash" id="stage-flash"></div>
      </section>
      <section class="coinzone">
        <div class="ribbon" id="ribbon"></div>
        <div class="combo-chip" id="combo"></div>
        <div class="coin-stack">
          <div class="peek" id="peek"></div>
          <div class="bigcoin" id="coin"><img id="coin-face" src="${coinUrl("H")}" alt=""></div>
        </div>
      </section>
      <section class="bt-actions">
        <button class="btn btn-flip" data-act="flip" id="flip-btn"></button>
        <button class="btn btn-ghost btn-reflip" data-act="reflip" id="reflip-btn" hidden>Re-flip</button>
        <button class="btn btn-end" data-act="end" id="end-btn"></button>
      </section>
      <section class="bt-skills" id="skills"></section>
      <section class="you" id="you">
        <span class="you-pic" id="you-pic">${portrait(ctx.run.hero)}</span>
        <span class="you-body"><span class="you-name">${esc(battle.player.name)}<span class="chips" id="you-st"></span></span><span id="you-hp"></span></span>
        <div class="flash" id="you-flash"></div>
      </section>
      <div class="fx-layer" id="fx"></div>
    </div>`;
  }
  update();
}

let watching = false;
function watchTurn() {
  if (watching) return;
  watching = true;
  const mq = matchMedia("(orientation: landscape) and (max-height: 560px)");
  mq.addEventListener("change", () => {
    if (!B || B.lock) return;
    if (!!wideLayout() === !!B.wide) return;
    paint();
  });
}

/** Keys for a desktop: space flips, a number casts that skill, E ends the turn. */
export function battleKey(key) {
  if (!B) return false;
  if (key === " " || key === "f") doFlip();
  else if (key === "e") endPlayerTurn();
  else if (key === "r") doReflip();
  else if (/^[1-9]$/.test(key)) {
    const s = B.battle.player.skills[Number(key) - 1];
    if (s) doCast(s.id);
  } else return false;
  return true;
}

export function battleActive() {
  return !!B;
}

export function unmountBattle() {
  B = null;
}

function chips(unit) {
  const out = statusView(unit).map((p) => `<span class="chip st-${p.id}" title="${esc(p.hint)}">${esc(p.label)}</span>`);
  return out.join("");
}

function intentHtml(battle) {
  const plan = enemyIntent(battle);
  if (!plan) return "";
  const s = plan.skill;
  const bits = [];
  if (plan.damage) bits.push(`<span class="in-dmg">⚔ ${plan.damage}${s.pierce ? " <small>pierces</small>" : ""}</span>`);
  if (s.armor) bits.push(`<span class="in-armor">🛡 ${s.armor}</span>`);
  if (s.heal) bits.push(`<span class="in-heal">+${s.heal}</span>`);
  const f = s.foe || {};
  if (f.steal) bits.push(`<span class="in-meddle">steals ${f.steal} coin</span>`);
  if (f.jinx) bits.push(`<span class="in-meddle">jinx: your first coin lands ${f.jinx === "H" ? "heads" : "tails"}</span>`);
  if (f.seal) bits.push(`<span class="in-meddle">seals your longest skill</span>`);
  for (const k of ["burn", "poison", "bleed", "weak", "expose"]) if (f[k]) bits.push(`<span class="t ${k}">${k} ${Array.isArray(f[k]) ? f[k][0] : f[k]}</span>`);
  if (s.self?.focus) bits.push(`<span class="t focus">focus</span>`);
  if (s.self?.regen) bits.push(`<span class="t heal">regen</span>`);
  if (s.self?.thorns) bits.push(`<span class="t thorns">thorns</span>`);
  if (s.lifesteal) bits.push(`<span class="t heal">lifesteal</span>`);
  return `<span class="in-name">${esc(s.name)}</span>${bits.join("")}`;
}

function progress(ribbon, pat) {
  for (let k = Math.min(pat.length, ribbon.length); k > 0; k -= 1) {
    if (ribbon.slice(ribbon.length - k).join("") === pat.slice(0, k)) return k;
  }
  return 0;
}

function wideSlots(battle) {
  const ready = new Set(availableSkills(battle).map((s) => s.id));
  return battle.player.skills.map((s) => {
    const rest = skillRestLabel(s, battle.round);
    const isReady = ready.has(s.id) && battle.phase === "player";
    const lit = rest ? 0 : Math.max(progress(battle.ribbon, s.pattern), battle.player.mods.mirrorMatch ? progress(battle.ribbon, mirrorPattern(s.pattern)) : 0);
    return slotHtml(s, { ready: isReady, rest, lit, sealed: s.sealed }, face);
  });
}

function skillsHtml(battle) {
  const ready = new Set(availableSkills(battle).map((s) => s.id));
  return battle.player.skills
    .map((s) => {
      const rest = skillRestLabel(s, battle.round);
      const isReady = ready.has(s.id) && battle.phase === "player";
      const lit = rest ? 0 : Math.max(progress(battle.ribbon, s.pattern), battle.player.mods.mirrorMatch ? progress(battle.ribbon, mirrorPattern(s.pattern)) : 0);
      const coins = [...s.pattern].map((f, i) => face(f, i < lit ? "lit" : "")).join("");
      const state = rest ? (s.sealed ? `<em class="rest sealed">sealed</em>` : `<em class="rest">${rest}</em>`) : isReady ? `<em class="go">cast</em>` : "";
      return `<button class="bskill ${isReady ? "ready" : ""} ${rest ? "resting" : ""}" data-act="cast" data-id="${esc(s.id)}" id="sk-${esc(s.id)}" ${isReady ? "" : "aria-disabled=true"}>
        ${skillInner(s, { level: s.level || 1, coins: `<span class="pattern">${coins}</span>` })}
        ${state}
      </button>`;
    })
    .join("");
}

function update() {
  if (!B) return;
  const { battle, ctx } = B;
  const p = battle.player;
  const e = battle.enemy;
  if (B.wide) {
    $("foe-hp").innerHTML = hpBar(e.hp, e.maxHp, "hp-foe");
    $("you-hp").innerHTML = hpBar(p.hp, p.maxHp, "hp-you");
    $("foe-st").innerHTML = statusIcons(e);
    $("you-st").innerHTML = statusIcons(p);
    $("intent").innerHTML = intentBadge(battle);
  } else {
    $("foe-hp").innerHTML = hpBar(e.hp, e.maxHp, "hp-foe") + (e.armor ? `<span class="armor-badge">🛡 ${e.armor}</span>` : "");
    $("foe-st").innerHTML = chips(e);
    $("you-hp").innerHTML = hpBar(p.hp, p.maxHp, "hp-you") + (p.armor ? `<span class="armor-badge">🛡 ${p.armor}</span>` : "");
    $("you-st").innerHTML = chips(p);
    $("intent").innerHTML = intentHtml(battle);
  }
  $("intent").classList.toggle("empty", !enemyIntent(battle));
  const slots = [];
  const shown = Math.max(battle.ribbon.length + battle.purse, 1);
  for (let i = 0; i < shown; i += 1) {
    const f = battle.ribbon[i];
    slots.push(f ? `<span class="slot full">${face(f)}</span>` : `<span class="slot"></span>`);
  }
  $("ribbon").innerHTML = slots.join("");
  const combo = battle.phase === "player" ? battle.castsThisTurn : 0;
  const step = p.mods.comboStep || COMBO_STEP;
  $("combo").innerHTML = combo ? `<b>Combo ×${combo + 1}</b><small>next hit +${Math.round(step * combo * 100)}%</small>` : "";
  $("combo").classList.toggle("on", !!combo);
  const peekOn = battle.phase === "player" && battle.purse > 0 && (p.mods.peek || battle.nextJinxed) && battle.nextFace;
  $("peek").innerHTML = peekOn ? `<small>${battle.nextJinxed ? "Jinxed" : "Next"}</small>${face(battle.nextFace)}` : "";
  const mine = battle.phase === "player" && !B.lock;
  const flip = $("flip-btn");
  flip.innerHTML = `<b>Flip</b><small>${battle.purse} left</small>`;
  flip.disabled = !mine || battle.purse <= 0;
  const rf = $("reflip-btn");
  rf.hidden = !p.mods.reflip;
  rf.disabled = !mine || !battle.reflipsLeft || !battle.ribbon.length;
  const coins = (battle.purse + battle.ribbon.length) * (ctx.run.coin === "cursed" ? 2 : 1);
  const gold = Math.round(coins * goldBoost(ctx.run));
  const end = $("end-btn");
  end.innerHTML = `<b>End turn</b><small>${B.acted && gold ? `+${gold} gold` : "no gold"}</small>`;
  end.disabled = !mine;
  if (B.wide) {
    const slots = wideSlots(battle);
    const half = Math.ceil(slots.length / 2);
    $("wing-l").innerHTML = slots.slice(0, Math.max(3, half)).join("");
    $("wing-r").innerHTML = slots.slice(Math.max(3, half)).join("");
  } else $("skills").innerHTML = skillsHtml(battle);
  $("bt-gold").innerHTML = goldTag(ctx.run.gold);
  B.root.querySelector(".battle").classList.toggle("enemy-turn", battle.phase === "enemy");
}

// ---------- Showing what happened

function where(target) {
  return target === "enemy" ? $("foe") : $("you-pic");
}

async function show(events = [], { quiet = false } = {}) {
  if (!B || !events.length) return;
  const layer = $("fx");
  if (!quiet) sfx.events(events);
  let big = false;
  for (const ev of events) {
    const el = where(ev.target);
    const at = center(el);
    if (ev.type === "combo") {
      const c = center($("ribbon"));
      fx.float(layer, c.x, c.y - 18, `Combo ×${ev.n}`, "combo");
      continue;
    }
    if (ev.type === "big") {
      sfx.hit(true);
      buzz("heavy");
      await fx.bigHit({ stage: $("stage"), layer, from: center($("ribbon")), to: at, span: ev.span, finisher: ev.finisher, src: coinUrl("H") });
      big = true;
      continue;
    }
    if (ev.type === "damage") {
      if (ev.cause && ev.cause !== "thorns") {
        fx.particles(layer, at.x, at.y, ev.cause === "curse" || ev.cause === "fray" ? "hit" : ev.cause);
        if (ev.amount > 0) fx.float(layer, at.x, at.y - 20, `-${ev.amount}`, `dot ${ev.cause}`);
        fx.hurt(el, false);
      } else {
        if (ev.cause === "thorns") fx.particles(layer, at.x, at.y, "thorns");
        else fx.particles(layer, at.x, at.y, "hit");
        if (ev.amount > 0) fx.float(layer, at.x, at.y - 24, `-${ev.amount}`, ev.big ? "dmg big" : "dmg");
        if (ev.blocked > 0) fx.float(layer, at.x + 34, at.y, `${ev.blocked} blocked`, "blocked");
        fx.hurt(el, ev.big);
        if (ev.target === "player") fx.flash($("you-flash"), "rgba(225,60,60,.5)");
        if (ev.amount > 0) buzz(ev.big ? "heavy" : ev.target === "player" ? "medium" : "light");
        if (ev.big) big = true;
      }
      if (ev.target === "enemy") B.ctx.run.stats.bestHit = Math.max(B.ctx.run.stats.bestHit || 0, ev.amount);
    } else if (ev.type === "heal") {
      fx.particles(layer, at.x, at.y, "heal");
      fx.float(layer, at.x, at.y - 24, `+${ev.amount}`, "heal");
    } else if (ev.type === "armor") {
      fx.particles(layer, at.x, at.y, "armor");
      fx.float(layer, at.x, at.y - 30, `+${ev.amount} armor`, "armor");
    } else if (ev.type === "rise") {
      fx.float(layer, at.x, at.y - 30, "Rises again!", "rise");
      fx.particles(layer, at.x, at.y, "seal");
    } else if (ev.type === "secondWind") {
      fx.float(layer, at.x, at.y - 30, "Second wind!", "rise");
    } else if (ev.type === "seal") {
      const row = $(`sk-${ev.skill}`);
      const c = center(row || el);
      fx.particles(layer, c.x, c.y, "seal");
      fx.float(layer, c.x, c.y, "Sealed", "seal");
    }
  }
  if (big) {
    fx.shake($("stage"), 7);
    await fx.wait(90);
  }
}

// ---------- Turn flow

export async function onBattleAct(act, el) {
  if (!B) return false;
  if (act === "flip") await doFlip();
  else if (act === "reflip") await doReflip();
  else if (act === "cast") {
    if (B.tips?.consumeHold()) return true;
    B.tips?.hide();
    await doCast(el.dataset.id);
  }
  else if (act === "end") await endPlayerTurn();
  else if (act === "twist") {
    const foe = B.ctx.foe;
    B.ctx.showSheet(`<h3>${esc(foe.name)}</h3><p>${esc(foe.twist || "")}</p>`);
  } else return false;
  return true;
}

async function doFlip() {
  const b = B?.battle;
  if (!b || B.lock || b.phase !== "player" || b.purse <= 0) return;
  B.lock = true;
  const readyBefore = new Set(availableSkills(b).map((s) => s.id));
  const f = rollFace(b, "player");
  sfx.flick();
  update();
  await fx.spinCoin($("coin"), $("coin-face"), coinUrl("H"), coinUrl("T"), coinUrl(f));
  if (!B) return;
  sfx.land(f);
  buzz("light");
  commitFlip(b, f);
  B.acted = true;
  B.lock = false;
  update();
  const slots = B.root.querySelectorAll("#ribbon .slot.full");
  fx.pop(slots[slots.length - 1]);
  const fresh = availableSkills(b).filter((s) => !readyBefore.has(s.id));
  if (fresh.length) {
    sfx.ready();
    for (const s of fresh) fx.pulse($(`sk-${s.id}`));
  }
}

async function doReflip() {
  const b = B?.battle;
  if (!b || B.lock) return;
  B.lock = true;
  sfx.flick();
  const res = reflipLast(b);
  if (!res.ok) {
    B.lock = false;
    return;
  }
  b.ribbon[b.ribbon.length - 1] = res.face;
  await fx.spinCoin($("coin"), $("coin-face"), coinUrl("H"), coinUrl("T"), coinUrl(res.face));
  sfx.land(res.face);
  B.lock = false;
  update();
}

async function doCast(id) {
  const b = B?.battle;
  if (!b || B.lock || b.phase !== "player") return;
  if (!availableSkills(b).some((s) => s.id === id)) {
    fx.shake($(`sk-${id}`), 3);
    return;
  }
  B.lock = true;
  B.acted = true;
  update();
  sfx.whoosh();
  await (B.wide ? fx.lunge($("you-pic"), 70, 300, "X") : fx.lunge($("you-pic"), -40, 300));
  const foeBefore = { hp: b.enemy.hp, max: b.enemy.maxHp, armor: b.enemy.armor };
  const res = cast(b, id);
  if (!B) return;
  update();
  // A big hit lands when its coins arrive, so the foe's bar waits for them.
  if (res.events.some((ev) => ev.type === "big")) $("foe-hp").innerHTML = hpBar(foeBefore.hp, foeBefore.max, "hp-foe") + (!B.wide && foeBefore.armor ? `<span class="armor-badge">🛡 ${foeBefore.armor}</span>` : "");
  await show(res.events);
  update();
  if (await checkOver()) return;
  // The turn goes on while there are coins to flip or a skill still fits the row: chain casts for a combo.
  if (b.purse <= 0 && !availableSkills(b).length) {
    await fx.wait(380);
    await endPlayerTurn(true);
    return;
  }
  B.lock = false;
  update();
}

async function endPlayerTurn(fromCast = false) {
  const b = B?.battle;
  if (!b || (B.lock && !fromCast) || b.phase !== "player") return;
  B.lock = true;
  if (B.acted) {
    const coins = b.purse + b.ribbon.length;
    if (coins > 0) {
      const gold = mintGold(B.ctx.run, coins);
      sfx.gold(gold);
      fx.coinsTo($("fx"), center($("ribbon")), center($("bt-gold")), gold, coinUrl("H"));
      setTimeout(() => B && ($("bt-gold").innerHTML = goldTag(B.ctx.run.gold)), 700);
    }
  }
  B.acted = false;
  const res = endTurn(b);
  update();
  await show(res.events);
  if (await checkOver()) return;
  await enemyTurn();
}

async function enemyTurn() {
  const b = B?.battle;
  if (!b || b.phase !== "enemy") return;
  await fx.wait(320);
  const id = chooseEnemySkill(b);
  if (id) {
    const skill = b.enemy.skills.find((s) => s.id === id);
    $("intent").classList.add("firing");
    if (skill.damage) sfx.growl();
    await fx.windup($("foe"));
    if (!B) return;
    const res = cast(b, id);
    if (skill.damage) (B.wide ? fx.strike($("foe"), -70, "X") : fx.strike($("foe")));
    else fx.pop($("foe"));
    await fx.wait(140);
    update();
    await show(res.events);
    if (await checkOver()) return;
    await fx.wait(420);
  }
  if (!B) return;
  const res = endTurn(b);
  update();
  await show(res.events);
  if (await checkOver()) return;
  B.lock = false;
  update();
}

async function checkOver() {
  const b = B?.battle;
  if (!b) return true;
  if (b.phase !== "victory" && b.phase !== "defeat") return false;
  B.lock = true;
  const won = b.phase === "victory";
  update();
  if (won) {
    sfx.death();
    const at = center($("foe"));
    fx.particles($("fx"), at.x, at.y, "gold");
    fx.particles($("fx"), at.x, at.y, "hit");
    buzz("heavy");
    await fx.die($("foe"));
    sfx.win();
    buzz("win");
  } else {
    sfx.lose();
    buzz("lose");
    await fx.die($("you-pic"));
  }
  setMusic("calm");
  await fx.wait(450);
  const ctx = B.ctx;
  const hp = b.player.hp;
  B = null;
  ctx.onEnd(won, hp);
  return true;
}
