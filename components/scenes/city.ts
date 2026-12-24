import {
  BoxGeometry,
  ConeGeometry,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NearestFilter,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  type Material,
  type WebGLRenderer,
} from "three";
import { createRandom, createRoom, createSun, draw, light, thing } from "./parts";
import type { Show } from "./stage";

// The paper city: buildings grow out of a drawing. White paper by day, a blueprint with lit windows at night.

// Each building: where it stands (x, z), its width and depth, and its number of floors. They start to grow in this order.
const buildings = [
  [-0.55, -0.35, 1.3, 1.1, 13],
  [1.0, -0.75, 1.0, 1.4, 8],
  [0.75, 0.85, 1.4, 0.9, 5],
  [-0.9, 1.15, 1.0, 1.0, 3],
  [-2.1, -0.4, 0.9, 1.5, 6],
  [-2.2, 1.35, 1.1, 0.8, 2],
  [2.35, 0.1, 0.9, 1.0, 4],
  [0.35, -2.3, 1.6, 0.9, 7],
  [2.3, -1.9, 1.1, 1.1, 10],
  [-1.7, -2.2, 1.2, 1.0, 9],
  [2.4, 1.7, 1.1, 0.9, 2],
  [0.6, 2.35, 1.2, 0.8, 1],
].map(([x, z, width, depth, floors], order) => ({ x, z, width, depth, floors, order }));
const blueRoofs = [0, 2, 8]; // which buildings get one
const roads = [-1.45, 0.25, 1.75];

const SHEET = 9; // the size of the drawing
const FLOOR = 0.2; // the height of one floor
const COLUMNS = 14; // per floor
const GROWN = 4.6; // seconds until the last building is finished

const allFloors = buildings.reduce((sum, building) => sum + building.floors, 0);
const daySky = "#ffffff";
const nightSky = "#0a1122"; // both are the page's own background, so the scene has no visible border

