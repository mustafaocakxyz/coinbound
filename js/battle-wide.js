/** The landscape fight screen: hero and foe face each other in a wide arena, skills sit on the wings,
 *  and every effect is an icon with a number. Tap or hover anything with an icon for the full text. */

import { portrait, coinUrl } from "./pixels.js?v=110011";
import { backdropUrl, actName } from "./backdrop.js?v=110011";
import { esc, face, goldTag, skillDesc } from "./parts.js?v=110011";
import { icon, relicIconTag } from "./icons.js?v=110011";
import { statusView, enemyIntent, skillRestLabel } from "./engine.js?v=110011";
import { getRelic, COINS } from "./relics.js?v=110011";

/** Landscape on a phone, or asked for with ?layout=wide / ?layout=deck. */
export function wideLayout() {
  const q = new URLSearchParams(location.search).get("layout") || document.documentElement.dataset.layout || "";
  if (q === "wide" || q === "wings") return "wings";
  if (q === "deck") return "deck";
  if (q === "tall") return "";
  return matchMedia("(orientation: landscape) and (max-height: 560px)").matches ? "wings" : "";
}

const ico = (name, cls = "") => icon(`st-${name}`, undefined, cls);

// ---------- Status icons

const STATUS_ICON = { armor: "armor", bleed: "bleed", burn: "burn", poison: "poison", regen: "regen", thorns: "thorns", weak: "weak", expose: "expose", focus: "focus", rise: "rise", armored: "armored", frenzied: "frenzied", thieving: "thieving", splitting: "splitting" };
const STATUS_NAME = { armor: "Armor", bleed: "Bleed", burn: "Burn", poison: "Poison", regen: "Regen", thorns: "Thorns", weak: "Weak", expose: "Exposed", focus: "Focus", rise: "Rises", armored: "Armored", frenzied: "Frenzied", thieving: "Thief", splitting: "Splits" };

/** Icons with their numbers. Each carries its full rule for the info card. */
export function statusIcons(unit) {
  return statusView(unit)
    .map((pill) => {
      let id = pill.id;
      if (id === "rise" && unit.perk === "splitting") id = "splitting";
      const n = (pill.label.match(/\d+/) || [""])[0];
      const name = STATUS_NAME[id] || pill.label.replace(/\s*[+\d×].*$/, "");
      const tip = `<b>${esc(name)}${n ? ` ${n}` : ""}</b><span>${esc(pill.hint)}</span>`;
      return `<span class="st st-${id}" data-tip="${esc(tip)}" tabindex="0">${ico(STATUS_ICON[id] || "star")}${n ? `<b>${n}</b>` : ""}</span>`;
    })
    .join("");
}

// ---------- Skill slots

const FOE_ICON = { bleed: "bleed", burn: "burn", poison: "poison", weak: "weak", expose: "expose", steal: "steal", jinx: "jinx", seal: "seal" };

function effectIcons(s) {
  const out = [];
  const add = (name, n = "", cls = "") => out.push(`<span class="fx ${cls}">${ico(name)}${n !== "" ? `<b>${n}</b>` : ""}</span>`);
  if (s.damage) add("dmg", s.damage, "dmg");
  if (s.armor) add("armor", s.armor);
  if (s.heal) add("heal", s.heal);
  for (const [k, v] of Object.entries(s.foe || {})) add(FOE_ICON[k] || "star", Array.isArray(v) ? v[0] : v);
  for (const [k, v] of Object.entries(s.self || {})) add(k === "focus" ? "focus" : k, k === "focus" ? "" : Array.isArray(v) ? v[0] : v);
  if (s.lifesteal) add("lifesteal");
  if (s.damagePer || s.consume || s.bonusIfExposed || s.bonusIfBleeding || s.bonusIfRegen || s.damageFromArmor) add("star");
  return out.slice(0, 4).join("");
}

function plainEffects(s) {
  const bits = [];
  if (s.damage) bits.push(`${s.damage} damage`);
  if (s.armor) bits.push(`${s.armor} armor`);
  if (s.heal) bits.push(`heal ${s.heal}`);
  for (const [k, v] of Object.entries(s.foe || {})) bits.push(Array.isArray(v) ? `${k} ${v[0]} for ${v[1]} turns` : k === "steal" ? `steals ${v} coin` : `${k} ${v}`);
  for (const [k, v] of Object.entries(s.self || {})) bits.push(k === "focus" ? "focus: your next hit deals double" : `${k} ${v[0]} for ${v[1]} turns`);
  if (s.lifesteal) bits.push("heals you for part of the damage");
  return bits;
}

