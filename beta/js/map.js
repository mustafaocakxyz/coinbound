/** The run map: three acts, each a branching climb of stops that ends in a boss.
 *  A map is plain data so it can be saved: rows of nodes, and each node lists the lanes it leads to.
 */

export const LANES = 3;
export const ROWS = 6;

export const NODE_INFO = {
  fight: { name: "Fight", hint: "A foe. Gold and a skill to choose." },
  elite: { name: "Elite", hint: "A hard foe. A relic to choose." },
  shop: { name: "Shop", hint: "Spend gold on skills, relics and coins." },
  camp: { name: "Campfire", hint: "Rest to heal, or train a skill." },
  treasure: { name: "Treasure", hint: "A free relic." },
  mint: { name: "The Mint", hint: "Fuse two skills into one." },
  forger: { name: "The Forger", hint: "Rewrite a skill's coin pattern." },
  event: { name: "Unknown", hint: "Something waits here. A choice, a price, a prize." },
  boss: { name: "Boss", hint: "The keeper of this act." },
};

const COIN_STOPS = ["mint", "forger"];

function pick(rand, weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let roll = rand() * total;
  for (const [key, w] of Object.entries(weights)) {
    roll -= w;
    if (roll <= 0) return key;
  }
  return Object.keys(weights)[0];
}

function rowWeights(row, act) {
  if (row === 0) return { fight: 1 };
  if (row === 1) return { fight: 4.4, event: 2, mint: 1.2, forger: 1.2, treasure: 0.6 };
  if (row === 2) return { fight: 3, shop: 2.2, elite: act > 1 ? 1.6 : 1, event: 1.2, treasure: 0.6 };
  if (row === 3) return { fight: 3, elite: 1.6, event: 1.6, mint: 1.1, forger: 1.1, treasure: 0.3 };
  if (row === 4) return { fight: 2.4, shop: 1.6, event: 1.2, treasure: 1, elite: 1.1, camp: 0.8 };
  return { camp: 3, shop: 1.4 };
}

/** One act. Every lane has a node on every row; edges go straight or one lane over, never crossing. */
export function makeAct(act, rand = Math.random) {
  const rows = [];
  for (let r = 0; r < ROWS; r += 1) {
    const row = [];
    for (let lane = 0; lane < LANES; lane += 1) {
      row.push({ row: r, lane, type: pick(rand, rowWeights(r, act)), next: [] });
    }
    rows.push(row);
  }
  // A row offers at least two kinds of stop where it can.
  for (let r = 1; r < ROWS; r += 1) {
    const types = new Set(rows[r].map((n) => n.type));
    if (types.size === 1 && r !== ROWS - 1) rows[r][1].type = r % 2 ? COIN_STOPS[Math.floor(rand() * COIN_STOPS.length)] : "shop";
  }
  // Make sure at least one shop and one coin stop exist on the act.
  const all = rows.flat();
  if (!all.some((n) => n.type === "shop")) rows[2][Math.floor(rand() * LANES)].type = "shop";
  if (!all.some((n) => COIN_STOPS.includes(n.type))) rows[3][Math.floor(rand() * LANES)].type = COIN_STOPS[Math.floor(rand() * COIN_STOPS.length)];
  // Edges.
  for (let r = 0; r < ROWS - 1; r += 1) {
    for (let lane = 0; lane < LANES; lane += 1) rows[r][lane].next.push(lane);
    for (let lane = 0; lane < LANES - 1; lane += 1) {
      // A diagonal from lane to lane+1, or from lane+1 to lane, but not both (they would cross).
      const roll = rand();
      if (roll < 0.38) rows[r][lane].next.push(lane + 1);
      else if (roll < 0.76) rows[r][lane + 1].next.push(lane);
    }
    for (let lane = 0; lane < LANES; lane += 1) rows[r][lane].next.sort();
  }
  return { act, rows, boss: { type: "boss" } };
}

/** Lanes you may enter next. pos is null at the start of an act. */
export function openLanes(map, pos) {
  if (!pos) return [0, 1, 2];
  if (pos.row >= ROWS - 1) return [];
  return map.rows[pos.row][pos.lane].next;
}