export function createShow(renderer: WebGLRenderer): Show {
  const random = createRandom(7);
  const scene = new Scene();
  scene.environment = createRoom(renderer, [0.75, 0.8, 0.86], [
    [6, 6, -6, 5, 3, 1.6, 1.55, 1.45],
    [8, 8, 0, -5, 0, 0.6, 0.62, 0.65],
  ]);
  const fog = (scene.fog = new Fog(daySky));
  const camera = new PerspectiveCamera(27, 1, 0.1, 80);
  const city = new Group();
  scene.add(city);

  // ─── The desk and the drawing ───────────────────────────────────────────
  const deskShadows = new ShadowMaterial(); // you see only the shadows on the desk
  const desk = thing(new PlaneGeometry(60, 60), deskShadows, 0, -0.03, 0);
  desk.castShadow = false;
  desk.rotation.x = -Math.PI / 2;
  scene.add(desk);

  const dayDrawing = drawPlan("#f6f7f5", "rgba(24,72,190,.13)", "#1848be");
  const nightDrawing = drawPlan("#12378c", "rgba(205,222,255,.2)", "#dbe7ff");
  const paper = new PlaneGeometry(SHEET, SHEET, 60, 60);
  const corners = paper.attributes.position;
  for (let i = 0; i < corners.count; i++) {
    const curl = Math.max(0, (corners.getX(i) - corners.getY(i)) / SHEET - 0.62); // one corner curls up
    corners.setZ(i, curl * curl * 9);
  }
  paper.computeVertexNormals();
  const paperMaterial = new MeshStandardMaterial({ map: dayDrawing, roughness: 0.92 });
  const sheet = thing(paper, paperMaterial);
  sheet.rotation.x = -Math.PI / 2;
  city.add(sheet);

  // ─── The buildings ──────────────────────────────────────────────────────
  const white = new MeshStandardMaterial({ color: "#fbfbf9", roughness: 0.88 });
  const blue = new MeshStandardMaterial({ color: "#1b4fd0", roughness: 0.62 });
  const dayWalls = new MeshStandardMaterial({ color: "#b4c3d8", roughness: 0.7 });
  const nightWalls = createLitWalls(random);

  // An InstancedMesh draws one box hundreds of times in one go. That's what keeps this fast.
  const box = new BoxGeometry(1, 1, 1);
  const boxes = (material: Material, count: number) => {
    const mesh = new InstancedMesh(box, material, count);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    city.add(mesh);
    return mesh;
  };
  const slabs = boxes(white, allFloors);
  const walls = boxes(dayWalls, allFloors);
  const columns = boxes(white, allFloors * COLUMNS);
  const roofs = boxes(blue, blueRoofs.length);

  const pen = new Object3D(); // moves to where the next box has to be, and we copy its place
  function place(mesh: InstancedMesh, index: number, x: number, y: number, z: number, width: number, height: number, depth: number) {
    pen.position.set(x, y, z);
    pen.scale.set(width, height, depth);
    pen.updateMatrix();
    mesh.setMatrixAt(index, pen.matrix);
  }

  function build(seconds: number) {
    let floor = 0;
    let column = 0;
    for (const { x, z, width, depth, floors, order } of buildings) {
      for (let level = 0; level < floors; level++, floor++) {
        const grown = easeOut((seconds - 0.25 - order * 0.16 - level * 0.11) / 0.6);
        const top = level > floors * 0.65 && floors > 5 ? 0.78 : 1; // tall buildings are slimmer at the top
        const w = width * top * grown;
        const d = depth * top * grown;
        const y = level * FLOOR + (1 - grown) * 0.9; // floors drop into place from above
        place(slabs, floor, x, y + FLOOR - 0.015, z, w, 0.03 * grown, d);
        place(walls, floor, x, y + FLOOR / 2 - 0.02, z, w * 0.8, (FLOOR - 0.02) * grown, d * 0.8);
        for (let i = 0; i < COLUMNS; i++, column++) {
          const along = (((i % 7) / 6 - 0.5) * 0.94) * width * top;
          const side = (i < 7 ? 0.47 : -0.47) * d;
          place(columns, column, x + along, y + FLOOR / 2 - 0.015, z + side, 0.018 * grown, (FLOOR - 0.03) * grown, 0.018 * grown);
        }
      }
    }
    blueRoofs.forEach((which, i) => {
      const { x, z, width, depth, floors, order } = buildings[which];
      const grown = easeOut((seconds - 0.5 - order * 0.16 - floors * 0.11) / 0.6);
      const top = (floors > 5 ? 0.78 : 1) * 0.62 * grown;
      place(roofs, i, x, floors * FLOOR + 0.03 + (1 - grown) * 1.2, z, width * top, 0.05 * grown, depth * top);
    });
    for (const mesh of [slabs, walls, columns, roofs]) mesh.instanceMatrix.needsUpdate = true;
  }

  const trees = new InstancedMesh(new ConeGeometry(0.09, 0.3, 7), white, 46);
  trees.castShadow = trees.receiveShadow = true;
  for (let i = 0; i < trees.count; i++) {
    const size = 0.7 + random() * 0.7;
    const besideRoad = random() < 0.5 ? -0.09 : 0.09;
    place(trees, i, roads[i % 3] + besideRoad, 0.15 * size, -3.9 + random() * 7.8, size, size, size);
  }
  city.add(trees);

  // ─── The light ──────────────────────────────────────────────────────────
  const sun = createSun(scene, "#fff3df", [-5.5, 6.2, 3.2], 6.5);
  const sky = new HemisphereLight("#cfe0f5", "#aeb7bf");
  scene.add(sky);
  const lamps = [[-0.2, 0.3], [1.6, 0.1], [-1.5, 0.6], [1.6, 1.3], [-0.3, 1.9]].map(([x, z]) => {
    const lamp = new PointLight("#ffb765", 0, 3.4, 1.5); // street light, only at night
    lamp.position.set(x, 0.35, z);
    city.add(lamp);
    return lamp;
  });

  let distance = 1;
  let isBuilt = false;
  return {
    scene,
    camera,

    fit(width, height) {
      // Beside the words on a wide screen, above them on a phone.
      const isPhone = width / height < 0.9;
      distance = isPhone ? 1.95 : Math.max(1, 1.5 / (width / height));
      fog.near = 14 * distance;
      fog.far = 34 * distance;
      camera.aspect = width / height;
      camera.setViewOffset(width, height, isPhone ? 0 : -width * 0.21, isPhone ? height * 0.2 : 0, width, height);
      camera.updateProjectionMatrix();
    },

    setTheme(theme) {
      const isDay = theme === "light";
      fog.color.set(isDay ? daySky : nightSky);
      paperMaterial.map = isDay ? dayDrawing : nightDrawing;
      walls.material = isDay ? dayWalls : nightWalls;
      deskShadows.opacity = isDay ? 0.16 : 0.45;
      sun.color.set(isDay ? "#fff3df" : "#a9c0ff");
      sun.intensity = isDay ? 3.3 : 1.15;
      sky.intensity = isDay ? 1.1 : 0.32;
      scene.environmentIntensity = isDay ? 0.42 : 0.1;
      for (const lamp of lamps) lamp.intensity = isDay ? 0 : 2;
      renderer.toneMappingExposure = isDay ? 0.92 : 1.1;
    },

    move(seconds, { x, y, scrolled }) {
      if (!isBuilt) build(seconds);
      isBuilt = seconds > GROWN;
      city.rotation.y = -0.62 - scrolled * 0.55; // the city turns while you scroll
      camera.position.set((0.6 + x * 1.6) * distance, (6.1 - y * 0.9 + scrolled * 2) * distance, 11.4 * distance);
      camera.lookAt(0, 0.75, 0);
      return !isBuilt;
    },
  };
}

