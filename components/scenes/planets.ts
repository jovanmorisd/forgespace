import {
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Path,
  PerspectiveCamera,
  PointLight,
  RepeatWrapping,
  Scene,
  Shape,
  SphereGeometry,
  SplineCurve,
  SpotLight,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
  type WebGLRenderer,
} from "three";
import { createRandom, createRoom, createSun, draw, light, thing } from "./parts";
import type { Show } from "./stage";

// The planet machine: a brass model in which four planets turn around a golden sun, all driven by one axis.

// Distance from the sun, size, colour, speed and where it starts. The colours match the list on the home page.
const planets = [
  { distance: 0.78, size: 0.115, color: "#e8ecee", speed: 0.62, start: 3.6 }, // plan
  { distance: 1.04, size: 0.17, color: "#1f4fc4", speed: 0.4, start: 5.2 }, // board
  { distance: 1.32, size: 0.13, color: "#0e7a55", speed: 0.27, start: 2.0 }, // documents
  { distance: 1.5, size: 0.21, color: "#b23221", speed: 0.18, start: 5.7 }, // questions
];

const windowsOf = (r: number, g: number, b: number) =>
  [[-5, 4.6, 4.8], [-3.4, 4.6, 5.8], [-5, 2.8, 4.8], [-3.4, 2.8, 5.8]].map(([x, y, z]) => [1.2, 1.5, x, y, z, r, g, b]);

