// The koi in the pond: one for each project. They're drawn on a flat picture, and pond.ts puts that picture in the water.

type Point = { x: number; y: number };
type Mark = { at: number; side: number; size: number; color: string; shape: number[] };
type Fish = { spine: Point[]; angle: number; speed: number; swim: number; length: number; goal: Point; fin: string; body: string; marks: Mark[] };

const coats = [
  { body: "#fbf7f0", fin: "#fffaf2", marks: ["#e5471f", "#e5471f", "#d93a18"] }, // white with red
  { body: "#f5a81c", fin: "#ffd47a", marks: ["#f8bc45", "#ee9410"] }, // gold
  { body: "#20242e", fin: "#59606f", marks: ["#e2512a", "#f7f3ec", "#e2512a", "#f7f3ec"] }, // black, red and white
  { body: "#fbf7f0", fin: "#fffaf2", marks: ["#262a33", "#ec6a2c", "#262a33"] }, // white, orange and black
  { body: "#ef6a24", fin: "#ffb283", marks: ["#f58446", "#e35512"] }, // orange
  { body: "#8fa6bd", fin: "#c6d3df", marks: ["#dd5c33", "#a9bccf"] }, // blue-grey
];

// How wide a fish is, from its nose to its tail. The spine has a joint for each number.
const widths = [0.038, 0.072, 0.094, 0.106, 0.11, 0.108, 0.101, 0.091, 0.078, 0.064, 0.05, 0.038, 0.028, 0.021];
const last = widths.length - 1;
const MOST = 12; // more would be a crowd

export function createSchool() {
  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const school: Fish[] = [];
  let width = 0;
  let height = 0;
  let count = 0;
  let food: (Point & { left: number }) | null = null;

  // Mostly the open water next to the welcome, sometimes anywhere: under the cards too.
  function pickGoal(): Point {
    if (random() > 0.72) return { x: width * random(), y: height * (0.15 + random() * 0.8) };
    if (width < 768) return { x: width * (0.1 + random() * 0.8), y: height * (0.4 + random() * 0.2) };
    return { x: width * (0.52 + random() * 0.44), y: height * (0.13 + random() * 0.42) };
  }

  function addFish() {
    const i = school.length;
    const coat = coats[i % coats.length];
    const angle = random() * 6.28;
    const length = (width < 768 ? 92 : 148) + random() * 40;
    const start =
      width < 768
        ? { x: width * (0.2 + 0.2 * (i % 4)), y: height * (0.42 + 0.06 * (i % 3)) }
        : { x: width * (0.55 + 0.12 * (i % 4)), y: height * (0.22 + 0.13 * (i % 3)) };
    school.push({
      spine: widths.map((_, k) => ({ x: start.x - Math.cos(angle) * k * (length / 17), y: start.y - Math.sin(angle) * k * (length / 17) })),
      angle,
      speed: 30,
      swim: random() * 6,
      length,
      goal: pickGoal(),
      body: coat.body,
      fin: coat.fin,
      marks: coat.marks.map((color, k) => ({
        at: 1 + ((k + 0.25 + random() * 0.5) / coat.marks.length) * 10.5,
        side: (random() - 0.5) * 0.9,
        size: 0.075 + random() * 0.05,
        color,
        shape: Array.from({ length: 9 }, () => 0.72 + random() * 0.6),
      })),
    });
  }

  function fill() {
    if (!width) return;
    school.length = Math.min(school.length, count);
    while (school.length < Math.min(count, MOST)) addFish();
  }

  function swim(fish: Fish, passed: number) {
    const head = fish.spine[0];
    const goal = food ?? fish.goal;
    const far = Math.hypot(goal.x - head.x, goal.y - head.y);
    if (!food && far < 90) fish.goal = pickGoal();

    // Towards the goal, but away from the others.
    let toX = (goal.x - head.x) / (far + 1);
    let toY = (goal.y - head.y) / (far + 1);
    for (const other of school) {
      const x = head.x - other.spine[3].x;
      const y = head.y - other.spine[3].y;
      const gap = Math.hypot(x, y) + 1;
      if (other === fish || gap > fish.length * 1.5) continue;
      toX += (x / gap) * 1.5;
      toY += (y / gap) * 1.5;
    }
    const turn = Math.atan2(toY, toX) - fish.angle;
    const shortest = Math.atan2(Math.sin(turn), Math.cos(turn)) + Math.sin(fish.swim * 0.23) * 0.35;
    const most = (food ? 2.6 : 0.85) * passed;
    fish.angle += Math.max(-most, Math.min(most, shortest * passed * 2));

    const wanted = food ? (far < 60 ? 26 : 150) : 34 + 14 * Math.sin(fish.swim * 0.11);
    fish.speed += (wanted - fish.speed) * passed * 1.6;
    fish.swim += passed * (2.4 + fish.speed * 0.055);
    head.x += Math.cos(fish.angle) * fish.speed * passed;
    head.y += Math.sin(fish.angle) * fish.speed * passed;

    // Every joint follows the one in front of it, like the wagons of a train.
    for (let k = 1; k <= last; k++) {
      const front = fish.spine[k - 1];
      const joint = fish.spine[k];
      const distance = Math.hypot(joint.x - front.x, joint.y - front.y) || 1;
      joint.x = front.x + ((joint.x - front.x) / distance) * (fish.length / 17);
      joint.y = front.y + ((joint.y - front.y) / distance) * (fish.length / 17);
    }
  }

  return {
    fit(w: number, h: number) {
      [width, height] = [w, h];
      fill();
    },
    setCount(projects: number) {
      count = projects;
      fill();
    },
    move(passed: number) {
      if (food && (food.left -= passed) <= 0) food = null;
      for (const fish of school) swim(fish, passed);
    },
    draw(c: CanvasRenderingContext2D) {
      c.clearRect(0, 0, width, height);
      for (const fish of school) drawFish(c, fish);
    },
    feed(x: number, y: number) {
      food = { x, y, left: 5 };
    },
  };
}

