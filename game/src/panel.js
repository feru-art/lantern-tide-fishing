// panel.js — the logbook rail: the day's catch counted, today's order,
// the time-of-day forecast, the species log, the gear shop, spot tabs.

import { SPECIES, SPOTS, PHASES, speciesById, paintFish } from './species.js';

export const PANEL_X = 960;
export const PANEL_W = 320;

export const GEAR = [
  { id: 'rod', name: 'Long Rod', effect: (lv) => `cast +${lv * 18}% farther`, base: 40 },
  { id: 'reel', name: 'Smooth Reel', effect: (lv) => `tension zone +${lv * 22}% wider`, base: 55 },
  { id: 'lure', name: 'Glow Lure', effect: (lv) => `rare fish bite +${lv * 45}%`, base: 70 },
];

export function gearPrice(gear, level) {
  return Math.round(gear.base * Math.pow(1.9, level));
}

// Clickable rectangles, shared by the painter and the input handler.
export function panelButtons() {
  const buttons = [];
  GEAR.forEach((gear, i) => {
    buttons.push({ action: 'buy', id: gear.id, x: PANEL_X + 16, y: 470 + i * 58, w: PANEL_W - 32, h: 50 });
  });
  SPOTS.forEach((spot, i) => {
    buttons.push({ action: 'spot', id: spot.id, index: i, x: PANEL_X + 16 + i * 98, y: 652, w: 92, h: 40 });
  });
  return buttons;
}

export function drawPanel(ctx, game) {
  const x = PANEL_X;
  const grad = ctx.createLinearGradient(x, 0, x + PANEL_W, 720);
  grad.addColorStop(0, '#123a44');
  grad.addColorStop(1, '#0b2733');
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, PANEL_W, 720);
  ctx.fillStyle = 'rgba(255,196,92,0.85)';
  ctx.fillRect(x, 0, 3, 720);

  drawTitle(ctx, x);
  drawDayStats(ctx, x, game);
  drawOrderCard(ctx, x, game);
  drawForecast(ctx, x, game);
  drawSpeciesLog(ctx, x, game);
  drawShop(ctx, x, game);
  drawSpotTabs(ctx, x, game);
}

function drawTitle(ctx, x) {
  // little lantern mark
  const lx = x + 34;
  const ly = 36;
  const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 30);
  halo.addColorStop(0, 'rgba(255,196,92,0.8)');
  halo.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lx - 32, ly - 32, 64, 64);
  ctx.fillStyle = '#ffc45c';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 10, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e2013';
  ctx.fillRect(lx - 12, ly - 17, 24, 5);
  ctx.fillRect(lx - 12, ly + 12, 24, 5);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LANTERN TIDE', x + 58, 38);
}

