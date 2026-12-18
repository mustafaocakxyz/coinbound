'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

for (const f of ['data.js', 'engine.js', 'ai.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), { filename: f });
}
const HAT = globalThis.HAT;

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERT: ' + msg);
}

function battle(p, e, extra) {
  return HAT.createBattle(Object.assign({
    playerId: p,
    enemyId: e,
    slop: 0,
    rng: function () { return 0.1; }
  }, extra || {}));
}

function toss(b, faces) {
  b.faceQueue = faces.slice();
  for (var i = 0; i < faces.length; i++) HAT.act(b, { type: 'toss' });
}

// Collector is 14.
(function () {
  var b = battle('rowan', 'pip');
  var max = b.enemy.maxHp;
  toss(b, ['T', 'T']);
  var r = HAT.act(b, { type: 'cast' });
  assert(r.ok, 'cast ok');
  assert(b.enemy.hp === max - 14, 'collector damage ' + b.enemy.hp);
  assert(b.player.callsLeft === 1, 'one call left');
  assert(b.active === 'player', 'still player');
  toss(b, ['T']);
  HAT.act(b, { type: 'cast' });
  assert(b.active === 'enemy', 'second call ends turn');
  assert(b.enemy.hp === max - 14 - 7, 'debt cut 7');
})();

// Scrap refund once.
(function () {
  var b = battle('rowan', 'pip');
  var max = b.player.tossesMax;
  toss(b, ['H']);
  assert(b.player.tosses === max - 1, 'spent');
  HAT.act(b, { type: 'scrap' });
  assert(b.player.tosses === max, 'refund');
  assert(b.player.sequence.length === 0, 'cleared');
  toss(b, ['T']);
  HAT.act(b, { type: 'scrap' });
  assert(b.player.tosses === max - 1, 'no second refund');
})();

// Pip does not refund.
(function () {
  var b = battle('pip', 'rowan');
  var max = b.player.tossesMax;
  toss(b, ['H']);
  HAT.act(b, { type: 'scrap' });
  assert(b.player.tosses === max - 1, 'pip no refund');
})();

// Guard absorbs.
(function () {
  var b = battle('rowan', 'ox');
  b.enemy.guard = 10;
  toss(b, ['T', 'T']);
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.guard === 0, 'guard broken');
  assert(b.enemy.hp === b.enemy.maxHp - 4, '4 through');
})();

// Salvage a brick back to Collector.
(function () {
  var b = battle('rowan', 'pip');
  toss(b, ['T', 'T', 'H']);
  assert(HAT.assess(b.player).brick, 'brick');
  HAT.act(b, { type: 'scrap' });
  assert(HAT.exactSkill(b.player).id === 'collector', 'back to collector');
})();

// Bleed ticks on their start, not on the cast.
(function () {
  var b = battle('rowan', 'pip');
  var hp = b.enemy.maxHp;
  toss(b, ['T', 'H', 'T']);
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.hp === hp - 16, 'ledger only');
  assert(b.enemy.bleed && b.enemy.bleed.turns === 3, 'bleed armed');
  HAT.act(b, { type: 'end' });
  assert(b.active === 'enemy', 'their turn');
  assert(b.enemy.hp === hp - 16 - 4, 'bleed ticked');
  assert(b.enemy.bleed.turns === 2, 'duration dropped');
})();

// Last wager then death.
(function () {
  var b = battle('rowan', 'pip');
  b.enemy.hp = 5;
  toss(b, ['T', 'T']);
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.hp === 1, 'wager');
  assert(!b.over, 'not over');
  b.player.sequence = ['T', 'T'];
  HAT.act(b, { type: 'cast' });
  assert(b.over && b.winner === 'player', 'second hit kills');
})();

// Story queen phases once.
(function () {
  var b = battle('rowan', 'iskra', { storyBoss: true });
  assert(b.enemy.storyBoss, 'boss');
  assert(b.enemy.maxHp === 146, 'boss hp');
  b.enemy.hp = 10;
  b.player.sequence = ['T', 'T'];
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.phase2, 'phased');
  assert(b.enemy.hp > 1, 'stood up ' + b.enemy.hp);
  assert(!b.over, 'lives');
  b.enemy.hp = 4;
  b.player.sequence = ['T', 'T'];
  HAT.act(b, { type: 'cast' });
  assert(b.over && b.winner === 'player', 'no second mercy');
})();

