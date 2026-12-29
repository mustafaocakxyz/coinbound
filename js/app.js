/** Coinbound: screens, flow and saving. The fight itself lives in battle.js. */

import { CHARACTERS, getCharacter } from "./characters.js?v=110012";
import { getRelic, getCoin, COINS, HERO_UNLOCKS } from "./relics.js?v=110012";
import { NODE_INFO, openLanes, ROWS, LANES } from "./map.js?v=110012";
import * as R from "./run.js?v=110012";
import * as M from "./meta.js?v=110012";
import { esc, face, pattern, pic, skillCard, relicCard, relicIcon, coinCard, hpBar, goldTag, marksTag, skillTags } from "./parts.js?v=110012";
import { icon } from "./icons.js?v=110012";
import { coinUrl } from "./pixels.js?v=110012";
import { actName } from "./backdrop.js?v=110012";
import { mountBattle, onBattleAct, battleActive, unmountBattle, battleKey } from "./battle.js?v=110012";
import { sfx, setVolume, unlockAudio, setMusic, suspendAudio, resumeAudio } from "./sound.js?v=110012";
import * as fx from "./fx.js?v=110012";
import { MAX_SKILL_LEVEL } from "./progress.js?v=110012";
import * as acct from "./account.js?v=110012";
import { isApp, localOnly, testBuild, readSaved, writeSaved, hideSplash, onBack, onPause } from "./native.js?v=110012";
import { BUILDS, buildById, discover, DISCOVERY_MARKS, HYBRID_MARKS, keystoneFor } from "./builds.js?v=110012";
import { SKILL_OFFERS } from "./catalog.js?v=110012";
import * as EV from "./events.js?v=110012";
import { wideLayout } from "./battle-wide.js?v=110012";

/** A build's name shows only once the player has assembled it. */
function buildName(id) {
  return (S.profile.discovered || []).includes(id) ? buildById(id)?.name : null;
}

const S = {
  profile: M.loadProfile(),
  screen: "home",
  sheet: null,
  t: {}, // what the current screen is in the middle of
  user: null,
  busy: false,
  authError: "",
};

const app = () => document.getElementById("app");
const run = () => S.profile.run;

// ---------- Saving

let pushTimer = null;
function save() {
  if (S.profile.run) checkBuilds();
  M.storeProfile(S.profile);
  writeSaved(M.SAVE_KEY, JSON.stringify(S.profile));
  if (S.user) {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => acct.pushSave(S.profile, S.profile.savedAt).catch(() => {}), 2500);
  }
}

async function settleAccount() {
  if (localOnly()) return;
  try {
    S.user = await acct.sessionUser();
  } catch {
    S.user = null;
  }
  if (!S.user) return;
  try {
    const guestRaw = sessionStorage.getItem("coinbound-guest");
    sessionStorage.removeItem("coinbound-guest");
    const remote = await acct.pullSave();
    const remoteP = remote?.payload?.v === 2 ? M.adoptRemote(remote.payload) : null;
    if (!remoteP && remote?.payload?.slots && !S.profile.legacyClaimed) {
      const coins = remote.payload.slots.filter(Boolean).reduce((sum, h) => sum + (h.coins || 0), 0);
      const gift = Math.min(150, Math.floor(coins / 2));
      if (gift > S.profile.legacy) {
        S.profile.marks += gift - (S.profile.legacy || 0);
        S.profile.legacy = gift;
      }
      S.profile.legacyClaimed = true;
    }
    let guest = null;
    try {
      guest = guestRaw ? M.adoptRemote(JSON.parse(guestRaw)) : null;
    } catch {
      guest = null;
    }
    const weight = (p) => (p ? p.marks + p.unlocked.relics.length * 40 + p.unlocked.heroes.length * 40 + p.stats.runs * 5 : -1);
    const local = S.profile;
    const best = [remoteP, guest, local].sort((a, b) => weight(b) - weight(a) || (b?.savedAt || 0) - (a?.savedAt || 0))[0];
    if (remoteP && best === remoteP && remoteP.savedAt >= (local.savedAt || 0)) S.profile = remoteP;
    else if (best && best !== local) S.profile = best;
    M.storeProfile(S.profile);
    await acct.pushSave(S.profile, S.profile.savedAt);
  } catch {
    /* offline: the phone copy carries on */
  }
  setVolume(S.profile.settings);
  if (!battleActive()) render();
}

// ---------- Rendering

function go(screen, t = {}) {
  S.screen = screen;
  S.t = t;
  S.sheet = null;
  render();
}

/** Landscape (a phone turned sideways, or ?layout=wings on a computer) lays every screen out wide. */
function land() {
  const on = !!wideLayout();
  document.documentElement.classList.toggle("land", on);
  return on;
}

function render() {
  land();
  if (battleActive() && S.screen === "battle") {
    renderSheet();
    return;
  }
  const html = paint();
  app().innerHTML = html + `<div id="sheet-root"></div>`;
  renderSheet();
  const scroller = app().querySelector("[data-scroll-to]");
  if (scroller) {
    const target = scroller.querySelector(scroller.dataset.scrollTo);
    if (target) target.scrollIntoView({ block: "center", inline: "center" });
  }
}

function renderSheet() {
  let root = app().querySelector("#sheet-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "sheet-root";
    app().appendChild(root);
  }
  root.innerHTML = S.sheet ? `<div class="sheet" data-act="sheet-bg"><div class="panel" data-stop>${S.sheet}<button class="btn btn-ghost btn-block" data-act="close">Close</button></div></div>` : "";
}

function showSheet(html) {
  S.sheet = html;
  renderSheet();
}

function paint() {
  switch (S.screen) {
    case "auth": return screenAuth();
    case "email": return screenEmail();
    case "home": return screenHome();
    case "heroes": return screenHeroes();
    case "starter": return screenStarter();
    case "coin": return screenCoinPick();
    case "unlocks": return screenUnlocks();
    case "book": return screenBook();
    case "run": return screenRun();
    case "end": return screenEnd();
    default: return screenHome();
  }
}

/** Inside a run, the screen follows run.at. */
function screenRun() {
  const r = run();
  if (!r) return screenHome();
  R.migrateRun(r);
  switch (r.at) {
    case "map": return screenMap();
    case "reward": return screenReward();
    case "shop": return screenShop();
    case "camp": return screenCamp();
    case "treasure": return screenTreasure();
    case "mint": return screenMint();
    case "forger": return screenForger();
    case "challenge": return screenChallenge();
    case "vault": return screenVault();
    case "victory": return screenVictory();
    case "lap": return screenLap();
    case "event": return screenEvent();
    default: return screenMap();
  }
}

function runBar() {
  const r = run();
  return `<header class="runbar">
    <span class="rb-hero">${pic(r.hero, "xs")}${hpBar(r.hp, r.maxHp, "hp-you")}</span>
    ${goldTag(r.gold)}${r.asc ? `<span class="asc-chip" title="Ascension ${r.asc}">A${r.asc}</span>` : ""}
    <button class="rb-relics" data-act="deck">${r.relics.slice(0, 6).map((id) => relicIcon(id, "sm")).join("")}${r.relics.length > 6 ? `<small>+${r.relics.length - 6}</small>` : ""}<span class="rb-deck">Deck</span></button>
    <button class="icon-btn" data-act="menu" aria-label="Menu">☰</button>
  </header>`;
}

// ---------- Auth

