// hud.js — the interface that stays out of the water: a slim top bar with the day's worth,
// spot tabs, the tension and distance meters during a fight, banners, and the catch card.

import { SPOTS } from "./spots.js";
import { drawFish } from "./fishart.js";
import { clamp } from "./rng.js";

export const INK = "#f6ecd8";
export const GOLD = "#ffd696";
export const PANEL = "rgba(10, 30, 42, 0.88)";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panelBox(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = PANEL; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(255,214,150,0.45)"; ctx.lineWidth = 1.6; ctx.stroke();
  if (title) {
    ctx.fillStyle = GOLD;
    ctx.font = "600 25px Georgia, serif";
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillText(title, x + 26, y + 42);
    ctx.strokeStyle = "rgba(255,214,150,0.3)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 26, y + 56); ctx.lineTo(x + w - 26, y + 56); ctx.stroke();
  }
  ctx.restore();
}

// Top bar: title, phase + weather, coins, the day's worth, catch count, streak.
export function paintTopBar(ctx, s) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, "rgba(6,20,30,0.78)"); grad.addColorStop(1, "rgba(6,20,30,0.42)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 64);
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillStyle = GOLD; ctx.font = "700 30px Georgia, serif";
  ctx.fillText("Senja Angler", 22, 33);
  ctx.fillStyle = "rgba(246,236,216,0.85)"; ctx.font = "italic 16px Georgia, serif";
  ctx.fillText(`${s.phase.name} ${s.phase.clock} · ${s.weather.name} · ${s.spot.name}`, 238, 35);

  ctx.textAlign = "right";
  ctx.font = "600 21px Georgia, serif";
  ctx.fillStyle = INK;
  ctx.fillText(`Day's worth  ${s.dayValue} coins`, 1256, 24);
  ctx.font = "16px Georgia, serif"; ctx.fillStyle = "rgba(246,236,216,0.88)";
  const streak = s.streak >= 2 ? ` · streak x${s.streak}` : "";
  ctx.fillText(`Purse ${s.coins} · Caught ${s.catches.length}${streak}`, 1256, 48);
  ctx.restore();
}

// Spot tabs along the bottom-left; returns their click rectangles.
export function paintSpotTabs(ctx, s) {
  const rects = [];
  ctx.save();
  SPOTS.forEach((spot, i) => {
    const x = 20 + i * 172, y = 662, w = 160, h = 44;
    const active = spot.id === s.spot.id;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = active ? "rgba(255,182,92,0.92)" : "rgba(8,26,38,0.72)";
    ctx.fill();
    ctx.strokeStyle = active ? "#ffe2ae" : "rgba(255,214,150,0.4)"; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = active ? "#3a2410" : INK;
    ctx.font = "600 17px Georgia, serif";
    ctx.fillText(`${spot.key} · ${spot.name}`, x + w / 2, y + h / 2 + 1);
    rects.push({ x, y, w, h, spotId: spot.id });
  });
  // Shop / log buttons bottom-right.
  const buttons = [
    { x: 1028, label: "B · Tackle shop", action: "shop" },
    { x: 1148, label: "L · Log book", action: "log" },
  ];
  for (const b of buttons) {
    roundRect(ctx, b.x, 662, 112, 44, 10);
    ctx.fillStyle = "rgba(8,26,38,0.72)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,214,150,0.4)"; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = "600 15px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(b.label, b.x + 56, 685);
    rects.push({ x: b.x, y: 662, w: 112, h: 44, action: b.action });
  }
  ctx.restore();
  return rects;
}

// Context prompt, bottom-center, above the tabs.
export function paintPrompt(ctx, text, sub) {
  if (!text) return;
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "600 24px Georgia, serif";
  const w = Math.max(ctx.measureText(text).width, sub ? ctx.measureText(sub).width * 0.8 : 0) + 52;
  roundRect(ctx, 640 - w / 2, sub ? 588 : 600, w, sub ? 62 : 44, 12);
  ctx.fillStyle = "rgba(8,26,38,0.78)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,214,150,0.45)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillText(text, 640, sub ? 610 : 623);
  if (sub) { ctx.font = "italic 16px Georgia, serif"; ctx.fillStyle = "rgba(246,236,216,0.85)"; ctx.fillText(sub, 640, 636); }
  ctx.restore();
}

// Cast power arc near the angler while charging.
export function paintPowerMeter(ctx, power, sweet) {
  ctx.save();
  const x = 120, y = 470, w = 26, h = 170;
  roundRect(ctx, x - 6, y - 30, w + 12, h + 44, 10);
  ctx.fillStyle = "rgba(8,26,38,0.72)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,214,150,0.4)"; ctx.stroke();
  ctx.fillStyle = INK; ctx.font = "600 13px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("CAST", x + w / 2, y - 12);
  ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(x, y, w, h);
  const fillH = h * clamp(power, 0, 1);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, "#57b8a2"); grad.addColorStop(0.65, "#ffd696"); grad.addColorStop(1, "#e06a4e");
  ctx.fillStyle = grad; ctx.fillRect(x, y + h - fillH, w, fillH);
  // Sweet-spot band: land the cast inside it for a quiet splash.
  ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 2;
  const sy = y + h - h * sweet;
  ctx.strokeRect(x - 3, sy - 9, w + 6, 18);
  ctx.restore();
}