function drawDayStats(ctx, x, game) {
  // two big numbers: fish counted and coins earned today
  statBox(ctx, x + 16, 66, 138, 'FISH TODAY', String(game.catches), '#7fe0c3');
  statBox(ctx, x + 166, 66, 138, 'COINS', String(game.coins), '#ffd873');
  ctx.fillStyle = '#ffd873';
  ctx.beginPath();
  ctx.arc(x + 196, 108, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¢', x + 196, 109);
}

function statBox(ctx, x, y, w, label, value, color) {
  roundRect(ctx, x, y, w, 62, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fill();
  ctx.fillStyle = 'rgba(220,240,240,0.75)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 16);
  ctx.fillStyle = color;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(value, x + w / 2 + (label === 'COINS' ? 14 : 0), y + 44);
}

function drawOrderCard(ctx, x, game) {
  const y = 140;
  roundRect(ctx, x + 16, y, PANEL_W - 32, 74, 12);
  ctx.fillStyle = 'rgba(255,196,92,0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,92,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const species = speciesById(game.order.speciesId);
  ctx.fillStyle = '#ffc45c';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText("TODAY'S ORDER", x + 30, y + 18);
  ctx.save();
  ctx.translate(x + 58, y + 52);
  paintFish(ctx, species, 62, 1.2, false);
  ctx.restore();
  ctx.fillStyle = '#fff3e0';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(`${game.order.need} × ${species.name}`, x + 112, y + 42);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,243,224,0.8)';
  ctx.fillText(`bonus +${game.order.bonus} coins`, x + 112, y + 63);
  for (let i = 0; i < game.order.need; i++) {
    ctx.beginPath();
    ctx.arc(x + PANEL_W - 44 - i * 26, y + 20, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < game.order.have ? '#7fe0c3' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    if (i < game.order.have) {
      ctx.strokeStyle = '#0b2733';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + PANEL_W - 48 - i * 26, y + 20);
      ctx.lineTo(x + PANEL_W - 45 - i * 26, y + 24);
      ctx.lineTo(x + PANEL_W - 39 - i * 26, y + 15);
      ctx.stroke();
    }
  }
}

function drawForecast(ctx, x, game) {
  const y = 228;
  ctx.fillStyle = 'rgba(220,240,240,0.75)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WHO BITES WHEN', x + 16, y);
  PHASES.forEach((phase, i) => {
    const cx = x + 52 + i * 76;
    const active = i === game.phaseIndex;
    if (active) {
      roundRect(ctx, cx - 34, y + 8, 68, 58, 10);
      ctx.fillStyle = 'rgba(255,196,92,0.18)';
      ctx.fill();
      ctx.strokeStyle = '#ffc45c';
      ctx.stroke();
    }
    drawPhaseIcon(ctx, phase.id, cx, y + 30);
    ctx.fillStyle = active ? '#ffe9bd' : 'rgba(220,240,240,0.65)';
    ctx.font = `${active ? '800' : '600'} 13px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(phase.name, cx, y + 56);
    // the phase's signature fish, as a silhouette under its icon
    const star = SPECIES.reduce((best, s) =>
      (s.phases[i] * s.coins > best.phases[i] * best.coins ? s : best), SPECIES[0]);
    ctx.save();
    ctx.translate(cx, y + 80);
    ctx.globalAlpha = active ? 1 : 0.8;
    paintFish(ctx, star, 46, 0.6, !active, 'rgba(170,215,225,0.5)');
    ctx.restore();
  });
}

function drawPhaseIcon(ctx, phaseId, cx, cy) {
  if (phaseId === 'night') {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#123a44';
    ctx.beginPath();
    ctx.arc(cx + 5, cy - 3, 9, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const colors = { dawn: '#ffb37a', day: '#ffe27a', dusk: '#ff8c69' };
  const lift = phaseId === 'day' ? -8 : 4;
  ctx.fillStyle = colors[phaseId];
  ctx.beginPath();
  ctx.arc(cx, cy + lift, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colors[phaseId];
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 15, cy + lift + Math.sin(a) * 15);
    ctx.lineTo(cx + Math.cos(a) * 19, cy + lift + Math.sin(a) * 19);
    ctx.stroke();
  }
  if (phaseId !== 'day') {
    ctx.strokeStyle = 'rgba(160,220,230,0.8)';
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 13);
    ctx.lineTo(cx + 18, cy + 13);
    ctx.stroke();
  }
}

function drawSpeciesLog(ctx, x, game) {
  const y = 330;
  ctx.fillStyle = 'rgba(220,240,240,0.75)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SPECIES LOG', x + 16, y);
  SPECIES.forEach((species, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = x + 52 + col * 76;
    const cy = y + 34 + row * 52;
    const count = game.logCounts[species.id] || 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = count > 0 ? 1 : 0.85;
    paintFish(ctx, species, 62, 0.9, count === 0, 'rgba(170,215,225,0.42)');
    ctx.restore();
    if (count > 0) {
      ctx.fillStyle = '#7fe0c3';
      ctx.beginPath();
      ctx.arc(cx + 26, cy - 16, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b2733';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(count), cx + 26, cy - 15);
    }
  });
}

function drawShop(ctx, x, game) {
  ctx.fillStyle = 'rgba(220,240,240,0.75)';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GEAR SHOP — click to buy', x + 16, 458);
  const buttons = panelButtons().filter((b) => b.action === 'buy');
  GEAR.forEach((gear, i) => {
    const btn = buttons[i];
    const level = game.gear[gear.id];
    const price = gearPrice(gear, level);
    const afford = game.coins >= price && level < 4;
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fillStyle = afford ? 'rgba(127,224,195,0.16)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(127,224,195,0.6)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff3e0';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(gear.name, btn.x + 14, btn.y + 19);
    for (let p = 0; p < 4; p++) {
      ctx.beginPath();
      ctx.arc(btn.x + 150 + p * 17, btn.y + 19, 6, 0, Math.PI * 2);
      ctx.fillStyle = p < level ? '#ffc45c' : 'rgba(255,255,255,0.16)';
      ctx.fill();
    }
    ctx.font = '600 13.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(220,240,240,0.8)';
    ctx.fillText(level >= 4 ? 'maxed out' : gear.effect(level + 1), btn.x + 14, btn.y + 39);
    if (level < 4) {
      ctx.fillStyle = afford ? '#ffd873' : 'rgba(255,216,115,0.45)';
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${price}¢`, btn.x + btn.w - 14, btn.y + 26);
    }
  });
}

function drawSpotTabs(ctx, x, game) {
  const buttons = panelButtons().filter((b) => b.action === 'spot');
  SPOTS.forEach((spot, i) => {
    const btn = buttons[i];
    const active = i === game.spotIndex;
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fillStyle = active ? '#ffc45c' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.fillStyle = active ? '#3a2a10' : 'rgba(220,240,240,0.85)';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(spot.name.replace('Lantern ', '').replace(' Channel', ''), btn.x + btn.w / 2, btn.y + 15);
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`${i + 1}`, btn.x + btn.w / 2, btn.y + 31);
  });
  void x;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
