// Everything the rider can wear and every part of the bike that can change. need: cred that opens it.
const list = l => l.map(([name, c, need = 0, more]) => ({ id: name.toLowerCase().replace(/\W+/g, '-'), name, c, need, ...more }));
const outfit = (name, jersey, pants, need, top = 'tee', legs = 'long') => [name, [jersey, pants], need, { jersey, pants, top, legs }], style = (name, need, id) => [name, null, need, { id }];

export const LISTS = {
  outfit: list([
    outfit('Coral', '#2340e6', '#26242e', 0), outfit('Harbour', '#f59e2b', '#2b2f3a', 0), outfit('Grey hoodie', '#8b919c', '#26242e', 0, 'hoodie'), outfit('White vest', '#ffffff', '#2f6fd0', 150, 'vest', 'shorts'),
    outfit('Taxi', '#1d1f27', '#3b3d47', 300), outfit('Beach', '#ffd23f', '#1f9e96', 500, 'tee', 'shorts'), outfit('Bakery', '#d64545', '#5a3d34', 700), outfit('Green hoodie', '#2f9a5f', '#3d5a80', 1000, 'hoodie'),
    outfit('Kite', '#ffffff', '#33254a', 1300), outfit('Red vest', '#e23b3b', '#23242c', 1700, 'vest', 'shorts'), outfit('Dirt', '#7a4a2a', '#2c241f', 2100), outfit('Pink hoodie', '#f277b0', '#2b2f3a', 2600, 'hoodie', 'shorts'),
    outfit('Night bus', '#e8ff4a', '#1c1a33', 3200), outfit('City crosser', '#ff4a3a', '#ffffff', 4500)]),
  helmet: list([style('BMX', 0, 'bmx'), style('Skate', 200, 'skate'), style('Full face', 1200, 'full')]),
  helmetC: list([['White', '#ffffff'], ['Black', '#26262e'], ['Red', '#e8402f'], ['Harbour blue', '#0f3d4c', 200], ['Taxi yellow', '#ffc21a', 400], ['Cream', '#fff1d6', 700], ['Blue', '#2f62f0', 1000], ['Pink', '#e84aa7', 1400], ['Lime', '#a4d13c', 2100], ['Neon', '#e8ff4a', 3000]]),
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
  wear: { name: 'Wardrobe', parts: [{ name: 'Outfit', pick: 'outfit', see: [1.05, ...all] }, { name: 'Helmet', pick: 'helmet', tint: 'helmetC', see: [.75, 2.35, 1.5] }, { name: 'Hair', tint: 'hair', see: [2.05, 2.2, 1.6] }, { name: 'Shoes', pick: 'shoes', tint: 'shoesC', see: [1.25, .55, 1.6] }, { name: 'Bag', pick: 'bag', tint: 'bagC', see: [2.3, 1.85, 2.1] }] },
  bike: { name: 'Bike', parts: [{ name: 'Frame', tint: 'frame', see: [1.05, ...bike] }, { name: 'Tyres', tint: 'tyres', see: [1.3, ...bike] }, { name: 'Rims', tint: 'rims', see: [1.3, ...bike] }, { name: 'Grips', tint: 'grips', see: [.6, .95, 1.9] }, { name: 'Seat', tint: 'seat', see: [2.1, .85, 1.7] }] }
};
export const find = (k, id) => LISTS[k].find(q => q.id === id) ?? LISTS[k][0];

// A complete look from whatever a save holds. Older saves chose one of eight bikes, each with its own clothes.
const KITS = ['coral', 'harbour', 'taxi', 'bakery', 'kite', 'dirt', 'night-bus', 'city-crosser'], LIDS = ['white', 'harbour-blue', 'taxi-yellow', 'cream', 'pink', 'lime', 'neon', 'taxi-yellow'];
export function tidy(save) {
  const l = save.look ?? { frame: KITS[save.kit], outfit: KITS[save.kit], helmetC: LIDS[save.kit] }; return Object.fromEntries(Object.keys(LISTS).map(k => [k, find(k, l[k]).id]));
}

let key, now; // what the model and the colours need to know, kept until something changes
export function dress(l, who) {
  const k = who + Object.values(l).join(); if (k === key) return now; key = k; const c = q => find(q, l[q]).c, o = find('outfit', l.outfit);
  return now = { key, who, top: o.top, legs: o.legs, helmet: l.helmet, shoes: l.shoes, bag: l.bag, c: { frame: c('frame'), tyre: c('tyres'), rims: c('rims'), grip: c('grips'), seat: c('seat'), jersey: o.jersey, pants: o.pants, helmet: c('helmetC'), kicks: c('shoesC'), hair: c('hair'), pack: c('bagC') } };
}
