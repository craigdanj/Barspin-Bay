// Everything the rider can wear and every part of the bike that can change. need: cred that opens it.
const list = l => l.map(([name, c, need = 0, more]) => ({ id: name.toLowerCase().replace(/\W+/g, '-'), name, c, need, ...more }));
const style = (name, need, id) => [name, null, need, { id }];

export const LISTS = {
  top: list([style('T-shirt', 0, 'tee'), style('Long sleeve', 0, 'long'), style('Vest', 150, 'vest'), style('Hoodie', 400, 'hoodie'), style('Tang shirt', 700, 'tang'), style('Puffer vest', 900, 'puffer'), style('Race top', 1100, 'race')]),
  topC: list([['Blue', '#2340e6'], ['White', '#ffffff'], ['Black', '#1d1f27'], ['Grey', '#8b919c'], ['Orange', '#f59e2b', 100], ['Red', '#d64545', 200], ['Yellow', '#ffd23f', 350], ['Green', '#2f9a5f', 550], ['Teal', '#14a596', 800], ['Brown', '#7a4a2a', 1100], ['Pink', '#f277b0', 1500], ['Purple', '#7c5cff', 2000], ['Neon', '#e8ff4a', 2800], ['Coral', '#ff4a3a', 3600]]),
  legs: list([style('Trousers', 0, 'long'), style('Shorts', 0, 'shorts'), style('Baggy', 300, 'baggy'), style('Knee pads', 900, 'pads')]),
  legsC: list([['Black', '#26242e'], ['Navy', '#2b2f3a'], ['Denim', '#3d5a80'], ['Grey', '#3b3d47', 100], ['Khaki', '#a08a5c', 200], ['Brown', '#5a3d34', 350], ['Blue', '#2f6fd0', 550], ['Teal', '#1f9e96', 800], ['Dark brown', '#2c241f', 1100], ['Purple', '#33254a', 1500], ['Red', '#c93a30', 2200], ['White', '#ffffff', 3200]]),
  helmet: list([style('BMX', 0, 'bmx'), style('Skate', 200, 'skate'), style('Full face', 1200, 'full'),
    // suits: the colour a silly helmet comes in, until the player picks another
    ...[['Rubber duck', 600, 'duck', 'taxi-yellow'], ['Traffic cone', 800, 'cone', 'orange'], ['Frog', 1000, 'frog', 'green'], ['Shark', 1600, 'shark', 'grey'], ['Unicorn', 2500, 'unicorn', 'white']].map(([n, need, id, suits]) => [n, null, need, { id, suits }])]),
  helmetC: list([['White', '#ffffff'], ['Black', '#26262e'], ['Red', '#e8402f'], ['Grey', '#7890a0'], ['Harbour blue', '#0f3d4c', 200], ['Orange', '#ff6a1a', 300], ['Taxi yellow', '#ffc21a', 400], ['Green', '#4fb03c', 550], ['Cream', '#fff1d6', 700], ['Blue', '#2f62f0', 1000], ['Pink', '#e84aa7', 1400], ['Lime', '#a4d13c', 2100], ['Neon', '#e8ff4a', 3000]]),
  skin: list([['Fair', '#f3cdb0'], ['Light', '#e2ae87'], ['Tan', '#c98a62'], ['Olive', '#ae7a4e'], ['Brown', '#8f5a38'], ['Deep brown', '#6b4029'], ['Deep', '#472a1d']]), // always free
  hair: list([['Brown', '#6f4c39'], ['Black', '#1f1b1e'], ['Blonde', '#dcb468'], ['Ginger', '#bd5527'], ['Grey', '#aaa7a5'], ['Pink', '#f05fa8', 400], ['Blue', '#3a78e8', 800], ['Green', '#3fb46d', 1200]]),
  shoes: list([style('Low', 0, 'low'), style('High-tops', 250, 'high')]),
  shoesC: list([['White', '#ffffff'], ['Black', '#26262e'], ['Red', '#e8402f', 150], ['Blue', '#2f62f0', 350], ['Yellow', '#ffc21a', 600], ['Teal', '#14b8a6', 900], ['Pink', '#e84aa7', 1500]]),
  bag: list([style('Backpack', 0, 'pack'), style('None', 0, 'none'), style('Small pack', 300, 'small'), style('Courier bag', 900, 'courier')]),
  bagC: list([['Black', '#2e2a30'], ['Navy', '#263a6b'], ['Olive', '#6c7038', 200], ['Red', '#d13a2c', 500], ['Yellow', '#f2b424', 900], ['Teal', '#14998c', 1400], ['Purple', '#7c5cff', 2200]]),
  frame: list([['Coral', '#ff4a3a'], ['Harbour', '#14b8a6', 200], ['Taxi', '#ffc21a', 500], ['Midnight', '#262a36', 700], ['Bakery', '#fff1d6', 900], ['Sky', '#3a9cff', 1200], ['Kite', '#e84aa7', 1500], ['Dirt', '#a4d13c', 2300], ['Night bus', '#7c5cff', 3300], ['City crosser', '#ffffff', 4800]]),
  tyres: list([['Black', '#2e2a30'], ['Tan', '#b98a55', 250], ['White', '#f1ece2', 600], ['Red', '#cf3a2c', 1000], ['Blue', '#2c5fd6', 1600], ['Green', '#2fae74', 2400]]),
  rims: list([['Silver', '#f5efe4'], ['Black', '#2b2b33', 100], ['Gold', '#e3ac33', 450], ['Red', '#e8402f', 800], ['Blue', '#2f75f0', 1300], ['Pink', '#ef5fae', 2000]]),
  grips: list([['Red', '#ff4a3a'], ['Black', '#2b2b33'], ['White', '#ffffff', 150], ['Yellow', '#ffc21a', 400], ['Blue', '#2f75f0', 800], ['Mint', '#3dffb0', 1800]]),
  seat: list([['Black', '#2e2a30'], ['Brown', '#7d4d2c', 100], ['White', '#f5f0e6', 350], ['Red', '#d93d2e', 700], ['Blue', '#2c5fd6', 1100], ['Purple', '#7c5cff', 1900]])
};
// The Rider menu. see: which way the stand turns, and how much of the model fills the view (centre height and size, in metres)
const all = [1.36, 3.3], bike = [.78, 2.1];
export const MENU = {
  wear: { name: 'Wardrobe', parts: [{ name: 'Top', pick: 'top', tint: 'topC', see: [1.05, ...all] }, { name: 'Bottom', pick: 'legs', tint: 'legsC', see: [1.25, 1.12, 2.3] }, { name: 'Helmet', pick: 'helmet', tint: 'helmetC', see: [.75, 2.5, 1.85] }, { name: 'Skin', tint: 'skin', see: [.6, 2.1, 1.7] }, { name: 'Hair', tint: 'hair', see: [2.05, 2.2, 1.6] }, { name: 'Shoes', pick: 'shoes', tint: 'shoesC', see: [1.25, .55, 1.6] }, { name: 'Bag', pick: 'bag', tint: 'bagC', see: [2.3, 1.85, 2.1] }] },
  bike: { name: 'Bike', parts: [{ name: 'Frame', tint: 'frame', see: [1.05, ...bike] }, { name: 'Tyres', tint: 'tyres', see: [1.3, ...bike] }, { name: 'Rims', tint: 'rims', see: [1.3, ...bike] }, { name: 'Grips', tint: 'grips', see: [.6, .95, 1.9] }, { name: 'Seat', tint: 'seat', see: [2.1, .85, 1.7] }] }
};
export const find = (k, id) => LISTS[k].find(q => q.id === id) ?? LISTS[k][0];