// From 0 to 1, a little too far, and back to 1.
function easeOut(progress: number) {
  const t = MathUtils.clamp(progress, 0, 1) - 1;
  return progress <= 0 ? 0 : 1 + 2.1 * t ** 3 + 1.1 * t ** 2;
}

// The architect's drawing the city stands on.
function drawPlan(paper: string, grid: string, ink: string) {
  const size = 2048;
  const at = (place: number) => (place / SHEET + 0.5) * size;
  const texture = draw(size, size, (pen) => {
    pen.fillStyle = paper;
    pen.fillRect(0, 0, size, size);

    pen.strokeStyle = grid;
    pen.lineWidth = 1.5;
    pen.beginPath();
    for (let i = 0; i <= 72; i++) {
      const line = (i / 72) * size;
      pen.moveTo(line, 0);
      pen.lineTo(line, size);
      pen.moveTo(0, line);
      pen.lineTo(size, line);
    }
    pen.stroke();

    pen.strokeStyle = ink;
    for (const building of buildings) {
      const x = at(building.x - building.width / 2);
      const y = at(building.z - building.depth / 2);
      const width = (building.width / SHEET) * size;
      const depth = (building.depth / SHEET) * size;
      pen.lineWidth = 7;
      pen.strokeRect(x, y, width, depth);
      pen.lineWidth = 2;
      pen.strokeRect(x - 14, y - 14, width + 28, depth + 28);
      pen.beginPath(); // the line that says how wide it is
      pen.moveTo(x, y + depth + 40);
      pen.lineTo(x + width, y + depth + 40);
      for (const end of [x, x + width]) {
        pen.moveTo(end, y + depth + 30);
        pen.lineTo(end, y + depth + 50);
      }
      pen.stroke();
    }

    pen.lineWidth = 3;
    pen.setLineDash([26, 14]);
    pen.beginPath();
    for (const road of roads) {
      pen.moveTo(at(road), 0);
      pen.lineTo(at(road), size);
    }
    pen.stroke();
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// Walls with windows. Some are lit, some are dark, and every floor starts somewhere else in the row.
function createLitWalls(random: () => number) {
  const windows = draw(1024, 32, (pen) => {
    for (let i = 0; i < 64; i++) {
      const isOn = random() < 0.62;
      const bright = 0.55 + random() * 0.45;
      pen.fillStyle = isOn ? `rgb(${255 * bright},${188 * bright},${104 * bright})` : "#0d1424";
      pen.fillRect(i * 16, 0, 16, 32);
    }
  });
  windows.wrapS = RepeatWrapping;
  windows.repeat.x = 0.14;
  windows.colorSpace = SRGBColorSpace;
  windows.magFilter = NearestFilter;
  const material = new MeshBasicMaterial({ map: windows, color: light(1.7, 1.55, 1.35) });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv.x += float(gl_InstanceID) * 0.3719;");
  };
  return material;
}