export function createShow(renderer: WebGLRenderer): Show {
  const scene = new Scene();
  const camera = new PerspectiveCamera(29, 1, 0.1, 60);

  // Metal has no colour of its own: it shows the room around it. So there's a bright room and a dark one.
  const dayRoom = createRoom(renderer, [0.34, 0.35, 0.36], [
    ...windowsOf(4.6, 4.4, 4.0),
    [2.2, 6, 6, 1.6, 2, 0.02, 0.02, 0.03],
    [2, 6, 1.5, 1, -6, 0.03, 0.03, 0.04],
    [7.5, 2.2, 0, 6, 0, 1.6, 1.6, 1.6],
    [9, 9, 0, -4, 0, 0.42, 0.43, 0.45],
  ]);
  const nightRoom = createRoom(renderer, [0.3, 0.27, 0.24], [
    ...windowsOf(5, 4.7, 4.1),
    [3, 5.4, 6, 1.6, 2, 1.5, 1.45, 1.4],
    [2, 4.6, 2.5, 2.2, -5.5, 2.2, 1.8, 1.3],
    [7.5, 2.2, 0, 6, 0, 1.5, 1.45, 1.35],
    [9, 9, 0, -4, 0, 0.3, 0.32, 0.42],
  ]);

  const smudges = createSmudges();
  const metal = (r: number, g: number, b: number, roughness: number) =>
    new MeshStandardMaterial({ color: light(r, g, b), metalness: 1, roughness, roughnessMap: smudges });
  const brass = metal(0.95, 0.6, 0.24, 0.5);
  const oldBrass = metal(0.62, 0.34, 0.14, 0.8);
  const steel = metal(0.6, 0.61, 0.62, 0.4);

  // ─── The frame: a foot, two arms, and two big rings with marks on them ──
  const foot = [
    [0, 0], [1.15, 0], [1.18, 0.05], [1.12, 0.11], [0.98, 0.13], [0.92, 0.2], [0.62, 0.24], [0.4, 0.33],
    [0.2, 0.42], [0.15, 0.55], [0.2, 0.62], [0.13, 0.7], [0.1, 0.85], [0.17, 0.93], [0.1, 1], [0, 1],
  ].map(([x, y]) => new Vector2(x, y));
  scene.add(thing(new LatheGeometry(new SplineCurve(foot).getPoints(150), 96), brass, 0, -0.92, 0));
  for (const side of [-1, 1]) {
    const arm = new CatmullRomCurve3([[0, 0.02], [1, 0.12], [1.95, 0.85], [2.13, 2.02]].map(([x, y]) => new Vector3(side * x, y, 0)));
    scene.add(thing(new TubeGeometry(arm, 90, 0.05, 20), brass));
  }
  const frame = new Group();
  frame.position.y = 2.05;
  scene.add(frame);
  const upright = thing(createRing(1.86, 2, 0.07), brass);
  upright.add(createMarks(1.99, 180, 0.05));
  const flat = thing(createRing(2.02, 2.24, 0.05), brass);
  flat.add(createMarks(2.23, 240, 0.04), createMarks(2.23, 240, -0.04));
  flat.rotation.x = Math.PI / 2;
  frame.add(upright, flat);

  // ─── The part that turns ────────────────────────────────────────────────
  const inside = new Group();
  inside.rotation.z = 0.41; // tilted like the Earth
  frame.add(inside);
  // In dark mode the golden sun is a lamp that lights the rings from inside.
  const gold = metal(0.95, 0.68, 0.3, 0.22);
  gold.emissive.set("#ff8a1c");
  const lamp = new PointLight("#ffc57a", 0, 6, 1.6);
  const glow = new Sprite(new SpriteMaterial({ color: "#ffa640", alphaMap: createFade(), opacity: 0.45, depthWrite: false }));
  glow.scale.setScalar(2.3);
  const outerRing = thing(createRing(1.66, 1.79, 0.035), oldBrass);
  outerRing.rotation.x = Math.PI / 2 - 0.41;
  inside.add(
    thing(new CylinderGeometry(0.018, 0.018, 3.75, 24), steel),
    thing(new IcosahedronGeometry(0.44, 24), gold),
    outerRing,
    lamp,
    glow,
  );
  const arms = planets.map(({ distance, size, color }, i) => {
    const orbit = thing(createRing(distance - 0.011, distance + 0.011, 0.012), i % 2 ? steel : brass);
    orbit.rotation.x = Math.PI / 2;
    const rod = thing(new CylinderGeometry(0.011, 0.011, distance, 12), brass, distance / 2, 0, 0);
    rod.rotation.z = Math.PI / 2;
    const stone = new MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 });
    const belt = thing(new TorusGeometry(size * 1.02, 0.012, 12, 64), brass, distance, 0, 0);
    belt.rotation.x = Math.PI / 2;
    const arm = new Group();
    arm.add(rod, thing(new SphereGeometry(size, 48, 32), stone, distance, 0, 0), belt);
    const level = new Group();
    level.rotation.x = 0.16 * (i - 1.5); // each planet on its own slope
    level.add(orbit, arm);
    inside.add(level);
    return arm;
  });

  // ─── The table, which fades out at its edge, and the light ──────────────
  const tableMaterial = new MeshStandardMaterial({ roughness: 0.6, transparent: true, alphaMap: createFade() });
  const table = thing(new CircleGeometry(3.3, 96), tableMaterial, 0, -0.93, 0);
  table.castShadow = false;
  table.rotation.x = -Math.PI / 2;
  scene.add(table);
  const sun = createSun(scene, "#fff0d6", [-4.5, 7, 5], 4.2);
  const sky = new HemisphereLight("#ffffff", "#b9c4d4");
  const back = new SpotLight("#a9c4ff", 90, 20, 0.7, 0.9);
  back.position.set(4, 5, -6);
  scene.add(sky, back, back.target);

  let distance = 1;
  return {
    scene,
    camera,

    fit(width, height) {
      camera.aspect = width / height;
      distance = Math.max(1.12, 1.12 / camera.aspect); // the whole machine always fits
      camera.updateProjectionMatrix();
    },

    setTheme(theme) {
      const isDay = theme === "light";
      scene.environment = isDay ? dayRoom : nightRoom;
      scene.environmentIntensity = isDay ? 1 : 1.25;
      tableMaterial.color.set(isDay ? "#e6ecf5" : "#16244a");
      tableMaterial.envMapIntensity = 0.3;
      sun.intensity = isDay ? 2.6 : 3.2;
      sky.intensity = isDay ? 1.3 : 0;
      back.intensity = isDay ? 0 : 90;
      lamp.intensity = isDay ? 0 : 14;
      glow.visible = !isDay;
      gold.emissiveIntensity = isDay ? 0 : 0.4;
      renderer.toneMappingExposure = isDay ? 0.95 : 1.05;
    },

    move(seconds, { x, y }) {
      arms.forEach((arm, i) => (arm.rotation.y = planets[i].start + seconds * planets[i].speed));
      inside.rotation.y = seconds * 0.05;
      upright.rotation.y = 0.5 + seconds * 0.04;
      camera.position.set((1.6 + x * 1.6) * distance, (3.35 - y * 0.9) * distance, 10.6 * distance);
      camera.lookAt(0, 1.6, 0);
      return true;
    },
  };
}

