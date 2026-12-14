// fishart.js — draws each species so it reads as itself: pike long and low, grouper a
// boulder, ray a wing, catfish whiskered. One painter, parameterized by the species table.

const SHAPES = {
  minnow:  { len: 1.0, tall: 0.30, tail: 0.30, snout: 0.16 },
  goby:    { len: 0.9, tall: 0.36, tail: 0.34, snout: 0.20 },
  perch:   { len: 1.0, tall: 0.52, tail: 0.34, snout: 0.18 },
  pike:    { len: 1.55, tall: 0.30, tail: 0.30, snout: 0.34 },
  catfish: { len: 1.3, tall: 0.42, tail: 0.36, snout: 0.22 },
  carp:    { len: 1.15, tall: 0.50, tail: 0.38, snout: 0.18 },
  grouper: { len: 1.1, tall: 0.62, tail: 0.40, snout: 0.24 },
  ray:     { len: 1.25, tall: 0.20, tail: 0.85, snout: 0.30 },
};

// Draw a fish centered at (x, y), facing `dir` (+1 right, -1 left), `size` = body length px.
// `wiggle` bends the tail; `alpha` fades it into deep water.
export function drawFish(ctx, species, x, y, size, dir = 1, wiggle = 0, alpha = 1) {
  const shape = SHAPES[species.shape] || SHAPES.carp;
  const L = size * shape.len;
  const H = size * shape.tall;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;

  const tailSwing = Math.sin(wiggle) * H * 0.55;
  const bodyGrad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.62, species.body);
  bodyGrad.addColorStop(1, species.belly);

  // Tail fin (behind the body), swinging with the swim cycle.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * (0.42 + shape.tail * 0.6), -H * 0.62 + tailSwing, -L * (0.42 + shape.tail), -H * 0.78 + tailSwing);
  ctx.quadraticCurveTo(-L * (0.42 + shape.tail * 0.55), tailSwing * 0.6, -L * (0.42 + shape.tail), H * 0.78 + tailSwing);
  ctx.quadraticCurveTo(-L * (0.42 + shape.tail * 0.6), H * 0.62 + tailSwing, -L * 0.42, 0);
  ctx.fill();
  if (species.shape === "ray") { // the ray's whip tail
    ctx.strokeStyle = species.fin; ctx.lineWidth = Math.max(2, size * 0.03); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-L * 0.4, 0);
    ctx.quadraticCurveTo(-L * 0.85, tailSwing * 0.8, -L * 1.25, tailSwing * 1.5 + H * 0.3);
    ctx.stroke();
  }

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.95, L * 0.24, -H * 0.40);
  ctx.quadraticCurveTo(0, -H * 0.30, -L * 0.22, -H * 0.42);
  ctx.fill();

  // Body: a tapered ellipse, blunt at the head, narrow at the tail root.
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * 0.34, -H * 0.58, -L * 0.1, -H * 0.52, -L * 0.46, -H * 0.10);
  ctx.quadraticCurveTo(-L * 0.5, 0, -L * 0.46, H * 0.10);
  ctx.bezierCurveTo(-L * 0.1, H * 0.52, L * 0.34, H * 0.58, L * 0.5, 0);
  ctx.fill();

  drawPattern(ctx, species, L, H);

  // Pectoral fin, rowing.
  ctx.fillStyle = species.fin;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, H * 0.14);
  ctx.quadraticCurveTo(L * 0.02, H * (0.55 + 0.18 * Math.sin(wiggle * 1.4)), -L * 0.12, H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, H * 0.2, L * 0.16, H * 0.14);
  ctx.fill();
  ctx.globalAlpha = alpha;

  // Gill curve, eye, mouth.
  ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = Math.max(1.4, size * 0.018);
  ctx.beginPath(); ctx.arc(L * 0.2, 0, H * 0.42, -1.15, 1.15); ctx.stroke();
  const eyeX = L * 0.36, eyeY = -H * 0.14, eyeR = Math.max(2.2, size * 0.045);
  ctx.fillStyle = "#fdfdf8"; ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#14202a"; ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.3, eyeY, eyeR * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = Math.max(1.6, size * 0.02); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(L * 0.5, H * 0.05); ctx.quadraticCurveTo(L * 0.44, H * 0.16, L * 0.38, H * 0.14); ctx.stroke();

  if (species.shape === "catfish") { // whiskers
    ctx.strokeStyle = species.fin; ctx.lineWidth = Math.max(1.6, size * 0.02);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.47, H * 0.08 * s);
      ctx.quadraticCurveTo(L * 0.72, H * 0.3 * s, L * 0.62, H * 0.62 * s); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, species, L, H) {
  ctx.save();
  ctx.beginPath(); // clip to the body silhouette
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * 0.34, -H * 0.58, -L * 0.1, -H * 0.52, -L * 0.46, -H * 0.10);
  ctx.quadraticCurveTo(-L * 0.5, 0, -L * 0.46, H * 0.10);
  ctx.bezierCurveTo(-L * 0.1, H * 0.52, L * 0.34, H * 0.58, L * 0.5, 0);
  ctx.clip();
  if (species.pattern === "bars") {
    ctx.fillStyle = "rgba(20,26,20,0.30)";
    for (let i = 0; i < 5; i++) {
      const bx = L * (0.24 - i * 0.15);
      ctx.beginPath();
      ctx.moveTo(bx, -H * 0.6); ctx.lineTo(bx + L * 0.055, -H * 0.6);
      ctx.lineTo(bx - L * 0.02, H * 0.6); ctx.lineTo(bx - L * 0.075, H * 0.6);
      ctx.closePath(); ctx.fill();
    }
  } else if (species.pattern === "spots") {
    ctx.fillStyle = "rgba(255,246,220,0.4)";
    const spots = [[0.2, -0.2], [0.02, 0.12], [-0.16, -0.24], [-0.3, 0.05], [0.3, 0.18], [-0.05, -0.34], [-0.36, -0.18]];
    for (const [sx, sy] of spots) { ctx.beginPath(); ctx.arc(L * sx, H * sy, H * 0.09, 0, Math.PI * 2); ctx.fill(); }
  } else if (species.pattern === "stripe") {
    ctx.fillStyle = "rgba(70,130,150,0.55)";
    ctx.fillRect(-L * 0.5, -H * 0.1, L, H * 0.2);
  } else if (species.pattern === "scales") {
    ctx.strokeStyle = "rgba(90,70,20,0.30)"; ctx.lineWidth = Math.max(1, H * 0.03);
    for (let row = -2; row <= 2; row++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(L * (0.3 - i * 0.13) + (row % 2) * L * 0.06, H * row * 0.2, H * 0.16, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (species.pattern === "patches") {
    ctx.fillStyle = species.fin; ctx.globalAlpha *= 0.75;
    const patches = [[0.18, -0.22, 0.2], [-0.12, 0.1, 0.26], [-0.34, -0.14, 0.16]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath(); ctx.ellipse(L * px, H * py, L * pr * 0.5, H * pr, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// A small silhouette for the log and shop rows.
export function drawFishIcon(ctx, species, x, y, size) {
  drawFish(ctx, species, x, y, size, 1, 0.6, 1);
}
