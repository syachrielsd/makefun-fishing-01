// reel.js — the fight: hold to reel and tension climbs, the fish runs and tension spikes,
// let go to bleed pressure but not so long it shakes free. Reading the runs is the skill.

import { clamp } from "./rng.js";
import { VIEW } from "./world.js";

export function startFight(fish, castDistance, line, rod) {
  return {
    fish,
    distance: clamp(0.25 + castDistance * 0.7, 0.2, 0.95), // 0 = at the bank, 1 = far water
    tension: 0.42,
    stamina: 1,               // drains while you reel against a tired fish
    running: false,
    runTimer: 0,
    restTimer: 1.1,           // grace before the first run
    snapRisk: 0,              // seconds spent in the red
    slackRisk: 0,             // seconds spent too slack
    tired: false,
    line, rod,
    x: 0, y: 0,               // drawn position, set by fightPosition
    splashAt: 0,
  };
}

// Advance the fight one step. `holding` = reel input. Returns "landed" | "snapped" | "escaped" | null.
export function stepFight(fight, dt, holding, rng, t) {
  const strength = fight.fish.species.fight * (0.55 + fight.fish.kg / 9);
  const control = fight.rod.control;
  const lineStrength = fight.line.strength;

  // The fish decides: runs in bursts, rests between, tires as stamina drains.
  if (fight.running) {
    fight.runTimer -= dt;
    if (fight.runTimer <= 0) { fight.running = false; fight.restTimer = rng.range(0.9, 2.1) * (1.6 - fight.stamina * 0.7); }
  } else {
    fight.restTimer -= dt;
    if (fight.restTimer <= 0 && fight.stamina > 0.06) {
      fight.running = true;
      fight.runTimer = rng.range(0.65, 1.5) * (0.5 + strength * 0.55) * (0.45 + fight.stamina * 0.75);
      fight.splashAt = t;
    }
  }
  fight.tired = fight.stamina < 0.34;

  if (holding) {
    // Reeling gains line and tires the fish — unless it is running, then tension spikes.
    const gain = (fight.running ? 0.012 : 0.085 * control) * (fight.tired ? 1.5 : 1);
    fight.distance -= gain * dt * (1.25 - strength * 0.45);
    fight.stamina -= dt * (fight.running ? 0.012 : 0.075 * control) / (0.6 + strength * 0.6);
    fight.tension += dt * (fight.running ? 0.85 : 0.34) * strength / (lineStrength * control);
  } else {
    // Letting go bleeds tension; a running fish takes line, a resting one sulks.
    fight.tension -= dt * 0.85;
    if (fight.running) fight.distance += dt * 0.11 * strength * (0.4 + fight.stamina * 0.8);
    else fight.distance += dt * 0.008;
    fight.stamina = Math.min(1, fight.stamina + dt * 0.014); // it catches its breath
  }
  fight.tension = clamp(fight.tension, 0, 1.12);
  fight.distance = clamp(fight.distance, 0, 1);
  fight.stamina = clamp(fight.stamina, 0, 1);

  // Verdicts: red-zone time snaps the line, slack time shakes the hook.
  if (fight.tension > 0.9) fight.snapRisk += dt; else fight.snapRisk = Math.max(0, fight.snapRisk - dt * 2);
  if (fight.tension < 0.12 && !fight.running) fight.slackRisk += dt;
  else fight.slackRisk = Math.max(0, fight.slackRisk - dt * 2);

  if (fight.snapRisk > 0.55 / lineStrength) return "snapped";
  if (fight.slackRisk > 1.5) return "escaped";
  if (fight.distance <= 0.015) return "landed";
  return null;
}

// Where the fish is drawn: distance maps across the water, depth sinks with stamina,
// and a running fish surges toward the surface where you can see it.
export function fightPosition(fight, t) {
  const x = 380 + fight.distance * 760;
  const depthBase = VIEW.waterline + 92 + (1 - fight.stamina) * 40 + fight.fish.species.fight * 42;
  const surge = fight.running ? -58 * Math.sin(Math.min(1, fight.runTimer) * Math.PI) : 0;
  const bob = Math.sin(t * (fight.running ? 9 : 3.2)) * (fight.running ? 9 : 5);
  fight.x = x;
  fight.y = clamp(depthBase + surge + bob, VIEW.waterline + 34, VIEW.h - 90);
  return fight;
}

// Ambient fish shadows cruising under the surface, so the water feels inhabited.
export function makeAmbientFish(rng, speciesPool) {
  return Array.from({ length: 7 }, () => ({
    species: rng.pick(speciesPool),
    x: rng.range(420, 1180),
    y: rng.range(VIEW.waterline + 90, VIEW.h - 130),
    dir: rng.chance(0.5) ? 1 : -1,
    speed: rng.range(14, 38),
    size: rng.range(46, 96),
    phase: rng.range(0, 6.28),
  }));
}

export function stepAmbientFish(fish, dt, t) {
  for (const f of fish) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1240) { f.x = 1240; f.dir = -1; }
    if (f.x < 360) { f.x = 360; f.dir = 1; }
    f.wiggle = t * (2.2 + f.speed * 0.05) + f.phase;
  }
}
