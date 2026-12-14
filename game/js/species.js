// species.js — the fourteen fish of the estuary: where they live, when they feed,
// how hard they fight, what the market pays, and how each one is drawn.

export const SPECIES = [
  { id: "mudskipper", name: "Mudskipper", latin: "Periophthalmus senja", spots: ["mangrove", "reeds"], phases: ["dawn", "noon"], depth: "shallow", kg: [0.08, 0.3], coinsPerKg: 14, fight: 0.25, shape: "goby", body: "#8a7a52", belly: "#d8c9a0", fin: "#5d5138", pattern: "spots", blurb: "Walks the mud on its fins and judges you." },
  { id: "glassminnow", name: "Glass Minnow", latin: "Spratelloides vitrum", spots: ["dock", "reeds", "channel", "mangrove"], phases: ["dawn", "noon", "dusk"], depth: "shallow", kg: [0.05, 0.22], coinsPerKg: 10, fight: 0.18, shape: "minnow", body: "#b9d6dd", belly: "#f2f7f4", fin: "#7fa8b3", pattern: "stripe", blurb: "A sliver of windowpane with ambitions." },
  { id: "emberperch", name: "Ember Perch", latin: "Perca favilla", spots: ["dock", "reeds"], phases: ["dawn", "dusk"], depth: "mid", kg: [0.3, 1.4], coinsPerKg: 26, fight: 0.45, shape: "perch", body: "#d97b3f", belly: "#f6d9a8", fin: "#a34d24", pattern: "bars", blurb: "Glows like a coal that learned to swim." },
  { id: "reedpike", name: "Reed Pike", latin: "Esox arundinis", spots: ["reeds", "mangrove"], phases: ["dawn", "noon"], depth: "mid", kg: [0.8, 3.6], coinsPerKg: 34, fight: 0.7, shape: "pike", body: "#5d7a45", belly: "#d9e2b8", fin: "#3c5229", pattern: "spots", blurb: "A green torpedo hiding in the grass." },
  { id: "channelcat", name: "Channel Catfish", latin: "Ictalurus canalis", spots: ["channel", "dock"], phases: ["dusk", "night"], depth: "deep", kg: [1.2, 6.5], coinsPerKg: 30, fight: 0.8, shape: "catfish", body: "#5a6b7a", belly: "#c3ccd2", fin: "#3d4a55", pattern: "plain", blurb: "Whiskers first, questions later." },
  { id: "mooncarp", name: "Moon Carp", latin: "Cyprinus lunae", spots: ["dock", "channel", "reeds"], phases: ["night", "dawn"], depth: "mid", kg: [1.0, 5.2], coinsPerKg: 42, fight: 0.75, shape: "carp", body: "#c9b458", belly: "#f3e5b8", fin: "#9a8434", pattern: "scales", blurb: "Said to surface only when the moon is watching." },
  { id: "silverbarb", name: "Silver Barb", latin: "Barbonymus argenteus", spots: ["channel", "dock"], phases: ["noon", "dusk"], depth: "mid", kg: [0.4, 1.8], coinsPerKg: 38, fight: 0.55, shape: "carp", body: "#c7d3d8", belly: "#f4f8f8", fin: "#8fa5ad", pattern: "scales", blurb: "Flashes like a coin tossed into the current." },
  { id: "mangrovejack", name: "Mangrove Jack", latin: "Lutjanus bakau", spots: ["mangrove"], phases: ["dusk", "night", "dawn"], depth: "mid", kg: [0.9, 4.4], coinsPerKg: 55, fight: 0.95, shape: "perch", body: "#9e4a3a", belly: "#e8b48f", fin: "#6e2f24", pattern: "bars", blurb: "Hits like a dropped anchor, runs for the roots." },
  { id: "stripedsnakehead", name: "Striped Snakehead", latin: "Channa striata", spots: ["reeds", "mangrove"], phases: ["noon", "dusk"], depth: "shallow", kg: [0.7, 3.2], coinsPerKg: 48, fight: 0.85, shape: "pike", body: "#4a4238", belly: "#b8ab90", fin: "#2e2820", pattern: "bars", blurb: "Breathes air, holds grudges." },
  { id: "deepgrouper", name: "Deep Channel Grouper", latin: "Epinephelus profundus", spots: ["channel"], phases: ["noon", "dusk", "night"], depth: "deep", kg: [2.5, 11], coinsPerKg: 66, fight: 1.15, shape: "grouper", body: "#7a5a48", belly: "#cbb49c", fin: "#54402f", pattern: "spots", blurb: "A boulder with a mouth. Bring a strong line." },
  { id: "dawnkoi", name: "Dawn Koi", latin: "Cyprinus aurorae", spots: ["dock", "reeds"], phases: ["dawn"], depth: "shallow", kg: [0.6, 2.8], coinsPerKg: 90, fight: 0.6, shape: "carp", body: "#e8e2d4", belly: "#fdfaf2", fin: "#d96a4a", pattern: "patches", blurb: "White, ember-patched, gone by breakfast." },
  { id: "nightray", name: "Night Ray", latin: "Dasyatis noctis", spots: ["channel", "mangrove"], phases: ["night"], depth: "deep", kg: [3, 14], coinsPerKg: 78, fight: 1.3, shape: "ray", body: "#3d4a63", belly: "#aebdd2", fin: "#28324a", pattern: "spots", blurb: "A piece of the night sky that fell in." },
  { id: "goldenmahseer", name: "Golden Mahseer", latin: "Tor aureus", spots: ["channel", "reeds"], phases: ["dawn", "dusk"], depth: "deep", kg: [1.5, 7.5], coinsPerKg: 110, fight: 1.2, shape: "carp", body: "#d9a83c", belly: "#f7e3a1", fin: "#a87820", pattern: "scales", blurb: "The river's own ingot. Handle with awe." },
  { id: "senjaleviathan", name: "Senja Leviathan", latin: "Leviathan crepusculi", spots: ["channel"], phases: ["dusk"], depth: "deep", kg: [9, 26], coinsPerKg: 160, fight: 1.7, shape: "grouper", body: "#2e5a6e", belly: "#9fc9c4", fin: "#1c3d4c", pattern: "patches", blurb: "Old fishers lower their voices at dusk. Now you know why." },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Roll one fish for a cast: spot, phase, depth zone and bait decide who shows up.
export function rollFish(rng, spotId, phase, depthZone, bait) {
  const pairs = [];
  for (const sp of SPECIES) {
    let w = 0;
    if (sp.spots.includes(spotId)) w += 10;
    if (sp.phases.includes(phase)) w += 8;
    if (sp.depth === depthZone) w += 9;
    else if (depthZone === "mid") w += 3;
    if (w === 0) continue;
    if (bait && bait.loves.includes(sp.id)) w *= 2.6;
    if (bait && bait.size === "large" && sp.kg[1] < 0.5) w *= 0.25;
    if (sp.coinsPerKg >= 90) w *= 0.32; // the famous ones stay famous by being rare
    pairs.push([sp, w]);
  }
  const species = rng.weighted(pairs);
  const t = Math.pow(rng.next(), 1.6); // most fish are modest, a few are stories
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const value = Math.max(1, Math.round(kg * species.coinsPerKg));
  return { species, kg, value, trophy: t > 0.86 };
}
