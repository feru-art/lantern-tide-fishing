// world.js — Lantern Tide scenery: sky by time of day, living water, the
// dock, the angler, and the lanterns that give the game its name.

export const PLAY_W = 960;
export const VIEW_H = 720;
export const WATER_Y = 438;
export const ANGLER_X = 168;
export const DECK_Y = 452;

const SKIES = {
  dawn: { top: '#2e4a7a', mid: '#e8845f', low: '#ffd9a0', sun: '#fff0c4', sunY: 348,
    hill: '#3d5a6e', hill2: '#2c4356', waterTop: '#d98d5f', waterDeep: '#17465e', glow: 1 },
  day: { top: '#4aa3df', mid: '#9fd4ee', low: '#e8f6f2', sun: '#fffbe8', sunY: 110,
    hill: '#6fa287', hill2: '#4c7a63', waterTop: '#5fb6c9', waterDeep: '#17617e', glow: 0.25 },
  dusk: { top: '#3b3468', mid: '#c65d7b', low: '#ffb37a', sun: '#ffd9a8', sunY: 356,
    hill: '#4a4468', hill2: '#332e4e', waterTop: '#c9735c', waterDeep: '#173a56', glow: 1 },
  night: { top: '#0b1830', mid: '#1d3355', low: '#33506e', sun: '#f4f1de', sunY: 120,
    hill: '#1a2c42', hill2: '#122136', waterTop: '#2c5a78', waterDeep: '#0a2c42', glow: 1.4 },
};

export function skyFor(phaseId) {
  return SKIES[phaseId] || SKIES.dawn;
}

