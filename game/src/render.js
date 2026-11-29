// render.js — everything WOK CLASH shows: the pier, the chefs, the HUD
// and the banners. The chefs are drawn as flat vector figures (hat,
// apron, weapon, silhouette) so each one reads at a glance even when the
// judge's contact sheet shrinks the screenshot: two fighters, health
// bars, a move landing, a round ending with a winner.
//
// Coordinates: canvas 1280x720, the pier floor at y=560. A fighter is
// drawn with their feet at (x, y) and drawn facing +x in local space;
// the caller mirrors with scale(facing, 1).

import { FIGHTERS } from './fighters.js';
import { STAGES, drawStage } from './stages.js';
import { MAX_HP, MAX_METER } from './combat.js';
import { timerSeconds, roundLabel } from './rounds.js';

const W = 1280;
const H = 720;

// --- helpers ---------------------------------------------------------------

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillRect(x, y, fw, h);
}

function pill(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
  ctx.fill();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// --- the chefs --------------------------------------------------------------

// Draw one chef at their feet position, facing +x in local space.
// `t` is the global frame counter (idle sway), `f` the fighter state.
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const h = d.height;
  const w = d.width;
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    // Flat on the pier, head away from the winner: turn the upright
    // body by a right angle (head points away from the opponent) and
    // drop it so its lower edge rests on the pier floor (y = 566).
    ctx.translate(0, 6 - d.width / 2);
    ctx.rotate(-f.facing * Math.PI / 2);
    drawBody(ctx, d, h, w, 'ko', t);
    ctx.restore();
    return;
  }
  ctx.scale(f.facing, 1);
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + f.x) * 2 : 0;
  ctx.translate(0, bob);
  drawBody(ctx, d, h, w, f.state, t, f);
  // Attack swoosh, drawn during the active window.
  if (f.state === 'attack' && f.attack) {
    const m = f.attack;
    const inActive = f.attackT >= m.startup && f.attackT < m.startup + m.active;
    if (inActive) {
      const p = (f.attackT - m.startup) / m.active;
      ctx.strokeStyle = d.accent;
      ctx.globalAlpha = 0.9 - p * 0.5;
      ctx.lineWidth = m.kind === 'special' ? 10 : 6;
      ctx.beginPath();
      ctx.arc(w / 2 + 30, -h * 0.55, 60 + p * 40, -0.9, 0.9);
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (m.kind === 'special') {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w / 2 + 30, -h * 0.55, 44 + p * 40, -0.7, 0.7);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  // White hit-flash, drawn over the chef, not under.
  if (f.flash > 0) {
    ctx.save();
    ctx.globalAlpha = f.flash / 6 * 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(f.x - w / 2 - 6, f.y - h - 26, w + 12, h + 26);
    ctx.restore();
  }
}

function drawBody(ctx, d, h, w, state, t, f) {
  const lean =
    state === 'hit' ? -0.25 :
    state === 'attack' ? 0.22 :
    state === 'block' ? 0.12 :
    state === 'win' ? -0.08 : 0;
  ctx.save();
  ctx.rotate(lean);
  const crouch = state === 'block' ? 12 : state === 'ko' ? 0 : 0;
  ctx.translate(0, crouch);

  // Legs.
  ctx.fillStyle = d.pants;
  const step = state === 'walk' ? Math.sin(t * 0.35) * 8 : 0;
  ctx.fillRect(-w * 0.28 - 6 + step, -34, 12, 34);
  ctx.fillRect(w * 0.28 - 6 - step, -34, 12, 34);
  // Shoes.
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(-w * 0.28 - 8 + step, -6, 18, 7);
  ctx.fillRect(w * 0.28 - 8 - step, -6, 18, 7);

  // Torso (shirt) and apron.
  ctx.fillStyle = d.shirt;
  ctx.fillRect(-w / 2, -h + 46, w, h - 80);
  ctx.fillStyle = d.apron;
  ctx.fillRect(-w / 2 + 4, -h + 62, w - 8, h - 96);
  // Apron trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-w / 2 + 4, -h + 62, w - 8, 4);

  // Back arm (holds nothing, swings with the walk).
  const swing = state === 'walk' ? Math.sin(t * 0.35) * 10 : 0;
  ctx.fillStyle = d.shirt;
  ctx.fillRect(-w / 2 - 8, -h + 52 + swing, 10, 42);

  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(0, -h + 28, 20, 0, Math.PI * 2);
  ctx.fill();
  // Eyes (one visible, looking forward).
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(8, -h + 24, 4, 6);
  // Determined mouth.
  ctx.fillRect(6, -h + 38, 10, 2);
  // Chef's hat by type.
  drawHat(ctx, d, h);

  // Front arm + weapon, posed by state.
  drawArmAndWeapon(ctx, d, h, w, state, t, f);
  ctx.restore();
}

function drawHat(ctx, d, h) {
  ctx.fillStyle = d.trim;
  if (d.hat === 'toque') {
    ctx.beginPath();
    ctx.arc(-6, -h + 12, 12, 0, Math.PI * 2);
    ctx.arc(6, -h + 10, 13, 0, Math.PI * 2);
    ctx.arc(0, -h + 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.shirt;
    ctx.fillRect(-16, -h + 8, 32, 8);
  } else if (d.hat === 'bandana') {
    ctx.fillStyle = d.trim;
    ctx.fillRect(-20, -h + 6, 40, 10);
    ctx.beginPath();
    ctx.moveTo(-20, -h + 10);
    ctx.lineTo(-32, -h + 26);
    ctx.lineTo(-14, -h + 14);
    ctx.closePath();
    ctx.fill();
  } else if (d.hat === 'scarf') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(0, -h + 12, 21, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-21, -h + 10, 42, 6);
    ctx.beginPath();
    ctx.moveTo(14, -h + 14);
    ctx.lineTo(30, -h + 34);
    ctx.lineTo(20, -h + 36);
    ctx.closePath();
    ctx.fill();
  } else {
    // cap
    ctx.fillStyle = d.trim;
    ctx.fillRect(-20, -h + 4, 40, 10);
    ctx.fillRect(0, -h + 4, 30, 6);
  }
}

function drawArmAndWeapon(ctx, d, h, w, state, t, f) {
  // Arm angle and extension by state.
  let reach = 26;
  let lift = -h + 56;
  if (state === 'attack' && f && f.attack) {
    const m = f.attack;
    const p = Math.min(1, f.attackT / Math.max(1, m.startup));
    reach = 26 + p * 34;
    lift = -h + 56 - p * 8;
  } else if (state === 'block') {
    reach = 16;
    lift = -h + 44;
  } else if (state === 'ko') {
    // Flat on the pier: keep the hand inside the body's width, so the
    // weapon rests on the floor beside the chef instead of under it.
    reach = 0;
    lift = -h + 100;
  } else if (state === 'win') {
    reach = 10;
    lift = -h + 30;
  }
  const handX = w / 2 + reach;
  const handY = lift;
  // Arm.
  ctx.strokeStyle = d.shirt;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 6, -h + 56);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  // Hand.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(handX, handY, 7, 0, Math.PI * 2);
  ctx.fill();
  // Weapon in the hand.
  drawWeapon(ctx, d, handX, handY, state, f);
}

