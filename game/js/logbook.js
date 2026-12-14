// logbook.js — the day's ledger: every counted catch with its weight and price,
// the running total of what the day was worth, best fish, and bounty progress.

import { QUESTS } from "./gear.js";
import { speciesById } from "./species.js";
import { drawFishIcon } from "./fishart.js";
import { panelBox, roundRect, INK, GOLD } from "./hud.js";

export function questProgress(s, quest) {
  if (quest.species) return s.catches.filter((c) => c.speciesId === quest.species).length;
  if (quest.minKg) return s.catches.some((c) => c.kg >= quest.minKg) ? 1 : 0;
  if (quest.variety) return new Set(s.catches.map((c) => c.speciesId)).size;
  if (quest.phase) return s.catches.filter((c) => c.phase === quest.phase).length;
  return 0;
}

export function paintLogbook(ctx, s) {
  const x = 150, y = 78, w = 980, h = 566;
  panelBox(ctx, x, y, w, h, "Log book — what the day was worth");
  ctx.save();
  ctx.textBaseline = "middle";

  // Left: the catch ledger.
  const lx = x + 26, lw = 560;
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(246,236,216,0.85)"; ctx.font = "italic 16px Georgia, serif";
  ctx.fillText(s.catches.length ? "Every catch, counted and priced:" : "No catches yet — the water is waiting.", lx, y + 80);
  const rows = s.catches.slice(-8);
  rows.forEach((c, i) => {
    const ry = y + 104 + i * 47;
    roundRect(ctx, lx, ry, lw, 41, 9);
    ctx.fillStyle = c.trophy ? "rgba(255,182,92,0.22)" : "rgba(255,255,255,0.055)";
    ctx.fill();
    if (c.trophy) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4; ctx.stroke(); }
    drawFishIcon(ctx, speciesById(c.speciesId), lx + 44, ry + 21, 58);
    ctx.fillStyle = INK; ctx.font = "600 17px Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText(`${c.n}. ${c.name}${c.trophy ? " ★" : ""}`, lx + 92, ry + 21);
    ctx.fillStyle = "rgba(246,236,216,0.8)"; ctx.font = "13px Georgia, serif";
    ctx.fillText(`${c.spotName} · ${c.phase}`, lx + 268, ry + 21);
    ctx.textAlign = "right"; ctx.fillStyle = GOLD; ctx.font = "600 17px Georgia, serif";
    ctx.fillText(`${c.kg.toFixed(2)} kg · ${c.value} c`, lx + lw - 14, ry + 21);
    ctx.textAlign = "left";
  });
  const totalY = y + 104 + Math.max(rows.length, 1) * 47 + 16;
  ctx.strokeStyle = "rgba(255,214,150,0.4)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(lx, totalY); ctx.lineTo(lx + lw, totalY); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.font = "700 24px Georgia, serif";
  ctx.fillText(`Day's worth: ${s.dayValue} coins`, lx, totalY + 30);
  ctx.fillStyle = INK; ctx.font = "16px Georgia, serif";
  const best = s.catches.reduce((a, c) => (!a || c.kg > a.kg ? c : a), null);
  ctx.fillText(
    `${s.catches.length} catches · purse ${s.coins} coins · best streak x${s.bestStreak}` +
    (best ? ` · heaviest ${best.name} ${best.kg.toFixed(1)} kg` : ""),
    lx, totalY + 60);

  // Right: bounties.
  const qx = x + 622, qw = w - 622 - 26;
  ctx.fillStyle = GOLD; ctx.font = "600 19px Georgia, serif";
  ctx.fillText("Bounties", qx, y + 80);
  QUESTS.forEach((quest, i) => {
    const ry = y + 104 + i * 74;
    const done = s.questsDone.has(quest.id);
    const prog = Math.min(questProgress(s, quest), quest.need);
    roundRect(ctx, qx, ry, qw, 64, 10);
    ctx.fillStyle = done ? "rgba(87,184,162,0.2)" : "rgba(255,255,255,0.055)";
    ctx.fill();
    ctx.strokeStyle = done ? "#57b8a2" : "rgba(255,214,150,0.28)"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = "600 15.5px Georgia, serif";
    ctx.fillText(quest.text, qx + 12, ry + 19);
    ctx.textAlign = "right"; ctx.fillStyle = done ? "#9fd8c9" : GOLD; ctx.font = "600 15px Georgia, serif";
    ctx.fillText(done ? "PAID" : `${quest.reward} c`, qx + qw - 12, ry + 19);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(qx + 12, ry + 36, qw - 24, 9);
    ctx.fillStyle = done ? "#57b8a2" : "#ffb65c";
    ctx.fillRect(qx + 12, ry + 36, (qw - 24) * (prog / quest.need), 9);
    ctx.fillStyle = "rgba(246,236,216,0.8)"; ctx.font = "13px Georgia, serif";
    ctx.fillText(`${prog} / ${quest.need}`, qx + 12, ry + 57);
  });
  ctx.fillStyle = "rgba(246,236,216,0.7)"; ctx.font = "italic 14px Georgia, serif";
  ctx.fillText("L or Esc to close", qx, y + h - 24);
  ctx.restore();
}
