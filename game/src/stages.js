// stages.js — the three stages of WOK CLASH. Every stage is the same
// night-market pier at a different hour and mood, drawn in flat canvas
// shapes: a gradient sky, a moon or lanterns, stall silhouettes, string
// lights, the wooden pier floor and dark water below it. Decoration is
// precomputed once per stage with a fixed seed, so a stage always looks
// the same — the background never moves with the fight, only the chefs do.
//
// Stage list (pick on the stage-select screen):
//   pier    — Night-Market Pier, warm amber, the default.
//   lantern — Floating Lantern Dock, deep blue, paper lanterns on water.
//   alley   — Chili Alley, red and smoke, the hottest corner of the market.

import { mulberry32, range } from './rng.js';

export const STAGES = [
  {
    id: 'pier',
    name: 'Night-Market Pier',
    tag: 'Amber hour, wok smoke in the air',
    skyTop: '#1b2a4a',
    skyBottom: '#f59e4c',
    moon: '#fde9c8',
    water: '#16283f',
    pier: '#7a5230',
    pierDark: '#5d3d22',
    plank: '#8d6538',
    accent: '#ffb347',
    light: '#ffd27d',
  },
  {
    id: 'lantern',
    name: 'Floating Lantern Dock',
    tag: 'Paper lanterns drift on black water',
    skyTop: '#0b1030',
    skyBottom: '#3b2a6b',
    moon: '#e8ecff',
    water: '#0d1330',
    pier: '#4a3a5e',
    pierDark: '#372a47',
    plank: '#5d4a75',
    accent: '#ff9ecf',
    light: '#ffd6f2',
  },
  {
    id: 'alley',
    name: 'Chili Alley',
    tag: 'Red neon, chilli smoke, no mercy',
    skyTop: '#2b0f14',
    skyBottom: '#a83226',
    moon: '#ffd9a0',
    water: '#20090d',
    pier: '#6e2a1e',
    pierDark: '#54201a',
    plank: '#83402e',
    accent: '#ff5a3c',
    light: '#ff8a70',
  },
];

export function stageById(id) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}

// Precompute one stage's decoration with a fixed seed: stall silhouettes,
// string-light bulbs, lantern positions, water glints. The same seed
// always builds the same pier.
export function buildStageDecor(stage) {
  const rng = mulberry32(20261129);
  const stalls = [];
  for (let i = 0; i < 5; i++) {
    stalls.push({
      x: 20 + i * 250 + range(rng, -20, 20),
      w: range(rng, 150, 210),
      h: range(rng, 90, 150),
      roof: range(rng, 0, 1) > 0.5,
    });
  }
  const bulbs = [];
  for (let i = 0; i < 26; i++) {
    bulbs.push({ x: 40 + i * 47, y: 118 + Math.sin(i * 0.7) * 22, r: range(rng, 3, 5) });
  }
  const lanterns = [];
  for (let i = 0; i < 7; i++) {
    lanterns.push({
      x: range(rng, 60, 1220),
      y: range(rng, 600, 680),
      r: range(rng, 7, 13),
      drift: range(rng, 0.1, 0.4),
    });
  }
  const glints = [];
  for (let i = 0; i < 40; i++) {
    glints.push({ x: range(rng, 0, 1280), y: range(rng, 600, 705), w: range(rng, 20, 70) });
  }
  return { stalls, bulbs, lanterns, glints };
}

// Draw the stage behind the fighters. `t` is the frame counter: the
// water shimmers and the lanterns drift with it, slowly.
export function drawStage(ctx, stage, decor, t) {
  const W = 1280;
  const H = 720;
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 560);

  // Moon: a full moon with a soft glow, low enough to clear the HUD
  // and the string lights, high enough to clear the stall roofs.
  ctx.fillStyle = stage.moon;
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.arc(1080, 195, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(1080, 195, 38, 0, Math.PI * 2);
  ctx.fill();

  // Stall silhouettes along the back of the pier.
  for (const s of decor.stalls) {
    ctx.fillStyle = 'rgba(20, 14, 24, 0.55)';
    ctx.fillRect(s.x, 560 - 150 - s.h, s.w, 150 + s.h);
    if (s.roof) {
      ctx.fillStyle = 'rgba(20, 14, 24, 0.65)';
      ctx.beginPath();
      ctx.moveTo(s.x - 12, 560 - 150 - s.h);
      ctx.lineTo(s.x + s.w / 2, 560 - 178 - s.h);
      ctx.lineTo(s.x + s.w + 12, 560 - 150 - s.h);
      ctx.closePath();
      ctx.fill();
    }
    // Warm stall windows.
    ctx.fillStyle = stage.light;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(s.x + 16, 560 - 150 - s.h + 34, s.w - 32, 22);
    ctx.globalAlpha = 1;
  }

  // String lights sagging between the stalls.
  ctx.strokeStyle = 'rgba(30, 20, 30, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 96);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 118 + Math.sin(x * 0.006) * 22);
  ctx.stroke();
  for (const b of decor.bulbs) {
    const glow = 0.75 + 0.25 * Math.sin(t * 0.05 + b.x * 0.02);
    ctx.fillStyle = stage.light;
    ctx.globalAlpha = glow;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Dark water below the pier, with glints and drifting lanterns.
  ctx.fillStyle = stage.water;
  ctx.fillRect(0, 560, W, 160);
  ctx.fillStyle = stage.light;
  for (const g of decor.glints) {
    ctx.globalAlpha = 0.16 + 0.1 * Math.sin(t * 0.03 + g.x);
    ctx.fillRect(g.x, g.y, g.w, 2);
  }
  ctx.globalAlpha = 1;
  for (const l of decor.lanterns) {
    const lx = l.x + Math.sin(t * 0.01 * l.drift + l.x) * 8;
    ctx.fillStyle = stage.accent;
    ctx.beginPath();
    ctx.ellipse(lx, l.y, l.r, l.r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stage.light;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(lx - l.r, l.y + 2, l.r * 2, 2);
    ctx.globalAlpha = 1;
  }

  // The wooden pier floor the chefs stand on.
  ctx.fillStyle = stage.pierDark;
  ctx.fillRect(0, 556, W, 10);
  ctx.fillStyle = stage.pier;
  ctx.fillRect(0, 566, W, 154);
  ctx.fillStyle = stage.plank;
  for (let x = 0; x < W; x += 64) ctx.fillRect(x, 566, 3, 154);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 566, W, 6);
}
