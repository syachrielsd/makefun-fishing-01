// gear.js — the tackle shop's shelves: rods change the cast, lines change the fight,
// baits change who comes to dinner. Plus the day's bounties.

export const RODS = [
  { id: "bamboo", name: "Bamboo Pole", price: 0, cast: 0.62, control: 0.8,
    note: "Grandfather's pole. Short cast, soft hands." },
  { id: "willow", name: "Willow Rod", price: 120, cast: 0.78, control: 1.0,
    note: "Bends like a bow, forgives like a friend." },
  { id: "carbon", name: "Carbon Swift", price: 340, cast: 0.92, control: 1.18,
    note: "Feather-light, casts to the far bank." },
  { id: "senja", name: "Senja Master Rod", price: 900, cast: 1.0, control: 1.38,
    note: "Carved at dusk, balanced for monsters." },
];

export const LINES = [
  { id: "twine", name: "Hemp Twine", price: 0, strength: 0.55, depth: "shallow",
    note: "Floats high. Snaps if you bully it." },
  { id: "mono", name: "Mono 12lb", price: 90, strength: 0.8, depth: "mid",
    note: "The honest middle of the water." },
  { id: "braid", name: "Braided Deep Line", price: 260, strength: 1.15, depth: "deep",
    note: "Sinks to the channel floor, holds a grouper." },
  { id: "silksteel", name: "Silksteel Line", price: 700, strength: 1.55, depth: "deep",
    note: "Woven for the Leviathan. Almost unfair." },
];

export const BAITS = [
  { id: "worm", name: "Garden Worm", price: 0, size: "small", loves: ["emberperch", "mooncarp", "channelcat"],
    note: "Everyone's first love." },
  { id: "shrimp", name: "River Shrimp", price: 60, size: "small", loves: ["mangrovejack", "silverbarb", "mudskipper"],
    note: "Jack and barb cannot walk past it." },
  { id: "frog", name: "Rubber Frog", price: 140, size: "large", loves: ["reedpike", "stripedsnakehead"],
    note: "Skips over the reeds. Pike lose their minds." },
  { id: "glow", name: "Glow Minnow", price: 220, size: "small", loves: ["nightray", "channelcat", "dawnkoi"],
    note: "Shines in dark water like a small moon." },
  { id: "gold", name: "Golden Spoon", price: 480, size: "large", loves: ["goldenmahseer", "senjaleviathan", "deepgrouper"],
    note: "Flash enough to wake the deep." },
];

export const QUESTS = [
  { id: "q_perch", text: "Land 3 Ember Perch", species: "emberperch", need: 3, reward: 150 },
  { id: "q_heavy", text: "Land a fish over 5 kg", minKg: 5, need: 1, reward: 250 },
  { id: "q_variety", text: "Catch 5 different species", variety: 5, need: 5, reward: 300 },
  { id: "q_dusk", text: "Catch 2 fish at dusk", phase: "dusk", need: 2, reward: 200 },
  { id: "q_leviathan", text: "Face the Senja Leviathan", species: "senjaleviathan", need: 1, reward: 1500 },
];

export const rodById = (id) => RODS.find((r) => r.id === id);
export const lineById = (id) => LINES.find((l) => l.id === id);
export const baitById = (id) => BAITS.find((b) => b.id === id);
