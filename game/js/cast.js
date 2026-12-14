// cast.js — the throw and the wait: power and aim become a landing spot, the bobber
// settles, nibbles telegraph, and one honest bite dives the float. Reading it is the game.

import { clamp, lerp } from "./rng.js";
import { VIEW } from "./world.js";

// Where a cast can land: from just past the dock to the far bank.
export const CAST_ZONE = { minX: 430, maxX: 1190 };

// Aim (mouse x) and charge power (0..1) plus rod reach decide the landing point.
// Power past the sweet band overshoots the aim and splashes loud, scaring fish.
export function planCast(aimX, power, rod) {
  const reach = CAST_ZONE.minX + (CAST_ZONE.maxX - CAST_ZONE.minX) * rod.cast;
  const target = clamp(aimX, CAST_ZONE.minX, reach);
  const sweet = 0.55 + (target - CAST_ZONE.minX) / (CAST_ZONE.maxX - CAST_ZONE.minX) * 0.4;
  const error = power - sweet;
  const landX = clamp(target + error * 340, CAST_ZONE.minX - 30, CAST_ZONE.maxX + 20);
  const quality = Math.abs(error) < 0.09 ? "perfect" : Math.abs(error) < 0.2 ? "good" : "loud";
  return { landX, sweet, quality, distance: (landX - CAST_ZONE.minX) / (CAST_ZONE.maxX - CAST_ZONE.minX) };
}

// Ballistic arc from rod tip to landing point; returns position at u in 0..1.
export function castArc(tip, landX, u) {
  const landY = VIEW.waterline + 8;
  const x = lerp(tip.x, landX, u);
  const peak = Math.max(72, Math.min(tip.y, landY) - 120 - Math.abs(landX - tip.x) * 0.08);
  const y = (1 - u) * (1 - u) * tip.y + 2 * (1 - u) * u * peak + u * u * landY;
  return { x, y };
}

// Depth zone fished: the line's sink depth, tempered by how far out the cast landed.
export function depthZoneFor(line, spot, distance) {
  if (line.depth === "deep" && (spot.depth === "deep" || distance > 0.55)) return "deep";
  if (line.depth === "shallow" && distance < 0.4) return "shallow";
  if (spot.depth === "shallow" && line.depth !== "deep") return "shallow";
  return line.depth === "deep" ? "mid" : line.depth;
}

// Seconds until the bite: spot, weather, bait and cast quality all move it.
export function biteDelay(rng, spot, weather, quality, phase) {
  let base = rng.range(2.6, 6.5);
  base /= spot.biteRate * weather.bite;
  if (phase.id === "dusk" || phase.id === "dawn") base *= 0.78;
  if (phase.id === "noon") base *= 1.3;
  if (quality === "perfect") base *= 0.62;
  if (quality === "loud") base *= 1.55;
  return clamp(base, 1.4, 9);
}

// Nibbles before the real bite: false dips that punish mashing.
export function nibbleTimes(rng, delay) {
  const times = [];
  const count = rng.int(0, 3);
  for (let i = 0; i < count; i++) times.push(delay * rng.range(0.25, 0.85));
  return times.sort((a, b) => a - b);
}

// The bobber: red top, white belly, a ripple ring that widens when something mouths it.
export function paintBobber(ctx, x, y, dip, t, biteNow) {
  ctx.save();
  ctx.strokeStyle = biteNow ? "rgba(255,214,150,0.9)" : "rgba(235,248,250,0.55)";
  ctx.lineWidth = 2;
  const ring = 16 + Math.sin(t * 2.4) * 3 + dip * 26;
  ctx.beginPath(); ctx.ellipse(x, VIEW.waterline + 10, ring, ring * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, VIEW.waterline + 10, ring * 0.55, ring * 0.17, 0, 0, Math.PI * 2); ctx.stroke();
  const by = y + dip * 15;
  ctx.fillStyle = "#f4f1e6";
  ctx.beginPath(); ctx.arc(x, by, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d64533";
  ctx.beginPath(); ctx.arc(x, by, 10, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 10, by - 2, 20, 3);
  ctx.strokeStyle = "#2c2118"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, by - 9); ctx.lineTo(x, by - 20); ctx.stroke();
  ctx.fillStyle = biteNow ? "#ffd696" : "#d64533";
  ctx.beginPath(); ctx.arc(x, by - 22, biteNow ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Aim marker on the water while idle: where the cast wants to go.
export function paintAimRing(ctx, x, t, reachable) {
  ctx.save();
  ctx.strokeStyle = reachable ? "rgba(255,214,150,0.85)" : "rgba(224,138,122,0.8)";
  ctx.lineWidth = 2.2;
  const r = 26 + Math.sin(t * 3.4) * 3;
  ctx.beginPath(); ctx.ellipse(x, VIEW.waterline + 12, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, VIEW.waterline + 12, 5, 2.4, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.moveTo(x, VIEW.waterline + 12); ctx.lineTo(x, VIEW.waterline + 120); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