// A complete look from whatever a save holds. The first saves chose one of eight bikes, each with its own clothes, and later ones a whole outfit.
const KITS = ['coral', 'harbour', 'taxi', 'bakery', 'kite', 'dirt', 'night-bus', 'city-crosser'], LIDS = ['white', 'harbour-blue', 'taxi-yellow', 'cream', 'pink', 'lime', 'neon', 'taxi-yellow'];
const OUTFITS = { coral: 'tee blue long black', harbour: 'tee orange long navy', taxi: 'tee black long grey', bakery: 'tee red long brown', kite: 'tee white long purple', dirt: 'tee brown long dark-brown', 'night-bus': 'tee neon long purple', 'city-crosser': 'tee coral long white', 'grey-hoodie': 'hoodie grey long black', 'white-vest': 'vest white shorts blue', beach: 'tee yellow shorts teal', 'green-hoodie': 'hoodie green long denim', 'red-vest': 'vest red shorts black', 'pink-hoodie': 'hoodie pink shorts navy' };
export function tidy(save) {
  const l = { skin: 'tan', ...save.look ?? { frame: KITS[save.kit], outfit: KITS[save.kit], helmetC: LIDS[save.kit] } }; if (OUTFITS[l.outfit]) [l.top, l.topC, l.legs, l.legsC] = OUTFITS[l.outfit].split(' '); return Object.fromEntries(Object.keys(LISTS).map(k => [k, find(k, l[k]).id]));
}

let key, now; // what the model and the colours need to know, kept until something changes
export function dress(l, who) {
  const k = who + Object.values(l).join(); if (k === key) return now; key = k; const c = q => find(q, l[q]).c;
  return now = { key, who, top: l.top, legs: l.legs, helmet: l.helmet, shoes: l.shoes, bag: l.bag, c: { frame: c('frame'), tyre: c('tyres'), rims: c('rims'), grip: c('grips'), seat: c('seat'), jersey: c('topC'), pants: c('legsC'), helmet: c('helmetC'), kicks: c('shoesC'), hair: c('hair'), tone: c('skin'), pack: c('bagC') } };
}
