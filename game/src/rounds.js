// rounds.js — the match structure of WOK CLASH: best-of-3 rounds, a 60
// second round timer, KO slow-mo, and the winner's pose.
//
// Phases, in order:
//   intro     — "ROUND 1" banner, chefs walk in, 60 frames, then FIGHT.
//   fight    — the clock runs; a KO or a timeout ends the round.
//   roundEnd — slow motion (time scale 0.25), the loser drops, the winner
//              poses, then the next round or the match banner.
//   matchEnd — the match winner's banner; Enter starts a rematch.
//
// The round clock is frames at 60 fps, so 60 seconds is 3,600 frames.
// Timeout goes to the chef with more health; a dead tie replays the round.

export const ROUND_TIME_FRAMES = 60 * 60;
export const ROUNDS_TO_WIN = 2;
export const INTRO_FRAMES = 70;
export const ROUND_END_FRAMES = 150;
export const SLOWMO_FRAMES = 55;

export function createMatch() {
  return {
    round: 1,
    phase: 'intro',
    phaseT: 0,
    timer: ROUND_TIME_FRAMES,
    wins: { p1: 0, p2: 0 },
    roundWinner: null, // 'p1' | 'p2' | 'draw'
    matchWinner: null, // 'p1' | 'p2'
    slowmo: 0, // slow-motion frames left
  };
}

// Reset the two chefs for a fresh round (health, meter, positions).
export function resetRound(fighters) {
  const [a, b] = fighters;
  for (const f of fighters) {
    f.hp = 100;
    f.meter = 0;
    f.state = 'idle';
    f.stateT = 0;
    f.attack = null;
    f.vx = 0;
    f.vy = 0;
    f.y = 560;
    f.onGround = true;
    f.comboHits = 0;
    f.recentKinds = [];
    f.flash = 0;
  }
  a.x = 440;
  b.x = 840;
  a.facing = 1;
  b.facing = -1;
}

// Step the match clock. Returns events for the caller:
//   { type: 'roundWon', winner } / { type: 'matchWon', winner } /
//   { type: 'timeout' } / { type: 'fight' } when the intro ends.
export function stepMatch(match, fighters, events) {
  match.phaseT += 1;
  if (match.slowmo > 0) match.slowmo -= 1;

  if (match.phase === 'intro') {
    if (match.phaseT >= INTRO_FRAMES) {
      match.phase = 'fight';
      match.phaseT = 0;
      events.push({ type: 'fight' });
    }
    return;
  }

  if (match.phase === 'fight') {
    if (match.timer > 0) match.timer -= 1;
    const [a, b] = fighters;
    let winner = null;
    if (a.hp <= 0 && b.hp <= 0) winner = 'draw';
    else if (a.hp <= 0) winner = 'p2';
    else if (b.hp <= 0) winner = 'p1';
    else if (match.timer <= 0) {
      if (a.hp === b.hp) winner = 'draw';
      else winner = a.hp > b.hp ? 'p1' : 'p2';
      events.push({ type: 'timeout' });
    }
    if (winner) endRound(match, fighters, winner, events);
    return;
  }

  if (match.phase === 'roundEnd') {
    if (match.phaseT >= ROUND_END_FRAMES) {
      if (match.matchWinner) {
        match.phase = 'matchEnd';
        match.phaseT = 0;
      } else {
        match.round += 1;
        match.phase = 'intro';
        match.phaseT = 0;
        match.timer = ROUND_TIME_FRAMES;
        match.roundWinner = null;
        resetRound(fighters);
        events.push({ type: 'nextRound', round: match.round });
      }
    }
    return;
  }
}

function endRound(match, fighters, winner, events) {
  match.roundWinner = winner;
  match.phase = 'roundEnd';
  match.phaseT = 0;
  match.slowmo = SLOWMO_FRAMES;
  const [a, b] = fighters;
  if (winner === 'draw') {
    a.state = 'idle';
    b.state = 'idle';
  } else {
    const won = winner === 'p1' ? a : b;
    const lost = winner === 'p1' ? b : a;
    match.wins[winner] += 1;
    won.roundsWon += 1;
    won.state = 'win';
    won.stateT = 0;
    won.attack = null;
    lost.state = 'ko';
    lost.stateT = 0;
    lost.attack = null;
    lost.vx = 0;
    events.push({ type: 'roundWon', winner });
    if (match.wins[winner] >= ROUNDS_TO_WIN) {
      match.matchWinner = winner;
      events.push({ type: 'matchWon', winner });
    }
  }
}

// Seconds left on the round clock, for the HUD.
export function timerSeconds(match) {
  return Math.ceil(match.timer / 60);
}

// "ROUND 1" / "FINAL ROUND" banner text for the intro.
export function roundLabel(match) {
  if (match.round >= 3) return 'FINAL ROUND';
  return `ROUND ${match.round}`;
}
