// main.js — Lantern Tide game loop: cast, read the bite, fight the tension,
// land the fish, fill the order. Input is mouse + keyboard, no network.

import { SPECIES, SPOTS, PHASES, rollSpecies, rollWeightKg, coinValue, paintFish } from './species.js';
import { PLAY_W, VIEW_H, WATER_Y, drawSky, drawWater, drawDockAndAngler, drawRod } from './world.js';
import { drawPanel, panelButtons, GEAR, gearPrice, roundRect } from './panel.js';
import { wakeAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// deterministic rng so staged screenshots and playtests repeat exactly
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
const rng = mulberry(Number(params.get('seed')) || 20261213);

const game = {
  time: 0,
  state: 'aim', // aim | charge | cast | wait | bite | reel | landed | toast
  spotIndex: 0,
  phaseIndex: 0,
  coins: 30,
  catches: 0,
  logCounts: {},
  gear: { rod: 0, reel: 0, lure: 0 },
  order: null,
  power: 0,
  powerDir: 1,
  bobber: null,
  fish: null,
  toast: '',
  toastUntil: 0,
  particles: [],
  ripples: [],
  shadows: [],
  shake: 0,
};
game.order = newOrder();
for (let i = 0; i < 5; i++) {
  game.shadows.push({
    x: 340 + rng() * 560, y: 540 + rng() * 130,
    dir: rng() > 0.5 ? 1 : -1, speed: 14 + rng() * 26,
    species: SPECIES[Math.floor(rng() * SPECIES.length)],
    size: 46 + rng() * 60, phase: rng() * 9,
  });
}

function newOrder() {
  const pool = SPECIES.filter((s) => s.coins >= 11 && s.coins <= 65);
  const species = pool[Math.floor(rng() * pool.length)];
  return { speciesId: species.id, need: 2, have: 0, bonus: 60 + species.coins };
}

function phase() { return PHASES[game.phaseIndex]; }
function spot() { return SPOTS[game.spotIndex]; }

// ---------- casting ----------
function castRange() {
  return 330 + game.gear.rod * 55; // px of reach the rod adds
}

function startCharge() {
  if (game.state !== 'aim') return;
  game.state = 'charge';
  game.power = 0;
  game.powerDir = 1;
}

function releaseCast() {
  if (game.state !== 'charge') return;
  const reach = 300 + game.power * castRange();
  const targetX = Math.min(925, 300 + reach * 0.72);
  game.bobber = {
    x: 470, y: 300, fromX: 470, fromY: 300,
    targetX, targetY: WATER_Y + 14 + game.power * 26,
    t: 0, dip: 0, castFrac: game.power,
  };
  game.state = 'cast';
  sfx.cast();
}

function landBobber() {
  const b = game.bobber;
  b.x = b.targetX;
  b.y = b.targetY;
  splash(b.x, b.y, 14, 0.7);
  ripple(b.x, b.y, 46);
  sfx.plop();
  const lure = game.gear.lure;
  game.fish = {
    species: rollSpecies(rng, game.spotIndex, game.phaseIndex, lure, b.castFrac),
    state: 'approaching',
    x: Math.min(940, b.x + 190 + rng() * 120),
    y: b.y + 74 + rng() * 40,
    biteAt: game.time + Math.max(1.6, 4.6 - lure * 0.55 - rng() * 1.6),
    nextNibble: game.time + 0.9 + rng(),
    kg: 0,
  };
  game.fish.kg = rollWeightKg(rng, game.fish.species);
  game.state = 'wait';
}

// ---------- bite + strike ----------
function triggerBite() {
  game.state = 'bite';
  game.biteUntil = game.time + 0.9;
  game.bobber.dip = 16;
  splash(game.bobber.x, game.bobber.y, 30, 1.25);
  ripple(game.bobber.x, game.bobber.y, 84);
  ripple(game.bobber.x, game.bobber.y, 52);
  sfx.bite();
  game.shake = 5;
}

function strike() {
  if (game.state === 'bite') {
    const f = game.fish;
    f.state = 'hooked';
    f.distance = 14 + game.bobber.castFrac * 22; // metres of line out
    f.startDistance = f.distance;
    f.tension = 42;
    f.overTime = 0;
    f.surgeAt = game.time + 1.4 + rng();
    f.surging = 0;
    f.leapAt = game.time + 0.8;
    f.leap = 0;
    game.state = 'reel';
    splash(game.bobber.x, game.bobber.y, 36, 1.4);
    sfx.strike();
    game.shake = 7;
  } else if (game.state === 'wait') {
    scareFish('Too soon — that was only a nibble!');
  }
}

function scareFish(message) {
  game.state = 'toast';
  game.toast = message;
  game.toastUntil = game.time + 1.7;
  if (game.fish) splash(game.fish.x, WATER_Y + 16, 18, 0.9);
  game.fish = null;
  game.bobber = null;
  sfx.splash(false);
}

// ---------- the fight ----------
let holding = false;
let reelTickAt = 0;

function updateReel(dt) {
  const f = game.fish;
  const s = f.species;
  // surge patterns: the fish's character, readable and answerable
  if (game.time >= f.surgeAt) {
    f.surging = s.fight === 'runner' ? 1.5 : s.fight === 'diver' ? 1.1 : 0.8;
    f.surgeAt = game.time + (s.fight === 'surger' ? 1.7 : 2.6) + rng() * 1.4;
    splash(fishScreenX(f), WATER_Y + 14, 22, 1.1);
    sfx.splash(false);
  }
  f.surging = Math.max(0, f.surging - dt);
  const surgePull = f.surging > 0 ? s.strength * 30 : s.strength * 7;

  if (holding) {
    f.distance -= dt * (3.4 + game.gear.reel * 0.5);
    f.tension += dt * (26 + surgePull * 1.5);
    if (game.time >= reelTickAt) { sfx.reelTick(); reelTickAt = game.time + 0.09; }
  } else {
    f.distance += dt * (0.7 + surgePull * 0.09);
    f.tension -= dt * 34;
  }
  f.tension = Math.max(0, Math.min(112, f.tension));
  f.distance = Math.min(f.startDistance + 9, f.distance);

  if (f.tension > 94) {
    f.overTime += dt;
    if (f.overTime > 0.65) {
      sfx.snap();
      scareFish('The line snapped! Ease off in the red.');
      return;
    }
  } else {
    f.overTime = Math.max(0, f.overTime - dt * 2);
  }

  // leaps: the fish throws itself clear of the water, shaking the hook
  if (game.time >= f.leapAt && f.leap <= 0) {
    f.leap = 0.85;
    f.leapAt = game.time + 2.2 + rng() * 2.4;
    splash(fishScreenX(f), WATER_Y + 12, 26, 1.2);
    sfx.splash(true);
  }
  f.leap = Math.max(0, f.leap - dt);

  if (f.distance <= 1.2) landFish();
}

function fishScreenX(f) {
  const frac = Math.max(0, Math.min(1, f.distance / (f.startDistance + 4)));
  return 330 + frac * 580;
}

function landFish() {
  const f = game.fish;
  const coins = coinValue(f.species, f.kg);
  game.catches += 1;
  game.coins += coins;
  game.logCounts[f.species.id] = (game.logCounts[f.species.id] || 0) + 1;
  game.lastCatch = { species: f.species, kg: f.kg, coins };
  if (game.order.speciesId === f.species.id) {
    game.order.have += 1;
    if (game.order.have >= game.order.need) {
      game.coins += game.order.bonus;
      game.lastCatch.orderBonus = game.order.bonus;
      game.order = newOrder();
    }
  }
  if (game.catches % 3 === 0) game.phaseIndex = (game.phaseIndex + 1) % PHASES.length;
  game.state = 'landed';
  game.fish = null;
  game.bobber = null;
  splash(330, WATER_Y + 16, 40, 1.5);
  sfx.landed();
  setTimeout(() => sfx.coin(), 420);
}

// ---------- particles ----------
function splash(x, y, count, power) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (rng() - 0.5) * 1.7;
    const v = (90 + rng() * 190) * power;
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.55 + rng() * 0.5, r: 2.4 + rng() * 4.2,
    });
  }
}

