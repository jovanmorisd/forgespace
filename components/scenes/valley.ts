import { common, type Painting } from "./painting";

// Mountains in the mist, with a cabin for each of your projects. Dark: northern lights. Light: an early morning in the snow.
export const painting: Painting = {
  prepare(gl) {
    // The heights go to the chip as a small picture: seven rows, one for each chain of hills.
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, STEPS, 7, 0, gl.RED, gl.FLOAT, mountains());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return {};
  },
  code: common + /* glsl */ `
uniform sampler2D land; // the heights from mountains() below
float crest(int i, float x) { return textureLod(land, vec2((x + 2.) / 4., (float(i) + .5) / 7.), 0.).r; }
// Fir trees: triangles with a saw-toothed edge, one for each piece of the crest.
float pines(int i, float x, float y, float s) {
  float hit = 0., id = floor(x / s), soft = 1.2 / size.y;
  for (float k = -1.; k <= 1.; k++) {
    float r = hash(vec2(id + k, float(i) * 9.)), c = (id + k + .5 + (r - .5) * .7) * s;
    if (r < .22) continue;
    float top = crest(i, c) + s * (1.1 + 1.9 * fract(r * 17.)), down = top - y;
    float reach = down * .24 * (.55 + .45 * fract(down / s * 2.6));
    hit = max(hit, step(0., down) * (1. - smoothstep(reach - soft, reach + soft, abs(x - c))));
  }
  return hit;
}
vec3 sky(vec2 px, float x, float y) {
  if (dark < .5) {
    vec3 col = mix(vec3(1., .955, .885), vec3(.86, .925, 1.), smoothstep(.42, .74, y));
    col = mix(col, vec3(1), smoothstep(.7, .98, y));
    float sun = length(vec2(x - .46, y - .74));
    col = mix(col, vec3(1., .985, .93), exp(-sun * 5.));
    col = mix(col, vec3(1.), 1. - smoothstep(.052, .055, sun));
    return mix(col, vec3(1), .55 * smoothstep(.5, .8, fbm(vec2(x * 1.6 + time * .008, y * 7.))));
  }
  vec3 col = mix(vec3(.085, .165, .33), vec3(.035, .062, .135), smoothstep(.42, .98, y));
  for (float i = 0.; i < 2.; i++) { // stars
    vec2 q = px / (26. + 22. * i), id = floor(q), r = hash2(id + i * 50.);
    float d = length(fract(q) - .15 - .7 * r) * (26. + 22. * i);
    col += step(.72, hash(id + 3. + i)) * (.35 + .65 * r.x) * exp(-d * d * (1.6 - .8 * i)) * (.7 + .3 * sin(time * (1. + 2. * r.y) + r.x * 30.));
  }
  for (float i = 0.; i < 3.; i++) { // curtains of light
    float bow = .56 + .07 * i + .07 * sin(x * (1.7 + .5 * i) + time * (.10 - .03 * i) + i * 2.4) + .07 * (noise(vec2(x * 2.6 + i * 9., time * .10)) - .5);
    float up = y - bow, fold = x + .12 * sin(x * 4. + time * .16 + i);
    float ray = .35 + .65 * noise(vec2(fold * 34. + i * 40., time * .32)) * (.5 + .9 * noise(vec2(fold * 7. - time * .07, i)));
    float glow = smoothstep(-.012, .03, up) * exp(-max(up, 0.) * (7.5 - i)) * ray * smoothstep(-.75, .35, x) * (1. - .25 * i);
    col += glow * mix(vec3(.16, .95, .62), vec3(.16, .36, 1.), smoothstep(.0, .3, up)) * .85;
  }
  // Every seven seconds a shooting star.
  float turn = floor(time / 7.), go = fract(time / 7.) * 7.;
  vec2 r = hash2(vec2(turn, 4.));
  vec2 s = vec2(x, y) - vec2(-.1 + .7 * r.x + go * .75, .97 - .1 * r.y - go * .28), way = normalize(vec2(-.75, .28));
  float along = dot(s, way);
  col += step(go, 1.) * step(0., along) * exp(-along * 11.) * exp(-abs(s.x * way.y - s.y * way.x) * size.y * 1.1) * (1. - go) * 1.3;
  return col;
}
void main() {
  vec2 px = pixel();
  float narrow = step(size.x, 767.), zoom = mix(1., 1.5, narrow), soft = 1.2 / size.y;
  float y = 1. - px.y / size.y + .085 * narrow, x0 = (px.x - size.x * .5) / size.y * zoom;
  vec3 sum = vec3(0);
  float open = 1.; // how much of this pixel is still free
  vec3 far = dark > .5 ? vec3(.12, .215, .40) : vec3(.795, .86, .955), near = dark > .5 ? vec3(.012, .024, .052) : vec3(.40, .52, .74);
  vec3 mist = dark > .5 ? vec3(.115, .235, .37) : vec3(.965, .975, 1.);
  // From the nearest hill to the farthest mountain, and stop as soon as something covers this pixel.
  for (int i = 6; i >= 0; i--) if (open > .004) {
    float f = float(i) / 6., x = x0 + mouse.x * (.012 + .075 * f * f), up = crest(i, x);
    float s = i == 3 ? .011 : i == 4 ? .017 : i == 5 ? .034 : .062;
    float hit = smoothstep(-soft, soft, up - y);
    if (i > 2 && hit < 1. && y < up + s * 3.2) hit = max(hit, pines(i, x, y, s));
    bool homes = i == 4 && y > .3 && y < .62;
    vec3 earth = mix(far, near, pow(f, .85));
    if (i < 3 && hit > 0.) {
      // The slope of the crest above decides which side is in the sun.
      float down = up - y, wild = fbm(vec2(x * 8. + float(i) * 7., down * 7.)) - .5, xx = x + wild * (.03 + down * 1.1);
      float slope = (crest(i, xx - .007) - crest(i, xx + .007)) / .014 + (fbm(vec2(x * 40., down * 26.)) - .5) * .9;
      float lit = smoothstep(-.32, .42, slope);
      earth *= dark > .5 ? mix(.62, 1.3, lit) : mix(.86, 1.03, lit);
      float snow = (.25 + .75 * lit) * smoothstep(.17, .02, down + .22 * wild) * smoothstep(.52, .66, up) * (1. - .3 * float(i));
      earth = mix(earth, dark > .5 ? vec3(.50, .68, .86) : vec3(1.), snow * (dark > .5 ? .55 : .95));
    }
    vec2 drift = vec2(x * 2.4 + time * (.012 + .012 * f), y * 7. + f * 9.);
    float fog = smoothstep(.0, .24, up - y) * (.85 - .55 * f) * (.55 + .5 * noise(drift) + .24 * noise(drift * 2.3));
    vec3 col = mix(earth, mist, clamp(fog, 0., .92)) * hit;
    float see = 1. - hit; // how much of what lies behind this hill still shows
    if (homes) for (float n = 0.; n < min(count, 8.); n++) { // shortcut: at most 8 cabins, more would need a second row
      float side = size.x / size.y * .5 * zoom;
      float cx = mix(mix(.02, -.8 * side, narrow), .9 * side, (n + .55) / min(count, 8.)) + .02 * sin(n * 5.);
      vec2 q = vec2(x - cx, y - crest(4, cx) - .004) * size.y / zoom / mix(1.35, .9, narrow); // from the middle of the floor
      float body = step(abs(q.x), 11.) * step(-5., q.y) * step(q.y, 11.), roof = step(10., q.y) * step(abs(q.x), (22. - q.y) * 1.25);
      float pipe = step(abs(q.x - 6.), 1.8) * step(12., q.y) * step(q.y, 23.);
      vec3 wall = dark > .5 ? vec3(.055, .05, .07) : vec3(.55, .40, .32);
      vec3 tile = dark > .5 ? vec3(.10, .15, .25) : vec3(.72, .24, .18);
      float pane = step(abs(abs(q.x) - 4.6), 2.5) * step(2.5, q.y) * step(q.y, 8.);
      float flick = .9 + .1 * sin(time * 3. + n * 9.);
      float solid = max(max(body, roof), pipe);
      vec3 home = mix(mix(wall * (dark > .5 ? 1. : .85), wall, body), tile, roof);
      home = mix(home, dark > .5 ? vec3(1., .76, .36) * flick : vec3(1., .93, .72), pane);
      col = mix(col, home, solid);
      see *= 1. - solid;
      if (dark > .5) col += vec3(1., .52, .16) * exp(-length(q - vec2(0, 5)) * .085) * .42 * flick;
      float h = q.y - 23., wide = 2. + h * .16, bendy = q.x - 6. - h * .22 - sin(h * .06 - time * .7 + n) * h * .07;
      if (h > 0. && abs(bendy) < wide * 3.) {
        float puffs = .5 + .7 * noise(vec2(q.x * .1, h * .09 - time * 1.1 + n * 7.));
        float smoke = exp(-bendy * bendy / (wide * wide)) * exp(-h * .022) * .5 * puffs;
        col = mix(col, dark > .5 ? vec3(.48, .57, .70) : vec3(1.), smoke);
        see *= 1. - smoke;
      }
    }
    sum += open * col;
    open *= see;
  }
  if (open > .004) {
    vec3 above = sky(px, x0, y);
    if (dark > .5) above = mix(above, vec3(.04, .07, .14), narrow * .52); // on a phone the words stand in the sky
    sum += open * above;
  }
  // Calm behind the words.
  vec3 col = mix(sum, vec3(.03, .055, .115), dark * (1. - narrow) * .5 * smoothstep(.12, -.42, x0) * smoothstep(.36, .5, y));
  color = vec4(col, 1);
}`,
};