// Echo 40% of 7 = 3.
(function () {
  var b = battle('hollow', 'pip');
  var hp = b.enemy.maxHp;
  toss(b, ['T']);
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.hp === hp - 7 - 2, 'echo ' + (hp - b.enemy.hp));
  assert(b.player.echoUsed, 'echo spent');
})();

// Bull second horn is +8, and ends the turn.
(function () {
  var b = battle('ox', 'pip');
  var hp = b.enemy.maxHp;
  toss(b, ['T']);
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.hp === hp - 10, 'horn');
  assert(b.active === 'player', 'call left');
  toss(b, ['T']);
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.hp === hp - 10 - 18, 'bull horn ' + (hp - b.enemy.hp));
  assert(b.active === 'enemy', 'turn ended');
})();

// Vesper last word pierces.
(function () {
  var b = battle('vesper', 'ox');
  b.enemy.guard = 20;
  b.player.sequence = ['T', 'T', 'T', 'T'];
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.guard === 20, 'guard ignored');
  assert(b.enemy.hp === b.enemy.maxHp - 36, '36 pierce got ' + (b.enemy.maxHp - b.enemy.hp));
})();

// Vesper len1 penalty.
(function () {
  var b = battle('vesper', 'pip');
  b.player.sequence = ['T'];
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.maxHp - b.enemy.hp === 4, 'snub 4');
})();

// Sleight and crown.
(function () {
  var b = battle('ash', 'pip');
  HAT.act(b, { type: 'sleight', face: 'H' });
  HAT.act(b, { type: 'toss' });
  assert(b.player.sequence.join('') === 'H', 'sleight heads');
  var q = battle('iskra', 'pip');
  q.player.sequence = ['T', 'H'];
  HAT.act(q, { type: 'crown', index: 1 });
  assert(q.player.sequence.join('') === 'TT', 'rewritten');
  assert(!HAT.act(q, { type: 'crown', index: 0 }).ok, 'once');
})();

// Both faces: tithe + edict.
(function () {
  var b = battle('iskra', 'pip');
  var hp = b.enemy.maxHp;
  b.player.sequence = ['T'];
  HAT.act(b, { type: 'cast' });
  b.player.sequence = ['H'];
  HAT.act(b, { type: 'cast' });
  assert(b.active === 'enemy', 'ended');
  assert(b.player.guard === 7 + 8, 'edict + faces guard ' + b.player.guard);
  assert(hp - b.enemy.hp === 7 + 6, 'tithe + true ' + (hp - b.enemy.hp));
})();

// Weak does not cut the same turn, does cut their next call.
(function () {
  var b = battle('pip', 'rowan');
  b.player.sequence = ['T', 'H'];
  var hp = b.enemy.maxHp;
  HAT.act(b, { type: 'cast' });
  var afterSand = hp - b.enemy.hp;
  assert(afterSand === 11, 'sand 11');
  b.player.sequence = ['T', 'T'];
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.maxHp - b.enemy.hp === 11 + 14, 'same turn not reduced');
  assert(b.active === 'enemy', 'enemy turn');
  assert(HAT.statusOn(b.enemy.weak), 'weak is on');
  b.enemy.sequence = ['T'];
  b.player.guard = 0;
  var php = b.player.hp;
  HAT.act(b, { type: 'cast' });
  var dealt = php - b.player.hp;
  assert(dealt === Math.round(7 * 0.75), 'weakened debt ' + dealt);
})();

// Salt heals on the third heads-led call.
(function () {
  var b = battle('brine', 'pip');
  b.player.hp = 100;
  b.player.sequence = ['H'];
  HAT.act(b, { type: 'cast' });
  assert(b.player.salt === 1, 'salt 1');
  b.player.sequence = ['H', 'H'];
  HAT.act(b, { type: 'cast' });
  assert(b.active === 'enemy', 'turn passed');
  assert(b.player.salt === 2, 'salt persists');
  // finish enemy quickly
  HAT.act(b, { type: 'end' });
  assert(b.active === 'player', 'back');
  var hp = b.player.hp;
  b.player.sequence = ['H'];
  HAT.act(b, { type: 'cast' });
  assert(b.player.salt === 0, 'broke');
  assert(b.player.hp === Math.min(b.player.maxHp, hp + 8), 'healed');
})();

// Pip short odds.
(function () {
  var b = battle('pip', 'ox');
  b.player.sequence = ['T'];
  HAT.act(b, { type: 'cast' });
  assert(b.enemy.maxHp - b.enemy.hp === 9, 'jab 9');
})();