function ripple(x, y, maxR) {
  game.ripples.push({ x, y, r: 6, maxR, life: 1 });
}

// ---------- update ----------
function update(dt) {
  game.time += dt;
  game.shake = Math.max(0, game.shake - dt * 22);
  for (const p of game.particles) {
    p.life -= dt;
    p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const r of game.ripples) {
    r.r += dt * 74;
    r.life = 1 - r.r / r.maxR;
  }
  game.ripples = game.ripples.filter((r) => r.life > 0);
  for (const sh of game.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    if (sh.x > 945) sh.dir = -1;
    if (sh.x < 300) sh.dir = 1;
  }

  if (game.state === 'charge') {
    game.power += game.powerDir * dt * 0.85;
    if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
  } else if (game.state === 'cast') {
    const b = game.bobber;
    b.t += dt * 1.55;
    const t = Math.min(1, b.t);
    b.x = b.fromX + (b.targetX - b.fromX) * t;
    b.y = b.fromY + (b.targetY - b.fromY) * t - Math.sin(t * Math.PI) * 150;
    if (t >= 1) landBobber();
  } else if (game.state === 'wait') {
    const f = game.fish;
    const b = game.bobber;
    f.x += (b.x - f.x) * Math.min(1, dt * 0.55);
    f.y += (b.y + 46 - f.y) * Math.min(1, dt * 0.8);
    if (game.time >= f.nextNibble && game.time < f.biteAt - 0.5) {
      f.nextNibble = game.time + 0.8 + rng() * 1.1;
      b.dip = 5;
      ripple(b.x, b.y, 30);
      sfx.nibble();
    }
    b.dip = Math.max(0, b.dip - dt * 14);
    if (game.time >= f.biteAt) triggerBite();
  } else if (game.state === 'bite') {
    game.bobber.dip = 16 + Math.sin(game.time * 30) * 3;
    if (game.time >= game.biteUntil) scareFish('It spat the hook — strike on the splash!');
  } else if (game.state === 'reel') {
    updateReel(dt);
  } else if (game.state === 'toast') {
    if (game.time >= game.toastUntil) game.state = 'aim';
  }
}

