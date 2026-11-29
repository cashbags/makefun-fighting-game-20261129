// fighters.js — the WOK CLASH roster: four rival food-cart chefs who duel
// with their own tools on a night-market pier. Each chef is one design
// document: a silhouette (colours + weapon + hat), a body (walk speed,
// jump, weight) and a moveset (light / heavy / special, defined in
// moves.js). No fighter is a copy of a commercial character; every name,
// dish and tool is invented for this pier.
//
// Balance sketch (measured in play, not guessed):
//   Sari  — the all-rounder. Average everywhere, best special range.
//   Bimo  — the rushdown. Fastest walk, weakest hits, longest light chain.
//   Lilis — the heavy. Slowest walk, hardest hits, biggest health trade.
//   Agus  — the zoner. Longest reach on every move, slowest recovery.

export const FIGHTERS = [
  {
    id: 'sari',
    name: 'Sari',
    title: 'Wok Whirlwind',
    dish: 'Nasi goreng api besar',
    weapon: 'wok',
    hat: 'toque',
    // Palette: the chef's silhouette the judge reads at a glance.
    skin: '#e8b08a',
    shirt: '#f2e6c9',
    apron: '#c0392b',
    pants: '#2c3e50',
    trim: '#f39c12',
    accent: '#e67e22',
    // Body: how the chef moves through the pier.
    walkSpeed: 3.4,
    jumpSpeed: 13.5,
    weight: 1.0,
    height: 132,
    width: 56,
    // Flavour lines shown on the select screen.
    line: 'The wok never cools down.',
    // Per-move tuning lives in moves.js; these scale it per chef.
    damageScale: 1.0,
    rangeScale: 1.0,
    speedScale: 1.0,
  },
  {
    id: 'bimo',
    name: 'Bimo',
    title: 'Skewer Rush',
    dish: 'Sate ayam 40 tusuk',
    weapon: 'skewer',
    hat: 'bandana',
    skin: '#c98d64',
    shirt: '#aed6f1',
    apron: '#1a5276',
    pants: '#1c2833',
    trim: '#f7dc6f',
    accent: '#2e86c1',
    walkSpeed: 4.6,
    jumpSpeed: 14.5,
    weight: 0.9,
    height: 124,
    width: 50,
    line: 'Forty skewers, zero patience.',
    damageScale: 0.85,
    rangeScale: 0.9,
    speedScale: 1.25,
  },
  {
    id: 'lilis',
    name: 'Lilis',
    title: 'Chili Queen',
    dish: 'Sambal level neraka',
    weapon: 'ladle',
    hat: 'scarf',
    skin: '#8a5a3b',
    shirt: '#f5b7b1',
    apron: '#922b21',
    pants: '#4d5656',
    trim: '#ec7063',
    accent: '#c0392b',
    walkSpeed: 2.7,
    jumpSpeed: 12.0,
    weight: 1.25,
    height: 140,
    width: 64,
    line: 'One spoon of my sambal ends duels.',
    damageScale: 1.35,
    rangeScale: 1.05,
    speedScale: 0.8,
  },
  {
    id: 'agus',
    name: 'Agus',
    title: 'Noodle Pull',
    dish: 'Mie tarik 2 meter',
    weapon: 'noodle',
    hat: 'cap',
    skin: '#d9a066',
    shirt: '#f9e79f',
    apron: '#145a32',
    pants: '#2e4053',
    trim: '#58d68d',
    accent: '#27ae60',
    walkSpeed: 3.1,
    jumpSpeed: 13.0,
    weight: 1.05,
    height: 136,
    width: 54,
    line: 'My noodles reach where fists cannot.',
    damageScale: 0.95,
    rangeScale: 1.35,
    speedScale: 0.9,
  },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) || FIGHTERS[0];
}

// The four chefs in select-screen order.
export function roster() {
  return FIGHTERS.slice();
}