function screenAuth() {
  return `<div class="screen auth centered">
    <div class="logo-block">${logo()}<p class="tagline">Flip coins. Build a monster. Cash out or push on.</p></div>
    <div class="stack">
      <button class="btn btn-gold btn-block" data-act="auth-google" ${S.busy ? "disabled" : ""}>Sign in with Google</button>
      <button class="btn btn-block" data-act="auth-email" ${S.busy ? "disabled" : ""}>Sign in with email</button>
      <button class="btn btn-ghost btn-block" data-act="auth-guest" ${S.busy ? "disabled" : ""}>Play as guest</button>
      ${S.authError ? `<p class="err">${esc(S.authError)}</p>` : ""}
    </div>
  </div>`;
}

function screenEmail() {
  const creating = S.t.create;
  return `<div class="screen auth centered">
    <button class="btn btn-ghost back" data-act="auth">Back</button>
    <h2>${creating ? "Create an account" : "Sign in"}</h2>
    <div class="stack">
      <input id="em" class="field" type="email" autocomplete="username" placeholder="Email" value="${esc(S.t.email || "")}">
      <input id="pw" class="field" type="password" autocomplete="${creating ? "new-password" : "current-password"}" placeholder="Password">
      <button class="btn btn-gold btn-block" data-act="${creating ? "email-up" : "email-in"}" ${S.busy ? "disabled" : ""}>${creating ? "Create account" : "Sign in"}</button>
      <button class="text-link" data-act="email-toggle">${creating ? "I already have an account" : "Create an account"}</button>
      ${S.authError ? `<p class="err">${esc(S.authError)}</p>` : ""}
    </div>
  </div>`;
}

function logo() {
  return `<h1 class="logo">COINBOUND</h1>`;
}

// ---------- Home

function screenHome() {
  const p = S.profile;
  const r = p.run;
  const heroes = CHARACTERS.map((c) => `<span class="home-hero ${M.heroOpen(p, c.id) ? "" : "locked"}">${pic(c.id, "md")}</span>`).join("");
  return `<div class="screen home">
    <div class="home-top">
      ${marksTag(p.marks, "big")}
      ${testBuild() ? `<span class="test-chip">1.1 test</span>` : ""}
      <button class="icon-btn" data-act="menu" aria-label="Menu">☰</button>
    </div>
    <div class="lcol home-l">
    <div class="logo-block">${logo()}<p class="tagline">A roguelite of coin flips and builds.</p></div>
    <div class="home-heroes">${heroes}</div>
    </div>
    <div class="lcol home-r">
    ${p.legacy ? `<p class="gift">Your old heroes left you ${p.legacy} marks. Spend them on unlocks.</p>` : ""}
    <div class="stack home-actions">
      ${r ? `<button class="btn btn-gold btn-block btn-lg" data-act="continue">Continue run<small>${esc(getCharacter(r.hero).name)} · ${esc(actName(r.act))}</small></button>` : `<button class="btn btn-gold btn-block btn-lg" data-act="new-run">New run</button>`}
      <div class="home-row">
        <button class="btn" data-act="unlocks">${icon("gem", "#b48cff")} Unlocks <small>${unlockHint()}</small></button>
        <button class="btn" data-act="book">${icon("map", "#d9c08a")} Builds <small>${(p.discovered || []).length}/${BUILDS.length} found</small></button>
      </div>
    </div>
    <p class="home-stats">Runs ${p.stats.runs} · Wins ${p.stats.wins} · Best ${p.stats.bestAct ? `act ${p.stats.bestAct}` : "—"}</p>
    </div>
  </div>`;
}

function unlockHint() {
  const groups = M.unlockList(S.profile);
  const afford = groups.flatMap((g) => g.rows.concat(g.skills || [])).filter((row) => !row.owned && row.cost <= S.profile.marks).length;
  return afford ? `${afford} within reach` : "";
}

// ---------- New run: hero, starter, coin