// ---------- render ----------
function rodPose() {
  const base = { time: game.time, lean: 0, rodAngle: -0.62, rodBend: 0.04 };
  if (game.state === 'charge') {
    base.rodAngle = -0.62 - game.power * 0.55;
    base.rodBend = game.power * 0.5;
    base.lean = -game.power * 0.06;
  } else if (game.state === 'cast') {
    base.rodAngle = -0.15;
    base.lean = 0.1;
  } else if (game.state === 'wait' || game.state === 'bite') {
    base.rodAngle = -0.38;
    base.rodBend = game.state === 'bite' ? 0.4 : 0.1;
  } else if (game.state === 'reel' && game.fish) {
    const t = game.fish.tension / 100;
    base.rodAngle = -0.72;
    base.rodBend = 0.25 + t * 0.85;
    base.lean = 0.05 + t * 0.16;
  } else if (game.state === 'landed') {
    base.rodAngle = -0.95;
    base.rodBend = 0.15;
  }
  return base;
}

function draw() {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((rng() - 0.5) * game.shake, (rng() - 0.5) * game.shake);
  }
  drawSky(ctx, phase().id, game.time);
  drawWater(ctx, phase().id, spot().id, game.time);
  drawAmbientShadows();
  drawDockAndAngler(ctx, phase().id, game.time, rodPose());
  const tip = drawRod(ctx, rodPose());
  drawLineAndBobber(tip);
  drawHookedFish();
  drawParticles();
  ctx.restore();
  drawHud();
  drawPanel(ctx, game);
}

function drawAmbientShadows() {
  for (const sh of game.shadows) {
    ctx.save();
    ctx.translate(sh.x, sh.y + Math.sin(game.time * 1.6 + sh.phase) * 5);
    ctx.scale(sh.dir, 1);
    ctx.globalAlpha = 0.5;
    paintFish(ctx, sh.species, sh.size, game.time * 5 + sh.phase, true);
    ctx.restore();
  }
}

function lineEnd() {
  if (game.state === 'reel' && game.fish) {
    const f = game.fish;
    const leapY = f.leap > 0 ? Math.sin((0.85 - f.leap) / 0.85 * Math.PI) * 96 : 0;
    return { x: fishScreenX(f), y: WATER_Y + 18 - leapY };
  }
  if (game.bobber) return { x: game.bobber.x, y: game.bobber.y + game.bobber.dip };
  return null;
}

