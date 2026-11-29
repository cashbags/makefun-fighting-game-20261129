// shots.js — staged scenes for the entry's screenshots. The judge sees
// the game mostly through these four shots, so each one is posed on
// purpose: the roster, a move landing, a special, and the round ending.
//
// A shot is a query (?shot=select|fight|special|ko&seed=1) that puts the
// game straight into a frozen pose: the fighters, their health, the
// sparks and the banner are all set directly, then the simulation stops,
// so the captured frame is the same on every run. Nothing here is a
// render trick — the scene is the real game state, drawn by render.js.

import { createFighter } from './combat.js';
import { fighterById } from './fighters.js';
import { movesFor } from './moves.js';

// Spawn a burst of hit sparks at a point, with fixed (seeded) scatter.
export function spawnSparks(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    game.particles.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * (3 + (i % 3)),
      vy: Math.sin(a) * (3 + (i % 3)),
      life: 22, maxLife: 22,
      color, size: 3,
    });
  }
  game.particles.push({
    kind: 'ring', x, y, vx: 0, vy: 0,
    life: 18, maxLife: 18, color: '#ffffff', size: 26,
  });
}

// Put the game into one staged scene. `game` is the live game object
// from main.js; after this returns, main.js freezes the simulation.
export function applyShot(game, name) {
  if (name === 'select') {
    game.screen = 'select';
    game.selectPhase = 1;
    game.cursor = 0;
    game.selections = [null, null];
    return;
  }

  // Every fight shot shares the same base: Sari vs Lilis on the pier,
  // mid-fight, both chefs hurt, meter half full.
  const sari = fighterById('sari');
  const lilis = fighterById('lilis');
  game.fighters = [
    createFighter(sari, 'p1', 480),
    createFighter(lilis, 'p2', 800),
  ];
  game.fighters[0].hp = 72;
  game.fighters[0].hpGhost = 72;
  game.fighters[0].meter = 55;
  game.fighters[1].hp = 58;
  game.fighters[1].hpGhost = 58;
  game.fighters[1].meter = 40;
  game.fighters[0].roundsWon = 1;
  game.match.phase = 'fight';
  game.match.phaseT = 200;
  game.match.timer = 60 * 42; // 42 seconds left
  game.screen = 'fight';

  if (name === 'fight') {
    // Sari's heavy wok slam is landing on Lilis: active frames, sparks
    // at the contact point, Lilis in hit recoil.
    const [a, b] = game.fighters;
    a.attack = movesFor('sari').heavy;
    a.attackT = a.attack.startup + 1;
    a.state = 'attack';
    a.stateT = a.attackT;
    b.state = 'hit';
    b.stateT = 3;
    b.flash = 5;
    b.hp = 47;
    b.hpGhost = 58;
    spawnSparks(game, 700, 470, '#ffd27d', 14);
    game.texts.push({ x: 700, y: 420, vy: -1, life: 40, text: '11', color: '#ffffff', size: 26 });
    game.texts.push({ x: 640, y: 180, vy: 0, life: 40, text: 'WOK SLAM', color: '#f1c40f', size: 22 });
    return;
  }

  if (name === 'special') {
    // Sari's Wok Tornado special, full arc, Lilis blocking and chipped.
    const [a, b] = game.fighters;
    a.attack = movesFor('sari').special;
    a.attackT = a.attack.startup + 2;
    a.state = 'attack';
    a.stateT = a.attackT;
    a.meter = 50;
    b.state = 'block';
    b.stateT = 4;
    b.blocking = true;
    b.hp = 56;
    b.hpGhost = 58;
    spawnSparks(game, 720, 460, '#e67e22', 18);
    game.particles.push({
      kind: 'ring', x: 640, y: 480, vx: 0, vy: 0,
      life: 22, maxLife: 22, color: '#e67e22', size: 90,
    });
    game.texts.push({ x: 640, y: 180, vy: 0, life: 40, text: 'WOK TORNADO!', color: '#e67e22', size: 30 });
    game.texts.push({ x: 720, y: 420, vy: -1, life: 40, text: 'BLOCKED', color: '#aed6f1', size: 20 });
    return;
  }

  if (name === 'ko') {
    // The round is over: Lilis is down, Sari poses, the K.O. banner is up.
    const [a, b] = game.fighters;
    a.state = 'win';
    a.stateT = 20;
    a.hp = 64;
    a.hpGhost = 64;
    a.roundsWon = 2;
    b.state = 'ko';
    b.stateT = 30;
    b.hp = 0;
    b.hpGhost = 0;
    b.x = 880;
    game.match.phase = 'roundEnd';
    game.match.phaseT = 40;
    game.match.round = 3; // the deciding round, so the HUD reads FINAL ROUND
    game.match.roundWinner = 'p1';
    game.match.wins.p1 = 2;
    game.match.matchWinner = 'p1';
    game.banner = { main: 'K.O.!', sub: 'SARI WINS THE DUEL', color: '#ffb347' };
    spawnSparks(game, 880, 520, '#ffd27d', 10);
    return;
  }

  // Unknown shot name: fall back to the plain fight pose.
  applyShot(game, 'fight');
}