export function skillTip(s, round) {
  const rest = skillRestLabel(s, round);
  const desc = skillDesc(s);
  const coins = [...s.pattern].map((f) => face(f)).join("");
  return `<b>${esc(s.name)}${s.level > 1 ? ` +${s.level - 1}` : ""}</b><span class="tip-pat">${coins}</span><span>${esc(plainEffects(s).join(" · "))}</span>${desc ? `<span>${esc(desc)}</span>` : ""}<small>${rest ? `Resting now (${esc(rest)}).` : `Rests ${s.rest ?? (s.pattern.length >= 4 ? 2 : 1)} turn${(s.rest ?? (s.pattern.length >= 4 ? 2 : 1)) > 1 ? "s" : ""} after casting.`}</small>`;
}

export function slotHtml(s, { ready, rest, lit, sealed }, faceFn) {
  const coins = [...s.pattern].map((f, i) => faceFn(f, i < lit ? "lit" : "")).join("");
  const state = rest ? `<em class="rest">${sealed ? "sealed" : esc(rest)}</em>` : ready ? `<em class="go">cast</em>` : "";
  return `<button class="bskill slot ${ready ? "ready" : ""} ${rest ? "resting" : ""}" data-act="cast" data-id="${esc(s.id)}" id="sk-${esc(s.id)}" data-skill="${esc(s.id)}" ${ready ? "" : "aria-disabled=true"}>
    <span class="pattern">${coins}</span>
    <span class="sk-name">${esc(s.name)}${s.level > 1 ? `<i class="lv">+${s.level - 1}</i>` : ""}</span>
    <span class="fx-row">${effectIcons(s)}</span>
    ${state}
  </button>`;
}

// ---------- Foe intent: a small badge, the full plan on tap

export function intentBadge(battle) {
  const plan = enemyIntent(battle);
  if (!plan) return "";
  const s = plan.skill;
  const out = [];
  const lines = [];
  if (plan.damage) {
    out.push(`<span class="fx dmg">${ico(s.pierce ? "pierce" : "dmg")}<b>${plan.damage}</b></span>`);
    lines.push(`Hits for ${plan.damage}${s.pierce ? ", through armor" : ""}.`);
  }
  if (s.armor) {
    out.push(`<span class="fx">${ico("armor")}<b>${s.armor}</b></span>`);
    lines.push(`Gains ${s.armor} armor.`);
  }
  if (s.heal) {
    out.push(`<span class="fx">${ico("heal")}<b>${s.heal}</b></span>`);
    lines.push(`Heals ${s.heal}.`);
  }
  const f = s.foe || {};
  for (const [k, v] of Object.entries(f)) {
    const n = Array.isArray(v) ? v[0] : v;
    out.push(`<span class="fx">${ico(FOE_ICON[k] || "star")}${typeof n === "number" ? `<b>${n}</b>` : ""}</span>`);
    if (k === "steal") lines.push(`Steals ${v} of your coins next turn.`);
    else if (k === "jinx") lines.push(`Jinx: your first coin lands ${v === "H" ? "heads" : "tails"}.`);
    else if (k === "seal") lines.push("Seals your longest skill.");
    else lines.push(Array.isArray(v) ? `${k[0].toUpperCase() + k.slice(1)} ${v[0]} on you for ${v[1]} turns.` : `${k[0].toUpperCase() + k.slice(1)} ${v} on you.`);
  }
  for (const [k, v] of Object.entries(s.self || {})) {
    out.push(`<span class="fx">${ico(k)}${Array.isArray(v) ? `<b>${v[0]}</b>` : ""}</span>`);
    lines.push(k === "focus" ? "Focuses: its next hit deals double." : `Gains ${k} ${v[0]} for ${v[1]} turns.`);
  }
  if (s.lifesteal) {
    out.push(`<span class="fx">${ico("lifesteal")}</span>`);
    lines.push("Heals for part of the damage.");
  }
  const tip = `<b>Next: ${esc(s.name)}</b>${lines.map((l) => `<span>${esc(l)}</span>`).join("")}`;
  return `<span class="intent-in" data-tip="${esc(tip)}" tabindex="0"><small>Next</small>${out.join("")}</span>`;
}

// ---------- The screen