function screenHeroes() {
  const i = S.t.i || 0;
  const def = CHARACTERS[i];
  const open = M.heroOpen(S.profile, def.id);
  const dots = CHARACTERS.map((c, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("");
  const mine = BUILDS.filter((b) => b.hero === def.id);
  const found = mine.filter((b) => buildName(b.id));
  const builds = `${found.map((b) => `<span class="tag build">${esc(b.name)}</span>`).join("")}<span class="tag">${found.length}/${mine.length} builds found</span>`;
  return `<div class="screen pick">
    <div class="pick-head"><button class="btn btn-ghost" data-act="home">Back</button><p class="kicker">Choose a hero</p><span></span></div>
    <div class="lbody pk-body"><div class="lcol pk-l">
    <div class="reel">
      <button class="reel-arrow" data-act="hero-prev" aria-label="Previous">‹</button>
      <span class="reel-pic ${open ? "" : "locked"}">${pic(def.id, "xl")}</span>
      <button class="reel-arrow" data-act="hero-next" aria-label="Next">›</button>
    </div>
    <div class="dots">${dots}</div>
    <h2 class="center">${esc(def.name)}</h2>
    <p class="center muted">${def.hp} health · ${def.purse} flips a turn</p>
    </div><div class="lcol pk-r"><div class="lscroll">
    ${def.passive?.name ? `<p class="passive"><b>${esc(def.passive.name)}.</b> ${esc(def.passive.text)}</p>` : ""}
    ${open ? ascPicker(def.id) : ""}
    <div class="skill-list">${def.skills.map((s) => skillCard(s)).join("")}</div>
    <p class="center muted small">${builds}</p>
    </div>
    <div class="pick-foot">
      ${open ? `<button class="btn btn-gold btn-block" data-act="hero-ok">Play ${esc(def.name)}</button>` : `<button class="btn btn-block" data-act="unlocks">${icon("lock")} Unlock for ${HERO_UNLOCKS[def.id]} marks</button>`}
    </div>
    </div></div>
  </div>`;
}

function ascPick(hero) {
  return Math.min(M.ascOpen(S.profile, hero), S.profile.ascPick?.[hero] ?? M.ascOpen(S.profile, hero));
}

function ascPicker(hero) {
  const top = M.ascOpen(S.profile, hero);
  if (!top) return `<p class="asc-note small muted center">Win a run with this hero to open <b>Ascension 1</b>.</p>`;
  const lv = ascPick(hero);
  const rules = R.ASCENSION.slice(1, lv + 1).map((a) => `<li><b>${a.level}</b> ${esc(a.text)}</li>`).join("");
  return `<div class="asc-box">
    <div class="asc-row">
      <button class="pix-step" data-act="asc-down" ${lv <= 0 ? "disabled" : ""} aria-label="Lower">‹</button>
      <div class="asc-level"><small>Ascension</small><b>${lv}</b><small>of ${top}</small></div>
      <button class="pix-step" data-act="asc-up" ${lv >= top ? "disabled" : ""} aria-label="Higher">›</button>
    </div>
    ${lv ? `<ul class="asc-rules">${rules}</ul><p class="small center asc-pay">Marks earned +${Math.round(lv * R.ASC_MARKS * 100)}%</p>` : `<p class="small muted center">Standard run. Raise it for harder rules and more marks.</p>`}
  </div>`;
}

function screenStarter() {
  const choices = S.t.choices;
  const hero = S.t.hero;
  const cards = choices
    .map((id) => {
      const relic = getRelic(id);
      const named = relic.build && buildName(relic.build);
      const build = named ? `<span class="tag build">${esc(named)}</span>` : "";
      return relicCard(id, { act: "starter-pick", data: `data-id="${id}"`, cls: `starter ${S.t.pick === id ? "on" : ""}`, extra: build });
    })
    .join("");
  return `<div class="screen pick">
    <div class="pick-head"><button class="btn btn-ghost" data-act="new-run">Back</button><p class="kicker">Starting relic</p><span></span></div>
    <p class="center muted">Pick one to carry into the run.</p>
    <div class="starters">${cards}</div>
    <div class="pick-foot"><button class="btn btn-gold btn-block" data-act="starter-ok" ${S.t.pick ? "" : "disabled"}>Next</button></div>
  </div>`;
}

function coinsOpen() {
  return COINS.filter((c) => R.coinOpen(S.profile, c));
}

function screenCoinPick() {
  const cards = coinsOpen().map((c) => coinCard(c.id, { act: "coin-pick", data: `data-id="${c.id}"`, cls: S.t.coin === c.id ? "on" : "" })).join("");
  return `<div class="screen pick">
    <div class="pick-head"><button class="btn btn-ghost" data-act="back-starter">Back</button><p class="kicker">Choose your coin</p><span></span></div>
    <div class="stack coins">${cards}</div>
    <div class="pick-foot"><button class="btn btn-gold btn-block" data-act="begin">Begin the run</button></div>
  </div>`;
}

// ---------- Map

function screenMap() {
  const r = run();
  const lanes = openLanes(r.map, r.pos);
  const bossReady = R.bossReady(r);
  const rows = [];
  // Upright the path climbs; sideways it runs left to right, sized to the room there is.
  const wide = land();
  const box = app().getBoundingClientRect();
  const side = Math.min(206, Math.max(160, box.width * 0.22));
  const colW = wide ? Math.max(60, Math.min(124, (box.width - side - 10 - 2 * 16 - 100 - 8) / ROWS)) : 0;
  const laneH = wide ? Math.max(60, Math.min(104, (box.height - 36 - 24 - 84 - 10) / (LANES - 1))) : 0;
  const W = wide ? colW * ROWS + 100 : 300;
  const rowH = 74;
  const H = wide ? laneH * (LANES - 1) + 84 : rowH * (ROWS + 1) + 40;
  const px = (row, lane) => (wide ? 50 + row * colW : 50 + lane * ((W - 100) / (LANES - 1)));
  const py = (row, lane) => (wide ? 42 + lane * laneH : H - 40 - row * rowH);
  const lines = [];
  r.map.rows.forEach((row, ri) =>
    row.forEach((node) => {
      const nexts = ri < ROWS - 1 ? node.next : [0, 1, 2].includes(node.lane) ? [1] : [];
      for (const l of nexts) {
        const ty = ri < ROWS - 1 ? py(ri + 1, l) : py(ROWS, 1);
        const tx = ri < ROWS - 1 ? px(ri + 1, l) : px(ROWS, 1);
        const walked = r.pos && r.trail?.some((t) => t.row === ri && t.lane === node.lane) && ((ri < ROWS - 1 && r.trail.some((t) => t.row === ri + 1 && t.lane === l)) || ri === ROWS - 1);
        lines.push(`<line x1="${px(ri, node.lane)}" y1="${py(ri, node.lane)}" x2="${tx}" y2="${ty}" class="${walked ? "walked" : ""}"/>`);
      }
    })
  );
  r.map.rows.forEach((row, ri) =>
    row.forEach((node) => {
      const here = r.pos && r.pos.row === ri && r.pos.lane === node.lane;
      const visited = r.trail?.some((t) => t.row === ri && t.lane === node.lane);
      const open = !bossReady && ri === (r.pos ? r.pos.row + 1 : 0) && lanes.includes(node.lane);
      rows.push(`<button class="node ${node.type} ${open ? "open" : ""} ${here ? "here" : ""} ${visited ? "visited" : ""}" style="left:${px(ri, node.lane)}px;top:${py(ri, node.lane)}px" ${open ? `data-act="enter" data-lane="${node.lane}"` : "disabled"} aria-label="${NODE_INFO[node.type].name}">${icon(node.type)}</button>`);
    })
  );
  rows.push(`<button class="node boss ${bossReady ? "open" : ""}" style="left:${px(ROWS, 1)}px;top:${py(ROWS, 1)}px" ${bossReady ? `data-act="boss"` : "disabled"} aria-label="Boss">${icon("boss")}</button>`);
  const legend = ["fight", "elite", "event", "shop", "camp", "treasure", "mint", "forger"].map((t) => `<span>${icon(t)}${NODE_INFO[t].name}</span>`).join("");
  return `<div class="screen map">
    ${runBar()}
    <div class="lbody map-body"><div class="lcol map-side">
    <div class="map-head"><p class="kicker">Act ${r.act} of ${R.ACTS}</p><h2>${esc(actName(r.act))}</h2>${r.builds?.length ? `<p class="small muted">Build: ${r.builds.map((id) => `<b class="build-name">${esc(buildById(id).name)}</b>`).join(" + ")}</p>` : ""}</div>
    <div class="map-foot">${bossReady ? `<button class="btn btn-gold btn-block" data-act="boss">Face the boss</button>` : `<p class="small muted center">Tap a glowing stop.</p>`}
      <details class="legend" ${wide ? "open" : ""}><summary>Map key</summary><div>${legend}</div></details>
    </div>
    </div>
    <div class="map-scroll" data-scroll-to=".node.open, .node.here">
      <div class="map-board" style="height:${H}px;width:${W}px">
        <svg width="${W}" height="${H}" class="map-lines">${lines.join("")}</svg>
        ${rows.join("")}
      </div>
    </div>
    </div>
  </div>`;
}

// ---------- After a fight

function screenReward() {
  const r = run();
  const w = r.reward;
  const t = S.t;
  const skillDone = !w.skills.length || t.skillDone;
  const relicDone = !w.relics.length || t.relicDone;
  let body = "";
  if (t.replace) {
    body = `<p class="center">Your deck holds ${R.DECK_MAX} skills. Pick one to replace with <b>${esc(t.replace.base.name)}</b>.</p>
      <div class="skill-list">${r.skills.map((e, i) => skillCard(R.liveSkill(e), { level: e.level, act: "replace", data: `data-i="${i}"` })).join("")}</div>
      <button class="btn btn-ghost btn-block" data-act="replace-cancel">Keep my deck</button>`;
  } else {
    if (!relicDone) body += `<section class="rw-part"><h3>Choose a relic</h3><div class="stack">${w.relics.map((id) => relicCard(id, { act: "take-relic", data: `data-id="${id}"` })).join("")}</div><button class="text-link" data-act="skip-relic">Skip</button></section>`;
    if (!skillDone) body += `<section class="rw-part"><h3>Choose a skill</h3><div class="skill-list">${w.skills.map((s, i) => skillCard(s.base, { act: "take-skill", data: `data-i="${i}"`, cls: s.base.build === r.target ? "lean" : "" })).join("")}</div><button class="text-link" data-act="skip-skill">Skip, take 10 gold</button></section>`;
    if (!relicDone || !skillDone) body = `<div class="rw-parts">${body}</div>`;
    if (skillDone && relicDone) body += `<button class="btn btn-gold btn-block" data-act="reward-done">Onward</button>`;
  }
  const title = w.kind === "boss" ? "The keeper falls" : w.kind === "elite" ? "Elite defeated" : w.kind === "event" ? "The hermit's scrolls" : "Victory";
  return `<div class="screen reward">
    ${runBar()}
    <div class="scroll">
      <h2 class="center">${title}</h2>
      <p class="center">${w.kind === "event" ? "" : goldTag(`+${w.gold}`)}${w.heal ? ` <span class="t heal">+${w.heal} health</span>` : ""}${w.challenge ? ` <span class="t combo">challenge +${w.challenge} gold</span>` : ""}</p>
      ${body}
    </div>
  </div>`;
}

// ---------- Stops

function stopHead(type, sub = "") {
  return `<div class="stop-head">${icon(type)}<div><h2>${NODE_INFO[type].name}</h2>${sub ? `<p class="small muted">${sub}</p>` : ""}</div></div>`;
}

function screenShop() {
  const r = run();
  const st = r.node.stock;
  const sold = new Set(st.sold);
  const skillRows = st.skills
    .map((s, i) => (sold.has(`s${i}`) ? "" : skillCard(s.base, { act: "buy-skill", data: `data-i="${i}"`, extra: `<span class="price ${r.gold < s.price ? "poor" : ""}">${goldTag(s.price)}</span>`, cls: s.base.build === r.target ? "lean" : "" })))
    .join("");
  const relicRows = st.relics
    .map((x, i) => (sold.has(`r${i}`) ? "" : relicCard(x.id, { act: "buy-relic", data: `data-i="${i}"`, extra: `<span class="price ${r.gold < x.price ? "poor" : ""}">${goldTag(x.price)}</span>` })))
    .join("");
  const coin = st.coin && !sold.has("coin") ? coinCard(st.coin.id, { act: "buy-coin", extra: `<span class="price ${r.gold < st.coin.price ? "poor" : ""}">${goldTag(st.coin.price)}</span>` }) : "";
  const reroll = r.rerollsFree > 0 ? "free" : R.SERVICES.reroll;
  return `<div class="screen shop">
    ${runBar()}
    <div class="scroll">
      ${stopHead("shop", "Spend now, or keep gold to cash out later.")}
      <div class="shop-cols">
      ${skillRows ? `<section><h3>Skills</h3><div class="skill-list">${skillRows}</div></section>` : ""}
      ${relicRows || coin ? `<section>${relicRows ? `<h3>Relics</h3><div class="stack">${relicRows}</div>` : ""}
      ${coin ? `<h3>A coin</h3>${coin}` : ""}</section>` : ""}
      <section>
      <h3>Services</h3>
      <div class="services">
        <button class="btn" data-act="svc-heal" ${r.gold < R.SERVICES.heal || r.hp >= r.maxHp ? "disabled" : ""}>Heal 25%<small>${R.SERVICES.heal} gold</small></button>
        <button class="btn" data-act="svc-remove" ${r.gold < R.SERVICES.remove || r.skills.length <= 3 || st.removed ? "disabled" : ""}>Remove a skill<small>${R.SERVICES.remove} gold</small></button>
        <button class="btn" data-act="svc-reroll" ${reroll !== "free" && r.gold < reroll ? "disabled" : ""}>Restock<small>${reroll === "free" ? "free" : `${reroll} gold`}</small></button>
      </div>
      ${S.t.remove ? `<h3>Remove which?</h3><div class="skill-list">${r.skills.map((e, i) => skillCard(R.liveSkill(e), { level: e.level, act: "remove-skill", data: `data-i="${i}"` })).join("")}</div>` : ""}
      <button class="btn btn-gold btn-block shop-leave" data-act="leave">Leave</button>
      </section>
      </div>
    </div>
  </div>`;
}

function screenCamp() {
  const r = run();
  const heal = Math.round(r.maxHp * ((r.asc >= 4 ? 0.2 : 0.3) + (R.runTotals(r).run.campHeal || 0) / 100));
  if (S.t.train) {
    return `<div class="screen camp">${runBar()}<div class="scroll">
      ${stopHead("camp", "Train one skill. Its numbers grow.")}
      <div class="skill-list">${r.skills.map((e, i) => {
        const now = R.liveSkill(e);
        const lv = e.level || 1;
        if (lv >= MAX_SKILL_LEVEL) return skillCard(now, { level: lv, extra: `<em class="rest">max</em>` });
        const next = R.liveSkill({ ...e, level: lv + 1 });
        return skillCard(next, { level: lv + 1, act: "train", data: `data-i="${i}"`, extra: `<em class="go">train</em>` });
      }).join("")}</div>
      <button class="btn btn-ghost btn-block" data-act="camp-back">Back</button>
    </div></div>`;
  }
  return `<div class="screen camp">${runBar()}<div class="scroll">
    ${stopHead("camp", "The fire is warm. Choose one.")}
    <div class="campfire">${icon("camp")}</div>
    <div class="stack camp-acts">
      <button class="btn btn-block btn-lg" data-act="rest" ${r.hp >= r.maxHp ? "disabled" : ""}>Rest<small>Heal ${heal} health</small></button>
      <button class="btn btn-block btn-lg" data-act="camp-train">Train<small>Improve one skill</small></button>
    </div>
  </div></div>`;
}

function screenTreasure() {
  const r = run();
  return `<div class="screen treasure">${runBar()}<div class="scroll">
    ${stopHead("treasure", "Take one.")}
    <div class="stack">${r.node.offers.map((id) => relicCard(id, { act: "take-treasure", data: `data-id="${id}"` })).join("")}</div>
    <button class="text-link" data-act="leave">Leave it</button>
  </div></div>`;
}

function screenMint() {
  const r = run();
  const sel = S.t.sel || [];
  const preview = sel.length === 2 ? R.fuse(r.skills[sel[0]], r.skills[sel[1]]) : null;
  return `<div class="screen mint">${runBar()}<div class="scroll">
    ${stopHead("mint", "Choose two skills. They become one: the longer pattern, both effects.")}
    <div class="skill-list">${r.skills.map((e, i) => skillCard(R.liveSkill(e), { level: e.level, act: "mint-pick", data: `data-i="${i}"`, cls: sel.includes(i) ? "on" : "" })).join("")}</div>
    ${preview ? `<h3>Result</h3>${skillCard(preview.base, { cls: "lean" })}<button class="btn btn-gold btn-block" data-act="mint-ok">Fuse them</button>` : ""}
    <button class="btn btn-ghost btn-block" data-act="leave">Leave</button>
  </div></div>`;
}

function screenForger() {
  const r = run();
  const i = S.t.i;
  const e = i != null ? r.skills[i] : null;
  let tools = "";
  if (e) {
    const p = e.base.pattern;
    const trimmed = p.length > 1 ? { ...R.liveSkill(e), pattern: p.slice(1) } : null;
    const mirrored = { ...R.liveSkill(e), pattern: p.replace(/H/g, "x").replace(/T/g, "H").replace(/x/g, "T") };
    tools = `<h3>Rewrite ${esc(e.base.name)}</h3>
      ${trimmed ? skillCard(trimmed, { act: "forge", data: `data-a="trim"`, extra: `<span class="price ${r.gold < R.FORGE.trim ? "poor" : ""}">${goldTag(R.FORGE.trim)}</span>`, cls: "lean" }) : ""}
      ${skillCard(mirrored, { act: "forge", data: `data-a="mirror"`, extra: `<span class="price ${r.gold < R.FORGE.mirror ? "poor" : ""}">${goldTag(R.FORGE.mirror)}</span>` })}
      <p class="small muted">Trim drops the first coin, so the skill comes up far more often. Mirror swaps heads and tails.</p>`;
  }
  return `<div class="screen forger">${runBar()}<div class="scroll">
    ${stopHead("forger", "Pick a skill to rewrite its coins.")}
    <div class="skill-list">${r.skills.map((x, k) => skillCard(R.liveSkill(x), { level: x.level, act: "forge-pick", data: `data-i="${k}"`, cls: k === i ? "on" : "" })).join("")}</div>
    ${tools}
    <button class="btn btn-ghost btn-block" data-act="leave">Leave</button>
  </div></div>`;
}

function screenChallenge() {
  const r = run();
  const bonus = R.CHALLENGE.gold[r.act - 1];
  return `<div class="screen challenge">${runBar()}<div class="scroll centered">
    ${stopHead("boss", "Before you go in: choose the fight.")}
    <p class="center">Face the keeper as it is, or take on a fiercer one. A challenged keeper has <b>+${Math.round((R.CHALLENGE.hp - 1) * 100)}% health</b> and hits <b>${Math.round((R.CHALLENGE.hit - 1) * 100)}% harder</b>. Beat it for <b>+${bonus} gold</b>.</p>
    <div class="stack">
      <button class="btn btn-block btn-gold" data-act="challenge" data-on="0">Face the keeper</button>
      <button class="btn btn-block btn-fierce" data-act="challenge" data-on="1">Challenge it <small>+${bonus} gold</small></button>
    </div>
  </div></div>`;
}
function screenEvent() {
  const r = run();
  const ev = r.node.event;
  const def = EV.getEvent(ev.id);
  let body;
  if (ev.result) {
    body = `<div class="ev-result">${esc(ev.result)}</div>
      <button class="btn btn-gold btn-block" data-act="${ev.reward ? "event-reward" : "leave"}">${ev.reward ? "See the scrolls" : "Continue"}</button>`;
  } else {
    body = `<div class="stack">${def.options
      .map((o) => {
        const st = EV.optionState(r, ev, o);
        return `<button class="btn btn-block btn-choice" data-act="event-pick" data-o="${o.id}" ${st.ok ? "" : "disabled"}>${esc(o.label)}<small>${esc(st.ok ? o.hint : `${o.hint} ${st.why}.`)}</small></button>`;
      })
      .join("")}</div>`;
  }
  return `<div class="screen event">${runBar()}<div class="scroll ev-wrap">
    <div class="ev-card">
      <div class="ev-art">${icon(`ev-${def.icon}`)}</div>
      <p class="kicker">Unknown stop</p>
      <h2>${esc(def.title)}</h2>
      <p class="ev-text">${esc(def.text)}</p>
    </div>
    <div class="ev-side">${body}</div>
  </div></div>`;
}

function screenVault() {
  const r = run();
  const rate = R.RATES.vault[r.act - 1];
  const half = Math.floor(Math.floor(r.gold / 2) * rate);
  const all = Math.floor(r.gold * rate);
  return `<div class="screen vault">${runBar()}<div class="scroll">
    <h2 class="center">The Vault</h2>
    <p class="center">Act ${r.act} is behind you. Gold turns into marks here at <b>${Math.round(rate * 100)}%</b>. A win pays ${Math.round(R.RATES.win * 100)}%; a fall pays ${Math.round(R.RATES.loss * 100)}% of unbanked gold.</p>
    <div class="vault-sum">${goldTag(r.gold)} <span class="muted">→ up to</span> ${marksTag(all)}${r.banked ? ` <span class="muted small">(${r.banked} banked)</span>` : ""}</div>
    <div class="stack">
      <button class="btn btn-gold btn-block btn-lg" data-act="vault-push">Push on with everything<small>Act ${r.act + 1} pays more</small></button>
      <button class="btn btn-block" data-act="vault-half" ${r.gold < 2 ? "disabled" : ""}>Bank half and push on<small>+${half} marks, safe for good</small></button>
      <button class="btn btn-block btn-danger" data-act="vault-leave">Cash out and end the run<small>+${all} marks now</small></button>
    </div>
  </div></div>`;
}

function screenVictory() {
  const r = run();
  return `<div class="screen victory">${runBar()}<div class="scroll centered">
    <h2 class="center">The Abyss is yours</h2>
    <p class="center">All three keepers have fallen. Take your winnings, or show off your build in a victory lap: harder foes, more gold, and falling costs nothing.</p>
    <div class="stack">
      <button class="btn btn-gold btn-block btn-lg" data-act="lap-go">Victory lap</button>
      <button class="btn btn-block" data-act="crown">Take the winnings<small>${marksTag(R.settle(r, "won").total)}</small></button>
    </div>
  </div></div>`;
}

function screenLap() {
  const r = run();
  return `<div class="screen victory">${runBar()}<div class="scroll centered">
    <h2 class="center">Lap ${r.lap} done</h2>
    <p class="center">The next foe is stronger. Falling still pays everything.</p>
    <div class="stack">
      <button class="btn btn-gold btn-block btn-lg" data-act="lap-go">Next foe</button>
      <button class="btn btn-block" data-act="crown">Retire in glory<small>${marksTag(R.settle(r, "lap").total)}</small></button>
    </div>
  </div></div>`;
}

// ---------- End

function screenEnd() {
  const s = S.t.summary;
  const title = { won: "Victory", lap: "A legend's lap", left: "Cashed out", lost: "Fallen" }[s.how];
  return `<div class="screen end centered">
    <div class="lcol end-l"><h2 class="center">${title}</h2>
    <span class="end-pic">${pic(S.t.hero, "xl")}</span></div>
    <div class="lcol end-r">
    <div class="ledger">
      <p><span>Gold carried</span><b>${s.gold}</b></p>
      <p><span>Turned into marks at</span><b>${Math.round(s.rate * 100)}%</b></p>
      <p><span>From gold</span><b>${s.fromGold}</b></p>
      ${s.banked ? `<p><span>Banked at vaults</span><b>${s.banked}</b></p>` : ""}
      ${s.bonus ? `<p><span>Bosses, elites and finds</span><b>${s.bonus}</b></p>` : ""}
      ${s.asc ? `<p><span>Ascension ${s.asc} bonus</span><b>+${s.ascBonus}</b></p>` : ""}
      <p class="total"><span>Marks earned</span>${marksTag(s.total)}</p>
    </div>
    ${s.opened ? `<div class="asc-open"><small>New challenge</small><b>Ascension ${s.opened} opened</b><span>${esc(R.ASCENSION[s.opened].name)}: ${esc(R.ASCENSION[s.opened].text)}</span></div>` : ""}
    <div class="stack">
      <button class="btn btn-gold btn-block" data-act="unlocks">Spend marks</button>
      <button class="btn btn-block" data-act="home">Home</button>
    </div>
    </div>
  </div>`;
}

// ---------- Unlocks

function screenUnlocks() {
  const p = S.profile;
  const groups = M.unlockList(p)
    .filter((g) => g.rows.length || g.skills?.length)
    .map((g) => {
      const head = g.hero ? `<h3 class="ul-hero">${pic(g.hero, "xs")} ${esc(getCharacter(g.hero).name)}</h3>` : `<h3>${esc(g.title)}</h3>`;
      const rows = g.rows
        .map((row) => {
          let main;
          if (row.kind === "hero") main = `<span class="ul-ico">${pic(row.id, "sm")}</span><span class="rc-body"><span class="rc-name">${esc(getCharacter(row.id).name)}</span><span class="rc-text">A new hero with ${getCharacter(row.id).hp} health.</span></span>`;
          else if (row.kind === "coin") main = `<span class="relic-ico">${icon(`coin-${row.coin.id}`, "#f0c14b")}</span><span class="rc-body"><span class="rc-name">${esc(row.coin.name)}</span><span class="rc-text">${esc(row.coin.text)}</span></span>`;
          else {
            const r = row.relic;
            const named = r.build && buildName(r.build);
            const tag = named ? `<span class="tag build">${esc(named)}</span>` : "";
main = `${relicIcon(r.id)}<span class="rc-body"><span class="rc-name">${esc(r.name)}${["rare", "common"].includes(r.kind) ? ` <small>${r.kind}</small>` : ""} ${tag}</span><span class="rc-text">${esc(r.text)}</span></span>`;
          }
          const btn = row.owned ? `<span class="owned-badge">Owned</span>` : row.needAsc ? `<span class="asc-lock">${icon("lock")}Win Ascension ${row.needAsc}</span>` : `<button class="btn btn-buy" data-act="unlock" data-kind="${row.kind}" data-id="${row.id}" data-cost="${row.cost}" ${p.marks < row.cost ? "disabled" : ""}>${marksTag(row.cost)}</button>`;
          const fresh = (row.relic?.isNew || row.coin?.isNew) && !row.owned ? `<span class="new-badge">New</span>` : "";
          return `<div class="relic-card ul ${row.owned ? "owned" : ""} ${row.needAsc ? "asc-locked" : ""}">${fresh}${main}${btn}</div>`;
        })
        .join("");
      const skills = (g.skills || [])
        .map((row) => {
          const btn = row.owned ? `<span class="owned-badge">Owned</span>` : `<button class="btn btn-buy" data-act="unlock" data-kind="skill" data-id="${row.id}" data-cost="${row.cost}" ${p.marks < row.cost ? "disabled" : ""}>${marksTag(row.cost)}</button>`;
          return skillCard(row.skill, { extra: btn, cls: `ul ${row.owned ? "owned" : ""} ${row.isNew && !row.owned ? "is-new" : ""}` });
        })
        .join("");
      const skillPart = skills ? `<div class="ul-sep"><span>Skills</span></div><div class="skill-list">${skills}</div>` : "";
      return head + (rows ? `<div class="stack">${rows}</div>` : "") + skillPart;
    })
    .join("");
  return `<div class="screen unlocks">
    <div class="pick-head"><button class="btn btn-ghost" data-act="home">Back</button><p class="kicker">Unlocks</p>${marksTag(p.marks)}</div>
    <div class="scroll"><p class="small muted">Everything you unlock joins the pool your runs draw from: relics show up as rewards and in shops, skills as choices after fights. Mix them however you like.</p>${groups}</div>
  </div>`;
}

// ---------- The book of builds

function screenBook() {
  const found = S.profile.discovered || [];
  const groups = ["warrior", "mage", "tank", "archer"]
    .map((hero) => {
      const rows = BUILDS.filter((b) => b.hero === hero)
        .map((b) => {
          if (!found.includes(b.id)) return `<div class="book-card hidden ${b.hybrid ? "hybrid" : ""}"><span class="book-q">?</span><span class="rc-body"><span class="rc-name">${b.hybrid ? "Undiscovered hybrid" : "Undiscovered"}</span><span class="rc-text">${b.hybrid ? `Two ${esc(getCharacter(hero).name.toLowerCase())} builds, crossed.` : `A ${esc(getCharacter(hero).name.toLowerCase())} build waits to be put together.`}</span></span></div>`;
          const key = keystoneFor(b.id);
          return `<div class="book-card">${key ? relicIcon(key.id) : ""}<span class="rc-body"><span class="rc-name">${esc(b.name)}${b.hybrid ? ` <small>hybrid</small>` : ""}</span><span class="rc-text">${esc(b.blurb)}</span>${key ? `<span class="rc-adds">Keystone: ${esc(key.name)}</span>` : ""}</span></div>`;
        })
        .join("");
      return `<h3 class="ul-hero">${pic(hero, "xs")} ${esc(getCharacter(hero).name)}</h3><div class="stack">${rows}</div>`;
    })
    .join("");
  return `<div class="screen unlocks">
    <div class="pick-head"><button class="btn btn-ghost" data-act="home">Back</button><p class="kicker">Builds</p><span class="small muted">${found.length}/${BUILDS.length}</span></div>
    <div class="scroll"><p class="small muted">Builds are not chosen; they happen. When a run's skills and relics come together, the build is named here. Each new one pays ${DISCOVERY_MARKS} marks.</p>${groups}</div>
  </div>`;
}

/** After the kit changes: name any build it now forms. */
function checkBuilds() {
  const r = run();
  if (!r) return;
  const fresh = discover(S.profile, r);
  for (const b of fresh) {
    const pay = b.hybrid ? HYBRID_MARKS : DISCOVERY_MARKS;
    S.profile.marks += pay;
    toast(`<small>${b.hybrid ? "Hybrid discovered" : "Build discovered"}</small><b>${esc(b.name)}</b><span>${esc(b.blurb)}</span><em>+${pay} marks</em>`);
    sfx.relic();
  }
}

function toast(html) {
  let box = document.getElementById("toasts");
  if (!box) {
    box = document.createElement("div");
    box.id = "toasts";
    document.body.appendChild(box);
  }
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = html;
  box.appendChild(el);
  fx.pop(el);
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 400);
  }, 3600);
}

