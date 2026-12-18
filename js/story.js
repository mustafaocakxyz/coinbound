import { getCharacter, asEcho } from "./characters.js";

export const BLESSINGS = [
  {
    id: "vitality",
    name: "Minted Blood",
    text: "Gain 14 maximum health and heal 14. The presses owe you a body.",
  },
  {
    id: "heavyPurse",
    name: "Heavy Purse",
    text: "Gain +1 toss each turn. You can hunt one coin further. You can also waste one more.",
  },
  {
    id: "keenEdge",
    name: "Keen Edge",
    text: "Calls of length 3 or more deal +4 damage. Rare sequences cut cleaner.",
  },
  {
    id: "secondWind",
    name: "Second Wind",
    text: "Once each battle, a killing blow leaves you at 1 health instead. The Mint flinches.",
  },
  {
    id: "highHedge",
    name: "High Hedge",
    text: "Hedge grants 6 extra guard. Caution pays better interest.",
  },
  {
    id: "bloodFavor",
    name: "Blood Favor",
    text: "Heal for a quarter of the strike damage you deal, after guard. Thorns and debts included.",
  },
  {
    id: "ironStart",
    name: "Iron Start",
    text: "Begin each battle with 12 guard. The first answer is already no.",
  },
  {
    id: "fateEye",
    name: "Fate Eye",
    text: "Once each battle, call the face of your next toss before it leaves your hand.",
  },
  {
    id: "longMemory",
    name: "Long Memory",
    text: "Calls of length 4 or more rest one turn less. The great sequences come back sooner.",
  },
  {
    id: "scatterPurse",
    name: "Scatter to Shield",
    text: "If you end a turn with 2 or more unspent tosses, gain 6 guard. Waste becomes a wall.",
  },
];

const GATES = new Set([1, 4, 7]);

export function isBlessingGate(clearedIndex) {
  return GATES.has(clearedIndex);
}

export function drawBlessings(already, count = 3) {
  const pool = BLESSINGS.filter((b) => !already.includes(b.id));
  const bag = pool.slice();
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag.slice(0, Math.min(count, bag.length)).map((b) => b.id);
}

export function blessingById(id) {
  return BLESSINGS.find((b) => b.id === id);
}

function paras(...lines) {
  return lines;
}

