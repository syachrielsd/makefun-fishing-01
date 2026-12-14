// world.js — paints the place: sky and sun by phase, hills, the water column with light
// falling through it, each spot's scenery, weather, and the angler with a bending rod.

import { clamp, lerp } from "./rng.js";

export const VIEW = { w: 1280, h: 720, waterline: 302, bankX: 300 };
export const ANGLER = { x: 196, feetY: 316 };

const stars = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 173.3) % 1280, y: (i * 97.7) % 250, r: 0.7 + ((i * 31) % 10) / 7, tw: i * 0.7,
}));
const sparkles = Array.from({ length: 70 }, (_, i) => ({
  x: 320 + ((i * 211.7) % 940), y: 312 + ((i * 67.3) % 150), w: 14 + ((i * 41) % 46), ph: i * 1.31,
}));
const motes = Array.from({ length: 46 }, (_, i) => ({
  x: 330 + ((i * 157.9) % 920), y: 330 + ((i * 89.1) % 350), r: 1 + ((i * 13) % 3), ph: i * 0.9,
}));

export function paintSky(ctx, phase, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.waterline + 6);
  phase.sky.forEach((c, i) => g.addColorStop(i / (phase.sky.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterline + 6);

  if (phase.id === "night" || phase.id === "dawn") {
    for (const s of stars) {
      ctx.globalAlpha = (phase.id === "night" ? 0.85 : 0.35) * (0.55 + 0.45 * Math.sin(t * 1.7 + s.tw));
      ctx.fillStyle = "#e8efff";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Far hills and a tree line, two depths of silhouette.
  paintHills(ctx, phase.hill, 0.55, 246, 34, 0.004, 1.7);
  paintHills(ctx, phase.hill, 0.9, 278, 22, 0.006, 4.2);
  ctx.fillStyle = phase.hill;
  for (let i = 0; i < 26; i++) {
    const x = 330 + i * 38 + ((i * 53) % 17);
    const hgt = 20 + ((i * 29) % 26);
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterline); ctx.lineTo(x + 7, VIEW.waterline - hgt); ctx.lineTo(x + 14, VIEW.waterline);
    ctx.closePath(); ctx.fill();
  }
  // Sun (or moon) resting on the ridge, drawn over the hills so its disc stays warm,
  // with a halo the water will answer.
  const sunX = 905, sunY = VIEW.waterline - 34 - phase.sun * 150;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 210);
  halo.addColorStop(0, phase.glow + "b8"); halo.addColorStop(0.35, phase.glow + "3d"); halo.addColorStop(1, phase.glow + "00");
  ctx.fillStyle = halo; ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  ctx.fillStyle = phase.id === "night" ? "#e9eefb" : "#ffe9b8";
  ctx.beginPath(); ctx.arc(sunX, sunY, phase.id === "night" ? 26 : 33, 0, Math.PI * 2); ctx.fill();
  if (phase.id === "night") {
    ctx.fillStyle = "rgba(160,175,205,0.5)";
    for (const [dx, dy, r] of [[-8, -4, 6], [7, 8, 4.5], [10, -10, 3.4]]) {
      ctx.beginPath(); ctx.arc(sunX + dx, sunY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Birds heading home at the golden hours.
  if (phase.id === "dusk" || phase.id === "dawn") {
    ctx.strokeStyle = "rgba(30,24,48,0.75)"; ctx.lineWidth = 2; ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const bx = 560 + i * 64 + Math.sin(t * 0.24 + i) * 12, by = 92 + (i % 3) * 26 + Math.cos(t * 0.9 + i * 2) * 3;
      const flap = Math.sin(t * 6 + i * 1.7) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
      ctx.stroke();
    }
  }
}

function paintHills(ctx, color, alpha, baseY, amp, freq, phaseOff) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, VIEW.waterline);
  for (let x = 0; x <= VIEW.w; x += 16) {
    ctx.lineTo(x, baseY - Math.abs(Math.sin(x * freq + phaseOff)) * amp - Math.sin(x * freq * 2.7 + phaseOff) * amp * 0.3);
  }
  ctx.lineTo(VIEW.w, VIEW.waterline); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function paintWater(ctx, phase, spot, weather, t) {
  const g = ctx.createLinearGradient(0, VIEW.waterline, 0, VIEW.h);
  phase.water.forEach((c, i) => g.addColorStop(i / (phase.water.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.waterline, VIEW.w, VIEW.h - VIEW.waterline);

  // The sun's road across the surface.
  const road = ctx.createLinearGradient(0, VIEW.waterline, 0, VIEW.waterline + 190);
  road.addColorStop(0, phase.glow + "55"); road.addColorStop(1, phase.glow + "00");
  ctx.fillStyle = road;
  ctx.beginPath();
  ctx.moveTo(852, VIEW.waterline); ctx.lineTo(958, VIEW.waterline);
  ctx.lineTo(1050, VIEW.waterline + 200); ctx.lineTo(760, VIEW.waterline + 200);
  ctx.closePath(); ctx.fill();

  // Light shafts slanting down through the column.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const x = 470 + i * 165 + Math.sin(t * 0.3 + i * 2.1) * 16;
    const shaft = ctx.createLinearGradient(x, VIEW.waterline, x + 130, VIEW.h);
    shaft.addColorStop(0, "rgba(255,230,180,0.10)"); shaft.addColorStop(1, "rgba(255,230,180,0)");
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterline); ctx.lineTo(x + 52, VIEW.waterline);
    ctx.lineTo(x + 190, VIEW.h); ctx.lineTo(x + 96, VIEW.h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Surface sparkle and drifting motes below.
  for (const s of sparkles) {
    const a = 0.12 + 0.3 * Math.max(0, Math.sin(t * 1.9 + s.ph));
    ctx.strokeStyle = `rgba(255,240,205,${a.toFixed(3)})`;
    ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.w, s.y); ctx.stroke();
  }
  ctx.fillStyle = "rgba(220,240,235,0.35)";
  for (const m of motes) {
    const y = m.y + Math.sin(t * 0.5 + m.ph) * 7;
    ctx.beginPath(); ctx.arc(m.x + Math.sin(t * 0.22 + m.ph) * 10, y, m.r, 0, Math.PI * 2); ctx.fill();
  }

  paintBottom(ctx, spot, t);
  paintSpotScenery(ctx, spot, phase, t);

  if (weather.id === "rain") paintRain(ctx, t);
  if (weather.id === "breeze") {
    ctx.strokeStyle = "rgba(255,255,255,0.10)"; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = VIEW.waterline + 26 + i * 34;
      const off = (t * 90 + i * 170) % 980;
      ctx.beginPath(); ctx.moveTo(320 + off, y); ctx.lineTo(320 + off + 74, y); ctx.stroke();
    }
  }
}

function paintBottom(ctx, spot, t) {
  const bottomY = VIEW.waterline + (VIEW.h - VIEW.waterline) * spot.bottom;
  ctx.fillStyle = "rgba(6,24,30,0.55)";
  ctx.beginPath(); ctx.moveTo(VIEW.bankX, VIEW.h);
  for (let x = VIEW.bankX; x <= VIEW.w; x += 32) {
    ctx.lineTo(x, bottomY + Math.sin(x * 0.011 + 2) * 14 + Math.sin(x * 0.033) * 5);
  }
  ctx.lineTo(VIEW.w, VIEW.h); ctx.closePath(); ctx.fill();
  // Stones and weed tufts on the bed.
  ctx.fillStyle = "rgba(16,44,50,0.8)";
  for (let i = 0; i < 12; i++) {
    const x = 380 + i * 76 + ((i * 37) % 30);
    const y = bottomY + Math.sin(x * 0.011 + 2) * 14 + 16;
    ctx.beginPath(); ctx.ellipse(x, y, 20 + (i % 4) * 7, 9 + (i % 3) * 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "rgba(46,110,84,0.75)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const x = 360 + i * 58 + ((i * 43) % 24);
    const sway = Math.sin(t * 1.1 + i * 1.3) * 7;
    ctx.beginPath(); ctx.moveTo(x, VIEW.h - 4);
    ctx.quadraticCurveTo(x + sway, VIEW.h - 46, x + sway * 1.7, VIEW.h - 78 - (i % 4) * 14);
    ctx.stroke();
  }
}

function paintSpotScenery(ctx, spot, phase, t) {
  if (spot.skyline === "reeds") {
    for (let i = 0; i < 34; i++) {
      const x = 1060 + ((i * 47) % 210);
      const hgt = 120 + ((i * 61) % 110);
      const sway = Math.sin(t * 1.2 + i) * 6;
      ctx.strokeStyle = i % 3 ? "#3d6b46" : "#527d4e"; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, VIEW.waterline + 26);
      ctx.quadraticCurveTo(x + sway, VIEW.waterline - hgt * 0.6, x + sway * 1.8, VIEW.waterline - hgt);
      ctx.stroke();
      if (i % 5 === 0) { ctx.fillStyle = "#6e4a2c"; ctx.fillRect(x + sway * 1.8 - 3, VIEW.waterline - hgt - 16, 6, 22); }
    }
  } else if (spot.skyline === "mangrove") {
    ctx.strokeStyle = "#2c2118"; ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const x = 1010 + i * 48;
      ctx.lineWidth = 9 - i * 0.6;
      ctx.beginPath(); ctx.moveTo(x, VIEW.waterline + 60);
      ctx.quadraticCurveTo(x - 26, VIEW.waterline - 60, x - 8, VIEW.waterline - 170 - (i % 3) * 26);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, VIEW.waterline + 58);
      ctx.quadraticCurveTo(x + 34, VIEW.waterline + 6, x + 52, VIEW.waterline + 66);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(34,74,48,0.92)";
    for (let i = 0; i < 9; i++) {
      const x = 980 + i * 36, y = VIEW.waterline - 196 - ((i * 37) % 44);
      ctx.beginPath(); ctx.ellipse(x, y, 66, 30, (i % 3 - 1) * 0.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (spot.skyline === "channel") {
    // Channel buoys bobbing over the deep water.
    for (const [bx, c] of [[700, "#c84a3a"], [1010, "#e0a83c"]]) {
      const bob = Math.sin(t * 1.6 + bx) * 4;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(bx - 13, VIEW.waterline + 6 + bob); ctx.lineTo(bx + 13, VIEW.waterline + 6 + bob);
      ctx.lineTo(bx + 7, VIEW.waterline - 22 + bob); ctx.lineTo(bx - 7, VIEW.waterline - 22 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f4ead2"; ctx.fillRect(bx - 9, VIEW.waterline - 8 + bob, 18, 5);
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(bx, VIEW.waterline + 12 + bob * 0.4, 30 + Math.sin(t * 2 + bx) * 5, 6, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // Lily pads near the bank at every spot.
  for (let i = 0; i < 6; i++) {
    const x = 356 + i * 54 + ((i * 29) % 20);
    const y = VIEW.waterline + 20 + (i % 3) * 17 + Math.sin(t * 1.3 + i * 2) * 2;
    ctx.fillStyle = "rgba(52,110,70,0.9)";
    ctx.beginPath(); ctx.ellipse(x, y, 21, 7.5, 0, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(x, y); ctx.fill();
    if (i === 2) { ctx.fillStyle = "#f2a7c3"; ctx.beginPath(); ctx.arc(x + 4, y - 5, 5, 0, Math.PI * 2); ctx.fill(); }
  }
}

function paintRain(ctx, t) {
  ctx.strokeStyle = "rgba(190,220,235,0.4)"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = ((i * 97.3 + t * 260) % 1340) - 30;
    const y = ((i * 61.7 + t * 640) % 740) - 10;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(220,240,250,0.35)"; ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    const x = 340 + ((i * 173) % 900);
    const r = ((t * 26 + i * 7) % 22) + 3;
    ctx.globalAlpha = 1 - r / 26;
    ctx.beginPath(); ctx.ellipse(x, VIEW.waterline + 14 + (i % 5) * 22, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// The near bank: grass, the dock planks, a lantern, a bucket — and the angler.
// `bend` 0..1 loads the rod; `castSwing` -1..1 sweeps it during a cast.
export function paintBankAndAngler(ctx, phase, t, bend, castSwing, reeling) {
  // Bank slope into the water.
  const bank = ctx.createLinearGradient(0, 250, 0, VIEW.h);
  bank.addColorStop(0, "#2c4a3a"); bank.addColorStop(0.4, "#1d382e"); bank.addColorStop(1, "#0c211c");
  ctx.fillStyle = bank;
  ctx.beginPath();
  ctx.moveTo(0, 268); ctx.quadraticCurveTo(190, 292, VIEW.bankX + 40, VIEW.waterline + 26);
  ctx.quadraticCurveTo(300, 470, 268, VIEW.h); ctx.lineTo(0, VIEW.h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(120,180,120,0.5)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (let i = 0; i < 40; i++) {
    const x = 8 + ((i * 53) % 290);
    const y = 286 + ((i * 37) % 44) + x * 0.05;
    const sway = Math.sin(t * 1.6 + i * 1.7) * 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sway, y - 12, x + sway * 1.6, y - 20 - (i % 4) * 4); ctx.stroke();
  }
  // Dock planks reaching over the water.
  ctx.fillStyle = "#5a4230";
  ctx.fillRect(96, VIEW.waterline - 6, 252, 11);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  for (let i = 0; i < 7; i++) ctx.fillRect(96 + i * 37, VIEW.waterline - 6, 3, 11);
  ctx.fillStyle = "#46321f";
  ctx.fillRect(126, VIEW.waterline + 4, 12, 74); ctx.fillRect(306, VIEW.waterline + 4, 12, 96);
  ctx.fillStyle = "rgba(255,220,170,0.16)"; ctx.fillRect(96, VIEW.waterline - 6, 252, 3);

  // Lantern on a post — lit from dusk on.
  const lit = phase.id === "dusk" || phase.id === "night" || phase.id === "dawn";
  ctx.strokeStyle = "#3a2c1e"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(84, VIEW.waterline - 4); ctx.lineTo(84, VIEW.waterline - 104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(84, VIEW.waterline - 104); ctx.lineTo(112, VIEW.waterline - 104); ctx.stroke();
  if (lit) {
    const flicker = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 5.3);
    const glow = ctx.createRadialGradient(112, VIEW.waterline - 86, 2, 112, VIEW.waterline - 86, 96 * flicker);
    glow.addColorStop(0, "rgba(255,196,110,0.55)"); glow.addColorStop(1, "rgba(255,196,110,0)");
    ctx.fillStyle = glow; ctx.fillRect(112 - 100, VIEW.waterline - 190, 200, 200);
  }
  ctx.fillStyle = "#2c2118"; ctx.fillRect(102, VIEW.waterline - 100, 20, 28);
  ctx.fillStyle = lit ? "#ffd98c" : "#8a97a3"; ctx.fillRect(106, VIEW.waterline - 95, 12, 18);

  // Bucket and tackle box at the angler's feet.
  ctx.fillStyle = "#7a4a34"; ctx.fillRect(120, ANGLER.feetY - 4, 34, 26);
  ctx.fillStyle = "#935c40"; ctx.fillRect(120, ANGLER.feetY - 4, 34, 6);
  ctx.fillStyle = "#4a6a7a";
  ctx.beginPath();
  ctx.moveTo(252, ANGLER.feetY - 2); ctx.lineTo(282, ANGLER.feetY - 2);
  ctx.lineTo(278, ANGLER.feetY + 22); ctx.lineTo(256, ANGLER.feetY + 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#33505e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(267, ANGLER.feetY - 2, 10, Math.PI, 0); ctx.stroke();

  return paintAngler(ctx, t, bend, castSwing, reeling);
}

function paintAngler(ctx, t, bend, castSwing, reeling) {
  const x = ANGLER.x, feet = ANGLER.feetY;
  const bob = Math.sin(t * 1.8) * 1.6;
  const hipY = feet - 58 + bob, shoulderY = feet - 104 + bob;
  const lean = bend * 7 - castSwing * 5;
  // Legs and boots.
  ctx.strokeStyle = "#33414f"; ctx.lineWidth = 11; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x - 13, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x + 17, feet - 4); ctx.stroke();
  ctx.fillStyle = "#241c14";
  ctx.fillRect(x - 22, feet - 6, 19, 7); ctx.fillRect(x + 10, feet - 6, 19, 7);
  // Coat.
  ctx.fillStyle = "#b8573a";
  ctx.beginPath();
  ctx.moveTo(x - 15, hipY + 12);
  ctx.quadraticCurveTo(x - 17, shoulderY + 6, x - 9 + lean * 0.4, shoulderY - 4);
  ctx.lineTo(x + 13 + lean * 0.4, shoulderY - 2);
  ctx.quadraticCurveTo(x + 17, hipY, x + 15, hipY + 12);
  ctx.quadraticCurveTo(x, hipY + 20, x - 15, hipY + 12);
  ctx.fill();
  ctx.fillStyle = "#9c4630"; ctx.fillRect(x - 15, hipY + 6, 30, 5);
  // Head and straw hat.
  const headX = x + 3 + lean * 0.5, headY = shoulderY - 17;
  ctx.fillStyle = "#e0aa7e"; ctx.beginPath(); ctx.arc(headX, headY, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d9b96a";
  ctx.beginPath(); ctx.ellipse(headX, headY - 7, 24, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX, headY - 8, 12, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#a83e2c"; ctx.fillRect(headX - 12, headY - 11, 24, 4);

  // Arms to the rod grip; the far hand cranks when reeling.
  const gripX = x + 34 + lean, gripY = shoulderY + 26;
  ctx.strokeStyle = "#a04e34"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x + 8 + lean * 0.4, shoulderY + 8);
  ctx.quadraticCurveTo(x + 24, shoulderY + 26, gripX, gripY); ctx.stroke();
  const crank = reeling ? Math.sin(t * 14) * 7 : 0;
  ctx.strokeStyle = "#8f452c";
  ctx.beginPath(); ctx.moveTo(x + 2 + lean * 0.4, shoulderY + 10);
  ctx.quadraticCurveTo(x + 18, shoulderY + 38, gripX - 12, gripY + 14 + crank); ctx.stroke();
  ctx.fillStyle = "#e0aa7e";
  ctx.beginPath(); ctx.arc(gripX, gripY, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 12, gripY + 14 + crank, 5, 0, Math.PI * 2); ctx.fill();

  // The rod: a quadratic curve whose tip drops as the bend loads.
  const rodLen = 218;
  const baseAngle = -0.72 + castSwing * 0.85 + bend * 0.34;
  const tipX = gripX + Math.cos(baseAngle) * rodLen;
  const tipY = gripY + Math.sin(baseAngle) * rodLen + bend * 66;
  const ctrlX = gripX + Math.cos(baseAngle) * rodLen * 0.55;
  const ctrlY = gripY + Math.sin(baseAngle) * rodLen * 0.55 + bend * 16;
  ctx.strokeStyle = "#4a3421"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(gripX - 20, gripY + 12); ctx.lineTo(gripX, gripY); ctx.stroke();
  const rodGrad = ctx.createLinearGradient(gripX, gripY, tipX, tipY);
  rodGrad.addColorStop(0, "#7a5230"); rodGrad.addColorStop(1, "#c9a05e");
  ctx.strokeStyle = rodGrad; ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(gripX, gripY); ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); ctx.stroke();
  // Reel spool.
  ctx.fillStyle = "#2c3844"; ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#c9d4dc"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 13, 5.5, 0, Math.PI * 2); ctx.stroke();
  return { x: tipX, y: tipY, gripX, gripY };
}

// The fishing line from rod tip to a point, sagging or bar-taut by tension.
export function paintLine(ctx, tip, end, tension, t) {
  const sag = lerp(46, 2, clamp(tension, 0, 1));
  const midX = (tip.x + end.x) / 2, midY = (tip.y + end.y) / 2 + sag;
  ctx.save();
  ctx.strokeStyle = tension > 0.82 ? "rgba(255,214,170,0.95)" : "rgba(240,246,248,0.8)";
  ctx.lineWidth = tension > 0.82 ? 2.2 : 1.6;
  if (tension > 0.82) { // a singing line trembles
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const px = (1 - u) * (1 - u) * tip.x + 2 * (1 - u) * u * midX + u * u * end.x;
      const py = (1 - u) * (1 - u) * tip.y + 2 * (1 - u) * u * midY + u * u * end.y
        + Math.sin(u * 22 + t * 60) * 1.6 * Math.sin(u * Math.PI);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo(midX, midY, end.x, end.y); ctx.stroke();
  }
  ctx.restore();
}

// Splash droplets and expanding rings where something breaks the surface.
export function paintSplash(ctx, x, y, t, strength = 1) {
  ctx.save();
  ctx.strokeStyle = "rgba(235,248,250,0.75)"; ctx.lineWidth = 2.2;
  for (let i = 0; i < 3; i++) {
    const r = ((t * 44 + i * 17) % 52) * strength + 6;
    ctx.globalAlpha = Math.max(0, 0.8 - r / 70);
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 0.9; ctx.fillStyle = "#eef8f8";
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI - Math.PI;
    const cycle = (t * 1.9 + i * 0.37) % 1;
    const dx = Math.cos(a) * 34 * strength * cycle;
    const dy = -Math.sin(Math.PI * cycle) * (30 + (i % 4) * 9) * strength;
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.4 - cycle * 1.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
