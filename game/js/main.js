// main.js — Senja Angler: one day on the estuary. Aim, charge, cast, read the bobber,
// hook the bite, and fight the fish by tension — hold to reel, let go when it runs.
// Spots, phases, weather, gear and bait all change what bites and how it fights.

import { makeRng, seedFromUrl, clamp } from "./rng.js";
import { SPECIES, speciesById, rollFish } from "./species.js";
import { SPOTS, PHASES, WEATHERS, spotById, phaseById, CASTS_PER_PHASE } from "./spots.js";
import { rodById, lineById, baitById, QUESTS } from "./gear.js";
import { paintSky, paintWater, paintBankAndAngler, paintLine, paintSplash, VIEW } from "./world.js";
import { drawFish } from "./fishart.js";
import { planCast, castArc, depthZoneFor, biteDelay, nibbleTimes, paintBobber, paintAimRing, CAST_ZONE } from "./cast.js";
import { startFight, stepFight, fightPosition, makeAmbientFish, stepAmbientFish } from "./reel.js";
import { paintTopBar, paintSpotTabs, paintPrompt, paintPowerMeter, paintFightMeters, paintBanner, paintCatchCard } from "./hud.js";
import { paintShop } from "./shop.js";
import { paintLogbook, questProgress } from "./logbook.js";
import { unlockAudio, sfx } from "./audio.js";

const canvas = document.getElementById("water");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const SCENE = params.get("scene");
const rng = makeRng(seedFromUrl());

const s = {
  mode: "aim",            // aim | charging | flying | waiting | bite | fight | card
  panel: null,            // null | shop | log
  spot: SPOTS[0], phase: PHASES[2], weather: WEATHERS[1],
  phaseIdx: 2, castsInPhase: 0,
  coins: 40, dayValue: 0, catches: [], streak: 0, bestStreak: 0,
  owned: { rod: new Set(["bamboo"]), line: new Set(["twine"]), bait: new Set(["worm"]) },
  equip: { rod: "bamboo", line: "twine", bait: "worm" },
  questsDone: new Set(),
  mouse: { x: 820, y: 320 }, holding: false,
  charge: 0, chargeDir: 1, cast: null, fight: null, card: null,
  banner: null, ambient: [], clickRects: [], shopRects: [],
  rodTip: { x: 420, y: 150 }, t: 0,
};

const rod = () => rodById(s.equip.rod);
const line = () => lineById(s.equip.line);
const bait = () => baitById(s.equip.bait);

function banner(text, sub, color, big = false, dur = 2.2) {
  s.banner = { text, sub, color, big, dur, at: s.t };
}

function refreshAmbient() {
  const pool = SPECIES.filter((sp) => sp.spots.includes(s.spot.id) && sp.phases.includes(s.phase.id));
  s.ambient = makeAmbientFish(rng, pool.length ? pool : SPECIES.slice(0, 6));
}

// ---- the day turning -------------------------------------------------------
function advanceTime() {
  s.castsInPhase += 1;
  if (s.castsInPhase >= CASTS_PER_PHASE) {
    s.castsInPhase = 0;
    s.phaseIdx = (s.phaseIdx + 1) % PHASES.length;
    s.phase = PHASES[s.phaseIdx];
    if (rng.chance(0.55)) s.weather = rng.pick(WEATHERS);
    banner(s.phase.name, s.phase.note, "#ffd696", false, 2.6);
    refreshAmbient();
  }
}

function setSpot(spot) {
  if (s.mode !== "aim" && s.mode !== "card") return;
  s.spot = spot;
  refreshAmbient();
  banner(spot.name, spot.note, "#ffd696", false, 2.4);
}

// ---- casting and waiting ---------------------------------------------------
function beginCharge() {
  s.mode = "charging"; s.charge = 0; s.chargeDir = 1;
  sfx.castCharge();
}

function releaseCast() {
  const plan = planCast(s.mouse.x, s.charge, rod());
  s.cast = { plan, u: 0, tip: { ...s.rodTip }, waited: 0, nibbles: [], nibbleIdx: 0, dip: 0, fish: null, delay: 0 };
  s.mode = "flying";
  sfx.castThrow();
}