// A flat ring with soft edges, like cut out of a brass plate.
function createRing(inner: number, outer: number, thickness: number) {
  const plate = new Shape();
  plate.absarc(0, 0, outer, 0, Math.PI * 2);
  const hole = new Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
  plate.holes.push(hole);
  const ring = new ExtrudeGeometry(plate, { depth: thickness, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 128 });
  ring.translate(0, 0, -thickness / 2);
  return ring;
}

// Little lines around a ring, like on a ruler: every 5th is longer and every 10th longer still.
function createMarks(radius: number, count: number, height: number) {
  const material: Material = new MeshStandardMaterial({ color: "#1b1208", roughness: 0.8 });
  const marks = new InstancedMesh(new BoxGeometry(0.006, 1, 0.006), material, count);
  const pen = new Object3D();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const length = i % 10 === 0 ? 0.085 : i % 5 === 0 ? 0.06 : 0.035;
    pen.position.set(Math.cos(angle) * (radius - length / 2), Math.sin(angle) * (radius - length / 2), height);
    pen.rotation.z = angle - Math.PI / 2;
    pen.scale.set(1, length, 1);
    pen.updateMatrix();
    marks.setMatrixAt(i, pen.matrix);
  }
  return marks;
}

// Fingerprints and scratches. Perfectly clean metal looks fake. White means rough, black means polished.
function createSmudges() {
  const random = createRandom(11);
  const size = 512;
  const texture = draw(size, size, (pen) => {
    // Everything is drawn nine times, so what leaves on one side comes back in on the other and no seam shows.
    const everywhere = (paint: () => void) => {
      for (const x of [-size, 0, size]) {
        for (const y of [-size, 0, size]) {
          pen.setTransform(1, 0, 0, 1, x, y);
          paint();
        }
      }
    };
    pen.fillStyle = "rgb(60,60,60)";
    pen.fillRect(0, 0, size, size);
    for (let i = 0; i < 140; i++) {
      const radius = 5 + random() * size * 0.16;
      const [x, y, grey] = [random() * size, random() * size, 60 + random() * 110];
      const spot = pen.createRadialGradient(x, y, 0, x, y, radius);
      spot.addColorStop(0, `rgba(${grey},${grey},${grey},.35)`);
      spot.addColorStop(1, `rgba(${grey},${grey},${grey},0)`);
      pen.fillStyle = spot;
      everywhere(() => pen.fillRect(x - radius, y - radius, 2 * radius, 2 * radius));
    }
    for (let i = 0; i < 400; i++) {
      const [x, y, length] = [random() * size, random() * size, 3 + random() * 45];
      const angle = (random() < 0.7 ? 0.15 : 1.9) + random() * 0.5;
      pen.strokeStyle = `rgba(170,170,170,${0.08 + random() * 0.25})`;
      pen.lineWidth = 0.3 + random() * 0.5;
      everywhere(() => {
        pen.beginPath();
        pen.moveTo(x, y);
        pen.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
        pen.stroke();
      });
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

// White in the middle, black at the edge: where it's black, the table is see-through.
function createFade() {
  return draw(256, 256, (pen) => {
    const fade = pen.createRadialGradient(128, 128, 30, 128, 128, 128);
    fade.addColorStop(0, "#ffffff");
    fade.addColorStop(1, "#000000");
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 256, 256);
  });
}