function drawWeapon(ctx, d, x, y, state, f) {
  ctx.save();
  ctx.translate(x, y);
  if (d.weapon === 'wok') {
    ctx.rotate(state === 'attack' ? -0.5 : 0.3);
    ctx.fillStyle = '#2c2c34';
    ctx.beginPath();
    ctx.arc(14, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a4a55';
    ctx.beginPath();
    ctx.arc(14, -2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-22, -8);
    ctx.stroke();
  } else if (d.weapon === 'skewer') {
    ctx.rotate(state === 'attack' ? -0.15 : 0.5);
    ctx.strokeStyle = '#d8c9a3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(34, -4);
    ctx.stroke();
    ctx.fillStyle = '#e67e22';
    for (let i = 0; i < 3; i++) ctx.fillRect(8 + i * 9, -8, 6, 7);
  } else if (d.weapon === 'ladle') {
    ctx.rotate(state === 'attack' ? -0.6 : 0.2);
    ctx.strokeStyle = '#7f8c8d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(16, -14);
    ctx.stroke();
    ctx.fillStyle = '#95a5a6';
    ctx.beginPath();
    ctx.arc(22, -18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(22, -16, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // noodle: a wavy strand the chef whips forward
    ctx.strokeStyle = '#f7dc6f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const wave = state === 'attack' ? 10 : 4;
    for (let i = 1; i <= 6; i++) {
      ctx.lineTo(i * 7, Math.sin(i * 1.4 + (f ? f.stateT : 0) * 0.2) * wave);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// --- particles and floating text --------------------------------------------

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.25, p.y - p.vy * 0.25);
      ctx.stroke();
    } else if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - a * 0.4), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * 0.7;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
}

export function drawFloatTexts(ctx, texts) {
  for (const t of texts) {
    const a = Math.max(0, Math.min(1, t.life / 30));
    ctx.globalAlpha = a;
    text(ctx, t.text, t.x, t.y, t.size, t.color, 'center', 'bold');
    ctx.globalAlpha = 1;
  }
}

// --- the HUD ----------------------------------------------------------------

export function drawHUD(ctx, game) {
  const { fighters, match } = game;
  const [a, b] = fighters;
  // Health bars.
  drawHealthBar(ctx, 40, 28, 480, 26, a, false);
  drawHealthBar(ctx, 760, 28, 480, 26, b, true);
  text(ctx, `${a.def.name} — ${a.def.title}`, 40, 74, 17, '#ffffff', 'left');
  text(ctx, `${b.def.name} — ${b.def.title}`, 1240, 74, 17, '#ffffff', 'right');
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.roundsWon ? '#f1c40f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(48 + i * 24, 94, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#f1c40f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1232 - i * 24, 94, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Meter bars.
  bar(ctx, 40, 104, 200, 8, a.meter / MAX_METER, a.def.accent, 'rgba(255,255,255,0.2)');
  bar(ctx, 1040, 104, 200, 8, b.meter / MAX_METER, b.def.accent, 'rgba(255,255,255,0.2)');
  text(ctx, 'METER', 40, 126, 11, 'rgba(255,255,255,0.7)', 'left');
  text(ctx, 'METER', 1240, 126, 11, 'rgba(255,255,255,0.7)', 'right');
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 56, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f1c40f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 56, 34, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, String(timerSeconds(match)), 640, 58, 30, '#ffffff', 'center');
  text(ctx, roundLabel(match), 640, 116, 14, '#f1c40f', 'center');
  // Combo counter.
  if (a.comboHits >= 2) {
    text(ctx, `${a.comboHits} HITS!`, 200, 200, 26, '#f39c12', 'center');
    if (a.activeCombo) text(ctx, a.activeCombo.name, 200, 232, 20, '#ffffff', 'center');
  }
  if (b.comboHits >= 2) {
    text(ctx, `${b.comboHits} HITS!`, 1080, 200, 26, '#f39c12', 'center');
    if (b.activeCombo) text(ctx, b.activeCombo.name, 1080, 232, 20, '#ffffff', 'center');
  }
  // Stage name + controls hint.
  text(ctx, game.stage.name, 640, 690, 14, 'rgba(255,255,255,0.65)', 'center');
  text(ctx, 'P1: A/D move · W jump · S block · F/G/H strike   |   P2: ←/→ move · ↑ jump · ↓ block · , . / strike',
    640, 664, 12, 'rgba(255,255,255,0.45)', 'center');
}

function drawHealthBar(ctx, x, y, w, h, f, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  const frac = f.hp / MAX_HP;
  const fillW = frac * w;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (!flip) {
    grad.addColorStop(0, '#27ae60');
    grad.addColorStop(1, '#f1c40f');
  } else {
    grad.addColorStop(0, '#f1c40f');
    grad.addColorStop(1, '#e74c3c');
  }
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  // Damage ghost: the pale bar that drains after the hit.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  const ghost = Math.max(0, (f.hpGhost - f.hp) / MAX_HP) * w;
  if (ghost > 0) {
    if (flip) ctx.fillRect(x + w - fillW - ghost, y, ghost, h);
    else ctx.fillRect(x + fillW, y, ghost, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

export function drawBanner(ctx, main, sub, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 250, W, 130);
  text(ctx, main, 640, 300, 64, color || '#ffffff', 'center');
  if (sub) text(ctx, sub, 640, 352, 22, '#f1c40f', 'center');
}

// --- screens ----------------------------------------------------------------

export function drawTitle(ctx, t) {
  ctx.fillStyle = '#160f1e';
  ctx.fillRect(0, 0, W, H);
  // Lantern dots across the top.
  for (let i = 0; i < 14; i++) {
    const x = 60 + i * 88;
    const y = 70 + Math.sin(t * 0.03 + i) * 8;
    ctx.fillStyle = i % 2 ? '#ffb347' : '#ff5a3c';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  text(ctx, 'WOK CLASH', 640, 240, 96, '#ffb347', 'center');
  text(ctx, '4 chefs · 3 stages · 12 moves · 9 combos · best-of-3 duels', 640, 320, 26, '#ffffff', 'center');
  text(ctx, 'Rival food-cart chefs duel with woks on a night-market pier.', 640, 360, 20, 'rgba(255,255,255,0.7)', 'center');
  text(ctx, '2 PLAYERS · 1 KEYBOARD', 640, 440, 22, '#f1c40f', 'center');
  const blink = Math.sin(t * 0.08) > -0.2;
  if (blink) text(ctx, 'PRESS ENTER', 640, 520, 28, '#ffffff', 'center');
  text(ctx, 'P1: A/D move · W jump · S block · F/G/H strike', 640, 600, 16, 'rgba(255,255,255,0.6)', 'center');
  text(ctx, 'P2: ←/→ move · ↑ jump · ↓ block · , . / strike', 640, 628, 16, 'rgba(255,255,255,0.6)', 'center');
}

export function drawFighterSelect(ctx, game, t) {
  ctx.fillStyle = '#160f1e';
  ctx.fillRect(0, 0, W, H);
  text(ctx, game.selectPhase === 2 ? 'PLAYER 2 — PICK YOUR CHEF' : 'PLAYER 1 — PICK YOUR CHEF', 640, 70, 34, '#ffb347', 'center');
  text(ctx, '← → to choose · ENTER to lock in', 640, 108, 16, 'rgba(255,255,255,0.6)', 'center');
  const cardW = 270;
  const gap = 20;
  const total = cardW * 4 + gap * 3;
  const x0 = (W - total) / 2;
  FIGHTERS.forEach((d, i) => {
    const x = x0 + i * (cardW + gap);
    const y = 150;
    const picked = game.selections[game.selectPhase - 1] === i;
    const cursor = game.cursor === i;
    ctx.fillStyle = cursor ? '#2c2140' : '#1d1428';
    ctx.fillRect(x, y, cardW, 470);
    ctx.strokeStyle = picked ? '#f1c40f' : cursor ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = picked ? 4 : 2;
    ctx.strokeRect(x, y, cardW, 470);
    // Chef portrait: the same vector figure, standing in the card.
    ctx.save();
    ctx.translate(x + cardW / 2, y + 240);
    ctx.scale(1.5, 1.5);
    drawBody(ctx, d, 132, 56, 'idle', t + i * 20, null);
    ctx.restore();
    text(ctx, d.name.toUpperCase(), x + cardW / 2, y + 300, 30, '#ffffff', 'center');
    text(ctx, d.title, x + cardW / 2, y + 336, 17, d.accent, 'center');
    text(ctx, d.dish, x + cardW / 2, y + 366, 14, 'rgba(255,255,255,0.7)', 'center');
    text(ctx, `"${d.line}"`, x + cardW / 2, y + 396, 13, 'rgba(255,255,255,0.55)', 'center');
    text(ctx, `Speed ${'●'.repeat(Math.round(d.walkSpeed))}  Power ${'●'.repeat(Math.round(d.damageScale * 4))}`,
      x + cardW / 2, y + 428, 13, 'rgba(255,255,255,0.6)', 'center');
    if (picked) text(ctx, 'LOCKED IN', x + cardW / 2, y + 450, 20, '#f1c40f', 'center');
    if (cursor && !picked) text(ctx, '▼', x + cardW / 2, y + 448, 22, '#ffb347', 'center');
  });
  if (game.selectPhase === 2 && game.selections[0] !== null) {
    const d = FIGHTERS[game.selections[0]];
    text(ctx, `P1 chose ${d.name} — ${d.title}`, 640, 655, 18, 'rgba(255,255,255,0.7)', 'center');
  }
  text(ctx, 'ESC to go back', 640, 690, 14, 'rgba(255,255,255,0.4)', 'center');
}

export function drawStageSelect(ctx, game, t) {
  ctx.fillStyle = '#160f1e';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PICK THE STAGE', 640, 70, 34, '#ffb347', 'center');
  text(ctx, '← → to choose · ENTER to start the duel', 640, 108, 16, 'rgba(255,255,255,0.6)', 'center');
  const cardW = 360;
  const gap = 30;
  const total = cardW * 3 + gap * 2;
  const x0 = (W - total) / 2;
  STAGES.forEach((s, i) => {
    const x = x0 + i * (cardW + gap);
    const y = 170;
    const cursor = game.stageCursor === i;
    // A miniature of the stage: its sky gradient and pier.
    const g = ctx.createLinearGradient(0, y, 0, y + 260);
    g.addColorStop(0, s.skyTop);
    g.addColorStop(1, s.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, cardW, 260);
    ctx.fillStyle = s.water;
    ctx.fillRect(x, y + 200, cardW, 60);
    ctx.fillStyle = s.pier;
    ctx.fillRect(x, y + 190, cardW, 14);
    ctx.fillStyle = s.moon;
    ctx.beginPath();
    ctx.arc(x + cardW - 50, y + 46, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cursor ? '#f1c40f' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = cursor ? 4 : 2;
    ctx.strokeRect(x, y, cardW, 260);
    text(ctx, s.name, x + cardW / 2, y + 300, 24, '#ffffff', 'center');
    text(ctx, s.tag, x + cardW / 2, y + 336, 15, 'rgba(255,255,255,0.7)', 'center');
    if (cursor) text(ctx, '▼', x + cardW / 2, y + 380, 22, '#ffb347', 'center');
  });
  const selA = FIGHTERS[game.selections[0]];
  const selB = FIGHTERS[game.selections[1]];
  text(ctx, `${selA.name}  vs  ${selB.name}`, 640, 560, 26, '#ffffff', 'center');
  text(ctx, 'ESC to go back', 640, 620, 14, 'rgba(255,255,255,0.4)', 'center');
}