function landCast() {
  const { plan } = s.cast;
  const zone = depthZoneFor(line(), s.spot, plan.distance);
  s.cast.fish = rollFish(rng, s.spot.id, s.phase.id, zone, bait());
  s.cast.delay = biteDelay(rng, s.spot, s.weather, plan.quality, s.phase);
  s.cast.nibbles = nibbleTimes(rng, s.cast.delay);
  s.cast.waited = 0;
  s.mode = "waiting";
  sfx.splash(plan.quality === "loud");
  if (plan.quality === "perfect") banner("Perfect cast", "It lands like a feather — fish stay calm", "#9fd8c9", false, 1.8);
  else if (plan.quality === "loud") banner("Loud splash!", "That scared the shallows — bites will be slow", "#e0a88a", false, 1.8);
}

function startBite() {
  s.mode = "bite";
  s.cast.biteAt = s.t;
  s.cast.biteWindow = clamp(0.95 - s.cast.fish.species.fight * 0.22, 0.5, 0.95);
  banner("BITE!", "Press SPACE — now!", "#ffd696", true, 1.1);
  sfx.bite();
}

function hookFish() {
  s.fight = startFight(s.cast.fish, s.cast.plan.distance, line(), rod());
  s.mode = "fight";
  sfx.hookSet();
  banner("Hooked!", `${s.cast.fish.species.name} — hold to reel, release on the run`, "#9fd8c9", false, 2.0);
}

function endCast(verdict) {
  if (verdict === "snapped") { banner("Line snapped!", "Too much tension on the run — let go next time", "#ff9a7a", true, 2.4); sfx.lineSnap(); }
  if (verdict === "escaped") { banner("It shook free", "Too much slack — keep gentle pressure on", "#e0a88a", true, 2.4); sfx.escape(); }
  if (verdict === "scared") { banner("Too soon!", "You yanked the bait away from its mouth", "#e0a88a", false, 2.0); sfx.escape(); }
  if (verdict === "missed") { banner("Missed the bite", "The bobber dove and you watched it go", "#e0a88a", false, 2.0); sfx.escape(); }
  s.streak = 0;
  s.fight = null; s.cast = null; s.mode = "aim";
  advanceTime();
  saveGame();
}

function landFish() {
  const fish = s.fight.fish;
  s.streak += 1;
  s.bestStreak = Math.max(s.bestStreak, s.streak);
  const streakBonus = s.streak >= 2 ? Math.round(fish.value * 0.1 * (s.streak - 1)) : 0;
  const total = fish.value + streakBonus;
  s.coins += total;
  s.dayValue += total;
  s.catches.push({
    n: s.catches.length + 1, speciesId: fish.species.id, name: fish.species.name,
    kg: fish.kg, value: total, trophy: fish.trophy,
    spotName: s.spot.name, phase: s.phase.name,
  });
  s.card = { fish, streakBonus, at: s.t };
  s.mode = "card";
  s.fight = null; s.cast = null;
  if (fish.trophy) { banner("TROPHY!", fish.species.blurb, "#ffd696", true, 2.6); sfx.trophy(); }
  sfx.splash(true); sfx.coin();
  for (const quest of QUESTS) {
    if (!s.questsDone.has(quest.id) && questProgress(s, quest) >= quest.need) {
      s.questsDone.add(quest.id);
      s.coins += quest.reward; s.dayValue += quest.reward;
      banner("Bounty paid!", `${quest.text} — +${quest.reward} coins`, "#9fd8c9", false, 2.8);
      sfx.quest();
    }
  }
  advanceTime();
  saveGame();
}

// ---- input -----------------------------------------------------------------
function press() {
  unlockAudio();
  if (s.panel) return;
  if (s.mode === "aim") beginCharge();
  else if (s.mode === "waiting") endCast("scared");
  else if (s.mode === "bite") hookFish();
  else if (s.mode === "card") { s.card = null; s.mode = "aim"; }
}

function release() {
  if (s.mode === "charging") releaseCast();
}

function logicalPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW.w,
    y: (event.clientY - rect.top) / rect.height * VIEW.h,
  };
}

canvas.addEventListener("pointermove", (e) => { s.mouse = logicalPos(e); });
canvas.addEventListener("pointerdown", (e) => {
  unlockAudio();
  const p = logicalPos(e);
  s.mouse = p; s.holding = true;
  const hit = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  if (s.panel === "shop") {
    const row = s.shopRects.find(hit);
    if (row) { buyOrEquip(row.slot, row.item); return; }
  }
  if (!s.panel) {
    const tab = s.clickRects.find(hit);
    if (tab) {
      if (tab.spotId) setSpot(spotById(tab.spotId));
      else if (tab.action) s.panel = tab.action;
      return;
    }
  }
  press();
});
window.addEventListener("pointerup", () => { s.holding = false; release(); });

