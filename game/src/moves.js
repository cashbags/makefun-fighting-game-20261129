// moves.js — the 12 moves and 9 named combos of WOK CLASH.
//
// A move is a frame table, the fighting-game way: startup frames where the
// chef winds up, active frames where the weapon can connect, recovery
// frames where the chef is open. Ranges are in pixels from the chef's
// centre, damage is health points out of 100, and every move pays for
// itself in meter: landing hits fills the meter that fires specials.
//
// Combos are input sequences, not buttons: land the listed kinds in order
// inside the combo window and the last hit becomes the named finisher,
// dealing bonus damage and printing the combo's name on screen.

import { fighterById } from './fighters.js';

// Base frame tables per kind, before a chef's own scales apply.
// kind: light = fast jab, heavy = slow slam, special = meter move.
const BASE_MOVES = {
  light: {
    kind: 'light', name: 'Jab',
    damage: 5, range: 78, startup: 4, active: 3, recovery: 8,
    hitstun: 12, blockstun: 6, knockback: 2, meterGain: 8, meterCost: 0,
  },
  heavy: {
    kind: 'heavy', name: 'Slam',
    damage: 11, range: 92, startup: 10, active: 4, recovery: 18,
    hitstun: 20, blockstun: 10, knockback: 6, meterGain: 14, meterCost: 0,
  },
  special: {
    kind: 'special', name: 'Special',
    damage: 20, range: 120, startup: 14, active: 6, recovery: 24,
    hitstun: 28, blockstun: 14, knockback: 11, meterGain: 0, meterCost: 50,
  },
};

// Each chef's named version of the three kinds: same frame skeleton,
// their own flavour and their own range/damage scales from fighters.js.
export const MOVE_NAMES = {
  sari: {
    light: 'Wok Tap',
    heavy: 'Wok Slam',
    special: 'Wok Tornado',
  },
  bimo: {
    light: 'Skewer Jab',
    heavy: 'Skewer Sweep',
    special: 'Skewer Storm',
  },
  lilis: {
    light: 'Ladle Flick',
    heavy: 'Ladle Crush',
    special: 'Chili Blast',
  },
  agus: {
    light: 'Noodle Flick',
    heavy: 'Noodle Sweep',
    special: 'Noodle Whip',
  },
};

// Build the three concrete moves for one chef, scales applied.
export function movesFor(fighterId) {
  const chef = fighterById(fighterId);
  const names = MOVE_NAMES[fighterId] || MOVE_NAMES.sari;
  const out = {};
  for (const kind of ['light', 'heavy', 'special']) {
    const base = BASE_MOVES[kind];
    out[kind] = {
      ...base,
      name: names[kind],
      damage: Math.round(base.damage * chef.damageScale),
      range: Math.round(base.range * chef.rangeScale),
      startup: Math.max(2, Math.round(base.startup / chef.speedScale)),
      active: base.active,
      recovery: Math.max(4, Math.round(base.recovery / chef.speedScale)),
    };
  }
  return out;
}

// The 9 named combos. `seq` is the kinds to press in order; `chef` is the
// chef who owns it, or 'any' for the universal one. The finisher is the
// last hit of the sequence: it deals 1.5x damage and shows the name.
export const COMBOS = [
  { name: 'Wok Toss', chef: 'sari', seq: ['light', 'light', 'heavy'], bonus: 6 },
  { name: 'Flame Flip', chef: 'sari', seq: ['light', 'heavy', 'special'], bonus: 10 },
  { name: 'Skewer Rush', chef: 'bimo', seq: ['light', 'light', 'light'], bonus: 5 },
  { name: 'Pin Cushion', chef: 'bimo', seq: ['heavy', 'light', 'heavy'], bonus: 8 },
  { name: 'Chili Crush', chef: 'lilis', seq: ['heavy', 'heavy', 'light'], bonus: 9 },
  { name: 'Burning Ladle', chef: 'lilis', seq: ['light', 'heavy', 'heavy'], bonus: 9 },
  { name: 'Noodle Snare', chef: 'agus', seq: ['light', 'light', 'special'], bonus: 8 },
  { name: 'Long Pull', chef: 'agus', seq: ['heavy', 'light', 'special'], bonus: 10 },
  { name: 'Pier Rush', chef: 'any', seq: ['light', 'heavy', 'light'], bonus: 5 },
];

// Match a recent input sequence (kinds, oldest first) against the combo
// list for this chef. Returns the combo or null. The window is enforced by
// the caller: it only passes sequences pressed inside COMBO_WINDOW frames.
export function matchCombo(fighterId, recentKinds) {
  for (const combo of COMBOS) {
    if (combo.chef !== 'any' && combo.chef !== fighterId) continue;
    if (recentKinds.length < combo.seq.length) continue;
    const tail = recentKinds.slice(-combo.seq.length);
    let ok = true;
    for (let i = 0; i < combo.seq.length; i++) {
      if (tail[i] !== combo.seq[i]) { ok = false; break; }
    }
    if (ok) return combo;
  }
  return null;
}

// Frames inside which a combo's presses must land.
export const COMBO_WINDOW = 50;

// Chip damage when a hit lands on a blocking chef (10% of the move).
export function chipDamage(move) {
  return Math.max(1, Math.round(move.damage * 0.1));
}
