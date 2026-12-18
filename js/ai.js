(function (root) {
  'use strict';
  var HAT = root.HAT = root.HAT || {};

  function actor(battle) { return battle[battle.active]; }

  function searchActions(battle) {
    var me = actor(battle);
    var seq = me.sequence.join('');
    var actions = [];
    var exact = HAT.exactSkill(me);
    if (exact && me.callsLeft > 0) actions.push({ type: 'cast' });

    var headLive = HAT.liveSeq(me.skills, seq + 'H');
    var tailLive = HAT.liveSeq(me.skills, seq + 'T');
    if (me.tosses > 0 && me.callsLeft > 0 && (headLive || tailLive) && !me.sleightPending) {
      actions.push({ type: 'toss' });
    } else if (me.tosses > 0 && me.callsLeft > 0 && me.sleightPending) {
      actions.push({ type: 'toss' });
    }

    if (me.id === 'ash' && !me.sleightUsed && !me.sleightPending && me.tosses > 0 && me.callsLeft > 0) {
      if (headLive) actions.push({ type: 'sleight', face: 'H' });
      if (tailLive) actions.push({ type: 'sleight', face: 'T' });
    }

    if (me.id === 'iskra' && !me.crownUsed && me.sequence.length && me.tosses > 0) {
      for (var i = 0; i < me.sequence.length; i++) {
        var flipped = me.sequence.slice();
        flipped[i] = flipped[i] === 'H' ? 'T' : 'H';
        if (HAT.liveSeq(me.skills, flipped.join(''))) actions.push({ type: 'crown', index: i });
      }
    }

    if (me.sequence.length && !exact) actions.push({ type: 'scrap' });
    actions.push({ type: 'end' });
    return actions;
  }

  function branches(battle, action) {
    if (action.type === 'toss' && !actor(battle).sleightPending) {
      var h = HAT.cloneBattle(battle);
      h.faceQueue = ['H'];
      HAT.act(h, { type: 'toss' });
      var t = HAT.cloneBattle(battle);
      t.faceQueue = ['T'];
      HAT.act(t, { type: 'toss' });
      return [h, t];
    }
    var c = HAT.cloneBattle(battle);
    HAT.act(c, action);
    return [c];
  }

  function rootBias(battle, action, score) {
    var me = actor(battle);
    var ch = HAT.CHARACTERS[me.id];
    var exact = HAT.exactSkill(me);
    var s = score;
    if (action.type === 'toss' && exact) s += (ch.greed - 0.5) * 8;
    if (action.type === 'cast' && exact && me.id === 'ox' && me.castsThisTurn.length === 1 && me.castsThisTurn[0] === exact.id) {
      s += 4;
    }
    if (action.type === 'cast' && me.id === 'hollow' && !me.echoUsed && exact && exact.pattern.length <= 1) {
      var assess = HAT.assess(me);
      for (var i = 0; i < assess.chasing.length; i++) {
        if (assess.chasing[i].pattern.length >= 3) { s -= 3; break; }
      }
    }
    if (action.type === 'cast' && me.id === 'iskra' && exact) {
      var heads = exact.pattern.charAt(0) === 'H';
      if (heads && me.ledT && !me.ledH) s += 3;
      if (!heads && me.ledH && !me.ledT) s += 3;
    }
    if (action.type === 'cast' && ch.guardLean && exact && exact.guard && !exact.dmg) {
      s += ch.guardLean * 14 * (1 - me.hp / me.maxHp);
    }
    return s;
  }

  function pick(pool, best) {
    var total = 0;
    var weights = pool.map(function (p) {
      var w = Math.exp((p.score - best) / 7);
      total += w;
      return w;
    });
    var r = Math.random() * total;
    for (var i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i].action;
    }
    return pool[pool.length - 1].action;
  }

  HAT.decide = function (battle) {
    if (!battle || battle.over) return { type: 'end' };
    var meSide = battle.active;
    var me = battle[meSide];
    if (me.tosses <= 0 && me.sequence.length === 0) return { type: 'end' };

    var memo = new Map();
    var nodes = 0;
    var CAP = 3500;

    function ev(b) {
      if (b.over || b.active !== meSide) return HAT.evaluate(b, meSide);
      var key = HAT.battleKey(b);
      if (memo.has(key)) return memo.get(key);
      if (++nodes > CAP) return HAT.evaluate(b, meSide);
      var actions = searchActions(b);
      var best = -Infinity;
      for (var i = 0; i < actions.length; i++) {
        var outs = branches(b, actions[i]);
        var score = 0;
        for (var j = 0; j < outs.length; j++) score += ev(outs[j]);
        score /= outs.length;
        if (score > best) best = score;
      }
      memo.set(key, best);
      return best;
    }

    var rootActs = searchActions(battle);
    var scored = rootActs.map(function (action) {
      var outs = branches(battle, action);
      var score = 0;
      for (var j = 0; j < outs.length; j++) score += ev(outs[j]);
      score /= outs.length;
      score = rootBias(battle, action, score);
      return { action: action, score: score };
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    var best = scored[0].score;
    var band = Math.max(0.35, (battle.slop || 0) * 16);
    var pool = scored.filter(function (s) { return s.score >= best - band; });
    HAT._lastNodes = nodes;
    return pick(pool, best);
  };

  HAT._searchActions = searchActions;
})(typeof window !== 'undefined' ? window : globalThis);
