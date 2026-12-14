// shop.js — the tackle shop panel: rods, lines and baits with prices and what they change,
// plus the spot guide. Click a row to buy or equip; the day's worth pays for it all.

import { RODS, LINES, BAITS } from "./gear.js";
import { SPOTS } from "./spots.js";
import { panelBox, roundRect, INK, GOLD } from "./hud.js";

const SECTIONS = [
  { title: "Rods — cast distance & control", items: RODS, slot: "rod",
    stat: (r) => `cast ${Math.round(r.cast * 100)}% · control ${r.control.toFixed(2)}x` },
  { title: "Lines — strength & the depth they fish", items: LINES, slot: "line",
    stat: (l) => `strength ${l.strength.toFixed(2)}x · fishes ${l.depth}` },
  { title: "Baits — who comes to dinner", items: BAITS, slot: "bait",
    stat: (b) => `${b.size} bait` },
];

export function paintShop(ctx, s) {
  const x = 70, y = 78, w = 1140, h = 566;
  panelBox(ctx, x, y, w, h, "Tackle shop — spend the day's worth");
  ctx.save();
  ctx.textAlign = "right"; ctx.textBaseline = "middle";
  ctx.fillStyle = GOLD; ctx.font = "600 22px Georgia, serif";
  ctx.fillText(`Purse: ${s.coins} coins`, x + w - 26, y + 34);
  ctx.textAlign = "left"; ctx.fillStyle = "rgba(246,236,216,0.85)"; ctx.font = "italic 16px Georgia, serif";
  ctx.fillText("Click to buy / equip · B or Esc to close · gear changes the cast, the fight and the fish", x + 26, y + 76);

  const rects = [];
  const colW = (w - 52 - 24) / 3;
  SECTIONS.forEach((section, ci) => {
    const cx = x + 26 + ci * (colW + 12);
    ctx.fillStyle = GOLD; ctx.font = "600 17px Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText(section.title, cx, y + 112);
    section.items.forEach((item, ri) => {
      const ry = y + 128 + ri * 66, rh = 58;
      const owned = s.owned[section.slot].has(item.id);
      const equipped = s.equip[section.slot] === item.id;
      const afford = s.coins >= item.price;
      roundRect(ctx, cx, ry, colW, rh, 10);
      ctx.fillStyle = equipped ? "rgba(255,182,92,0.28)" : "rgba(255,255,255,0.06)";
      ctx.fill();
      ctx.strokeStyle = equipped ? GOLD : "rgba(255,214,150,0.28)"; ctx.lineWidth = equipped ? 2 : 1.2; ctx.stroke();
      ctx.fillStyle = INK; ctx.font = "600 17px Georgia, serif";
      ctx.fillText(item.name, cx + 12, ry + 19);
      ctx.textAlign = "right";
      ctx.fillStyle = equipped ? GOLD : owned ? "#9fd8c9" : afford ? INK : "#e08a7a";
      ctx.font = "600 16px Georgia, serif";
      ctx.fillText(equipped ? "EQUIPPED" : owned ? "equip" : `${item.price} c`, cx + colW - 12, ry + 19);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(246,236,216,0.78)"; ctx.font = "13.5px Georgia, serif";
      ctx.fillText(section.stat(item), cx + 12, ry + 36);
      ctx.fillStyle = "rgba(246,236,216,0.6)"; ctx.font = "italic 12.5px Georgia, serif";
      ctx.fillText(item.note, cx + 12, ry + 50);
      rects.push({ x: cx, y: ry, w: colW, h: rh, slot: section.slot, item });
    });
  });

  // Spot guide strip along the bottom of the panel.
  const gy = y + h - 96;
  ctx.strokeStyle = "rgba(255,214,150,0.3)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 26, gy - 14); ctx.lineTo(x + w - 26, gy - 14); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.font = "600 17px Georgia, serif";
  ctx.fillText("Where to fish — spots and times matter", x + 26, gy + 8);
  SPOTS.forEach((spot, i) => {
    const cx = x + 26 + i * ((w - 52) / 4);
    ctx.fillStyle = INK; ctx.font = "600 15.5px Georgia, serif";
    ctx.fillText(`${spot.key} · ${spot.name} (${spot.depth})`, cx, gy + 36);
    ctx.fillStyle = "rgba(246,236,216,0.72)"; ctx.font = "12.5px Georgia, serif";
    wrapText(ctx, spot.note, cx, gy + 56, (w - 52) / 4 - 16, 15);
  });
  ctx.restore();
  return rects;
}

export function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "", ly = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, ly); line = word; ly += lineH; }
    else line = test;
  }
  if (line) ctx.fillText(line, x, ly);
  return ly;
}
