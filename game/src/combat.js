// combat.js — the fight itself: bodies, hits, and the rules that decide
// them. A fighter is a small state machine (idle / walk / jump / attack /
// block / hit / ko / win) with a frame counter; an attack is a move from
// moves.js played through its startup / active / recovery frames. Hits
// resolve once per swing, in the active window, by range and facing.
//
// Physics are deliberately plain: gravity pulls, the ground is flat, the
// pier walls stop both chefs. Determinism: nothing here reads the clock or
// Math.random — the same inputs replay the same fight, frame for frame.

import { movesFor, matchCombo, chipDamage, COMBO_WINDOW } from './moves.js';
import { fighterById } from './fighters.js';

export const GRAVITY = 0.9;
export const GROUND_Y = 560; // feet height of the pier floor, in pixels
export const ARENA_LEFT = 60;
export const ARENA_RIGHT = 1220;
export const MAX_HP = 100;
export const MAX_METER = 100;

// One fighter's live state. `def` is the roster entry from fighters.js.
export function createFighter(def, player, x) {
  return {
    def,
    player, // 'p1' or 'p2'
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: player === 'p1' ? 1 : -1,
    hp: MAX_HP,
    meter: 0,
    state: 'idle',
    stateT: 0,
    stun: 0, // stun frames left (hitstun or blockstun, from the move)
    hpGhost: MAX_HP, // pale ghost bar that drains after the health bar
    attack: null, // the move being played, or null
    attackT: 0,
    attackHasHit: false,
    blocking: false,
    onGround: true,
    roundsWon: 0,
    comboHits: 0, // consecutive hits landed by this fighter
    comboT: 0, // frames since the last landed hit
    recentKinds: [], // kinds pressed, for combo matching
    recentT: 0, // frames since the oldest kept press
    flash: 0, // white hit-flash frames left
    shake: 0,
    activeCombo: null, // combo name to show when the finisher lands
  };
}

// Can this fighter start a new action this frame?
export function canAct(f) {
  return f.state === 'idle' || f.state === 'walk' || f.state === 'jump';
}

// Start an attack of `kind` ('light' | 'heavy' | 'special').
// Returns true when the attack started. A special needs 50 meter.
export function startAttack(f, kind) {
  if (!canAct(f)) return false;
  const moves = movesFor(f.def.id);
  const move = moves[kind];
  if (!move) return false;
  if (kind === 'special' && f.meter < move.meterCost) return false;
  if (kind === 'special') f.meter -= move.meterCost;
  f.attack = move;
  f.attackT = 0;
  f.attackHasHit = false;
  f.state = 'attack';
  f.stateT = 0;
  f.vx = 0;
  f.recentKinds.push(kind);
  f.recentT = 0;
  if (f.recentKinds.length > 3) f.recentKinds.shift();
  return true;
}

// Horizontal reach of a move from the attacker's centre, in pixels.
function inRange(attacker, defender, move) {
  const gap = Math.abs(defender.x - attacker.x) - defender.def.width / 2;
  return gap <= move.range;
}

// Resolve one swing that is inside its active window. `events` collects
// what happened this frame so the caller can spawn sparks, sounds and
// floating text: { type: 'hit'|'block'|'whiff', attacker, defender, move,
// damage, combo }.
export function resolveAttack(attacker, defender, events) {
  const move = attacker.attack;
  if (!move || attacker.attackHasHit) return;
  const inWindow =
    attacker.attackT >= move.startup &&
    attacker.attackT < move.startup + move.active;
  if (!inWindow) return;
  const facingRight = attacker.facing === 1;
  const defenderAhead =
    (facingRight && defender.x >= attacker.x) ||
    (!facingRight && defender.x <= attacker.x);
  if (!defenderAhead || !inRange(attacker, defender, move)) return;

  attacker.attackHasHit = true;
  const combo = matchCombo(attacker.def.id, attacker.recentKinds);
  let damage = move.damage;
  if (combo) damage += combo.bonus;
  const blocked = defender.blocking && defender.onGround && defender.state !== 'hit';

  if (blocked) {
    const chip = chipDamage(move);
    defender.hp = Math.max(0, defender.hp - chip);
    defender.state = 'block';
    defender.stateT = 0;
    defender.stun = move.blockstun;
    defender.vx = move.knockback * 0.4 * attacker.facing;
    events.push({ type: 'block', attacker, defender, move, damage: chip, combo: null });
    return;
  }

  defender.hp = Math.max(0, defender.hp - damage);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.stun = move.hitstun;
  defender.flash = 6;
  defender.vx = move.knockback * attacker.facing;
  defender.vy = move.kind === 'heavy' ? -3 : 0;
  defender.onGround = move.kind === 'heavy' ? false : defender.onGround;
  attacker.comboHits += 1;
  attacker.comboT = 0;
  attacker.meter = Math.min(MAX_METER, attacker.meter + move.meterGain);
  if (combo) attacker.activeCombo = combo;
  events.push({
    type: 'hit', attacker, defender, move, damage,
    combo: combo ? combo.name : null,
  });
}

