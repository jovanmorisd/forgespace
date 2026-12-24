import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, WebGLRenderer, type Scene } from "three";

// The part both 3D scenes share: it makes the canvas, decides when to draw, and cleans up.

export type Theme = "light" | "dark";
export type View = { x: number; y: number; scrolled: number }; // the mouse, from -0.5 to 0.5, and how far you scrolled past, from 0 to 1

// What a scene has to offer.
export type Show = {
  scene: Scene;
  camera: PerspectiveCamera;
  fit: (width: number, height: number) => void; // the canvas got another size
  setTheme: (theme: Theme) => void;
  move: (seconds: number, view: View) => boolean; // puts everything in place for this moment. true: it goes on moving by itself
};

const FINISHED = 8; // seconds. By then the city is built, and all planets are easy to see.

export function startStage(
  box: HTMLElement,
  createShow: (renderer: WebGLRenderer) => Show,
  { isStill, onReady, onLost }: { isStill: boolean; onReady: () => void; onLost: () => void },
) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  // Without a real graphics chip this would be slow, so then the browser says no and the page shows a picture instead.
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, failIfMajorPerformanceCaveat: true });
  if (!context) throw new Error("No WebGL here");
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;

  const show = createShow(renderer);
  box.append(canvas);

  let sharpness = Math.min(devicePixelRatio, 1.75);
  let seconds = isStill ? FINISHED : 0;
  let isPaused = isStill;
  let isInView = true;
  let frame = 0; // the number of the drawing the browser has planned. 0: none.
  let before = 0;
  let slowFrames = 0;
  const mouse = { x: 0, y: 0 };
  const view: View = { x: 0, y: 0, scrolled: 0 };

  // Plans one drawing. Nothing is drawn while nothing changes, which saves battery.
  function wake() {
    if (!frame && isInView) frame = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    frame = 0;
    if (now - before < 12) return wake(); // 80 times a second is plenty, also on a faster screen
    const isRunning = before > 0 && now - before < 500;
    const passed = isRunning ? (now - before) / 1000 : 1 / 60; // after a break, go on where it stopped
    before = now;
    if (!isPaused) seconds += passed;

    const follow = 1 - Math.exp(-passed * 4);
    view.x += (mouse.x - view.x) * follow;
    view.y += (mouse.y - view.y) * follow;
    const { top, height } = box.getBoundingClientRect();
    view.scrolled = isStill ? 0 : Math.min(Math.max(-top / height, 0), 1);

    const isMoving = show.move(seconds, view) && !isPaused;
    renderer.render(show.scene, show.camera);

    // Too slow for this computer or phone? Draw a little less sharp.
    slowFrames = isRunning && passed > 1 / 28 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 20 && sharpness > 0.8) {
      sharpness *= 0.8;
      slowFrames = 0;
      resize();
    }
    if (isMoving || Math.abs(mouse.x - view.x) + Math.abs(mouse.y - view.y) > 0.002) wake();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = box;
    if (!width || !height) return;
    renderer.setPixelRatio(sharpness);
    renderer.setSize(width, height, false);
    show.fit(width, height);
    wake();
  }

  function setTheme() {
    show.setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    wake();
  }

  const stop = new AbortController();
  const { signal } = stop;
  addEventListener("scroll", wake, { passive: true, signal });
  if (matchMedia("(hover: hover)").matches) {
    addEventListener("pointermove", (e) => {
      if (isPaused) return;
      mouse.x = e.clientX / innerWidth - 0.5;
      mouse.y = e.clientY / innerHeight - 0.5;
      wake();
    }, { passive: true, signal });
  }
  canvas.addEventListener("webglcontextlost", onLost, { signal }); // the graphics chip gave up on us

  const sizes = new ResizeObserver(resize);
  sizes.observe(box);
  const themes = new MutationObserver(setTheme);
  themes.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  const views = new IntersectionObserver(([entry]) => {
    isInView = entry.isIntersecting;
    wake();
  });
  views.observe(box);

  setTheme();
  resize();
  onReady();

  return {
    setPaused(paused: boolean) {
      isPaused = paused;
      wake();
    },
    stop() {
      stop.abort();
      sizes.disconnect();
      themes.disconnect();
      views.disconnect();
      cancelAnimationFrame(frame);
      isInView = false;
      renderer.dispose();
      renderer.forceContextLoss(); // gives all graphics memory back at once
      canvas.remove();
    },
  };
}