window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  unlockAudio();
  if (e.code === "Space") { e.preventDefault(); s.holding = true; press(); }
  else if (e.key >= "1" && e.key <= "4") setSpot(SPOTS[Number(e.key) - 1]);
  else if (e.key === "b" || e.key === "B") s.panel = s.panel === "shop" ? null : "shop";
  else if (e.key === "l" || e.key === "L") s.panel = s.panel === "log" ? null : "log";
  else if (e.key === "Escape") s.panel = null;
});
window.addEventListener("keyup", (e) => {
  if (e.code === "Space") { s.holding = false; release(); }
});

function buyOrEquip(slot, item) {
  if (s.owned[slot].has(item.id)) {
    s.equip[slot] = item.id;
    sfx.coin();
  } else if (s.coins >= item.price) {
    s.coins -= item.price;
    s.owned[slot].add(item.id);
    s.equip[slot] = item.id;
    banner(item.name, "Bought and equipped", "#9fd8c9", false, 1.8);
    sfx.buy();
  } else {
    banner("Not enough coins", `The ${item.name} costs ${item.price} — catch more fish`, "#e0a88a", false, 1.8);
    sfx.denied();
  }
  saveGame();
}

// ---- save ------------------------------------------------------------------
function saveGame() {
  if (SCENE) return;
  try {
    localStorage.setItem("senja-angler-v1", JSON.stringify({
      coins: s.coins, dayValue: s.dayValue, catches: s.catches,
      bestStreak: s.bestStreak, equip: s.equip,
      owned: { rod: [...s.owned.rod], line: [...s.owned.line], bait: [...s.owned.bait] },
      questsDone: [...s.questsDone],
    }));
  } catch { /* private mode: the day just doesn't persist */ }
}

function loadGame() {
  if (SCENE) return;
  try {
    const raw = localStorage.getItem("senja-angler-v1");
    if (!raw) return;
    const data = JSON.parse(raw);
    s.coins = data.coins ?? s.coins;
    s.dayValue = data.dayValue ?? 0;
    s.catches = data.catches ?? [];
    s.bestStreak = data.bestStreak ?? 0;
    s.equip = { ...s.equip, ...data.equip };
    for (const slot of ["rod", "line", "bait"]) {
      if (data.owned?.[slot]) s.owned[slot] = new Set(data.owned[slot]);
    }
    s.questsDone = new Set(data.questsDone ?? []);
  } catch { /* corrupted save: start the day fresh */ }
}

// ---- simulation ------------------------------------------------------------
function update(dt) {
  s.t += dt;
  stepAmbientFish(s.ambient, dt, s.t);
  if (SCENE || s.panel) return;

  if (s.mode === "charging") {
    s.charge += s.chargeDir * dt * 0.85;
    if (s.charge >= 1) { s.charge = 1; s.chargeDir = -1; }
    if (s.charge <= 0) { s.charge = 0; s.chargeDir = 1; }
  } else if (s.mode === "flying") {
    s.cast.u += dt / 0.85;
    if (s.cast.u >= 1) landCast();
  } else if (s.mode === "waiting") {
    s.cast.waited += dt;
    const nibble = s.cast.nibbles[s.cast.nibbleIdx];
    s.cast.dip = 0.12 + Math.sin(s.t * 2.6) * 0.08;
    if (nibble !== undefined && Math.abs(s.cast.waited - nibble) < 0.22) {
      s.cast.dip = 0.55;
      if (!s.cast.nibblePlayed) { sfx.nibble(); s.cast.nibblePlayed = true; }
    } else s.cast.nibblePlayed = false;
    if (nibble !== undefined && s.cast.waited > nibble + 0.25) s.cast.nibbleIdx += 1;
    if (s.cast.waited >= s.cast.delay) startBite();
  } else if (s.mode === "bite") {
    s.cast.dip = 1;
    if (s.t - s.cast.biteAt > s.cast.biteWindow) endCast("missed");
  } else if (s.mode === "fight") {
    const verdict = stepFight(s.fight, dt, s.holding, rng, s.t);
    fightPosition(s.fight, s.t);
    if (s.holding && Math.random() < dt * 9) sfx.reelClick();
    if (s.fight.tension > 0.62 && Math.random() < dt * 2.2) sfx.rodCreak(s.fight.tension);
    if (verdict === "landed") landFish();
    else if (verdict) endCast(verdict);
  } else if (s.mode === "card") {
    if (s.t - s.card.at > 5) { s.card = null; s.mode = "aim"; }
  }
}