// ---------- Sheets

function deckSheet() {
  const r = run();
  const coin = getCoin(r.coin);
  return `<h3>Deck</h3><div class="skill-list">${r.skills.map((e) => skillCard(R.liveSkill(e), { level: e.level })).join("")}</div>
    <h3>Relics</h3><div class="stack">${r.relics.map((id) => relicCard(id)).join("")}</div>
    <h3>Coin</h3>${coinCard(coin.id)}`;
}

function menuSheet() {
  const set = S.profile.settings;
  const who = S.user ? (S.user.is_anonymous ? "Guest account" : esc(S.user.email || "Signed in")) : "Playing on this device only";
  return `<h3>Settings</h3>
    <label class="slider">Sound effects<input type="range" min="0" max="1" step="0.05" value="${set.sfx}" data-set="sfx"></label>
    <label class="slider">Music<input type="range" min="0" max="1" step="0.05" value="${set.music}" data-set="music"></label>
    ${localOnly() ? `<p class="small muted">${testBuild() ? "Test build: progress is saved in this browser only, apart from the live game." : "Progress is saved on this phone."}</p>` : `<h3>Account</h3><p class="small muted">${who}</p>
    ${S.user && !S.user.is_anonymous ? `<button class="btn btn-block" data-act="sign-out">Sign out</button>` : `<button class="btn btn-block" data-act="auth">Sign in to keep progress on every device</button>`}`}
    ${run() ? `<h3>Run</h3><button class="btn btn-danger btn-block" data-act="abandon">${S.t.abandon ? "Tap again to give up the run" : "Give up this run"}</button>` : ""}`;
}