export function wideMarkup(ctx, battle, label, variant) {
  const run = ctx.run;
  const act = ctx.kind === "lap" ? 4 : run.act;
  const coin = COINS.find((c) => c.id === (run.coin || "plain")) || COINS[0];
  const relics = (run.relics || [])
    .map((id) => getRelic(id))
    .filter(Boolean)
    .map((r) => `<span class="w-relic ${r.kind}" data-tip="${esc(`<b>${esc(r.name)}</b><span>${esc(r.text)}</span>`)}" tabindex="0">${relicIconTag(r)}</span>`)
    .join("");
  const foeTip = `<b>${esc(battle.enemy.name)}</b><span>${esc(ctx.foe.twist || "")}</span>`;
  return `<div class="screen battle wide ${variant} ${ctx.kind}">
    <header class="wt-top">
      <span class="bt-where"><b>${esc(label)}</b><small>${esc(actName(act))}</small></span>
      <div class="w-relics">${relics}</div>
      <span class="w-coin" data-tip="${esc(`<b>${esc(coin.name)}</b><span>${esc(coin.text || "A fair coin: heads or tails, half and half.")}</span>`)}" tabindex="0">${icon(`coin-${coin.id}`)}</span>
      <span id="bt-gold">${goldTag(run.gold)}</span>
      <button class="icon-btn" data-act="menu" aria-label="Menu">☰</button>
    </header>
    <section class="wing wing-l" id="wing-l"></section>
    <section class="stage arena" id="stage" style="background-image:url(${backdropUrl(act)})">
      <div class="fighter hero">
        <div class="f-status" id="you-st"></div>
        <div class="f-body"><div class="f-sprite" id="you-pic">${portrait(run.hero)}</div><div class="f-shadow"></div></div>
        <div class="f-hud"><span class="f-name">${esc(battle.player.name)}</span><span id="you-hp"></span></div>
        <div class="flash" id="you-flash"></div>
      </div>
      <div class="fighter foe-side">
        <div class="intent" id="intent"></div>
        <div class="f-status" id="foe-st"></div>
        <div class="f-body"><div class="f-sprite foe" id="foe">${portrait(battle.enemy.id)}</div><div class="f-shadow"></div></div>
        <div class="f-hud"><span class="f-name" data-tip="${esc(foeTip)}" tabindex="0">${esc(battle.enemy.name)}${ctx.foe.twist ? `<i class="q">?</i>` : ""}</span><span id="foe-hp"></span></div>
      </div>
      <div class="flash" id="stage-flash"></div>
    </section>
    <section class="wing wing-r" id="wing-r"></section>
    <section class="wt-bottom">
      <button class="btn btn-end" data-act="end" id="end-btn"></button>
      <div class="w-row">
        <div class="ribbon" id="ribbon"></div>
        <div class="combo-chip" id="combo"></div>
      </div>
      <div class="coin-stack"><div class="peek" id="peek"></div><div class="bigcoin" id="coin"><img id="coin-face" src="${coinUrl("H")}" alt=""></div></div>
      <div class="w-acts">
        <button class="btn btn-ghost btn-reflip" data-act="reflip" id="reflip-btn" hidden>Re-flip</button>
        <button class="btn btn-flip" data-act="flip" id="flip-btn"></button>
      </div>
    </section>
    <div id="skills" hidden></div>
    <div class="tip" id="tip" role="tooltip"></div>
    <div class="fx-layer" id="fx"></div>
  </div>`;
}

// ---------- Info cards: hover on a computer, tap on a phone, hold on a skill

export function wireTips(root, getSkillTip) {
  const tip = root.querySelector("#tip");
  const box = root.querySelector(".battle");
  let holdTimer = 0;
  let held = false;
  const show = (el, html) => {
    tip.innerHTML = html;
    tip.classList.add("on");
    const a = el.getBoundingClientRect();
    const r = box.getBoundingClientRect();
    const t = tip.getBoundingClientRect();
    let x = a.left - r.left + a.width / 2 - t.width / 2;
    x = Math.max(6, Math.min(r.width - t.width - 6, x));
    let y = a.top - r.top - t.height - 8;
    let below = false;
    if (y < 4) {
      y = a.bottom - r.top + 8;
      below = true;
    }
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
    tip.classList.toggle("below", below);
    tip.style.setProperty("--ax", `${a.left - r.left + a.width / 2 - x}px`);
  };
  const hide = () => tip.classList.remove("on");
  const htmlFor = (el) => (el.dataset.skill ? getSkillTip(el.dataset.skill) : el.dataset.tip);
  box.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = e.target.closest("[data-tip],[data-skill]");
    if (el) show(el, htmlFor(el));
  });
  box.addEventListener("pointerout", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = e.target.closest("[data-tip],[data-skill]");
    if (el && !el.contains(e.relatedTarget)) hide();
  });
  box.addEventListener("click", (e) => {
    const el = e.target.closest("[data-tip]");
    if (el && !el.dataset.act) {
      if (tip.classList.contains("on") && tip.dataset.for === el.dataset.tip) hide();
      else {
        show(el, htmlFor(el));
        tip.dataset.for = el.dataset.tip;
      }
      return;
    }
    if (!e.target.closest("#tip")) hide();
  }, true);
  // Hold a skill to read it without casting it.
  box.addEventListener("pointerdown", (e) => {
    const el = e.target.closest("[data-skill]");
    if (!el || e.pointerType === "mouse") return;
    held = false;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      held = true;
      show(el, htmlFor(el));
    }, 420);
  });
  const cancel = () => clearTimeout(holdTimer);
  box.addEventListener("pointerup", cancel);
  box.addEventListener("pointercancel", cancel);
  box.addEventListener("pointerleave", cancel);
  return {
    consumeHold() {
      const h = held;
      held = false;
      return h;
    },
    show,
    hide,
  };
}