// ---- painting --------------------------------------------------------------
function promptFor() {
  switch (s.mode) {
    case "aim": return [`${s.spot.name} · ${s.phase.note}`, "Aim with the mouse — hold SPACE to charge the cast · B shop · L log · 1-4 spots"];
    case "charging": return ["Release in the pale band for a perfect cast", null];
    case "waiting": return ["Watch the bobber… nibbles lie, the dive doesn't", "Press only when it dives"];
    case "bite": return ["NOW! Press SPACE to set the hook!", null];
    case "fight": return [null, null];
    case "card": return ["Press SPACE to cast again", null];
    default: return [null, null];
  }
}

function paint() {
  const t = s.t;
  paintSky(ctx, s.phase, t);
  paintWater(ctx, s.phase, s.spot, s.weather, t);

  for (const f of s.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, f.wiggle || 0, 0.34);
  }

  // The fish that is coming for the bait, circling under the bobber.
  let lineEnd = null, tension = 0.08;
  if ((s.mode === "waiting" || s.mode === "bite") && s.cast?.fish) {
    const bx = s.cast.plan.landX;
    const approach = s.mode === "bite" ? 1 : clamp(s.cast.waited / s.cast.delay, 0, 1);
    const fx = bx + Math.sin(t * 1.4) * 60 * (1 - approach) - 30 * approach;
    const fy = VIEW.waterline + 128 - approach * 74 + Math.sin(t * 3) * 4;
    drawFish(ctx, s.cast.fish.species, fx, fy, 92 + s.cast.fish.kg * 7, 1, t * 5, 0.55 + approach * 0.45);
    if (s.mode === "bite") paintSplash(ctx, bx, VIEW.waterline + 10, t, 1.15);
    lineEnd = { x: bx, y: VIEW.waterline + 4 + (s.cast.dip || 0) * 13 };
    tension = s.mode === "bite" ? 0.55 : 0.1;
  }
  if (s.mode === "fight" && s.fight) {
    const f = s.fight;
    drawFish(ctx, f.fish.species, f.x, f.y, 104 + f.fish.kg * 8, -1, t * (f.running ? 11 : 5), 0.92);
    if (f.running || f.y < VIEW.waterline + 70) paintSplash(ctx, f.x - 40, VIEW.waterline + 10, t, f.running ? 1.3 : 0.8);
    lineEnd = { x: f.x - 52 - f.fish.kg * 3, y: f.y - 6 };
    tension = f.tension;
  }

  const bend = s.mode === "fight" ? clamp(s.fight.tension, 0, 1)
    : s.mode === "bite" ? 0.5 : s.mode === "waiting" ? 0.14 : s.mode === "charging" ? 0.2 : 0.05;
  const swing = s.mode === "charging" ? -0.55 - s.charge * 0.3
    : s.mode === "flying" ? -0.85 + clamp(s.cast.u, 0, 1) * 1.5 : 0;
  s.rodTip = paintBankAndAngler(ctx, s.phase, t, bend, swing, s.mode === "fight" && s.holding);

  if (s.mode === "flying" && s.cast) {
    const pos = castArc(s.cast.tip, s.cast.plan.landX, clamp(s.cast.u, 0, 1));
    paintLine(ctx, s.rodTip, pos, 0.25, t);
    paintBobber(ctx, pos.x, pos.y, 0, t, false);
  } else if (lineEnd) {
    paintLine(ctx, s.rodTip, lineEnd, tension, t);
    if (s.mode === "waiting" || s.mode === "bite") {
      paintBobber(ctx, s.cast.plan.landX, VIEW.waterline + 2, s.cast.dip || 0, t, s.mode === "bite");
    }
  } else if (s.mode === "aim" || s.mode === "charging") {
    const reach = CAST_ZONE.minX + (CAST_ZONE.maxX - CAST_ZONE.minX) * rod().cast;
    const aimX = clamp(s.mouse.x, CAST_ZONE.minX, CAST_ZONE.maxX);
    paintAimRing(ctx, aimX, t, aimX <= reach);
    paintLine(ctx, s.rodTip, { x: s.rodTip.x + 6, y: s.rodTip.y + 42 }, 0.02, t);
    paintBobber(ctx, s.rodTip.x + 6, s.rodTip.y + 52, 0, t, false);
  }

  paintTopBar(ctx, s);
  s.clickRects = paintSpotTabs(ctx, s);
  if (s.mode === "charging") {
    paintPowerMeter(ctx, s.charge, planCast(s.mouse.x, 0, rod()).sweet);
  }
  if (s.mode === "fight" && s.fight) paintFightMeters(ctx, s.fight, line().strength);
  const [prompt, sub] = promptFor();
  if (!s.panel) paintPrompt(ctx, prompt, sub);
  paintBanner(ctx, s.banner, t);
  if (s.panel === "shop") s.shopRects = paintShop(ctx, s);
  if (s.panel === "log") paintLogbook(ctx, s);
  if (s.card) paintCatchCard(ctx, s.card, s, t);
}