export const CHAPTERS = [
  {
    id: "yard",
    foe: "pell",
    scene: "yard",
    kicker: "Prologue",
    title: "The Practice Yard",
    coach: true,
    story: () =>
      paras(
        "The practice coin will not lie flat. It takes an edge, shivers, and falls only when Pell swears at it. Behind the yard, the Mint's wall has a new crack in the shape of a smile.",
        "A clerk with ink on both cuffs asks you to enter the Circuit before the warlords finish deciding what a coin is for. Pell bows, badly, and raises a practice blade.",
        "Show that you still know the rule: the ribbon's right edge is the only truth that spends."
      ),
    win: () => "Pell sits down in the dust and laughs like someone reprieved. The clerk pins a cracked token to your coat. The Circuit has your name.",
  },
  {
    id: "alley",
    foe: "joss",
    scene: "alley",
    kicker: "Chapter 1",
    title: "Lantern Alley",
    story: (pid) =>
      pid === "lira"
        ? paras(
            "The lanterns burn green, which means Joss is collecting. You ran this alley with him when a toss was still a joke and a debt could be walked off.",
            "He looks at your cracked token and snorts. \"You used to leave before the third flip,\" he says. \"Stay, and I'll tax you like everyone else.\"",
            "His calls are short and mean. He will cash them. If you chase a red ribbon while he is already swinging, the alley keeps him and buries you."
          )
        : paras(
            "Lantern Alley burns green at dusk. That is Joss Reed's color: the luck tax, paid in fingers and sequences until the coin agrees with him.",
            "He has heard the Mint is hiring a winner. He intends the winner to be someone who already knows how to take. You are in the lane, so you are the lesson.",
            "Joss does not fish for miracles. When a short call is ready, expect him to spend it on you."
          ),
    win: () =>
      "Joss spits a coin and doesn't pick it up. \"Fine,\" he says. \"Go break the next honest door. Tell them the tax is closed for the night.\"",
  },
  {
    id: "temple",
    foe: "halden",
    scene: "temple",
    kicker: "Chapter 2",
    title: "Temple of the Twin",
    story: (pid) =>
      pid === "halden"
        ? paras(
            "The steps know your sandals. Sister Callow has set a reflection of you in the doorway, because the order will not let a brother judge himself.",
            "The echo wears your vow and none of your doubt. It will heal when the ribbon is even, and it will ask you, between blows, who you think you are saving.",
            "Answer with the work. A balanced sequence is still a weapon if the other hand refuses to lower it."
          )
        : paras(
            "Brother Halden bars the temple steps with a practice smile and a real shield. He believes the Circuit is blasphemy: fate turned into a purse.",
            "He will not chase a cruel sequence if a kind one is already in his hand. That makes him patient, not harmless. Guard and bell will outlast a greedy hunt.",
            "If your ribbon comes up even, remember he is the one who gets the healing from it. Break his balance or hit through it."
          ),
    win: (pid) =>
      pid === "halden"
        ? "The echo kneels first. Callow does not bless you. She does step aside. \"Then carry the vow into the ugly rooms,\" she says. \"And do not enjoy it.\""
        : "Halden lowers his hand and looks suddenly tired. \"If you must go in, go in clean. The Mint will offer you a thumb to put on the scale. Notice when you take it.\"",
  },
  {
    id: "house",
    foe: "vesper",
    scene: "house",
    kicker: "Chapter 3",
    title: "The Gilded House",
    story: (pid) =>
      pid === "vesper"
        ? paras(
            "Your own table has been turned out by an echo in your hat. It smiles with your mouth and bets with your patience, which is to say it doesn't have any.",
            "Regulars pretend not to watch. An echo of the house is a bad omen and a wonderful show.",
            "It will hunt the long streak. Punish the hunt. Cash out while it is still dreaming of five heads."
          )
        : paras(
            "Vesper Kline offers you a chair, a drink you shouldn't touch, and a side bet: withdraw from the Circuit and she will split the city's luck with you. The coins on the felt all show heads.",
            "She has more tosses than anyone you have met. That is not generosity. It is rope. She will spend it chasing a streak, and she will reroll the coin that disappointed her.",
            "A rare call in her hand is a disaster. A rare call she is still fishing for is a door."
          ),
    win: () =>
      "Vesper flicks the two-headed coin into the crack of the table and lets it stay there. \"Take the Mint,\" she says. \"I'll invoice you when it starts paying out.\"",
  },
  {
    id: "gate",
    foe: "orrin",
    scene: "gate",
    kicker: "Chapter 4",
    title: "The Mint Gate",
    story: (pid) =>
      pid === "orrin"
        ? paras(
            "The gate is supposed to be yours. Tonight an echo in your cloak holds it, because orders were written for a captain and the die has started issuing its own.",
            "It plays your short purse perfectly: pairs, guard, the bash that spends the wall you just built.",
            "You know the shape. Do not stand in the door and trade shields until the mint frays. Make the sequence that the door was not built to stop."
          )
        : paras(
            "Captain Orrin has orders nailed to the gate: no one crosses until the Circuit names a winner. He has also written his own name on the back of the order, in a smaller hand.",
            "His purse is only four tosses. He will not throw them away on a dream. Pairs become walls. Walls become a bash that uses the wall as the weapon.",
            "Bleed and burn ignore guard. If you have neither, you will have to crack the citadel before it finishes building itself."
          ),
    win: () =>
      "Orrin sets his shield down like a tool, not a surrender. \"Gate's open,\" he says. \"If you weight the coin, I will know. I live in the door.\"",
  },
  {
    id: "crypt",
    foe: "nyx",
    scene: "crypt",
    kicker: "Chapter 5",
    title: "The Undercroft",
    story: (pid) =>
      pid === "nyx"
        ? paras(
            "The undercroft has grown a second you, hooded and exact, listening to the same crack. It says your name the way a chord resolves.",
            "Alternating faces are its prayer. Debuffs arrive with little extra cuts tucked under them.",
            "Do not let it stack a long night on you. Interrupt the choir with something blunt."
          )
        : paras(
            "Nyx Solenne stands where the presses used to dump their failed coins. She says the crack has a voice, and that your sequences shout over it.",
            "Her calls prefer faces that refuse to repeat. Weak, poison, and a shortened purse arrive together, and each curse nicks you again on the way in.",
            "If you hand her a long alternating ribbon's worth of time, the undercroft will finish the sentence for her."
          ),
    win: () =>
      "Nyx touches the wall and the crack goes quiet for one breath. \"Win, then,\" she says. \"But if you put the thumb back on, I will hear it from down here.\"",
  },
  {
    id: "forge",
    foe: "brassa",
    scene: "forge",
    kicker: "Chapter 6",
    title: "The Living Forge",
    story: (pid) =>
      pid === "brassa"
        ? paras(
            "Your furnace has drafted an echo and given it your hammer. It offers you the same bargain you offer everyone: lie down in the mold.",
            "It wants runs of heads. Heat stacks. At a certain glow, every hit comes in hotter.",
            "Quench the streak or be the metal."
          )
        : paras(
            "Forge-Mother Brassa does not look up from the pour. \"I can brand you and skip the rest of this parade,\" she says. The coin in the tongs is soft as taffy.",
            "She builds burn the way other people build guard, and once you are a furnace her ordinary strikes pick up the extra heat.",
            "Do not let four heads happen to her. A crucible on top of a kiln is how cities get new shapes."
          ),
    win: () =>
      "Brassa quenches the tongs and the steam smells like old money. \"Go on, caller. If the Mint needs a new weight, send it here. I charge fairly and I charge hot.\"",
  },
  {
    id: "docks",
    foe: "sable",
    scene: "docks",
    kicker: "Chapter 7",
    title: "The Open Contract",
    story: (pid) =>
      pid === "sable"
        ? paras(
            "Someone paid for you with your own name. The echo on the dock has your ledger, your rope, and a healthier belief in punctuality.",
            "It will mark, wait, and present the bill at the start of its next turn. Marks also make its long calls uglier.",
            "Clear the mark or pay it before the debt learns your schedule."
          )
        : paras(
            "Sable Quinn's contract has your name on the first line and a smudge where the client should be. She does not mind. Blank payers still settle.",
            "A mark is a handle. Her longer calls pull harder while it is on you, and if she plants a debt, it strikes when she begins her next turn — after you have had yours to do something about it.",
            "You can cash nothing she hasn't set up. Ruin the setup."
          ),
    win: () =>
      "Sable tears the contract on the wet post and pockets both halves. \"Book's closed,\" she says. \"If you become the weight on the coin, I'll reopen it for free.\"",
  },
  {
    id: "throne",
    foe: "cael",
    scene: "throne",
    kicker: "Chapter 8",
    title: "Coronation Hall",
    story: (pid) =>
      pid === "cael"
        ? paras(
            "The hall has minted a second prince, because a vacant title cannot bear to be singular. Your echo sits in your chair and has already spent your name once for practice.",
            "Long calls leave a shade that hits when the turn ends. The throne is patient in the way of things that outlive people.",
            "Kill the sequence before the shade stands up."
          )
        : paras(
            "Prince Cael sits on a coin-stamped throne. Under the half-mask there is no mouth to negotiate with, only a pale disc that turns when the room is quiet.",
            "He likes processions and long claims. The first great call of his turn leaves a shade, and the shade collects after he has finished flipping.",
            "He will fish. Make him pay rent on the turns he spends dreaming of succession."
          ),
    win: () =>
      "The mask tilts. A coin rolls out from under it, blank on both sides, and Cael laughs with somebody else's throat. \"Take the chair. Names are a tedious diet.\"",
  },
  {
    id: "mint",
    foe: "aesther",
    scene: "mint",
    kicker: "Finale",
    title: "The Cracked Die",
    story: () =>
      paras(
        "The last room is round, warm, and wrong. Aesther, Warden of the Mint, waits with her hands open. She is not a raider. She is what the building uses instead of a lock.",
        "\"The coin was never fair,\" she says. \"We weighted it. A little. Enough that the city argued instead of burned. The crack is the weight coming loose, and every caller in this Circuit has a hand that wants the thumb.\"",
        "Every third toss she makes will lean. You will see it. She still has to spend the sequence like anyone else — she simply wastes fewer miracles. Beat the warden, and the weight becomes your decision."
      ),
    win: () =>
      "Aesther sets the die in your hands. It is lighter than a thing with the city inside it ought to be. The crack ticks, patient, like a clock that expects an answer.",
  },
];

