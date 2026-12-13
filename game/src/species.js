// species.js — the eight fish of Lantern Tide: data, habitat weights, and
// one silhouette painter per body plan so species read apart at a glance.

export const SPOTS = [
  { id: 'pier', name: 'Lantern Pier', hint: 'calm, mixed fish' },
  { id: 'reed', name: 'Reed Cove', hint: 'pike & catfish hide' },
  { id: 'deep', name: 'Deep Channel', hint: 'big, rare, far casts' },
];

export const PHASES = [
  { id: 'dawn', name: 'Dawn' },
  { id: 'day', name: 'Midday' },
  { id: 'dusk', name: 'Dusk' },
  { id: 'night', name: 'Night' },
];

// fight: steady = even pull, surger = periodic lunges, runner = long dashes,
// diver = drags the line deep. spots/phases are habitat weights (0 = absent).
export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', body: 'slim', len: 0.55, girth: 0.16,
    colors: ['#bfe8ef', '#5f9db8'], pattern: 'stripe', kg: [0.1, 0.4], coins: 4,
    fight: 'steady', strength: 0.25, spots: [3, 3, 1], phases: [3, 4, 2, 1] },
  { id: 'perch', name: 'Ember Perch', body: 'perch', len: 0.8, girth: 0.34,
    colors: ['#ffb35c', '#d96b2b'], pattern: 'bars', kg: [0.4, 1.6], coins: 11,
    fight: 'surger', strength: 0.45, spots: [4, 2, 1], phases: [4, 3, 3, 0] },
  { id: 'carp', name: 'Sun Carp', body: 'deep', len: 1.05, girth: 0.52,
    colors: ['#ffd873', '#c98a2d'], pattern: 'scales', kg: [1.2, 4.5], coins: 22,
    fight: 'steady', strength: 0.6, spots: [3, 3, 2], phases: [2, 4, 2, 0] },
  { id: 'pike', name: 'Reed Pike', body: 'pike', len: 1.5, girth: 0.24,
    colors: ['#7fae5a', '#3d6428'], pattern: 'spots', kg: [1.0, 5.0], coins: 30,
    fight: 'runner', strength: 0.7, spots: [0, 5, 2], phases: [3, 2, 4, 1] },
  { id: 'catfish', name: 'Mud Catfish', body: 'catfish', len: 1.25, girth: 0.4,
    colors: ['#8a7a68', '#4c3f31'], pattern: 'plain', kg: [1.5, 7.0], coins: 38,
    fight: 'diver', strength: 0.8, spots: [1, 4, 3], phases: [0, 1, 3, 5] },
  { id: 'koi', name: 'Lantern Koi', body: 'deep', len: 1.1, girth: 0.46,
    colors: ['#fff3e0', '#e4572e'], pattern: 'patches', kg: [0.8, 3.2], coins: 65,
    fight: 'surger', strength: 0.65, spots: [2, 1, 1], phases: [4, 1, 4, 2] },
  { id: 'eel', name: 'Dusk Eel', body: 'eel', len: 1.7, girth: 0.15,
    colors: ['#5b5f97', '#2c2f52'], pattern: 'plain', kg: [0.6, 2.8], coins: 55,
    fight: 'runner', strength: 0.75, spots: [0, 2, 4], phases: [0, 0, 3, 5] },
  { id: 'crown', name: 'Crown Trout', body: 'perch', len: 1.2, girth: 0.36,
    colors: ['#a8d8c8', '#2e7d6b'], pattern: 'spots', kg: [1.4, 6.0], coins: 90,
    fight: 'surger', strength: 0.95, spots: [0, 1, 5], phases: [5, 1, 3, 0] },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Pick a species for this spot + phase; lure level tilts toward rarer fish,
// cast distance (0..1) opens the deep-water pool.
export function rollSpecies(rng, spotIndex, phaseIndex, lureLevel, castFrac) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = s.spots[spotIndex] * s.phases[phaseIndex];
    if (w > 0 && s.coins >= 55) w *= 0.35 + lureLevel * 0.45 + castFrac * 0.8;
    if (w > 0 && s.coins < 12) w *= 1.25 - castFrac * 0.5;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeightKg(rng, species) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng(), 1.6); // most fish modest, a few are trophies
  return Math.round((lo + (hi - lo) * t) * 10) / 10;
}

export function coinValue(species, kg) {
  const mid = (species.kg[0] + species.kg[1]) / 2;
  return Math.max(2, Math.round(species.coins * (0.55 + kg / (mid * 2))));
}