export function drawSky(ctx, phaseId, time) {
  const sky = skyFor(phaseId);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.62, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PLAY_W, WATER_Y);

  if (phaseId === 'night' || phaseId === 'dawn') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % PLAY_W;
      const y = (i * 61.3) % 240;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.7 + i));
      ctx.globalAlpha = (phaseId === 'night' ? 0.9 : 0.35) * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // sun or moon, low and huge at dawn/dusk so the line silhouettes against it
  const sunX = phaseId === 'day' ? 760 : 655;
  const halo = ctx.createRadialGradient(sunX, sky.sunY, 10, sunX, sky.sunY, 190);
  halo.addColorStop(0, 'rgba(255,240,200,0.85)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sky.sunY - 200, 400, 400);
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sunX, sky.sunY, phaseId === 'night' ? 30 : 44, 0, Math.PI * 2);
  ctx.fill();
  if (phaseId === 'night') {
    ctx.fillStyle = sky.top;
    ctx.beginPath();
    ctx.arc(sunX + 14, sky.sunY - 8, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // two hill ridges + a far treeline of pines
  ridge(ctx, sky.hill, 352, 26, 0.011, 3.1);
  ridge(ctx, sky.hill2, 398, 18, 0.017, 7.7);
  ctx.fillStyle = sky.hill2;
  for (let i = 0; i < 26; i++) {
    const x = 300 + i * 27 + ((i * 53) % 13);
    const h = 34 + ((i * 37) % 30);
    pine(ctx, x, WATER_Y - 6, h);
  }
  // drifting birds at dawn and dusk
  if (phaseId === 'dawn' || phaseId === 'dusk') {
    ctx.strokeStyle = 'rgba(30,35,55,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const bx = ((time * 14 + i * 180) % (PLAY_W + 120)) - 60;
      const by = 120 + i * 26 + Math.sin(time * 2 + i * 2) * 5;
      const flap = Math.sin(time * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function ridge(ctx, color, baseY, amp, freq, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= PLAY_W; x += 16) {
    ctx.lineTo(x, baseY + Math.sin(x * freq + seed) * amp + Math.sin(x * freq * 2.7 + seed * 2) * amp * 0.4);
  }
  ctx.lineTo(PLAY_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, groundY, h) {
  ctx.fillRect(x - 2, groundY - h * 0.25, 4, h * 0.25);
  for (let tier = 0; tier < 3; tier++) {
    const w = h * (0.42 - tier * 0.1);
    const y = groundY - h * (0.18 + tier * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - h * 0.38);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawWater(ctx, phaseId, spotId, time) {
  const sky = skyFor(phaseId);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, sky.waterTop);
  grad.addColorStop(0.18, mixHex(sky.waterTop, sky.waterDeep, 0.45));
  grad.addColorStop(1, sky.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, PLAY_W, VIEW_H - WATER_Y);

  // sun glitter path
  const sunX = phaseId === 'day' ? 760 : 655;
  ctx.fillStyle = 'rgba(255,240,200,0.5)';
  for (let i = 0; i < 46; i++) {
    const row = i / 46;
    const y = WATER_Y + 6 + row * 210;
    const spread = 26 + row * 150;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(time * 1.6 + i) * 7;
    const w = 14 + row * 46 + Math.sin(time * 2.2 + i * 3) * 8;
    ctx.globalAlpha = 0.34 * (1 - row * 0.55);
    ctx.fillRect(x - w / 2, y, w, 2.6);
  }
  ctx.globalAlpha = 1;

  // rolling surface lines
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const y = WATER_Y + 14 + i * 19;
    const off = Math.sin(time * 0.9 + i * 1.9) * 16;
    ctx.globalAlpha = 0.5 - i * 0.026;
    ctx.beginPath();
    for (let x = 190; x <= PLAY_W; x += 42) {
      const yy = y + Math.sin(x * 0.02 + time * 1.8 + i) * 2.4;
      if (x === 190) ctx.moveTo(x + off, yy); else ctx.lineTo(x + off, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (spotId === 'reed') drawReeds(ctx, time);
  if (spotId === 'deep') drawBuoy(ctx, time);
  drawLilyPads(ctx, spotId, time);
}

function drawReeds(ctx, time) {
  for (let i = 0; i < 34; i++) {
    const x = 800 + ((i * 47) % 150);
    const h = 90 + ((i * 61) % 110);
    const sway = Math.sin(time * 1.3 + i * 0.8) * 7;
    ctx.strokeStyle = i % 3 ? '#3f7a44' : '#5c9a52';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 66);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 66 - h * 0.6, x + sway, WATER_Y + 66 - h);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#7a4a2b';
      ctx.beginPath();
      ctx.ellipse(x + sway, WATER_Y + 58 - h, 5, 15, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBuoy(ctx, time) {
  const x = 872;
  const y = WATER_Y + 26 + Math.sin(time * 1.7) * 4;
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(x - 17, y);
  ctx.lineTo(x + 17, y);
  ctx.lineTo(x + 9, y + 20);
  ctx.lineTo(x - 9, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3e0';
  ctx.fillRect(x - 14, y + 6, 28, 6);
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 26);
  ctx.stroke();
  const blink = Math.sin(time * 2.6) > 0.35;
  ctx.fillStyle = blink ? '#ffe27a' : '#a33b2c';
  ctx.beginPath();
  ctx.arc(x, y - 31, 6, 0, Math.PI * 2);
  ctx.fill();
  if (blink) {
    const halo = ctx.createRadialGradient(x, y - 31, 2, x, y - 31, 34);
    halo.addColorStop(0, 'rgba(255,226,122,0.65)');
    halo.addColorStop(1, 'rgba(255,226,122,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 36, y - 67, 72, 72);
  }
}

function drawLilyPads(ctx, spotId, time) {
  if (spotId === 'deep') return;
  const pads = spotId === 'reed'
    ? [[700, 560, 34], [770, 620, 26], [640, 650, 30]]
    : [[820, 600, 30], [740, 668, 24]];
  for (const [x, y, r] of pads) {
    const bob = Math.sin(time * 1.4 + x) * 2.5;
    ctx.fillStyle = '#3e8a52';
    ctx.beginPath();
    ctx.ellipse(x, y + bob, r, r * 0.36, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7b8c4';
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y + bob - 5, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The dock, lantern posts and the angler. `pose` carries the rod angle and
// bend so the silhouette leans into a fight.
export function drawDockAndAngler(ctx, phaseId, time, pose) {
  const sky = skyFor(phaseId);
  // posts down into the water
  ctx.fillStyle = '#4a3421';
  for (const x of [26, 104, 182, 244]) ctx.fillRect(x, DECK_Y, 15, 190);
  // deck planks
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#7d5a38' : '#8d683f';
    ctx.fillRect(0, DECK_Y + i * 3, 272, 3);
  }
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(0, DECK_Y + 18, 272, 12);
  ctx.strokeStyle = 'rgba(40,24,10,0.55)';
  ctx.lineWidth = 2;
  for (let x = 34; x < 272; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x, DECK_Y);
    ctx.lineTo(x, DECK_Y + 18);
    ctx.stroke();
  }
  // crate + bucket of the day's catch beside the angler
  ctx.fillStyle = '#96683c';
  ctx.fillRect(38, DECK_Y - 34, 46, 34);
  ctx.strokeStyle = '#5f3f20';
  ctx.strokeRect(38, DECK_Y - 34, 46, 34);
  ctx.beginPath();
  ctx.moveTo(38, DECK_Y - 34);
  ctx.lineTo(84, DECK_Y);
  ctx.moveTo(84, DECK_Y - 34);
  ctx.lineTo(38, DECK_Y);
  ctx.stroke();
  ctx.fillStyle = '#38618c';
  ctx.beginPath();
  ctx.moveTo(96, DECK_Y - 30);
  ctx.lineTo(132, DECK_Y - 30);
  ctx.lineTo(127, DECK_Y);
  ctx.lineTo(101, DECK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#bfe8ef';
  ctx.beginPath();
  ctx.ellipse(114, DECK_Y - 30, 18, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawLantern(ctx, 52, DECK_Y, time, sky.glow);
  drawLantern(ctx, 252, DECK_Y, time + 2.2, sky.glow);
  drawAngler(ctx, pose);
}

function drawLantern(ctx, x, deckY, time, glow) {
  ctx.fillStyle = '#3c2a18';
  ctx.fillRect(x - 3, deckY - 118, 6, 118);
  ctx.fillRect(x - 3, deckY - 118, 30, 5);
  const lx = x + 24;
  const ly = deckY - 96 + Math.sin(time * 1.8) * 2;
  ctx.strokeStyle = '#3c2a18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, deckY - 113);
  ctx.lineTo(lx, ly - 14);
  ctx.stroke();
  const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 62 * glow);
  halo.addColorStop(0, `rgba(255,196,92,${0.55 * glow})`);
  halo.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lx - 70, ly - 70, 140, 140);
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(lx - 11, ly - 15, 22, 5);
  ctx.fillRect(lx - 11, ly + 11, 22, 5);
  const flame = ctx.createRadialGradient(lx, ly, 1, lx, ly, 13);
  flame.addColorStop(0, '#fff6d8');
  flame.addColorStop(0.55, '#ffc45c');
  flame.addColorStop(1, '#e07b2a');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(lx, ly, 9.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // lantern reflection shimmering on the water
  ctx.fillStyle = 'rgba(255,196,92,0.4)';
  for (let i = 0; i < 9; i++) {
    const y = WATER_Y + 30 + i * 17;
    const w = 10 + i * 4 + Math.sin(time * 2.4 + i * 2.1) * 6;
    ctx.globalAlpha = 0.3 * glow * (1 - i / 11);
    ctx.fillRect(lx - w / 2, y, w, 3);
  }
  ctx.globalAlpha = 1;
}

function drawAngler(ctx, pose) {
  const x = ANGLER_X;
  const feet = DECK_Y;
  const lean = pose.lean || 0; // radians, positive = pulled toward the water
  const hipX = x + Math.sin(lean) * 26;
  const hipY = feet - 74;
  const shoulderX = hipX + Math.sin(lean + 0.12) * 52;
  const shoulderY = hipY - 50;
  ctx.lineCap = 'round';
  // legs in waders, braced
  ctx.strokeStyle = '#274b5c';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(x - 24, feet - 34);
  ctx.lineTo(x - 28, feet - 2);
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(x + 26, feet - 36);
  ctx.lineTo(x + 34, feet - 2);
  ctx.stroke();
  // coat body
  ctx.strokeStyle = '#c8542e';
  ctx.lineWidth = 27;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY + 6);
  ctx.lineTo(shoulderX, shoulderY);
  ctx.stroke();
  // scarf tail in the breeze
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 4);
  ctx.quadraticCurveTo(shoulderX - 34, shoulderY + 12 + Math.sin(pose.time * 3) * 4,
    shoulderX - 52, shoulderY + 26 + Math.sin(pose.time * 3 + 1) * 6);
  ctx.stroke();
  // head + wide hat
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(shoulderX + 4, shoulderY - 18, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a30';
  ctx.beginPath();
  ctx.ellipse(shoulderX + 4, shoulderY - 27, 27, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(shoulderX + 2, shoulderY - 33, 15, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // arms to the rod grip
  const grip = rodGrip(pose);
  ctx.strokeStyle = '#a8431f';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY + 6);
  ctx.quadraticCurveTo(shoulderX + 30, shoulderY + 26, grip.x, grip.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(shoulderX - 2, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX + 22, shoulderY + 40, grip.x - 16, grip.y + 12);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(grip.x, grip.y, 7, 0, Math.PI * 2);
  ctx.fill();
}

export function rodGrip(pose) {
  return { x: ANGLER_X + 58 + Math.sin(pose.lean || 0) * 30, y: DECK_Y - 108 };
}

// Rod as a bending curve; returns the tip so main can hang the line from it.
export function drawRod(ctx, pose) {
  const grip = rodGrip(pose);
  const len = 300;
  const angle = pose.rodAngle;
  const bend = pose.rodBend || 0;
  const tipX = grip.x + Math.cos(angle) * len - bend * 46;
  const tipY = grip.y + Math.sin(angle) * len + bend * 88;
  const midX = grip.x + Math.cos(angle) * len * 0.55;
  const midY = grip.y + Math.sin(angle) * len * 0.55 + bend * 26;
  ctx.strokeStyle = '#4a3421';
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(grip.x - Math.cos(angle) * 34, grip.y - Math.sin(angle) * 34);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#8d683f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  // reel drum
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 13, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 13, 4, 0, Math.PI * 2);
  ctx.fill();
  return { x: tipX, y: tipY };
}

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
}