// ---------- Flow

function startRun(hero, starter, coin) {
  const p = S.profile;
  p.run = R.newRun(p, hero, starter, coin, Math.random, ascPick(hero));
  p.run.trail = [];
  p.stats.runs += 1;
  p.legacy = 0;
  save();
  go("run");
}

function enterBattle(kind, foe) {
  const r = run();
  r.node = { ...(r.node || {}), type: kind, foe };
  r.at = "fight";
  r.lastFoe = foe.id;
  save();
  S.screen = "battle";
  S.sheet = null;
  mountBattle(app(), {
    run: r,
    foe,
    kind,
    showSheet,
    onEnd: (won, hp) => afterBattle(kind, won, hp),
  });
  app().insertAdjacentHTML("beforeend", `<div id="sheet-root"></div>`);
}

function afterBattle(kind, won, hp) {
  unmountBattle();
  const r = run();
  if (!won) {
    if (kind === "lap") return finishRun("lap");
    r.gold = Math.max(0, r.gold);
    return finishRun("lost");
  }
  R.winFight(S.profile, r, kind, hp);
  if (kind === "lap") {
    r.at = "lap";
    r.reward = null;
    save();
    return go("run");
  }
  S.profile.stats.bestAct = Math.max(S.profile.stats.bestAct, r.act);
  save();
  go("run");
}

