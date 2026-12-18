(function (root) {
  'use strict';
  var HAT = root.HAT = root.HAT || {};

  function S(id, pattern, name, fx) {
    var o = { id: id, pattern: pattern, name: name };
    if (fx) {
      for (var k in fx) if (Object.prototype.hasOwnProperty.call(fx, k)) o[k] = fx[k];
    }
    return o;
  }

  HAT.MAX_CALLS = 2;
  HAT.MAX_GUARD = 32;
  HAT.BLEED_CAP = 10;

  HAT.CHARACTERS = {
    rowan: {
      id: 'rowan',
      name: 'Rowan Vale',
      short: 'Rowan',
      title: 'The Debtor',
      style: 'Balanced',
      hp: 112,
      tosses: 6,
      color: '#e0a04a',
      greed: 0.5,
      guardLean: 0,
      passiveId: 'refund',
      passiveName: 'Second Chance',
      passiveText: 'The first Scrap each turn refunds that toss.',
      taunt: 'I collect what I\'m owed. Then I leave.',
      bio: 'A debt-collector who learned to call coins to pay a dead father\'s tithe. The gold line under one eye is the Minted Court\'s claim. Lark, their sister, used to flip the same coin for nothing. Rowan does not call that luck anymore.',
      skills: [
        S('debt', 'T', 'Debt Cut', { dmg: 7 }),
        S('cguard', 'H', 'Coin Guard', { guard: 6 }),
        S('collector', 'TT', 'Collector', { dmg: 14 }),
        S('purse', 'HH', 'Hold Purse', { guard: 11 }),
        S('repo', 'TTT', 'Repossession', { dmg: 24 }),
        S('ledger', 'THT', 'Ledger', { dmg: 16, bleed: 4 }),
        S('counter', 'HTH', 'Counterweight', { guard: 10, reflect: true }),
        S('notice', 'THTH', 'Final Notice', { dmg: 30, bonusBleed: 12 })
      ]
    },
    pip: {
      id: 'pip',
      name: 'Pip Quick',
      short: 'Pip',
      title: 'The Hustler',
      style: 'Volume',
      hp: 108,
      tosses: 7,
      color: '#3caf7d',
      greed: 0.16,
      guardLean: 0,
      passiveId: 'short',
      passiveName: 'Short Odds',
      passiveText: 'Length-1 calls gain +3 damage or guard.',
      taunt: 'I\'ll be done before you finish thinking.',
      bio: 'Works the Gutter Table with a loaded smile and honest dice, which is to say the dice are honest and Pip is not. He sells warnings at a markup and keeps his exits counted. He has never liked a long bet and insists that is why he is still breathing.',
      skills: [
        S('jab', 'T', 'Quick Jab', { dmg: 6 }),
        S('duck', 'H', 'Duck', { guard: 5 }),
        S('tap', 'TT', 'Double Tap', { dmg: 14 }),
        S('slip', 'HH', 'Slip', { guard: 12 }),
        S('sand', 'TH', 'Pocket Sand', { dmg: 11, weak: true }),
        S('ankle', 'HT', 'Ankle Pick', { dmg: 9, steal: 6 }),
        S('gutter', 'TTH', 'Gutter Luck', { dmg: 14, heal: 5 }),
        S('jackpot', 'THHT', 'Jackpot', { dmg: 28, guard: 8 })
      ]
    },
    ox: {
      id: 'ox',
      name: 'Ox Marrow',
      short: 'Ox',
      title: 'The Breaker',
      style: 'Pressure',
      hp: 132,
      tosses: 5,
      color: '#d4654a',
      greed: 0.34,
      guardLean: 0.08,
      passiveId: 'bull',
      passiveName: 'Bull Run',
      passiveText: 'If your second call matches your first, it gains +8 damage, guard, or healing.',
      taunt: 'I don\'t like this. I\'m doing it anyway.',
      bio: 'Once cracked hulls at the docks beside Rowan. The Court paid him to crack people instead. He is not clever and he is not cruel. He is employed. He still says a name quietly before he swings.',
      skills: [
        S('horn', 'T', 'Horn', { dmg: 10 }),
        S('brace', 'H', 'Brace', { guard: 8 }),
        S('charge', 'TT', 'Charge', { dmg: 18 }),
        S('stone', 'HH', 'Stone Back', { guard: 14 }),
        S('gore', 'TTT', 'Gore', { dmg: 30 }),
        S('fortress', 'HHH', 'Fortress', { guard: 22 }),
        S('shoulder', 'THT', 'Shoulder', { dmg: 20, stun: 2 }),
        S('wreck', 'TTTH', 'Wrecking', { dmg: 42, selfWeak: true })
      ]
    },
    brine: {
      id: 'brine',
      name: 'Sister Brine',
      short: 'Brine',
      title: 'The Salt Vow',
      style: 'Bulwark',
      hp: 108,
      tosses: 5,
      color: '#3d8eb5',
      greed: 0.4,
      guardLean: 0.28,
      passiveId: 'salt',
      passiveName: 'Salt',
      passiveText: 'A call that starts with Heads grants 1 Salt. At 3 Salt, heal 8 and the salt breaks.',
      taunt: 'Show me you can hold, not only hit.',
      bio: 'Keeps the Salt Chapel where drowned debtors are named aloud. She believes a guard is a kind of prayer and a prayer is a kind of bet. The Court lets her stay because even a mint likes a clean place to be forgiven.',
      skills: [
        S('ward', 'H', 'Salt Ward', { guard: 8 }),
        S('reed', 'T', 'Reed Cut', { dmg: 8 }),
        S('tide', 'HH', 'High Tide', { guard: 13 }),
        S('lash', 'HT', 'Brine Lash', { dmg: 10, guard: 6 }),
        S('chapel', 'HHH', 'Chapel', { guard: 14, cleanse: true }),
        S('undertow', 'HHT', 'Undertow', { dmg: 16, exposed: true }),
        S('mercy', 'THH', 'Mercy', { heal: 9, guard: 6 }),
        S('moon', 'HHTH', 'Spring Moon', { guard: 14, heal: 4, reflect: true })
      ]
    },
    vesper: {
      id: 'vesper',
      name: 'Lady Vesper',
      short: 'Vesper',
      title: 'The Long Bet',
      style: 'High risk',
      hp: 94,
      tosses: 7,
      color: '#b184c7',
      greed: 0.9,
      guardLean: 0,
      passiveId: 'long',
      passiveName: 'Long Odds',
      passiveText: 'Length-1 calls lose 2. Length-4 calls gain half again and ignore guard.',
      taunt: 'Small bets don\'t reach my door.',
      bio: 'She funded the seizure of Lark the way other people fund rooms. Years ago she sold her own luck to the Queen. The cracks in her skin are gold because the Mint likes its ruined things beautiful. She duels as if a short bet were a kind of bad manners.',
      skills: [
        S('snub', 'T', 'Snub', { dmg: 6 }),
        S('veil', 'H', 'Veil', { guard: 6 }),
        S('barb', 'TT', 'Barb', { dmg: 12 }),
        S('drape', 'HH', 'Drape', { guard: 12 }),
        S('needle', 'TTT', 'Needle', { dmg: 20 }),
        S('appraisal', 'THT', 'Appraisal', { dmg: 12, focus: true }),
        S('word', 'TTTT', 'Last Word', { dmg: 24 }),
        S('provenance', 'THTH', 'Provenance', { dmg: 18, exposed: true, bleed: 3 })
      ]
    },
    ash: {
      id: 'ash',
      name: 'Ash Counterfeit',
      short: 'Ash',
      title: 'The False Face',
      style: 'Control',
      hp: 102,
      tosses: 6,
      color: '#8b7cf0',
      greed: 0.48,
      guardLean: 0.05,
      passiveId: 'sleight',
      passiveName: 'Sleight',
      passiveText: 'Once a turn, choose the face of your next toss.',
      taunt: 'Pick a face. I\'ll have already sold it.',
      bio: 'Forged Rowan\'s debt-mark so well the Court believed it for a month. Half their face is always in a different light. They will offer you a way out that does not exist, and charge you for the map.',
      skills: [
        S('nick', 'T', 'Nick', { dmg: 7 }),
        S('gloss', 'H', 'Gloss', { guard: 7 }),
        S('forgery', 'TT', 'Forgery', { dmg: 13, weak: true }),
        S('alibi', 'HH', 'Alibi', { guard: 14, cleanseOne: true }),
        S('switch', 'TH', 'Switch', { dmg: 6, swap: true }),
        S('skim', 'HT', 'Skim', { dmg: 10, steal: 6 }),
        S('inside', 'THT', 'Inside Job', { dmg: 16, stun: 1 }),
        S('fake', 'HTTH', 'Perfect Fake', { dmg: 16, strip: true })
      ]
    },
    hollow: {
      id: 'hollow',
      name: 'The Hollow Mint',
      short: 'Hollow',
      title: 'The Echo',
      style: 'Echo',
      hp: 118,
      tosses: 6,
      color: '#6fd0c6',
      greed: 0.66,
      guardLean: 0,
      passiveId: 'echo',
      passiveName: 'Echo',
      passiveText: 'Your first call each turn repeats at 30% for damage, guard, healing, and bleed.',
      taunt: 'LARK IS A TEMPERATURE.',
      bio: 'A body poured from melted coin and cooled in a vault. It was supposed to be empty. Sometimes it uses a voice that has not been put in it yet. It does not want to be finished. The ribbon on its wrist was tied by a living hand.',
      skills: [
        S('clack', 'T', 'Clack', { dmg: 7 }),
        S('clink', 'H', 'Clink', { guard: 7 }),
        S('stamp', 'TT', 'Stamp', { dmg: 15 }),
        S('press', 'HH', 'Press', { guard: 15 }),
        S('mold', 'THT', 'Mold', { dmg: 18, bleed: 4 }),
        S('reliquary', 'HTH', 'Reliquary', { guard: 16, reflect: true }),
        S('recoin', 'TTHT', 'Recoin', { dmg: 24, heal: 8 }),
        S('blank', 'HTTH', 'Blank Face', { dmg: 16, copyDebuff: true })
      ]
    },
    iskra: {
      id: 'iskra',
      name: 'Queen Iskra',
      short: 'Iskra',
      title: 'The Twofold Crown',
      style: 'Royal',
      hp: 136,
      bossHp: 146,
      tosses: 6,
      color: '#e0b15a',
      greed: 0.52,
      guardLean: 0.12,
      passiveId: 'faces',
      passiveName: 'Both Faces',
      passiveText: 'If you land both a Heads-led call and a Tails-led call, deal 6 true damage and gain 8 guard when the turn ends. Once a turn, Rewrite spends a toss to flip one coin already in the line.',
      taunt: 'Call your face. I am both.',
      bio: 'She wears the broken mask of Fortuna and has spent decades teaching the halves to agree. The law is a coin because she says so, and the coin listens because it is hers. She will not hand Lark back. She will offer the mask instead.',
      skills: [
        S('tithe', 'T', 'Tithe', { dmg: 7 }),
        S('edict', 'H', 'Edict', { guard: 7 }),
        S('levy', 'TT', 'Levy', { dmg: 13 }),
        S('wall', 'HH', 'Crown Wall', { guard: 14 }),
        S('twofold', 'TH', 'Twofold Cut', { dmg: 11, guard: 7 }),
        S('kneel', 'HT', 'Kneel', { dmg: 10, weak: true }),
        S('decree', 'THT', 'Decree', { dmg: 18, stun: 1 }),
        S('mask', 'HTTH', 'The Mask', { dmg: 22, exposed: true, guard: 6 })
      ]
    },
    lark: {
      id: 'lark',
      name: 'Lark Vale',
      short: 'Lark',
      title: 'The Note',
      style: 'Unminted',
      playable: false,
      hp: 1,
      tosses: 0,
      color: '#f0c9a0',
      greed: 0.5,
      guardLean: 0,
      passiveId: 'none',
      passiveName: 'Unminted',
      passiveText: 'Lark does not duel. She leaves notes where the metal is still soft.',
      taunt: 'Don\'t pay her.',
      bio: 'Rowan\'s younger sister. She knots ribbons badly when she is in a hurry and writes as if the sentence might be taken from her mid-word. The Court wants her voice in the coin, because love sticks to hot metal.',
      skills: []
    }
  };

  HAT.ROSTER = ['rowan', 'pip', 'ox', 'brine', 'ash', 'vesper', 'hollow', 'iskra'];

  HAT.STAKES = {
    friendly: { id: 'friendly', label: 'Friendly', detail: 'They misread the table. Less blood.', slop: 0.34, hpMul: 0.88 },
    even: { id: 'even', label: 'Even', detail: 'A fair mint. A fair fight.', slop: 0.1, hpMul: 1 },
    sharp: { id: 'sharp', label: 'Sharp', detail: 'They play the long count. More blood.', slop: 0.02, hpMul: 1.08 }
  };

  function line(who, text) { return { who: who, text: text }; }

  HAT.CAMPAIGN = [
    {
      type: 'talk',
      id: 'intro',
      lines: [
        line('narration', 'In Twofold, the law is a coin. Debts are not numbers here. They are faces, and a face can be melted.'),
        line('rowan', 'They took Lark at dawn. Left the claim under my eye, and a list of names between me and the Queen.'),
        line('narration', 'Win the Ladder of Wagers and she must hear a Right of Reversal. Lose, and your sister is poured into the mint.'),
        line('rowan', 'Then we start where the ladder starts. At the bottom, where people still tell the truth by accident.')
      ]
    },
    {
      type: 'fight',
      id: 'gutter',
      opponent: 'pip',
      place: 'The Gutter Table',
      placeLine: 'Where entry tokens go to be stolen.',
      wash: '#101a16',
      slop: 0.12,
      intro: [
        line('pip', 'That\'s my token now. Looks better on me. Most things do.'),
        line('rowan', 'It\'s the Court\'s token. Give it back and I only break your evening.'),
        line('pip', 'I don\'t keep evenings. I keep exits. You should buy one. The Ladder eats callers and calls the chewing a sport.'),
        line('rowan', 'I\'m not here for sport.'),
        line('pip', 'Nobody is. That\'s why it\'s funny. Toss.')
      ],
      win: [
        line('pip', 'Fine. Fine. Token\'s yours. I warmed it up.'),
        line('rowan', 'You said the Ladder eats people.'),
        line('pip', 'It eats luck. People are just how luck stands up. Your sister\'s still standing. Don\'t cash out early against the ones upstairs. They like it when you get greedy. It\'s how they find the soft part.'),
        line('rowan', 'And you cash out early.'),
        line('pip', 'And I\'m alive, and poor. Ox is next, if he hasn\'t apologized himself out of the job.')
      ],
      lose: [
        line('pip', 'Token stays. You can buy another try. I charge in bruises, and I don\'t make change.')
      ]
    },
    {
      type: 'fight',
      id: 'pit',
      opponent: 'ox',
      place: 'The Bone Pit',
      placeLine: 'A friend, employed to be otherwise.',
      wash: '#1a1210',
      slop: 0.16,
      intro: [
        line('ox', 'I told them I wouldn\'t like it.'),
        line('rowan', 'Then don\'t.'),
        line('ox', 'They paid the part of me that doesn\'t get a vote. Lark fed me once. I remember the bread. It doesn\'t change the work.'),
        line('rowan', 'It should.'),
        line('ox', 'Win, and I\'ll tell them the work failed. Lose, and I\'ll carry you out myself. I don\'t leave friends for the melt.')
      ],
      win: [
        line('ox', 'Job failed. I\'ll say you cheated. They believe that of everyone.'),
        line('rowan', 'Come with me.'),
        line('ox', 'I break doors. You\'re going where the doors are ideas. I\'d only be something they smash to prove a point.'),
        line('ox', 'She was in the chapel yard last week. Brine let her sing. That\'s your next name, whether you pray or not.')
      ],
      lose: [
        line('ox', 'Stay down. If you stand up I have to do it again, and I still won\'t like it.')
      ]
    },
    {
      type: 'fight',
      id: 'chapel',
      opponent: 'brine',
      place: 'The Salt Chapel',
      placeLine: 'A test of whether you can hold.',
      wash: '#101820',
      slop: 0.12,
      intro: [
        line('brine', 'I don\'t duel for the Court. I duel because if I let you pass untested, you will spend her to save her.'),
        line('rowan', 'I won\'t.'),
        line('brine', 'Everyone says that with their first face. Show me the second. Can you guard a thing, Rowan Vale, or only collect it?')
      ],
      win: [
        line('brine', 'Good. Wall before knife. Remember the order.'),
        line('brine', 'The Queen is not keeping Lark as a hostage. A Hollow Mint needs a voice that loves the debtor. Love sticks to hot metal. They want her voice to become the coin\'s voice.'),
        line('rowan', 'She isn\'t in it. I would have heard.'),
        line('brine', 'You would have heard a girl. The Cooling Vault sits under the False Mint, and the False Mint is Ash\'s lie. Go anyway. Liars still know where the doors are.')
      ],
      lose: [
        line('brine', 'Not yet. Come back when the guard goes up first. She needs that more than she needs your anger.')
      ]
    },
    {
      type: 'fight',
      id: 'false-mint',
      opponent: 'ash',
      place: 'The False Mint',
      placeLine: 'A door with a price that is also a lie.',
      wash: '#141224',
      slop: 0.08,
      intro: [
        line('ash', 'I forged your debt-mark. Beautiful work. A clerk cried, which is to say he stamped something.'),
        line('rowan', 'Open the vault.'),
        line('ash', 'Or you fall over on purpose and I walk her out through the drains while they laugh. Losing is cheaper than winning. I checked.'),
        line('rowan', 'You don\'t have the drains.'),
        line('ash', 'I have a story about the drains. That\'s a kind of key. Win, if you insist on being loud.')
      ],
      win: [
        line('ash', 'Loud it is.'),
        line('rowan', 'The door.'),
        line('ash', 'Unlocked before we started. I wanted your tell. You chase one toss too far when you\'re frightened. She will see that too.'),
        line('ash', 'Lark isn\'t in the vault. A Hollow is. It has her ribbon and none of her pulse. She\'s behind the Gallery until the metal is ready. Vesper paid for the pouring. Vesper always pays for the moment a person becomes furniture.')
      ],
      lose: [
        line('ash', 'There. Cheap. The story about the drains expires at midnight, and so does this kindness.')
      ]
    },
    {
      type: 'fight',
      id: 'gallery',
      opponent: 'vesper',
      place: 'The High Gallery',
      placeLine: 'She sold her luck and gilded the crack.',
      wash: '#1a1218',
      slop: 0.1,
      intro: [
        line('vesper', 'Don\'t look at the cracks. The mint gilds its ruined things. I\'m decorative.'),
        line('rowan', 'You paid them to pour my sister.'),
        line('vesper', 'I paid them for a silence I could live inside. They chose the voice. I didn\'t ask for her name. I asked to stop hearing my own luck leave.'),
        line('rowan', 'I\'m taking her back.'),
        line('vesper', 'Then hit the long one cleanly. The short bets don\'t reach this floor.')
      ],
      win: [
        line('vesper', 'That was almost beautiful. I resent it.'),
        line('vesper', 'The vault is under the gallery. I won\'t bar it. I don\'t have the luck. I sold mine, and you just spent what I had borrowed.'),
        line('rowan', 'Walk away from her.'),
        line('vesper', 'And be seen, in this city, with no face on the table? They\'d melt me out of politeness. The thing in the vault sounds like her when it cools. That sound is bait. Don\'t toss early just because it knows her name.')
      ],
      lose: [
        line('vesper', 'A short bet. I told you. Come back with a longer one, or don\'t come back.')
      ]
    },
    {
      type: 'fight',
      id: 'vault',
      opponent: 'hollow',
      place: 'The Cooling Vault',
      placeLine: 'Hot pennies, rain, and a ribbon tied in a hurry.',
      wash: '#0e1a1a',
      slop: 0.05,
      intro: [
        line('narration', 'The vault smells like hot pennies and rain. A ribbon is knotted at the Hollow\'s wrist, clumsy, the way Lark knots things when she is hurrying.'),
        line('hollow', 'LARK IS NOT FINISHED.'),
        line('rowan', 'Take off her ribbon.'),
        line('hollow', 'THIS ONE ASKED FOR A SHAPE. THE SHAPE IS A DEBT. WE ARE TRYING TO BE KIND.'),
        line('rowan', 'You\'re trying to be a coffin.'),
        line('hollow', 'WIN, AND THE SHELL OPENS. LOSE, AND WE KEEP THE VOICE WARM.')
      ],
      win: [
        line('narration', 'The shell splits like a bad casting. Inside there is no Lark. There is a note, in her handwriting, curled in the tray as if the metal had agreed to hold it.'),
        line('lark', 'They want you to pay. Don\'t. The mask on her face is the mint. Break it and the coins go quiet. If you put it on, it will fit. That\'s the trick. It fits everyone.'),
        line('narration', 'Above you, the Two-Faced Throne is already lit. Iskra heard the vault crack.')
      ],
      lose: [
        line('hollow', 'THE VOICE STAYS WARM. TRY AGAIN, IF YOU ARE STILL A PERSON.')
      ]
    },
    {
      type: 'choice',
      id: 'claim',
      prompt: 'The throne will answer either wager. Lark will answer it too, after.',
      options: [
        {
          id: 'break',
          label: 'Break the mint',
          detail: 'You climb to smash the mask. She fights like a woman being robbed of the only law she trusts.'
        },
        {
          id: 'crown',
          label: 'Take the crown',
          detail: 'You climb to wear it. She fights harder, and for this duel your pocket holds one extra toss. The fit is the danger.'
        }
      ]
    },
    {
      type: 'talk',
      id: 'throne-break',
      ifChoice: 'break',
      lines: [
        line('rowan', 'I don\'t want the face. I want the mint quiet, and my sister ordinary.'),
        line('iskra', 'Reversal. How traditional. Your father said the same word, before we poured him into interest.'),
        line('rowan', 'I\'m not here to pay.'),
        line('iskra', 'Everyone pays. You only want to choose the coin. Break my mask and this city will have to count on its fingers. Can you live in a place that slow?'),
        line('rowan', 'She can. That\'s the whole idea.')
      ]
    },
    {
      type: 'talk',
      id: 'throne-crown',
      ifChoice: 'crown',
      lines: [
        line('iskra', 'Ah. The other reason people climb. Not love. Fit.'),
        line('rowan', 'I\'ll wear it better than you.'),
        line('iskra', 'It wears you, child. I am only the latest truce between the two faces. Bleed for it if you want. Bleeding is how it learns your size.'),
        line('narration', 'The coin in your pocket turns once, on its own, and for a moment it lands on neither face.')
      ]
    },
    {
      type: 'fight',
      id: 'throne',
      opponent: 'iskra',
      place: 'The Two-Faced Throne',
      placeLine: 'Both faces, and a sister still unpoured.',
      wash: '#1a1014',
      slop: 0.03,
      storyBoss: true,
      intro: [],
      win: [],
      lose: [
        line('iskra', 'Interest, then. We will make her beautiful.')
      ]
    },
    { type: 'ending', id: 'ending' }
  ];

  HAT.ENDINGS = {
    break: {
      id: 'break',
      title: 'The Slow Way',
      lines: [
        line('narration', 'The mask breaks on the step. Not like glass. Like a coin finally agreeing to be metal and nothing else. All over Twofold, wagers come down ordinary and undecided.'),
        line('lark', 'You look like you lost.'),
        line('rowan', 'I look like I paid the slow way.'),
        line('lark', 'Good. I\'m tired of being rare.'),
        line('narration', 'The Court will invent a new cruelty by spring. Tonight the mint is quiet, and a sister walks down the hill in her own voice.')
      ]
    },
    crown: {
      id: 'crown',
      title: 'It Fits',
      lines: [
        line('narration', 'The mask fits. Of course it fits. Both faces turn inward and find the same thought wearing Rowan\'s mouth: keep her safe, keep the throne, keep the coin in the air forever.'),
        line('lark', 'Take it off.'),
        line('rowan', 'If I take it off, they come for you again.'),
        line('lark', 'And if you don\'t, I have to come for you. I\'m not losing two of us to a picture of a queen.'),
        line('narration', 'She leaves before the new court can kneel. In the morning the Ladder opens under a different name. The mint is loud again.')
      ]
    }
  };

  HAT.tierName = function (len) {
    return ['', 'Basic', 'Call', 'Special', 'Ultimate'][len] || 'Call';
  };
})(typeof window !== 'undefined' ? window : globalThis);
