// spots.js — four places to fish, four times of day, and the weather that moves through them.
// Each spot has its own depth profile and scenery; each phase repaints sky and water.

export const SPOTS = [
  { id: "dock", name: "Old Dock", key: "1", depth: "mid", biteRate: 1.0,
    note: "Perch and carp under the planks. Easy water, honest fish.",
    skyline: "dock", bottom: 0.82 },
  { id: "reeds", name: "Reed Beds", key: "2", depth: "shallow", biteRate: 1.25,
    note: "Pike and snakehead in the grass. Cast soft, hook fast.",
    skyline: "reeds", bottom: 0.68 },
  { id: "channel", name: "Deep Channel", key: "3", depth: "deep", biteRate: 0.8,
    note: "Grouper, rays, and at dusk — something older. Strong line country.",
    skyline: "channel", bottom: 0.97 },
  { id: "mangrove", name: "Mangrove Shade", key: "4", depth: "mid", biteRate: 1.1,
    note: "Jacks patrol the roots. They run home; do not let them.",
    skyline: "mangrove", bottom: 0.78 },
];

export const PHASES = [
  { id: "dawn", name: "Dawn", clock: "05:40", sun: 0.16,
    sky: ["#2c3e63", "#7a5a7e", "#e88a5a", "#f7c873"], water: ["#2a5a6e", "#173f52", "#0b2838"],
    glow: "#ffb066", hill: "#24344d", note: "First light. Koi and mahseer feed." },
  { id: "noon", name: "Noon", clock: "12:10", sun: 0.92,
    sky: ["#3d7ab8", "#6fa8d4", "#a8cfe4", "#d8ecf2"], water: ["#2e7d96", "#1c5a74", "#0f3d54"],
    glow: "#fff3c4", hill: "#3d6a72", note: "Bright and slow. Work the shade and the deep." },
  { id: "dusk", name: "Dusk", clock: "18:25", sun: 0.1,
    sky: ["#33255c", "#8a4470", "#e06a4e", "#f9b45c"], water: ["#37586e", "#1e3d52", "#0e2638"],
    glow: "#ff9a4e", hill: "#2a2340", note: "Senja. Everything feeds — including the Leviathan." },
  { id: "night", name: "Night", clock: "21:50", sun: -0.4,
    sky: ["#060d24", "#0d1c3d", "#1a2f52", "#274268"], water: ["#14324a", "#0c2236", "#061625"],
    glow: "#dfe9ff", hill: "#0a1626", note: "Catfish and rays own the dark water." },
];

export const WEATHERS = [
  { id: "clear", name: "Clear", bite: 1.0, note: "Glass water. Fish see everything — cast far." },
  { id: "breeze", name: "Breeze", bite: 1.2, note: "A ripple hides your line. Bites come quicker." },
  { id: "rain", name: "Warm rain", bite: 1.45, note: "Rain drums the surface; the whole estuary wakes up." },
];

export const spotById = (id) => SPOTS.find((s) => s.id === id);
export const phaseById = (id) => PHASES.find((p) => p.id === id);

// One cast advances the day a little; a handful of casts turns the phase.
export const CASTS_PER_PHASE = 6;