export function chapterCount() {
  return CHAPTERS.length;
}

export function getChapter(index) {
  return CHAPTERS[index];
}

export function materializeFoe(chapter, playerId) {
  const base = getCharacter(chapter.foe);
  let def = base;
  if (base.id === playerId) def = asEcho(base);
  else def = structuredClone(base);

  const index = CHAPTERS.indexOf(chapter);
  if (def.id !== "pell" && def.id !== "aesther" && !def.echo) {
    def.hp = Math.round(def.hp * (1 + index * 0.03));
  } else if (def.echo) {
    def.hp = Math.round(def.hp * (1 + index * 0.03));
  }
  return def;
}

export function epilogueBody(characterId, choice) {
  const who = {
    lira: "You go back down Lantern Alley and flip the first coin in public, where Joss can see it land without a tax. People start betting on small things again: bread, rain, who walks whom home.",
    halden: "You hang the die in the temple, above the aisle, where anyone can watch it and anyone can object. Halden's order hates the spectacle. They take the seats anyway.",
    vesper: "You keep the die on a table and publish the odds beside the drinks. Vesper calls that a ruin and a business. She is not wrong twice.",
    orrin: "You put the die in the gatehouse under glass, and Orrin holds the only key on a nail everyone can see. The lock is the honesty. The nail is the risk.",
    nyx: "You carry the die down to the undercroft and let Nyx listen until the crack finishes its sentence. It is not a kind sentence. It is, at last, a complete one.",
    brassa: "You take the die to the furnace and do not let Brassa melt it. She laughs, offended and relieved, and makes you a stand that will survive the heat of other people's ideas.",
    cael: "You leave the throne empty and set the die on the cushion. Cael, unmasked into nothing, seems grateful to be a rumor instead of a diet.",
    sable: "You write the Mint's debt on a single page, sign your own name as both payer and collector, and hand Sable the copy. She files it. Filing is her way of believing you.",
    pell: "Pell is waiting in the yard, pretending not to have waited. You let the apprentice flip the die once. It lands. The city, rudely, continues.",
    joss: "You walk the winnings through Lantern Alley without a weapon showing. Joss charges you nothing. He looks offended by his own manners.",
    aesther: "You stand where the warden stood and feel the old habit of the thumb. Aesther watches, unarmed, to see which version of her you become.",
  };
  const choiceText =
    choice === "truth"
      ? "You publish the truth: the coin was weighted, the peace was managed, the crack is the lie coming due. The city is furious, then busy. Fights get fairer and meaner in the same week. That is what a true toss costs."
      : "You set a new weight. Not theirs — a lighter thumb, written down, argued over, due to be replaced when the city can bear a fairer one. Aesther calls it honest theft. She helps you calibrate it anyway.";
  return [who[characterId] || who.pell, choiceText];
}

export const ENDINGS = {
  truth: {
    name: "Publish the truth",
    tease: "Tell the city the coin was never fair. Let them toss in the open, and live with what a true fall breaks.",
  },
  weight: {
    name: "Set a new weight",
    tease: "Keep a thumb on the scale, but make it lighter, named, and temporary. A managed peace, with the crime written on the door.",
  },
};
