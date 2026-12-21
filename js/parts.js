/** Small shared pieces of markup: coins, skills, relics, bars. */

import { coinUrl, portrait } from "./pixels.js?v=203";
import { icon } from "./icons.js?v=203";
import { getRelic, getCoin } from "./relics.js?v=203";
import { EFFECTS } from "./effects.js?v=203";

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

/** What a skill does, as short tags. */
export function skillTags(s) {
  const tags = [];
  if (s.damage) tags.push(`<b class="t dmg">${s.damage} dmg</b>`);
  if (s.damageFromArmor) tags.push(`<b class="t dmg">armor×${s.damageFromArmor.ratio}</b>`);
  if (s.armor) tags.push(`<b class="t armor">${s.armor} armor</b>`);
  if (s.heal) tags.push(`<b class="t heal">heal ${s.heal}</b>`);
  if (s.lifesteal) tags.push(`<b class="t heal">lifesteal</b>`);
  for (const [k, v] of Object.entries(s.foe || {})) {
    const n = Array.isArray(v) ? `${v[0]}×${v[1]}` : typeof v === "number" ? v : v;
    tags.push(`<b class="t ${k}">${PILL[k] || k} ${n}</b>`);
  }
  for (const [k, v] of Object.entries(s.self || {})) {
    if (k === "focus") tags.push(`<b class="t focus">focus</b>`);
    else tags.push(`<b class="t ${k}">${k} ${Array.isArray(v) ? `${v[0]}×${v[1]}` : v}</b>`);
  }
  const per = (obj, word) => Object.entries(obj || {}).forEach(([k, v]) => tags.push(`<b class="t combo">+${v} per ${k}${word}</b>`));
  per(s.damagePer, "");
  per(s.consume, ", spends");
  if (s.bonusIfExposed) tags.push(`<b class="t combo">+${s.bonusIfExposed} if exposed</b>`);
  if (s.bonusIfBleeding) tags.push(`<b class="t combo">+${s.bonusIfBleeding} if bleeding</b>`);
  if (s.bonusIfRegen) tags.push(`<b class="t combo">+${s.bonusIfRegen} with regen</b>`);
  return tags.join("");
}

export function skillCard(s, { level = 1, extra = "", cls = "", act = "", data = "" } = {}) {
  const lv = level > 1 ? `<i class="lv">+${level - 1}</i>` : "";
  const tag = act ? `button data-act="${act}" ${data}` : "div";
  const end = act ? "button" : "div";
  return `<${tag} class="skill-card ${cls}">
    ${pattern(s.pattern)}
    <span class="sk-body"><span class="sk-name">${esc(s.name)}${lv}</span><span class="sk-tags">${skillTags(s)}</span></span>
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