function drawLineAndBobber(tip) {
  const end = lineEnd();
  if (game.state === 'charge') {
    // aim arc preview: where the cast will land
    const reach = 300 + game.power * castRange();
    const targetX = Math.min(925, 300 + reach * 0.72);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 1; i <= 9; i++) {
      const t = i / 10;
      const x = tip.x + (targetX - tip.x) * t;
      const y = tip.y + (WATER_Y + 20 - tip.y) * t - Math.sin(t * Math.PI) * 130;
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(targetX, WATER_Y + 20, 26 + Math.sin(game.time * 6) * 4, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (!end) {
    // idle line hanging from the tip with the lure
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 6, tip.y + 90, tip.x + 2, tip.y + 150);
    ctx.stroke();
    drawBobber(tip.x + 2, tip.y + 156, 0);
    return;
  }
  const taut = game.state === 'reel' || game.state === 'bite';
  ctx.strokeStyle = taut ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.7)';
  ctx.lineWidth = taut ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = taut ? 6 : 44;
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (game.state === 'wait' || game.state === 'bite' || game.state === 'cast') {
    drawBobber(end.x, end.y, game.bobber.dip);
  }
  if (game.state === 'wait' && game.fish) {
    // the interested fish, circling under the bobber — read its size!
    const f = game.fish;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.x > game.bobber.x ? -1 : 1, 1);
    ctx.globalAlpha = 0.82;
    paintFish(ctx, f.species, 66 + f.species.len * 52, game.time * 6, true);
    ctx.restore();
  }
}