// Paint one fish centred on (0,0), facing +x, `size` = body length in px.
// `wiggle` bends the tail; `shadow` paints a flat underwater silhouette.
export function paintFish(ctx, species, size, wiggle, shadow, shadowColor) {
  const L = size;
  const H = size * species.girth;
  const [light, dark] = species.colors;
  const silhouette = shadowColor || 'rgba(10,40,55,0.55)';
  const bend = Math.sin(wiggle) * H * 0.35;
  ctx.save();
  ctx.lineJoin = 'round';

  // tail fin, shape follows the body plan
  ctx.fillStyle = shadow ? silhouette : dark;
  ctx.beginPath();
  if (species.body === 'eel') {
    ctx.moveTo(-L * 0.32, 0);
    ctx.quadraticCurveTo(-L * 0.62, bend - H * 0.5, -L * 0.58, bend);
    ctx.quadraticCurveTo(-L * 0.62, bend + H * 0.5, -L * 0.32, 0);
  } else if (species.body === 'pike') {
    ctx.moveTo(-L * 0.36, 0);
    ctx.lineTo(-L * 0.58, bend - H * 0.85);
    ctx.lineTo(-L * 0.5, bend);
    ctx.lineTo(-L * 0.58, bend + H * 0.85);
    ctx.closePath();
  } else {
    ctx.moveTo(-L * 0.34, 0);
    ctx.quadraticCurveTo(-L * 0.56, bend - H * 1.05, -L * 0.52, bend - H * 0.2);
    ctx.quadraticCurveTo(-L * 0.46, bend, -L * 0.52, bend + H * 0.2);
    ctx.quadraticCurveTo(-L * 0.56, bend + H * 1.05, -L * 0.34, 0);
  }
  ctx.fill();

  // body outline per plan: pike is a dart, carp/koi deep, eel a ribbon
  const grad = ctx.createLinearGradient(0, -H, 0, H);
  grad.addColorStop(0, shadow ? silhouette : light);
  grad.addColorStop(1, shadow ? silhouette : dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  const nose = species.body === 'pike' ? L * 0.55 : L * 0.48;
  ctx.moveTo(nose, species.body === 'catfish' ? H * 0.08 : 0);
  ctx.quadraticCurveTo(L * 0.18, -H * 1.05, -L * 0.3, -H * 0.42);
  ctx.quadraticCurveTo(-L * 0.42, 0, -L * 0.3, H * 0.42);
  ctx.quadraticCurveTo(L * 0.15, H * 1.0, nose, species.body === 'catfish' ? H * 0.08 : 0);
  ctx.fill();

  if (!shadow) {
    paintPattern(ctx, species, L, H);
    // dorsal + pectoral fins
    ctx.fillStyle = dark;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(-L * 0.08, -H * 0.8);
    ctx.quadraticCurveTo(L * 0.06, -H * 1.28, L * 0.24, -H * 0.7);
    ctx.quadraticCurveTo(L * 0.05, -H * 0.58, -L * 0.08, -H * 0.8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(L * 0.12, H * 0.35);
    ctx.quadraticCurveTo(L * 0.02, H * 1.05, -L * 0.14, H * 0.95);
    ctx.quadraticCurveTo(L * 0.0, H * 0.45, L * 0.12, H * 0.35);
    ctx.fill();
    ctx.globalAlpha = 1;
    // gill curve + eye + mouth
    ctx.strokeStyle = 'rgba(20,30,35,0.35)';
    ctx.lineWidth = Math.max(1.5, L * 0.014);
    ctx.beginPath();
    ctx.arc(L * 0.24, 0, H * 0.62, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#17242b';
    ctx.beginPath();
    ctx.arc(L * 0.34, -H * 0.22, Math.max(1.8, L * 0.026), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(L * 0.355, -H * 0.27, Math.max(1, L * 0.013), 0, Math.PI * 2);
    ctx.fill();
    if (species.body === 'catfish') {
      ctx.strokeStyle = dark;
      ctx.lineWidth = Math.max(1.5, L * 0.016);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.46, H * 0.12);
        ctx.quadraticCurveTo(L * 0.66, H * 0.12 + s * H * 0.55, L * 0.78, s * H * 0.75);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function paintPattern(ctx, species, L, H) {
  const dark = species.colors[1];
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.46, H * 0.92, 0, 0, Math.PI * 2);
  ctx.clip();
  if (species.pattern === 'bars') {
    ctx.fillStyle = 'rgba(90,40,10,0.45)';
    for (let i = 0; i < 4; i++) {
      const x = L * (0.22 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.045, H * 1.0, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(40,110,140,0.55)';
    ctx.fillRect(-L * 0.45, -H * 0.16, L * 0.95, H * 0.32);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(20,45,25,0.5)';
    const spots = [[0.25, -0.3], [0.05, 0.25], [-0.15, -0.35], [-0.3, 0.2], [0.35, 0.3], [-0.05, -0.05]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(L * fx, H * fy, L * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = species.colors[1];
    const patches = [[0.28, -0.35, 0.16], [-0.05, 0.3, 0.2], [-0.3, -0.25, 0.13]];
    for (const [fx, fy, r] of patches) {
      ctx.beginPath();
      ctx.ellipse(L * fx, H * fy, L * r, H * r * 1.7, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(140,90,20,0.4)';
    ctx.lineWidth = Math.max(1.2, L * 0.012);
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 5; col++) {
        ctx.beginPath();
        ctx.arc(L * (0.3 - col * 0.16), H * row * 0.38, L * 0.085, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  void dark;
}
