/** Small shared pieces of markup: coins, skills, relics, bars. */

import { coinUrl, portrait } from "./pixels.js?v=208";
import { icon } from "./icons.js?v=208";
import { getRelic, getCoin } from "./relics.js?v=208";
import { EFFECTS } from "./effects.js?v=208";

export function esc(text) {
  return String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function face(f, cls = "") {
  return `<img class="face ${cls}" src="${coinUrl(f)}" alt="${f === "H" ? "Heads" : "Tails"}" draggable="false">`;
}

export function pattern(p, cls = "") {
  return `<span class="pattern ${cls}">${[...p].map((f) => face(f)).join("")}</span>`;
}

export function pic(id, cls = "") {
  return `<span class="pic ${cls}">${portrait(id)}</span>`;
}

const PILL = {
  burn: "Burn", bleed: "Bleed", poison: "Poison", weak: "Weak", expose: "Expose",
  steal: "Steal", jinx: "Jinx", seal: "Seal",
};

/** What a skill does at a glance: numbers and effects it applies, as pills. */
export function skillTags(s) {
  const tags = [];
  if (s.damage) tags.push(`<b class="t dmg">${s.damage} dmg</b>`);
  if (s.armor) tags.push(`<b class="t armor">${s.armor} armor</b>`);
  if (s.heal) tags.push(`<b class="t heal">heal ${s.heal}</b>`);
  if (s.lifesteal) tags.push(`<b class="t heal">lifesteal</b>`);
  for (const [k, v] of Object.entries(s.foe || {})) {
    const n = Array.isArray(v) ? `${v[0]}×${v[1]}` : v;
    tags.push(`<b class="t ${k}">${PILL[k] || k} ${n}</b>`);
  }
  for (const [k, v] of Object.entries(s.self || {})) {
    if (k === "focus") tags.push(`<b class="t focus">focus</b>`);
    else tags.push(`<b class="t ${k}">${k} ${Array.isArray(v) ? `${v[0]}×${v[1]}` : v}</b>`);
  }
  return tags.join("");
}

const STACK = {
  burn: (n) => `for each burn stack on the foe`,
  poison: (n) => `for each poison stack on the foe`,
  bleed: (n) => `for each point of bleed on the foe`,
  thorns: (n) => `for each thorn stack you have`,
  armor: (n) => `for each point of armor you have`,
};
const STACK_NAME = { burn: "burn on the foe", poison: "poison on the foe", bleed: "bleed on the foe", thorns: "your thorns", armor: "your armor" };

/** The rules a skill carries beyond its pills, written out like a relic's text. */
export function skillDesc(s) {
  const lines = [];
  if (s.damageFromArmor) lines.push(`Deals damage equal to ${Math.round(s.damageFromArmor.ratio * 100)}% of your armor (at least ${s.damageFromArmor.min}).`);
  for (const [k, v] of Object.entries(s.damagePer || {})) lines.push(`Deals ${v} extra damage ${STACK[k]?.(v) || `for each ${k}`}.`);
  for (const [k, v] of Object.entries(s.consume || {})) lines.push(`Spends all ${STACK_NAME[k] || k} and deals ${v} damage for each stack spent.`);
  if (s.bonusIfExposed) lines.push(`Deals ${s.bonusIfExposed} extra damage if the foe is exposed.`);
  if (s.bonusIfBleeding) lines.push(`Deals ${s.bonusIfBleeding} extra damage if the foe is bleeding.`);
  if (s.bonusIfRegen) lines.push(`Deals ${s.bonusIfRegen} extra damage while you have regen.`);
  if (s.fused) lines.push(`Fused from ${s.fused.join(" and ")}.`);
  return lines.join(" ");
}

/** One layout for a skill everywhere: coins, name and pills on one line; any rule written underneath. */
export function skillInner(s, { level = 1, coins = null } = {}) {
  const lv = level > 1 ? `<i class="lv">+${level - 1}</i>` : "";
  const desc = skillDesc(s);
  return `<span class="sk-main">
      <span class="sk-top">${coins ?? pattern(s.pattern)}<span class="sk-name">${esc(s.name)}${lv}</span><span class="sk-tags">${skillTags(s)}</span></span>
      ${desc ? `<span class="sk-desc">${esc(desc)}</span>` : ""}
    </span>`;
}

export function skillCard(s, { level = 1, extra = "", cls = "", act = "", data = "" } = {}) {
  const tag = act ? `button data-act="${act}" ${data}` : "div";
  const end = act ? "button" : "div";
  return `<${tag} class="skill-card ${cls}">
    ${skillInner(s, { level })}
    ${extra}
  </${end}>`;
}

export function relicIcon(id, cls = "") {
  const r = getRelic(id);
  if (!r) return "";
  return `<span class="relic-ico ${r.kind} ${cls}">${icon(r.icon, r.tint)}</span>`;
}

export function relicCard(id, { act = "", data = "", extra = "", cls = "" } = {}) {
  const r = getRelic(id);
  if (!r) return "";
  const kind = r.kind === "keystone" ? "Keystone" : r.kind === "rare" ? "Rare" : r.kind === "starter" ? "Starter" : "Common";
  const tag = act ? `button data-act="${act}" ${data}` : "div";
  const end = act ? "button" : "div";
  return `<${tag} class="relic-card ${r.kind} ${cls}">
    ${relicIcon(id)}
    <span class="rc-body"><span class="rc-name">${esc(r.name)} <small>${kind}</small></span><span class="rc-text">${esc(r.text)}</span></span>
    ${extra}
  </${end}>`;
}

export function coinCard(id, { act = "", data = "", extra = "", cls = "" } = {}) {
  const c = getCoin(id);
  const tag = act ? `button data-act="${act}" ${data}` : "div";
  const end = act ? "button" : "div";
  return `<${tag} class="relic-card coin ${cls}">
    <span class="relic-ico">${icon("coin", "#f0c14b")}</span>
    <span class="rc-body"><span class="rc-name">${esc(c.name)}</span><span class="rc-text">${esc(c.text)}</span></span>
    ${extra}
  </${end}>`;
}

export function hpBar(hp, max, cls = "") {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<span class="hpbar ${cls} ${pct <= 30 ? "low" : ""}"><i style="width:${pct}%"></i><em>${Math.max(0, hp)}/${max}</em></span>`;
}

export function goldTag(n, cls = "") {
  return `<span class="gold ${cls}">${icon("coin", "#f0c14b")}<b>${n}</b></span>`;
}

export function marksTag(n, cls = "") {
  return `<span class="marks ${cls}">${icon("gem", "#b48cff")}<b>${n}</b></span>`;
}

export function effectHint(id) {
  return EFFECTS[id]?.rule || "";
}
