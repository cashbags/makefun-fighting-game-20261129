// main.js — WOK CLASH's game loop and screens. One file owns the flow:
//   title → fighter select (P1, then P2) → stage select → fight → rematch
// and the fixed-step loop (60 frames a second, one step per frame, slow
// motion by stepping fewer frames). The fight itself lives in combat.js
// and rounds.js; the pictures live in render.js; the staged screenshots
// live in shots.js.
//
// Shot mode: ?shot=select|fight|special|ko stages a frozen scene for the
// entry's screenshots and stops the simulation, so the capture is the
// same every time. ?shot= is only for the maker's screenshots — a player
// opening the game normally never sees it.

import { createFighter, stepFighter, isKO } from './combat.js';
import { createMatch, stepMatch, resetRound } from './rounds.js';
import { fighterById, roster } from './fighters.js';
import { STAGES, stageById, buildStageDecor, drawStage } from './stages.js';
import { createInput, attachKeyboard, playerInput, anyOfPressed, consume, P1_KEYS, P2_KEYS, MENU_KEYS } from './input.js';
import { initAudio, sfxHit, sfxBlock, sfxWhoosh, sfxSpecial, sfxKO, sfxBell, sfxSelect } from './audio.js';
import { drawFighter, drawParticles, drawFloatTexts, drawHUD, drawBanner, drawTitle, drawFighterSelect, drawStageSelect } from './render.js';
import { applyShot, spawnSparks } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  screen: 'title', // title | select | stage | fight
  t: 0, // global frame counter
  fighters: [],
  match: createMatch(),
  stage: STAGES[0],
  decor: buildStageDecor(STAGES[0]),
  particles: [],
  texts: [],
  shake: 0,
  banner: null,
  // Select screens.
  selectPhase: 1, // 1 = P1 picks, 2 = P2 picks
  cursor: 0,
  selections: [null, null],
  stageCursor: 0,
  // Shot mode: staged + frozen, for screenshots only.
  shot: null,
  frozen: false,
};

const input = createInput();
attachKeyboard(input, () => initAudio());

// --- particles and floating text -------------------------------------------

function addSparks(x, y, color, n) {
  spawnSparks(game, x, y, color, n);
}

function addText(x, y, str, color, size) {
  game.texts.push({ x, y, vy: -1.2, life: 45, text: str, color, size: size || 22 });
}

function stepParticles() {
  for (const p of game.particles) {
    p.life -= 1;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.vx *= 0.96;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const t of game.texts) {
    t.life -= 1;
    t.y += t.vy;
  }
  game.texts = game.texts.filter((t) => t.life > 0);
  if (game.shake > 0) game.shake -= 1;
}

// --- combat events: sparks, sound, banners ----------------------------------

function handleCombatEvents(events) {
  for (const e of events) {
    if (e.type === 'hit') {
      const midX = (e.attacker.x + e.defender.x) / 2;
      const midY = e.defender.y - 90;
      addSparks(midX, midY, e.attacker.def.accent, e.move.kind === 'special' ? 20 : 12);
      addText(midX, midY - 40, String(e.damage), '#ffffff', 26);
      if (e.combo) addText(midX, midY - 72, e.combo, '#f1c40f', 22);
      game.shake = e.move.kind === 'heavy' ? 8 : e.move.kind === 'special' ? 12 : 4;
      sfxHit(e.move.kind === 'light' ? 0 : e.move.kind === 'heavy' ? 1 : 2);
      if (e.move.kind === 'special') sfxSpecial();
    } else if (e.type === 'block') {
      const midX = (e.attacker.x + e.defender.x) / 2;
      addSparks(midX, e.defender.y - 90, '#aed6f1', 6);
      sfxBlock();
    } else if (e.type === 'roundWon') {
      game.banner = { main: 'K.O.!', sub: `${e.winner === 'p1' ? game.fighters[0].def.name : game.fighters[1].def.name} TAKES THE ROUND`, color: '#ffb347' };
      sfxKO();
    } else if (e.type === 'timeout') {
      game.banner = { main: 'TIME UP', sub: 'THE HEALTHIER CHEF TAKES IT', color: '#ffffff' };
      sfxBell();
    } else if (e.type === 'matchWon') {
      game.banner = {
        main: `${(e.winner === 'p1' ? game.fighters[0].def.name : game.fighters[1].def.name).toUpperCase()} WINS!`,
        sub: 'PRESS ENTER FOR A REMATCH',
        color: '#f1c40f',
      };
    } else if (e.type === 'fight') {
      game.banner = null;
      sfxBell();
    } else if (e.type === 'nextRound') {
      game.banner = null;
    }
  }
}

// --- screens ----------------------------------------------------------------

function startFight() {
  const [i1, i2] = game.selections;
  const f1 = fighterById(roster()[i1].id);
  const f2 = fighterById(roster()[i2].id);
  game.fighters = [
    createFighter(f1, 'p1', 440),
    createFighter(f2, 'p2', 840),
  ];
  for (const f of game.fighters) f.hpGhost = f.hp;
  game.stage = stageById(STAGES[game.stageCursor].id);
  game.decor = buildStageDecor(game.stage);
  game.match = createMatch();
  game.particles = [];
  game.texts = [];
  game.banner = { main: 'ROUND 1', sub: 'GET READY…', color: '#ffffff' };
  game.screen = 'fight';
}