// Fight meters: tension (with its danger zones) and distance-to-bank.
export function paintFightMeters(ctx, fight, lineStrength) {
  ctx.save();
  const x = 430, y = 86, w = 560;
  panelBox(ctx, x - 22, y - 16, w + 44, 142);
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = GOLD; ctx.font = "600 19px Georgia, serif";
  ctx.fillText(`On the line: ${fight.fish.species.name} · ${fight.fish.kg.toFixed(1)} kg`, x, y + 8);
  ctx.textAlign = "right"; ctx.fillStyle = INK; ctx.font = "16px Georgia, serif";
  ctx.fillText(fight.running ? "IT RUNS — let go!" : fight.tired ? "It's tiring — reel!" : "Hold to reel · release on the run", x + w, y + 8);

  // Tension bar with green / amber / red zones scaled by line strength.
  const ty = y + 30, th = 22;
  ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(x, ty, w, th);
  const safe = clamp(0.62 * lineStrength, 0.3, 0.92);
  ctx.fillStyle = "rgba(87,184,162,0.75)"; ctx.fillRect(x, ty, w * safe, th);
  ctx.fillStyle = "rgba(255,196,92,0.8)"; ctx.fillRect(x + w * safe, ty, w * (0.88 - safe), th);
  ctx.fillStyle = "rgba(224,80,60,0.9)"; ctx.fillRect(x + w * 0.88, ty, w * 0.12, th);
  const tx = x + w * clamp(fight.tension, 0, 1);
  ctx.fillStyle = "#fff8ea"; ctx.fillRect(tx - 3, ty - 5, 6, th + 10);
  ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 1; ctx.strokeRect(tx - 3, ty - 5, 6, th + 10);
  ctx.textAlign = "left"; ctx.fillStyle = INK; ctx.font = "600 14px Georgia, serif";
  ctx.fillText("LINE TENSION", x, ty + th + 14);
  if (fight.tension > 0.88) {
    ctx.fillStyle = "#ff9a7a"; ctx.textAlign = "right";
    ctx.fillText("ABOUT TO SNAP!", x + w, ty + th + 14);
  } else if (fight.tension < 0.14) {
    ctx.fillStyle = "#ffd696"; ctx.textAlign = "right";
    ctx.fillText("TOO SLACK — it will shake free!", x + w, ty + th + 14);
  }

  // Distance bar: fish position between bank and far water.
  const dy = ty + th + 30;
  ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(x, dy, w, 12);
  ctx.fillStyle = "#57b8a2"; ctx.fillRect(x, dy, w * (1 - clamp(fight.distance, 0, 1)), 12);
  ctx.fillStyle = INK; ctx.font = "600 13px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("BANK", x, dy + 24);
  ctx.textAlign = "right"; ctx.fillText("FAR WATER", x + w, dy + 24);
  ctx.restore();
}

// Big center banner for bites and verdicts.
export function paintBanner(ctx, banner, t) {
  if (!banner) return;
  const age = t - banner.at;
  if (age > banner.dur) return;
  const pop = age < 0.16 ? 0.7 + (age / 0.16) * 0.38 : 1.08 - Math.min(0.08, (age - 0.16) * 0.2);
  const fade = age > banner.dur - 0.35 ? (banner.dur - age) / 0.35 : 1;
  ctx.save();
  ctx.globalAlpha = clamp(fade, 0, 1);
  ctx.translate(640, 168); ctx.scale(pop, pop);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `700 ${banner.big ? 64 : 44}px Georgia, serif`;
  ctx.lineWidth = 8; ctx.strokeStyle = "rgba(6,20,30,0.75)"; ctx.lineJoin = "round";
  ctx.strokeText(banner.text, 0, 0);
  ctx.fillStyle = banner.color || GOLD;
  ctx.fillText(banner.text, 0, 0);
  if (banner.sub) {
    ctx.font = "italic 21px Georgia, serif";
    ctx.lineWidth = 5; ctx.strokeText(banner.sub, 0, 44);
    ctx.fillStyle = INK; ctx.fillText(banner.sub, 0, 44);
  }
  ctx.restore();
}

// The catch card: the fish, its weight, its price, and the running day total.
export function paintCatchCard(ctx, card, s, t) {
  const { fish } = card;
  const x = 740, y = 120, w = 470, h = 300;
  const rise = clamp((t - card.at) / 0.45, 0, 1);
  const ease = 1 - Math.pow(1 - rise, 3);
  ctx.save();
  ctx.translate(0, (1 - ease) * 46);
  ctx.globalAlpha = ease;
  panelBox(ctx, x, y, w, h, fish.trophy ? "TROPHY CATCH!" : "Catch counted");
  drawFish(ctx, fish.species, x + w / 2 + 16, y + 128, 172, 1, t * 3.2, 1);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = INK; ctx.font = "700 31px Georgia, serif";
  ctx.fillText(fish.species.name, x + w / 2, y + 196);
  ctx.font = "italic 16px Georgia, serif"; ctx.fillStyle = "rgba(246,236,216,0.8)";
  ctx.fillText(fish.species.latin, x + w / 2, y + 222);
  ctx.font = "600 20px Georgia, serif"; ctx.fillStyle = GOLD;
  const streakBonus = card.streakBonus > 0 ? `  (+${card.streakBonus} streak)` : "";
  ctx.fillText(`${fish.kg.toFixed(2)} kg · sells for ${fish.value} coins${streakBonus}`, x + w / 2, y + 252);
  ctx.font = "17px Georgia, serif"; ctx.fillStyle = INK;
  ctx.fillText(`Catch #${s.catches.length} · day's worth now ${s.dayValue} coins`, x + w / 2, y + 280);
  ctx.restore();
}