function finishRun(how) {
  const r = run();
  const summary = R.settle(r, how);
  const p = S.profile;
  p.marks += summary.total;
  p.stats.marksEarned += summary.total;
  if (how === "won" || how === "lap") {
    p.stats.wins += 1;
    summary.opened = M.recordAscension(p, r.hero, r.asc || 0, R.ASC_MAX);
    if (summary.opened) p.ascPick = { ...(p.ascPick || {}), [r.hero]: summary.opened };
  }
  if (how === "lap") p.stats.laps = Math.max(p.stats.laps, r.lap);
  p.stats.bestAct = Math.max(p.stats.bestAct, r.act);
  const hero = r.hero;
  p.run = null;
  save();
  go("end", { summary, hero });
}

function resume() {
  const r = run();
  if (!r) return go("home");
  if (r.at === "fight" && r.node?.foe) return enterBattle(r.node.type, r.node.foe);
  go("run");
}

function enterNode(lane) {
  const r = run();
  r.trail = r.trail || [];
  const type = R.enter(r, lane);
  r.trail.push({ ...r.pos });
  if (type === "fight" || type === "elite") return enterBattle(type, R.foeFor(r, type));
  if (type === "shop") r.node.stock = R.shopStock(S.profile, r);
  if (type === "event") r.node.event = EV.rollEvent(S.profile, r);
  if (type === "treasure") r.node.offers = R.rollRelics(S.profile, r, 2, { rareOdds: 0.55, keystone: r.act >= 2 && !r.keySeen });
  save();
  go("run");
}