function stepTitle() {
  if (anyOfPressed(input, MENU_KEYS.confirm)) {
    sfxSelect();
    game.screen = 'select';
    game.selectPhase = 1;
    game.cursor = 0;
    game.selections = [null, null];
  }
}

function stepSelect() {
  const n = roster().length;
  if (input.pressed.has('ArrowLeft') || input.pressed.has('KeyA')) {
    game.cursor = (game.cursor + n - 1) % n;
    sfxSelect();
  }
  if (input.pressed.has('ArrowRight') || input.pressed.has('KeyD')) {
    game.cursor = (game.cursor + 1) % n;
    sfxSelect();
  }
  if (anyOfPressed(input, MENU_KEYS.back)) {
    if (game.selectPhase === 2) {
      game.selectPhase = 1;
      game.selections[1] = null;
    } else {
      game.screen = 'title';
    }
    return;
  }
  if (anyOfPressed(input, MENU_KEYS.confirm)) {
    sfxSelect();
    game.selections[game.selectPhase - 1] = game.cursor;
    if (game.selectPhase === 1) {
      game.selectPhase = 2;
      game.cursor = (game.cursor + 1) % n;
    } else {
      game.screen = 'stage';
      game.stageCursor = 0;
    }
  }
}

function stepStage() {
  const n = STAGES.length;
  if (input.pressed.has('ArrowLeft') || input.pressed.has('KeyA')) {
    game.stageCursor = (game.stageCursor + n - 1) % n;
    sfxSelect();
  }
  if (input.pressed.has('ArrowRight') || input.pressed.has('KeyD')) {
    game.stageCursor = (game.stageCursor + 1) % n;
    sfxSelect();
  }
  if (anyOfPressed(input, MENU_KEYS.back)) {
    game.screen = 'select';
    game.selectPhase = 2;
    return;
  }
  if (anyOfPressed(input, MENU_KEYS.confirm)) {
    sfxSelect();
    startFight();
  }
}

function stepFight() {
  const events = [];
  const [a, b] = game.fighters;
  // Ghost health drains toward real health after a hit.
  for (const f of game.fighters) {
    if (f.hpGhost > f.hp) f.hpGhost = Math.max(f.hp, f.hpGhost - 0.4);
    else f.hpGhost = f.hp;
  }
  if (game.match.phase === 'fight') {
    const inA = playerInput(input, P1_KEYS);
    const inB = playerInput(input, P2_KEYS);
    // A swing's whoosh plays when it starts.
    for (const [f, inp] of [[a, inA], [b, inB]]) {
      if ((inp.light || inp.heavy || inp.special) && f.state !== 'attack') sfxWhoosh();
    }
    stepFighter(a, inA, b, events);
    stepFighter(b, inB, a, events);
  } else if (game.match.phase === 'intro' || game.match.phase === 'roundEnd') {
    // Fighters still settle (gravity, knockback) between rounds.
    stepFighter(a, { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false }, b, events);
    stepFighter(b, { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false }, a, events);
  }
  stepMatch(game.match, game.fighters, events);
  handleCombatEvents(events);
  stepParticles();
  // Banner text follows the phase.
  if (game.match.phase === 'intro') {
    game.banner = {
      main: game.match.round >= 3 ? 'FINAL ROUND' : `ROUND ${game.match.round}`,
      sub: 'GET READY…',
      color: '#ffffff',
    };
  } else if (game.match.phase === 'fight') {
    if (game.match.phaseT < 50 && game.banner && game.banner.main === 'FIGHT!') {
      // keep the FIGHT! banner briefly
    } else if (game.match.phaseT === 0) {
      game.banner = { main: 'FIGHT!', sub: '', color: '#f1c40f' };
    } else if (game.match.phaseT > 50) {
      game.banner = null;
    }
  }
  if (game.match.phase === 'matchEnd' && anyOfPressed(input, MENU_KEYS.confirm)) {
    game.screen = 'title';
    game.match = createMatch();
    game.fighters = [];
    game.banner = null;
  }
}

// --- the loop ----------------------------------------------------------------

function step() {
  game.t += 1;
  if (game.screen === 'title') stepTitle();
  else if (game.screen === 'select') stepSelect();
  else if (game.screen === 'stage') stepStage();
  else if (game.screen === 'fight') stepFight();
  consume(input);
}

function render() {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  if (game.screen === 'title') {
    drawTitle(ctx, game.t);
  } else if (game.screen === 'select') {
    drawFighterSelect(ctx, game, game.t);
  } else if (game.screen === 'stage') {
    drawStageSelect(ctx, game, game.t);
  } else {
    drawStage(ctx, game.stage, game.decor, game.t);
    for (const f of game.fighters) drawFighter(ctx, f, game.t);
    drawParticles(ctx, game.particles);
    drawFloatTexts(ctx, game.texts);
    drawHUD(ctx, game);
    if (game.banner) drawBanner(ctx, game.banner.main, game.banner.sub, game.banner.color);
  }
  ctx.restore();
}

// Slow motion: during KO the loop steps the world once every 4 frames.
let frame = 0;
function loop() {
  frame += 1;
  if (!game.frozen) {
    const slow = game.match.slowmo > 0;
    if (!slow || frame % 4 === 0) step();
  }
  render();
  requestAnimationFrame(loop);
}

// --- shot mode ---------------------------------------------------------------

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  game.shot = shot;
  applyShot(game, shot);
  game.frozen = true;
  // One render pass now, so the first painted frame is already the pose.
  render();
}

requestAnimationFrame(loop);

// Expose the live game for the play check (window.__game).
window.__game = game;