const STEPS = 4096;

// The shape of the land, worked out once. The first version let the chip do this for every pixel, and was much too slow.
function mountains() {
  const fract = (n: number) => n - Math.floor(n);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const hash = (x: number, y: number) => {
    const a = fract(x * 0.1031);
    const b = fract(y * 0.1031);
    const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33);
    return fract((a + b + 2 * d) * (a + d));
  };
  const noise = (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = ease(x - i);
    return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), ease(y - j));
  };
  // Sharp peaks: noise folded in the middle. Small ones on big ones, seven times.
  const peaks = (x: number) => {
    let height = 0;
    for (let i = 0, size = 0.5; i < 7; i++, size *= 0.46, x = x * 2.07 + 5.3) height += size * (1 - Math.abs(2 * noise(x, 3.7) - 1)) ** 2;
    return height;
  };
  const hills = (x: number) => {
    let height = 0;
    for (let i = 0, size = 0.5; i < 4; i++, size *= 0.42, x = x * 2.1 + 3.1) height += size * noise(x, 9.1);
    return height;
  };
  const rows = [
    (x: number) => 0.4 + 0.5 * peaks(x * 1.05 + 2.42), // far away
    (x: number) => 0.38 + 0.34 * peaks(x * 1.45 + 7.9),
    (x: number) => 0.41 + 0.15 * peaks(x * 1.9 + 14.2),
    (x: number) => 0.415 + 0.1 * hills(x * 2.1 + 21),
    (x: number) => 0.372 + 0.085 * hills(x * 2.1 + 33.4), // here stand the cabins
    (x: number) => 0.13 + 0.16 * hills(x * 1.9 + 41),
    (x: number) => 0.01 + 0.13 * hills(x * 2.3 + 57), // right in front of you
  ];
  return new Float32Array(rows.flatMap((row) => Array.from({ length: STEPS }, (_, i) => row(((i + 0.5) / STEPS) * 4 - 2))));
}
