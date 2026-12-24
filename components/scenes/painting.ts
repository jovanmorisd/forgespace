// The part that Forge, Valley and Pond share. They aren't built from 3D shapes like the city: each one is a small program
// (written in GLSL) that the graphics chip runs for every pixel, to find out its colour. No library needed.

export type Painting = {
  code: string;
  prepare?: (gl: WebGL2RenderingContext, place: (name: string) => WebGLUniformLocation | null) => Parts;
};

// What a painting can do besides its program.
export type Parts = {
  fit?: (width: number, height: number, sharpness: number) => void; // the canvas got another size
  draw?: (passed: number) => void; // before every drawing. passed: seconds since the last one, 0 while it stands still
  touch?: (x: number, y: number) => void; // somebody clicked the background
  setCount?: (count: number) => void; // how many projects you have
};

// Goes in front of every program: what we tell the chip, and "random" patterns that are always the same for the same place.
export const common = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 size, mouse;        // the size of the page, and the mouse from -0.5 to 0.5
uniform float time, dark, scale; // seconds, 1 in dark mode, and how many real pixels one pixel of the page has
uniform float count;             // your projects
uniform vec4 spots[16];          // where the mouse was: x, y, seconds ago, strength
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
// Soft hills: a random height for every whole number, and smooth slopes in between.
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Big hills with smaller hills on them, five times. Clouds, stone and water all look like this.
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.; a *= .5; }
  return v;
}
// This pixel, counted like on a web page: from the top left.
vec2 pixel() { return vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale; }
`;

// One big triangle that covers the whole canvas.
const triangle = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`;

const MOST_PIXELS = 2_600_000; // on a very big screen we draw a little less sharp

export function startPainting(
  box: HTMLElement,
  { code, prepare }: Painting,
  { isStill, onReady, onLost }: { isStill: boolean; onReady: () => void; onLost: () => void },
) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  // Without a real graphics chip this would be slow, so then the browser says no.
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, failIfMajorPerformanceCaveat: true });
  if (!gl) throw new Error("No WebGL here");

  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, triangle], [gl.FRAGMENT_SHADER, code]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);

  let parts: Parts = {};
  let places: Record<"size" | "mouse" | "time" | "dark" | "scale" | "count" | "spots", WebGLUniformLocation | null>;
  let isReady = false;
  let isPaused = isStill;
  let isTooSlow = false;
  let sharpness = Math.min(devicePixelRatio, 1.5);
  let width = 0;
  let height = 0;
  let count = 0;
  let time = 20; // by then every painting has something to show
  let before = 0;
  let slowFrames = 0;
  let frame = 0; // the number of the drawing the browser has planned. 0: none.
  const mouse = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  const spots = Array.from({ length: 16 }, () => ({ x: 0, y: 0, born: -99, power: 0 }));
  let last = { x: -999, y: -999 };

  // The chip needs a second to translate the program. We look again and again whether it's done, so the page doesn't freeze.
  const translation = gl.getExtension("KHR_parallel_shader_compile");
  let timer = setTimeout(function look() {
    if (translation && !gl.getProgramParameter(program, translation.COMPLETION_STATUS_KHR)) timer = setTimeout(look, 50);
    else begin();
  });

  function begin() {
    if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) return onLost();
    gl!.useProgram(program);
    const place = (name: string) => gl!.getUniformLocation(program, name);
    places = { size: place("size"), mouse: place("mouse"), time: place("time"), dark: place("dark"), scale: place("scale"), count: place("count"), spots: place("spots") };
    parts = prepare?.(gl!, place) ?? {};
    isReady = true;
    box.append(canvas);
    resize();
    onReady();
  }

  function wake() {
    if (!frame && isReady && width && height) frame = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    frame = 0;
    if (now - before < 15) return wake(); // 60 times a second is plenty, also on a faster screen
    const pause = now - before;
    before = now;
    const passed = isPaused || isTooSlow ? 0 : Math.min(pause / 1000, 1 / 20);
    time += passed;
    eased.x += (mouse.x - eased.x) * Math.min(1, passed * 3);
    eased.y += (mouse.y - eased.y) * Math.min(1, passed * 3);
    parts.draw?.(passed);

    gl!.uniform2f(places.size, width, height);
    gl!.uniform2f(places.mouse, eased.x, eased.y);
    gl!.uniform1f(places.time, time);
    gl!.uniform1f(places.scale, canvas.width / width);
    gl!.uniform1f(places.dark, document.documentElement.dataset.theme === "dark" ? 1 : 0);
    gl!.uniform1f(places.count, count);
    gl!.uniform4fv(places.spots, spots.flatMap(({ x, y, born, power }) => [x, y, time - born, time - born < 4 ? power : 0]));
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    if (!passed) return;

    // Too slow for this computer or phone? Draw less sharp, and if that doesn't help, stand still.
    slowFrames = pause > 36 && pause < 400 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 25) {
      slowFrames = 0;
      if (sharpness > 0.5) {
        sharpness *= 0.8;
        resize();
      } else isTooSlow = true;
    }
    wake();
  }

  function resize() {
    [width, height] = [box.clientWidth, box.clientHeight];
    if (!isReady || !width || !height) return;
    const sharp = Math.min(sharpness, Math.sqrt(MOST_PIXELS / (width * height)));
    canvas.width = Math.round(width * sharp);
    canvas.height = Math.round(height * sharp);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    parts.fit?.(width, height, sharp);
    wake();
  }

  let next = 0;
  function mark(x: number, y: number, power: number) {
    spots[next] = { x, y, born: time, power };
    next = (next + 1) % spots.length;
  }

  const stop = new AbortController();
  const options = { passive: true, signal: stop.signal };
  addEventListener("pointermove", ({ clientX: x, clientY: y, pointerType }) => {
    if (isPaused || pointerType === "touch") return;
    mouse.x = x / innerWidth - 0.5;
    mouse.y = y / innerHeight - 0.5;
    if (Math.hypot(x - last.x, y - last.y) < 60) return;
    last = { x, y };
    mark(x, y, 0.35);
  }, options);
  addEventListener("pointerdown", ({ clientX: x, clientY: y, target }) => {
    if (isPaused || (target as Element).closest("a, button, input, label, dialog, [popover]")) return;
    mark(x, y, 1.1);
    parts.touch?.(x, y);
  }, options);
  canvas.addEventListener("webglcontextlost", onLost, options); // the graphics chip gave up on us

  const sizes = new ResizeObserver(resize);
  sizes.observe(box);
  const themes = new MutationObserver(wake);
  themes.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  return {
    setPaused(paused: boolean) {
      isPaused = paused;
      wake();
    },
    setCount(projects: number) {
      count = projects;
      parts.setCount?.(projects);
      wake();
    },
    stop() {
      stop.abort();
      clearTimeout(timer);
      sizes.disconnect();
      themes.disconnect();
      cancelAnimationFrame(frame);
      isReady = false;
      gl.getExtension("WEBGL_lose_context")?.loseContext(); // gives all graphics memory back at once
      canvas.remove();
    },
  };
}