function leaveStop() {
  const r = run();
  r.at = "map";
  r.node = null;
  save();
  go("run");
}

// ---------- Input

const HANDLERS = {
  close: () => { S.sheet = null; renderSheet(); },
  "sheet-bg": (el, ev) => { if (ev.target === el) { S.sheet = null; renderSheet(); } },
  menu: () => showSheet(menuSheet()),
  deck: () => showSheet(deckSheet()),
  home: () => go("home"),
  auth: () => { S.authError = ""; go("auth"); },
  "auth-email": () => go("email", { create: false }),
  "email-toggle": () => go("email", { create: !S.t.create, email: document.getElementById("em")?.value }),
  "auth-google": async () => {
    S.busy = true; render();
    try {
      sessionStorage.setItem("coinbound-guest", JSON.stringify(S.profile));
      await acct.signInGoogle();
    } catch (e) {
      S.busy = false; S.authError = e.message || "Google sign-in failed."; render();
    }
  },
  "auth-guest": async () => {
    S.busy = true; render();
    try {
      await acct.signInGuest();
    } catch {
      /* offline is fine: play on the phone */
    }
    S.profile.authSeen = true;
    S.busy = false;
    save();
    go("home");
    settleAccount();
  },
  "email-in": () => emailAuth(false),
  "email-up": () => emailAuth(true),
  "sign-out": async () => { try { await acct.signOutAccount(); } catch {} S.user = null; S.sheet = null; render(); },
  abandon: () => {
    if (!S.t.abandon) { S.t.abandon = true; showSheet(menuSheet()); return; }
    S.sheet = null;
    unmountBattle();
    setMusic("calm");
    finishRun("lost");
  },
  "new-run": () => go("heroes", { i: Math.max(0, CHARACTERS.findIndex((c) => c.id === S.profile.lastHero)) }),
  continue: () => resume(),
  unlocks: () => go("unlocks"),
  book: () => go("book"),
  "hero-prev": () => { S.t.i = (S.t.i + CHARACTERS.length - 1) % CHARACTERS.length; render(); },
  "hero-next": () => { S.t.i = (S.t.i + 1) % CHARACTERS.length; render(); },
  "hero-ok": () => {
    const hero = CHARACTERS[S.t.i || 0].id;
    S.profile.lastHero = hero;
    go("starter", { hero, choices: R.starterChoices(S.profile, hero), pick: null, i: S.t.i });
  },
  "starter-pick": (el) => { S.t.pick = el.dataset.id; render(); },
  "starter-ok": () => {
    if (coinsOpen().length > 1) go("coin", { ...S.t, coin: "plain" });
    else startRun(S.t.hero, S.t.pick, "plain");
  },
  "back-starter": () => go("starter", S.t),
  "coin-pick": (el) => { S.t.coin = el.dataset.id; render(); },
  begin: () => startRun(S.t.hero, S.t.pick, S.t.coin || "plain"),
  unlock: (el) => {
    if (M.buyUnlock(S.profile, el.dataset.kind, el.dataset.id, Number(el.dataset.cost))) {
      sfx.relic();
      save();
      render();
    }
  },
  enter: (el) => enterNode(Number(el.dataset.lane)),
  boss: () => { run().at = "challenge"; save(); go("run"); },
  challenge: (el) => {
    const r = run();
    R.chooseChallenge(r, el.dataset.on === "1");
    r.node = { type: "boss" };
    enterBattle("boss", R.foeFor(r, "boss"));
  },
  "take-relic": (el) => { R.gainRelic(run(), el.dataset.id); sfx.relic(); S.t.relicDone = true; save(); render(); },
  "skip-relic": () => { S.t.relicDone = true; render(); },
  "take-skill": (el) => {
    const r = run();
    const s = r.reward.skills[Number(el.dataset.i)];
    if (r.skills.length >= R.DECK_MAX) { S.t.replace = s; render(); return; }
    R.takeSkill(r, s);
    S.t.skillDone = true; save(); render();
  },
  replace: (el) => { R.takeSkill(run(), S.t.replace, Number(el.dataset.i)); S.t.replace = null; S.t.skillDone = true; save(); render(); },
  "replace-cancel": () => { S.t.replace = null; render(); },
  "skip-skill": () => { const r = run(); r.gold += 10; S.t.skillDone = true; save(); render(); },
  "reward-done": () => { R.afterReward(run()); save(); go("run"); },
  leave: () => leaveStop(),
  "event-pick": (el) => {
    const r = run();
    const before = r.relics.length;
    const ev = EV.chooseEvent(S.profile, r, el.dataset.o);
    if (!ev) return;
    if (r.relics.length > before) sfx.relic();
    else sfx.gold();
    save();
    checkBuilds();
    render();
  },
  "event-reward": () => {
    const r = run();
    r.reward = r.node.event.reward;
    r.at = "reward";
    save();
    go("run", {});
  },
  "asc-up": () => { const h = CHARACTERS[S.t.i || 0].id; S.profile.ascPick = { ...(S.profile.ascPick || {}), [h]: Math.min(M.ascOpen(S.profile, h), ascPick(h) + 1) }; save(); render(); },
  "asc-down": () => { const h = CHARACTERS[S.t.i || 0].id; S.profile.ascPick = { ...(S.profile.ascPick || {}), [h]: Math.max(0, ascPick(h) - 1) }; save(); render(); },
  "buy-skill": (el) => {
    const r = run();
    const i = Number(el.dataset.i);
    const item = r.node.stock.skills[i];
    if (r.gold < item.price) return;
    if (r.skills.length >= R.DECK_MAX) { showSheet(`<p>Your deck is full (${R.DECK_MAX}). Remove a skill first with the service below.</p>`); return; }
    r.gold -= item.price;
    R.takeSkill(r, { base: item.base, level: 1 });
    r.node.stock.sold.push(`s${i}`);
    sfx.gold(3); save(); render();
  },
  "buy-relic": (el) => {
    const r = run();
    const i = Number(el.dataset.i);
    const item = r.node.stock.relics[i];
    if (r.gold < item.price) return;
    r.gold -= item.price;
    R.gainRelic(r, item.id);
    r.node.stock.sold.push(`r${i}`);
    sfx.relic(); save(); render();
  },
  "buy-coin": () => {
    const r = run();
    const c = r.node.stock.coin;
    if (r.gold < c.price) return;
    r.gold -= c.price;
    r.coin = c.id;
    r.node.stock.sold.push("coin");
    sfx.gold(4); save(); render();
  },
  "svc-heal": () => {
    const r = run();
    if (r.gold < R.SERVICES.heal) return;
    r.gold -= R.SERVICES.heal;
    r.hp = Math.min(r.maxHp, r.hp + Math.round(r.maxHp * 0.25));
    sfx.heal(); save(); render();
  },
  "svc-remove": () => { S.t.remove = true; render(); },
  "remove-skill": (el) => {
    const r = run();
    if (r.gold < R.SERVICES.remove || r.skills.length <= 3) return;
    r.gold -= R.SERVICES.remove;
    r.skills.splice(Number(el.dataset.i), 1);
    r.node.stock.removed = true;
    S.t.remove = false; save(); render();
  },
  "svc-reroll": () => {
    const r = run();
    if (r.rerollsFree > 0) r.rerollsFree -= 1;
    else if (r.gold >= R.SERVICES.reroll) r.gold -= R.SERVICES.reroll;
    else return;
    const removed = r.node.stock.removed;
    r.node.stock = R.shopStock(S.profile, r);
    r.node.stock.removed = removed;
    save(); render();
  },
  rest: () => { const r = run(); R.campRest(r); sfx.heal(); r.at = "map"; r.node = null; save(); go("run"); },
  "camp-train": () => { S.t.train = true; render(); },
  "camp-back": () => { S.t.train = false; render(); },
  train: (el) => { const r = run(); R.campTrain(r, Number(el.dataset.i)); sfx.relic(); r.at = "map"; r.node = null; save(); go("run"); },
  "take-treasure": (el) => { R.gainRelic(run(), el.dataset.id); sfx.relic(); leaveStop(); },
  "mint-pick": (el) => {
    const i = Number(el.dataset.i);
    const sel = S.t.sel || [];
    S.t.sel = sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i].slice(-2);
    render();
  },
  "mint-ok": () => {
    const r = run();
    const [a, b] = S.t.sel;
    const fused = R.fuse(r.skills[a], r.skills[b]);
    r.skills = r.skills.filter((_, k) => k !== a && k !== b);
    r.skills.push(fused);
    sfx.relic();
    leaveStop();
  },
  "forge-pick": (el) => { S.t.i = Number(el.dataset.i); render(); },
  forge: (el) => {
    const r = run();
    if (R.forge(r, S.t.i, el.dataset.a)) { sfx.armor(); leaveStop(); }
  },
  "vault-push": () => { R.nextAct(run()); run().trail = []; save(); go("run"); },
  "vault-half": () => { const r = run(); R.bank(r, 0.5); R.nextAct(r); r.trail = []; sfx.gold(5); save(); go("run"); },
  "vault-leave": () => finishRun("left"),
  "lap-go": () => { const r = run(); r.node = { type: "lap" }; enterBattle("lap", R.foeFor(r, "lap")); },
  crown: () => finishRun(run().lap > 0 ? "lap" : "won"),
};