function drawFish(c: CanvasRenderingContext2D, { spine, swim, length, body, fin, marks }: Fish) {
  // For each joint: where it is, which way is forward (fx, fy), which way is sideways (nx, ny), and how wide the fish is there.
  // The body swings from side to side, more towards the tail.
  const joints = spine.map((point, k) => {
    const front = spine[Math.max(k - 1, 0)];
    const back = spine[Math.min(k + 1, last)];
    const distance = Math.hypot(front.x - back.x, front.y - back.y) || 1;
    const fx = (front.x - back.x) / distance;
    const fy = (front.y - back.y) / distance;
    const swing = Math.sin(swim - k * 0.42) * (k / last) ** 1.7 * length * 0.062;
    return { x: point.x - fy * swing, y: point.y + fx * swing, fx, fy, nx: -fy, ny: fx, width: widths[k] * length };
  });
  // A place on the fish: at which joint, how far to the side, how far to the front. In fish lengths.
  const on = (k: number, side: number, front = 0): [number, number] => {
    const joint = joints[k];
    return [joint.x + (joint.nx * side + joint.fx * front) * length, joint.y + (joint.ny * side + joint.fy * front) * length];
  };
  c.lineJoin = c.lineCap = "round";

  // Fins are thin, so you can look through them.
  const drawFin = (alpha: number, ...points: [number, number][]) => {
    c.globalAlpha = alpha;
    c.fillStyle = fin;
    c.beginPath();
    c.moveTo(...points[0]);
    c.bezierCurveTo(...points[1], ...points[2], ...points[3]);
    c.bezierCurveTo(...points[4], ...points[5], ...points[0]);
    c.fill();
    c.globalAlpha = alpha * 0.5;
    c.strokeStyle = "#fff";
    c.lineWidth = 0.7;
    for (const t of [0.25, 0.5, 0.75]) {
      c.beginPath();
      c.moveTo(...points[0]);
      c.lineTo(points[2][0] + (points[4][0] - points[2][0]) * t, points[2][1] + (points[4][1] - points[2][1]) * t);
      c.stroke();
    }
    c.globalAlpha = 1;
  };
  const flap = Math.sin(swim * 0.8) * 0.025;
  const sway = Math.sin(swim - last * 0.42 - 0.9) * 0.08;
  for (const s of [-1, 1]) {
    drawFin(0.72, on(3, s * 0.08), on(3, s * 0.17, 0.05), on(4, s * (0.27 + flap)), on(5, s * (0.25 + flap), -0.06), on(6, s * 0.2, -0.05), on(5, s * 0.1));
    drawFin(0.6, on(8, s * 0.06), on(8, s * 0.12, 0.01), on(9, s * (0.17 - flap), -0.01), on(10, s * 0.15, -0.03), on(10, s * 0.1), on(9, s * 0.05));
    drawFin(0.78, on(last, 0, 0.03), on(last, s * 0.05 + sway * 0.3, -0.08), on(last, s * 0.13 + sway, -0.2), on(last, s * 0.12 + sway * 1.5, -0.31), on(last, s * 0.04 + sway * 1.2, -0.2), on(last, s * 0.01 + sway * 0.4, -0.12));
  }

  // The outline: down one side, and back up the other.
  const outline = new Path2D();
  outline.moveTo(...on(0, 0, 0.035));
  for (const side of [1, -1]) {
    const row = side === 1 ? joints : [...joints].reverse();
    row.forEach((joint, i) => {
      const after = row[Math.min(i + 1, last)];
      const x = joint.x + joint.nx * joint.width * side;
      const y = joint.y + joint.ny * joint.width * side;
      outline.quadraticCurveTo(x, y, (x + after.x + after.nx * after.width * side) / 2, (y + after.y + after.ny * after.width * side) / 2);
    });
  }
  outline.quadraticCurveTo(...on(0, -0.03, 0.03), ...on(0, 0, 0.035));

  c.save();
  c.fillStyle = body;
  c.fill(outline);
  c.clip(outline); // from here on nothing can be drawn outside the fish
  for (const mark of marks) drawMark(c, mark, joints[Math.min(Math.round(mark.at), last)], length);

  // Dark along the sides and light along the back: that makes it look round.
  c.strokeStyle = "#1a2436";
  c.globalAlpha = 0.07;
  for (const wide of [0.12, 0.08, 0.045, 0.02]) {
    c.lineWidth = wide * length;
    c.stroke(outline);
  }
  c.strokeStyle = "#fff";
  c.globalAlpha = 0.09;
  for (const wide of [0.1, 0.065, 0.03]) {
    c.lineWidth = wide * length;
    c.beginPath();
    for (const joint of joints.slice(1, last - 1)) c.lineTo(joint.x, joint.y);
    c.stroke();
  }
  c.strokeStyle = "#1a2436"; // scales
  c.globalAlpha = 0.16;
  c.lineWidth = 0.6;
  for (const { x, y, fx, fy, nx, ny, width } of joints.slice(3, last)) {
    const back = Math.atan2(-fy, -fx);
    for (const side of [-0.66, -0.33, 0, 0.33, 0.66]) {
      c.beginPath();
      c.arc(x + nx * width * side, y + ny * width * side, width * 0.24, back - 1.1, back + 1.1);
      c.stroke();
    }
  }
  c.restore();

  drawFin(0.75, on(4, 0), on(5, 0.012 + flap * 0.4), on(7, 0.028 + flap), on(9, 0.012), on(8, -0.008), on(6, -0.008)); // on its back
  for (const s of [-1, 1]) {
    c.fillStyle = "#10131a"; // eyes
    c.beginPath();
    c.arc(...on(1, s * 0.062, 0.01), length * 0.0115, 0, 6.3);
    c.fill();
    c.strokeStyle = fin; // whiskers
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(...on(0, s * 0.022, 0.02));
    c.quadraticCurveTo(...on(0, s * 0.06, 0.05), ...on(0, s * 0.065, 0.02 + flap));
    c.stroke();
  }
}

// A patch of colour: a circle whose edge goes in and out.
function drawMark(c: CanvasRenderingContext2D, { size, side, shape, color }: Mark, joint: Point & { fx: number; fy: number; width: number }, length: number) {
  const points = shape.map((r, i) => {
    const turn = (i / shape.length) * 6.283;
    const along = Math.cos(turn) * r * size * 1.35 * length;
    const across = Math.sin(turn) * r * size * length + side * joint.width;
    return { x: joint.x + joint.fx * along - joint.fy * across, y: joint.y + joint.fy * along + joint.fx * across };
  });
  c.fillStyle = color;
  c.beginPath();
  points.forEach((point, i) => {
    const after = points[(i + 1) % points.length];
    const before = points.at(i - 1)!;
    if (!i) c.moveTo((point.x + before.x) / 2, (point.y + before.y) / 2);
    c.quadraticCurveTo(point.x, point.y, (point.x + after.x) / 2, (point.y + after.y) / 2);
  });
  c.fill();
}