function drawBobber(x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(game.time * 3.2) * 0.14 + dip * 0.012);
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.arc(0, 0, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#3a2a10';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, -24);
  ctx.stroke();
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath();
  ctx.arc(0, -27, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHookedFish() {
  if (game.state !== 'reel' || !game.fish) return;
  const f = game.fish;
  const end = lineEnd();
  const size = 74 + f.species.len * 62 + f.kg * 3.5;
  const leaping = f.leap > 0;
  ctx.save();
  ctx.translate(end.x, end.y + (leaping ? 6 : 26));
  const tilt = leaping
    ? Math.cos((0.85 - f.leap) / 0.85 * Math.PI) * -0.85
    : Math.sin(game.time * 9) * 0.16;
  ctx.rotate(tilt);
  ctx.scale(-1, 1); // head toward the angler, fighting the line
  paintFish(ctx, f.species, size, game.time * 13, false);
  ctx.restore();
  if (!leaping && Math.sin(game.time * 7) > 0.55) {
    splash(end.x + (rng() - 0.5) * 70, WATER_Y + 14, 3, 0.65);
  }
}

function drawParticles() {
  for (const r of game.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * r.life})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,250,255,0.92)';
  for (const p of game.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- HUD ----------
function drawHud() {
  // spot + phase pill, top-left over the sky
  roundRect(ctx, 18, 16, 330, 46, 23);
  ctx.fillStyle = 'rgba(9,32,42,0.72)';
  ctx.fill();
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${spot().name} · ${phase().name}`, 40, 40);

  const hints = {
    aim: 'Hold SPACE / mouse to charge your cast — 1·2·3 change spot',
    charge: 'Release to cast!',
    cast: '',
    wait: 'Watch the bobber… small dips are nibbles. Wait for the splash!',
    bite: '',
    reel: '',
    landed: 'Click or press SPACE to cast again',
    toast: '',
  };
  if (hints[game.state]) {
    ctx.font = '700 19px system-ui, sans-serif';
    const w = ctx.measureText(hints[game.state]).width + 44;
    roundRect(ctx, PLAY_W / 2 - w / 2, VIEW_H - 52, w, 38, 19);
    ctx.fillStyle = 'rgba(9,32,42,0.78)';
    ctx.fill();
    ctx.fillStyle = '#eaf6f2';
    ctx.textAlign = 'center';
    ctx.fillText(hints[game.state], PLAY_W / 2, VIEW_H - 32);
  }

  if (game.state === 'charge') drawPowerMeter();
  if (game.state === 'bite') {
    ctx.save();
    ctx.translate(game.bobber.x, WATER_Y - 96);
    ctx.rotate(Math.sin(game.time * 26) * 0.05);
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#7a2d12';
    ctx.strokeText('BITE!', 0, 0);
    ctx.fillStyle = '#ffe27a';
    ctx.fillText('BITE!', 0, 0);
    ctx.restore();
  }
  if (game.state === 'reel' && game.fish) drawTensionGauge();
  if (game.state === 'landed' && game.lastCatch) drawCatchCard();
  if (game.state === 'toast') {
    ctx.font = '800 30px system-ui, sans-serif';
    const w = ctx.measureText(game.toast).width + 56;
    roundRect(ctx, PLAY_W / 2 - w / 2, 120, w, 56, 16);
    ctx.fillStyle = 'rgba(122,45,18,0.88)';
    ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.textAlign = 'center';
    ctx.fillText(game.toast, PLAY_W / 2, 149);
  }
}

function drawPowerMeter() {
  const x = PLAY_W / 2 - 190;
  const y = VIEW_H - 118;
  roundRect(ctx, x, y, 380, 34, 17);
  ctx.fillStyle = 'rgba(9,32,42,0.8)';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + 380, 0);
  grad.addColorStop(0, '#7fe0c3');
  grad.addColorStop(0.65, '#ffe27a');
  grad.addColorStop(1, '#ff7a59');
  roundRect(ctx, x + 5, y + 5, 370 * game.power, 24, 12);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAST POWER', PLAY_W / 2, y - 14);
}

function drawTensionGauge() {
  const f = game.fish;
  const w = 560;
  const x = PLAY_W / 2 - w / 2;
  const y = VIEW_H - 104;
  roundRect(ctx, x - 18, y - 52, w + 36, 96, 18);
  ctx.fillStyle = 'rgba(9,32,42,0.82)';
  ctx.fill();
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${f.species.name} · ${f.kg.toFixed(1)} kg`, x, y - 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7fe0c3';
  ctx.fillText(`${Math.max(0, f.distance).toFixed(1)} m`, x + w, y - 28);
  // track: slack blue, safe green (widens with reel), danger red
  const safeHalf = 0.2 + game.gear.reel * 0.045;
  const safeLo = 0.55 - safeHalf;
  const safeHi = 0.55 + safeHalf;
  const zones = [
    [0, safeLo, '#4aa3df'], [safeLo, safeHi, '#51c878'], [safeHi, 0.94, '#f2c14e'], [0.94, 1, '#e4572e'],
  ];
  for (const [lo, hi, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + lo * w, y, (hi - lo) * w, 26);
  }
  roundRect(ctx, x, y, w, 26, 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const needleX = x + Math.min(1, f.tension / 100) * w;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(needleX - 9, y - 8);
  ctx.lineTo(needleX + 9, y - 8);
  ctx.lineTo(needleX, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(needleX - 2.5, y, 5, 26);
  ctx.fillStyle = 'rgba(234,246,242,0.85)';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SLACK', x, y + 42);
  ctx.textAlign = 'center';
  ctx.fillText('LINE TENSION', PLAY_W / 2, y + 42);
  ctx.textAlign = 'right';
  ctx.fillText('SNAP!', x + w, y + 42);
  if (f.surging > 0) {
    ctx.fillStyle = '#ff9d7a';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IT SURGES — EASE OFF!', PLAY_W / 2, y - 68);
  }
}

function drawCatchCard() {
  const c = game.lastCatch;
  const w = 470;
  const h = 250;
  const x = PLAY_W / 2 - w / 2;
  const y = 150;
  roundRect(ctx, x, y, w, h, 22);
  ctx.fillStyle = 'rgba(11,39,51,0.93)';
  ctx.fill();
  ctx.strokeStyle = '#ffc45c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffc45c';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LANDED!', PLAY_W / 2, y + 40);
  ctx.save();
  ctx.translate(PLAY_W / 2, y + 118);
  paintFish(ctx, c.species, 196, 1.1, false);
  ctx.restore();
  ctx.fillStyle = '#fff3e0';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`${c.species.name} · ${c.kg.toFixed(1)} kg`, PLAY_W / 2, y + 188);
  ctx.fillStyle = '#ffd873';
  ctx.font = '800 24px system-ui, sans-serif';
  const bonus = c.orderBonus ? `  +  order bonus ${c.orderBonus}¢` : '';
  ctx.fillText(`+${c.coins} coins${bonus}`, PLAY_W / 2, y + 222);
}

// ---------- input ----------
function pressAction() {
  wakeAudio();
  if (game.state === 'aim') startCharge();
  else if (game.state === 'wait' || game.state === 'bite') strike();
  else if (game.state === 'reel') holding = true;
  else if (game.state === 'landed') game.state = 'aim';
}

function releaseAction() {
  if (game.state === 'charge') releaseCast();
  holding = false;
}

function buyGear(id) {
  const gear = GEAR.find((g) => g.id === id);
  const level = game.gear[id];
  const price = gearPrice(gear, level);
  if (level >= 4 || game.coins < price) {
    sfx.denied();
    return;
  }
  game.coins -= price;
  game.gear[id] += 1;
  sfx.coin();
}

canvas.addEventListener('pointerdown', (event) => {
  wakeAudio();
  const rect = canvas.getBoundingClientRect();
  const mx = (event.clientX - rect.left) * (canvas.width / rect.width);
  const my = (event.clientY - rect.top) * (canvas.height / rect.height);
  for (const btn of panelButtons()) {
    if (mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h) {
      if (btn.action === 'buy') buyGear(btn.id);
      if (btn.action === 'spot' && game.state === 'aim') {
        game.spotIndex = btn.index;
        sfx.nibble();
      }
      return;
    }
  }
  pressAction();
});
window.addEventListener('pointerup', releaseAction);
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (event.code === 'Space') {
    event.preventDefault();
    pressAction();
  } else if (event.key >= '1' && event.key <= '3' && game.state === 'aim') {
    game.spotIndex = Number(event.key) - 1;
  } else if (event.key.toLowerCase() === 'q') buyGear('rod');
  else if (event.key.toLowerCase() === 'w') buyGear('reel');
  else if (event.key.toLowerCase() === 'e') buyGear('lure');
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') releaseAction();
});

// ---------- staged screenshots (?shot=cover|cast|bite|landed) ----------
// Each preset is a real game state reached through the same code paths,
// frozen mid-action so the maker can photograph the game at its best.
function stageShot(name) {
  game.catches = 7;
  game.coins = 148;
  game.logCounts = { minnow: 2, perch: 2, carp: 1, pike: 1, koi: 1 };
  game.gear = { rod: 1, reel: 1, lure: 1 };
  game.order = { speciesId: 'koi', need: 2, have: 1, bonus: 125 };
  if (name === 'cover') {
    game.spotIndex = 2;
    game.phaseIndex = 2; // dusk over the deep channel
    const species = SPECIES.find((s) => s.id === 'crown');
    game.bobber = { x: 700, y: WATER_Y + 16, dip: 0, castFrac: 0.85 };
    game.fish = {
      species, kg: 4.8, state: 'hooked', distance: 12.5, startDistance: 30,
      tension: 63, overTime: 0, surgeAt: 1e9, surging: 0, leapAt: 1e9, leap: 0.52,
    };
    game.state = 'reel';
    game.time = 40;
    freezeSplash(fishScreenX(game.fish), WATER_Y + 12, 40, 1.35);
  } else if (name === 'cast') {
    game.spotIndex = 0;
    game.phaseIndex = 0;
    game.state = 'charge';
    game.power = 0.78;
    game.time = 12;
  } else if (name === 'bite') {
    game.spotIndex = 1;
    game.phaseIndex = 0;
    game.bobber = { x: 690, y: WATER_Y + 18, dip: 17, castFrac: 0.6 };
    const species = SPECIES.find((s) => s.id === 'pike');
    game.fish = { species, kg: 3.1, state: 'approaching', x: 712, y: WATER_Y + 58, biteAt: 1e9, nextNibble: 1e9 };
    game.state = 'bite';
    game.biteUntil = 1e9;
    game.time = 25;
    freezeSplash(690, WATER_Y + 16, 36, 1.25);
  } else if (name === 'landed') {
    game.spotIndex = 0;
    game.phaseIndex = 2;
    const species = SPECIES.find((s) => s.id === 'koi');
    game.lastCatch = { species, kg: 2.6, coins: 74, orderBonus: 125 };
    game.catches = 8;
    game.coins = 347;
    game.logCounts.koi = 2;
    game.order = { speciesId: 'pike', need: 2, have: 1, bonus: 90 };
    game.state = 'landed';
    game.time = 55;
  }
}
// Advance freshly spawned splash droplets so a staged frame shows the
// burst mid-air instead of every droplet stacked on its spawn point.
function freezeSplash(x, y, count, power) {
  const before = game.particles.length;
  splash(x, y, count, power);
  for (let i = before; i < game.particles.length; i++) {
    const p = game.particles[i];
    for (let step = 0; step < 11; step++) {
      p.vy += 620 * 0.03;
      p.x += p.vx * 0.03;
      p.y += p.vy * 0.03;
    }
    p.life = 1;
  }
  ripple(x, y + 4, 96);
  const ring = game.ripples[game.ripples.length - 1];
  ring.r = 58;
  ring.life = 0.75;
}

const shot = params.get('shot');
if (shot) stageShot(shot);

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else game.time += dt * 0.25; // staged states breathe slowly for the camera
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