// AI finishes fights.
(function () {
  var t0 = Date.now();
  var nodes = 0;
  var samples = 0;
  HAT.ROSTER.forEach(function (id) {
    if (id === 'rowan') return;
    var b = HAT.createBattle({
      playerId: 'rowan',
      enemyId: id,
      slop: 0.1,
      storyBoss: id === 'iskra',
      rng: Math.random
    });
    var guard = 0;
    while (!b.over && guard++ < 800) {
      var n0 = HAT._lastNodes || 0;
      var action = HAT.decide(b);
      samples++;
      nodes += HAT._lastNodes || 0;
      var res = HAT.act(b, action);
      assert(res.ok, 'ai act ' + action.type + ' vs ' + id);
      if (b[b.active] && b[b.active].callsLeft < 0) throw new Error('calls');
    }
    assert(b.over, id + ' fight ended');
    assert(b.player.hp >= 0 && b.enemy.hp >= 0, 'hp');
    assert(!Number.isNaN(b.player.hp + b.enemy.hp), 'nan');
  });
  var ms = Date.now() - t0;
  console.log('Smoke fights ok in ' + ms + 'ms, avg nodes ' + Math.round(nodes / samples));
})();

function runFight(p, e, opts) {
  var b = HAT.createBattle(Object.assign({
    playerId: p,
    enemyId: e,
    slop: opts.slop,
    storyBoss: !!opts.storyBoss,
    rng: Math.random
  }));
  var steps = 0;
  var casts = { player: [], enemy: [] };
  var safety = 0;
  while (!b.over && safety++ < 2500) {
    var side = b.active;
    var before = b[side].castsThisTurn.length;
    var action = HAT.decide(b);
    var res = HAT.act(b, action);
    if (!res.ok) throw new Error(p + ' vs ' + e + ' bad ' + action.type);
    steps++;
    if (action.type === 'cast') casts[side].push(b[side].castsThisTurn[b[side].castsThisTurn.length - 1] || before);
  }
  if (!b.over) throw new Error('timeout ' + p + ' vs ' + e);
  return {
    winner: b.winner,
    rounds: b.round,
    steps: steps,
    php: b.player.hp,
    ehp: b.enemy.hp,
    pdmg: b.stats.player.damage,
    edmg: b.stats.enemy.damage,
    pCasts: b.stats.player.casts,
    eCasts: b.stats.enemy.casts,
    pLong: b.stats.player.longest,
    eLong: b.stats.enemy.longest
  };
}

var N = 24;
var rows = [];
HAT.ROSTER.forEach(function (id) {
  if (id === 'rowan') return;
  var wins = 0;
  var rounds = 0;
  var steps = 0;
  var pd = 0;
  var ed = 0;
  var pLenHits = 0;
  var eLenHits = 0;
  var castsP = 0;
  var castsE = 0;
  for (var i = 0; i < N; i++) {
    var storySlop = { pip: 0.12, ox: 0.16, brine: 0.12, ash: 0.08, vesper: 0.1, hollow: 0.05, iskra: 0.03 };
    var r = runFight('rowan', id, { slop: storySlop[id], storyBoss: id === 'iskra' });
    if (r.winner === 'player') wins++;
    rounds += r.rounds;
    steps += r.steps;
    pd += r.pdmg;
    ed += r.edmg;
    pLenHits += r.pLong;
    eLenHits += r.eLong;
    castsP += r.pCasts;
    castsE += r.eCasts;
  }
  rows.push({
    vs: id,
    win: Math.round(100 * wins / N) + '%',
    rounds: (rounds / N).toFixed(1),
    steps: Math.round(steps / N),
    rowanDmg: Math.round(pd / N),
    foeDmg: Math.round(ed / N),
    casts: (castsP / N).toFixed(1) + '/' + (castsE / N).toFixed(1),
    longest: (pLenHits / N).toFixed(1) + '/' + (eLenHits / N).toFixed(1)
  });
});
console.table(rows);

if (process.argv.indexOf('--sample') >= 0) {
  var b = HAT.createBattle({ playerId: 'rowan', enemyId: 'pip', slop: 0.2 });
  var safety = 0;
  while (!b.over && safety++ < 80) {
    var a = HAT.decide(b);
    HAT.act(b, a);
  }
  console.log(b.log.join('\n'));
  console.log('winner', b.winner, 'round', b.round);
}