// One fixed frame (1/60 s) of a fighter: timers, gravity, walking, and
// the attack clock. `input` is { left, right, jump, block, light, heavy,
// special } already edge-detected by input.js; `opponent` is the other
// fighter, for facing.
export function stepFighter(f, input, opponent, events) {
  f.stateT += 1;
  if (f.flash > 0) f.flash -= 1;
  if (f.comboT < 9999) f.comboT += 1;
  if (f.comboT > 90) f.comboHits = 0;
  f.recentT += 1;
  if (f.recentT > COMBO_WINDOW) f.recentKinds = [];

  // Facing follows the opponent whenever the fighter can turn.
  if (f.state === 'idle' || f.state === 'walk') {
    f.facing = opponent.x >= f.x ? 1 : -1;
  }

  if (f.state === 'hit' || f.state === 'block') {
    if (f.stateT >= f.stun) {
      f.state = 'idle';
      f.stateT = 0;
      f.vx = 0;
    }
  }

  if (f.state === 'attack' && f.attack) {
    f.attackT += 1;
    resolveAttack(f, opponent, events);
    const move = f.attack;
    if (f.attackT >= move.startup + move.active + move.recovery) {
      f.attack = null;
      f.state = 'idle';
      f.stateT = 0;
    }
  }

  if (canAct(f)) {
    f.blocking = !!input.block && f.onGround;
    if (f.blocking) {
      f.state = 'block';
      f.stateT = 0;
      f.vx = 0;
    } else if (f.state === 'block') {
      f.state = 'idle';
      f.stateT = 0;
    }
    if (!f.blocking) {
      if (input.light) startAttack(f, 'light');
      else if (input.heavy) startAttack(f, 'heavy');
      else if (input.special) startAttack(f, 'special');
    }
    if (f.state === 'idle' || f.state === 'walk') {
      if (input.jump && f.onGround) {
        f.vy = -f.def.jumpSpeed;
        f.onGround = false;
        f.state = 'jump';
        f.stateT = 0;
      } else if (input.left || input.right) {
        const dir = input.left ? -1 : 1;
        f.vx = dir * f.def.walkSpeed;
        f.state = 'walk';
        f.stateT = 0;
      } else {
        f.vx = 0;
        if (f.state === 'walk') {
          f.state = 'idle';
          f.stateT = 0;
        }
      }
    }
  }

  // Gravity and the pier floor.
  if (!f.onGround) {
    f.vy += GRAVITY;
    f.y += f.vy;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
      }
    }
  }
  f.x += f.vx;
  if (f.state === 'hit' || f.state === 'block') f.vx *= 0.8;

  // The pier walls stop both chefs; they can never pass through each other.
  const half = f.def.width / 2;
  if (f.x < ARENA_LEFT + half) f.x = ARENA_LEFT + half;
  if (f.x > ARENA_RIGHT - half) f.x = ARENA_RIGHT - half;
  const gap = Math.abs(opponent.x - f.x);
  const minGap = (f.def.width + opponent.def.width) / 2 - 6;
  if (gap < minGap && f.y > GROUND_Y - 40 && opponent.y > GROUND_Y - 40) {
    // Full correction: the walker is pushed back the whole overlap, so
    // walking into the opponent holds the gap at exactly minGap instead
    // of grinding the bodies together a few pixels per frame.
    const push = minGap - gap;
    f.x += f.x < opponent.x ? -push : push;
  }
}

// A fighter is out when their health hits zero.
export function isKO(f) {
  return f.hp <= 0;
}
