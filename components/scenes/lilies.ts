// Water lilies for the pond. Drawn once for every size of the window.

type Leaf = [x: number, y: number, radius: number, turn: number]; // x and y from 0 to 1, the radius in pixels

const wideLeaves: Leaf[] = [
  [0.945, 0.2, 92, 2.5], [0.857, 0.135, 46, 0.6], [1.01, 0.39, 74, 3.6], [0.872, 0.285, 34, 4.4], [0.02, 0.62, 86, 0.2],
  [0.085, 0.745, 48, 5.2], [0.015, 0.9, 62, 1.2], [0.975, 0.83, 82, 3], [0.905, 0.94, 44, 1.6], [0.02, 0.2, 40, 0.9],
];
const phoneLeaves: Leaf[] = [[0.97, 0.205, 52, 2.2], [0.82, 0.175, 24, 0.4], [-0.02, 0.55, 44, 0.3], [1, 0.56, 36, 3.6], [0.05, 0.96, 50, 1]];

export function drawLilies(c: CanvasRenderingContext2D, width: number, height: number) {
  const isPhone = width < 768;
  c.clearRect(0, 0, width, height);
  for (const [x, y, radius, turn] of isPhone ? phoneLeaves : wideLeaves) {
    c.save();
    c.translate(x * width, y * height);
    c.rotate(turn);
    drawLeaf(c, radius, turn);
    c.restore();
  }
  for (const [x, y, radius] of isPhone ? [[0.93, 0.2, 21]] : [[0.932, 0.185, 38], [0.965, 0.815, 27]]) {
    c.save();
    c.translate(x * width, y * height);
    drawFlower(c, radius);
    c.restore();
  }
}

function drawLeaf(c: CanvasRenderingContext2D, r: number, turn: number) {
  // A circle with a cut, and an edge that isn't perfect.
  const leaf = new Path2D();
  leaf.moveTo(r * 0.06, 0);
  for (let t = 0.17; t <= 6.13; t += 0.08) {
    const edge = r * (1 + 0.022 * Math.sin(t * 5 + turn) + 0.014 * Math.sin(t * 11));
    leaf.lineTo(Math.cos(t) * edge, Math.sin(t) * edge);
  }
  leaf.closePath();
  const green = c.createRadialGradient(-r * 0.2, -r * 0.25, 0, 0, 0, r * 1.05);
  green.addColorStop(0, "#8cbf62");
  green.addColorStop(0.6, "#4e9150");
  green.addColorStop(1, "#2c6b45");
  c.fillStyle = green;
  c.fill(leaf);
  c.clip(leaf);

  // Veins: 17 lines from the middle, each with a fork at its end.
  c.strokeStyle = "#d8efb0";
  c.globalAlpha = 0.34;
  c.lineCap = "round";
  c.lineWidth = r * 0.013;
  for (let i = 0; i < 17; i++) {
    const t = 0.3 + (i / 16) * 5.68;
    const fork = [Math.cos(t) * r * 0.6, Math.sin(t) * r * 0.6] as const;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(...fork);
    c.lineTo(Math.cos(t + 0.09) * r, Math.sin(t + 0.09) * r);
    c.moveTo(...fork);
    c.lineTo(Math.cos(t - 0.09) * r, Math.sin(t - 0.09) * r);
    c.stroke();
  }
  c.globalAlpha = 0.5;
  c.strokeStyle = "#a8d67c";
  c.lineWidth = 2.4;
  c.stroke(leaf);
}

function drawFlower(c: CanvasRenderingContext2D, r: number) {
  c.shadowColor = "#0b2a2266";
  c.shadowBlur = 8;
  c.shadowOffsetY = 3;
  const rings = [
    { petals: 10, long: 1, wide: 0.24, tip: "#ef8fae" },
    { petals: 9, long: 0.78, wide: 0.22, tip: "#f4a5be" },
    { petals: 7, long: 0.54, wide: 0.18, tip: "#f9bccf" },
  ];
  rings.forEach(({ petals, long, wide, tip }, ring) => {
    const pink = c.createLinearGradient(0, 0, r * long, 0);
    pink.addColorStop(0, "#fffdf6");
    pink.addColorStop(0.55, "#ffe3ea");
    pink.addColorStop(1, tip);
    c.fillStyle = pink;
    for (let i = 0; i < petals; i++) {
      c.save();
      c.rotate((i / petals) * 6.283 + ring * 0.33);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(r * long * 0.5, -r * wide * 1.5, r * long, 0);
      c.quadraticCurveTo(r * long * 0.5, r * wide * 1.5, 0, 0);
      c.fill();
      c.restore();
    }
  });
  c.shadowColor = "transparent";
  c.fillStyle = "#f4b52a";
  for (let i = 0; i < 14; i++) {
    const out = r * 0.044 * Math.sqrt(i);
    c.beginPath();
    c.arc(Math.cos(i * 2.4) * out, Math.sin(i * 2.4) * out, r * 0.045, 0, 6.3);
    c.fill();
  }
}