async function emailAuth(create) {
  const email = document.getElementById("em")?.value.trim();
  const pass = document.getElementById("pw")?.value;
  if (!email || !pass) { S.authError = "Enter an email and a password."; render(); return; }
  S.busy = true; S.authError = ""; S.t.email = email; render();
  try {
    if (create) await acct.signUpAccount(email, pass);
    else await acct.signInAccount(email, pass);
    S.profile.authSeen = true;
    S.busy = false;
    save();
    go("home");
    settleAccount();
  } catch (e) {
    S.busy = false;
    S.authError = e.message || "That did not work.";
    render();
  }
}

async function onClick(ev) {
  unlockAudio();
  const el = ev.target.closest("[data-act]");
  if (!el || el.disabled || el.getAttribute("aria-disabled") === "true" && el.dataset.act !== "cast") return;
  const act = el.dataset.act;
  if (battleActive() && !["menu", "close", "sheet-bg", "abandon", "sign-out", "auth"].includes(act)) {
    if (await onBattleAct(act, el)) return;
  }
  const fn = HANDLERS[act];
  if (!fn) return;
  if (!["call", "flip"].includes(act)) sfx.tap();
  fn(el, ev);
}

function onInput(ev) {
  const key = ev.target.dataset?.set;
  if (!key) return;
  S.profile.settings[key] = Number(ev.target.value);
  setVolume(S.profile.settings);
  save();
}

/** Android's back button. Returns false when the app should close. */
function goBack() {
  if (S.sheet) {
    S.sheet = null;
    renderSheet();
    return true;
  }
  if (battleActive()) {
    showSheet(menuSheet());
    return true;
  }
  if (S.screen === "home") return false;
  if (S.screen === "run" || S.screen === "end") {
    go("home");
    return true;
  }
  if (S.screen === "starter") return go("heroes", { i: S.t.i || 0 }), true;
  if (S.screen === "coin") return go("starter", S.t), true;
  go("home");
  return true;
}

export async function boot() {
  if (isApp()) {
    const saved = await readSaved(M.SAVE_KEY);
    if (saved) {
      try {
        localStorage.setItem(M.SAVE_KEY, saved);
      } catch {
        /* the profile is read from the phone's storage next launch too */
      }
      S.profile = M.loadProfile();
    }
    S.profile.authSeen = true;
    document.documentElement.classList.add("app");
    onBack(goBack);
  }
  if (testBuild()) S.profile.authSeen = true;
  onPause((away) => (away ? suspendAudio() : resumeAudio()));

  const root = app();
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  window.addEventListener("keydown", (ev) => {
    if (ev.target.tagName === "INPUT" || S.sheet) return;
    if (battleActive() && battleKey(ev.key.toLowerCase())) {
      unlockAudio();
      ev.preventDefault();
    }
  });
  setVolume(S.profile.settings);
  S.screen = S.profile.authSeen ? "home" : "auth";
  let wasLand = land();
  const relayout = () => {
    if (land() === wasLand) return;
    wasLand = !wasLand;
    if (!battleActive()) render();
  };
  matchMedia("(orientation: landscape) and (max-height: 560px)").addEventListener("change", relayout);
  let sizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(sizeTimer);
    sizeTimer = setTimeout(() => {
      // The sideways map is drawn to fit the screen, so it is redrawn when the window changes size.
      if (!battleActive() && S.screen === "run" && run()?.at === "map" && land() && !S.sheet) render();
    }, 160);
  });
  render();
  hideSplash();
  settleAccount().then(() => {
    if (S.user && S.screen === "auth") {
      S.profile.authSeen = true;
      save();
      go("home");
    }
  });
}