// ---- staged scenes for screenshots: real game state, frozen mid-moment -----
function stageScene(name) {
  const seedCatches = [
    ["emberperch", 0.9, 23, "Old Dock", "Dawn"], ["silverbarb", 1.4, 53, "Old Dock", "Noon"],
    ["reedpike", 2.6, 88, "Reed Beds", "Noon"], ["mooncarp", 3.1, 130, "Old Dock", "Dusk"],
    ["mangrovejack", 2.2, 121, "Mangrove Shade", "Dusk"], ["emberperch", 1.1, 29, "Old Dock", "Dusk"],
  ];
  s.catches = seedCatches.map(([id, kg, value, spotName, phase], i) => ({
    n: i + 1, speciesId: id, name: speciesById(id).name, kg, value, trophy: kg > 3, spotName, phase,
  }));
  s.dayValue = s.catches.reduce((a, c) => a + c.value, 0);
  s.coins = 386; s.streak = 3; s.bestStreak = 4;
  s.owned.rod.add("willow"); s.owned.line.add("mono"); s.owned.bait.add("shrimp");
  s.equip = { rod: "willow", line: "mono", bait: "shrimp" };
  s.phase = phaseById("dusk"); s.phaseIdx = 2; s.weather = WEATHERS[1];

  if (name === "cover" || name === "fight") {
    s.spot = spotById("channel");
    const fish = { species: speciesById(name === "cover" ? "goldenmahseer" : "deepgrouper"), kg: name === "cover" ? 4.6 : 7.8, value: 506, trophy: true };
    if (name === "cover") {
      s.mode = "bite";
      s.cast = { plan: { landX: 880, distance: 0.6 }, fish, waited: 4, delay: 4, dip: 1, biteAt: 0, biteWindow: 99 };
      banner("BITE!", "Golden Mahseer at dusk — press SPACE, now!", "#ffd696", true, 9999);
    } else {
      s.mode = "fight"; s.holding = true;
      s.fight = startFight(fish, 0.72, line(), rod());
      Object.assign(s.fight, { distance: 0.58, tension: 0.8, stamina: 0.46, running: true, runTimer: 0.7 });
      fightPosition(s.fight, 2.4);
      s.fight.y = VIEW.waterline + 86;
    }
  } else if (name === "catch") {
    s.spot = spotById("channel");
    const fish = { species: speciesById("goldenmahseer"), kg: 5.84, value: 642, trophy: true };
    s.catches.push({ n: 7, speciesId: fish.species.id, name: fish.species.name, kg: fish.kg, value: 706, trophy: true, spotName: "Deep Channel", phase: "Dusk" });
    s.dayValue += 706; s.coins += 706;
    s.card = { fish, streakBonus: 64, at: -2 };
    s.mode = "card"; s.panel = "log";
  } else if (name === "shop") {
    s.spot = spotById("dock");
    s.panel = "shop";
    s.coins = 712;
  }
  refreshAmbient();
}

// ---- boot and loop ---------------------------------------------------------
loadGame();
if (SCENE) stageScene(SCENE);
else refreshAmbient();

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  paint();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
