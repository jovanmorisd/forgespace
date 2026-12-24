import {
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  type BufferGeometry,
  type ColorRepresentation,
  type Material,
  type WebGLRenderer,
} from "three";

// Small helpers for building 3D scenes.

// Numbers that look random but are the same on every visit, so the scene always looks the way it was designed.
export function createRandom(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// The amount of red, green and blue light. More than 1 means brighter than white paper.
export const light = (r: number, g: number, b: number) => new Color().setRGB(r, g, b, LinearSRGBColorSpace);

// A thing with a shape and a material that throws shadows and catches them.
export function thing(shape: BufferGeometry, material: Material | Material[], x = 0, y = 0, z = 0) {
  const mesh = new Mesh(shape, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// The room that shiny things reflect: a few glowing cards around the scene. Each card is
// [width, height, x, y, z, red, green, blue].
export function createRoom(renderer: WebGLRenderer, walls: [number, number, number], cards: number[][]) {
  const room = new Scene();
  room.background = light(...walls);
  for (const [width, height, x, y, z, r, g, b] of cards) {
    const card = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ color: light(r, g, b), side: DoubleSide, toneMapped: false }));
    card.position.set(x, y, z);
    card.lookAt(0, 0, 0);
    room.add(card);
  }
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.012);
  generator.dispose();
  return texture;
}

// The one lamp that throws shadows. `size` is how far around the middle its shadows reach.
export function createSun(scene: Scene, color: ColorRepresentation, position: [number, number, number], size: number) {
  const sun = new DirectionalLight(color);
  sun.position.set(...position);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 40 });
  scene.add(sun, sun.target);
  return sun;
}

// A picture for a surface, drawn with the browser's normal 2D pen.
export function draw(width: number, height: number, paint: (pen: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 8; // stays sharp when you look at it from the side
  return texture;
}
