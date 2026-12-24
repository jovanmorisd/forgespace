import { common, type Painting } from "./painting";

// Dark: black stone with molten metal in its cracks. Light: white porcelain mended with gold.
export const painting: Painting = {
  code: common + /* glsl */ `
// Random points, one in each square of a grid. Every pixel belongs to its nearest point, and that makes the plates.
vec2 spot(vec2 cell) { return .5 + .42 * sin(time * .07 + 6.2831 * hash2(cell)); }
vec4 cracks(vec2 p) { // x: how far to the nearest crack, yz: which way, w: a number for this plate
  vec2 n = floor(p), f = fract(p), mg = vec2(0), mr = vec2(0), dir = vec2(0);
  float md = 8.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j), r = g + spot(n + g) - f;
    float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  md = 8.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    if (abs(i) + abs(j) == 4) continue;
    vec2 g = mg + vec2(i, j), r = g + spot(n + g) - f;
    if (dot(mr - r, mr - r) < .00001) continue;
    vec2 e = normalize(r - mr);
    float d = dot(.5 * (mr + r), e);
    if (d < md) { md = d; dir = e; }
  }
  return vec4(md, dir, hash(n + mg));
}
// From dark red over orange to nearly white.
vec3 fire(float t) { return vec3(1.5 * pow(t, .85), .72 * pow(t, 1.75), .34 * pow(t, 3.4)); }

void main() {
  vec2 px = pixel(), at = px / size;
  float phone = step(size.x, 767.);
  vec2 p = px / mix(230., 150., phone);
  vec2 bend = vec2(fbm(p * 1.2 + 3.), fbm(p * 1.2 + 11.)) - .5;
  vec4 c = cracks(p + bend * .85 + vec2(time * .006, 0));
  float warm = 0.; // the metal gets hot where the mouse was, and cools down again
  for (int i = 0; i < 16; i++) {
    vec2 d = px - spots[i].xy;
    float age = spots[i].z;
    warm += spots[i].w * min(1., age * 5.) * exp(-age * 1.1) * exp(-dot(d, d) / 11000.);
  }
  warm = min(warm, 1.) * mix(.45, 1., max(phone, smoothstep(.3, .5, at.x))); // less behind the words
  // Cool at the top left, where the words are, and hot at the bottom right.
  float place = mix(smoothstep(.42, 1.12, at.x * .82 + at.y * .42), smoothstep(.5, 1.25, at.x * .5 + at.y), phone);
  float heat = clamp(place * (.2 + 1.15 * fbm(p * .7 + vec2(0, time * .06))) + warm, 0., 1.25);
  vec4 thin = heat > .44 ? cracks(p * 2.7 + bend * 3.2 + 5.) : vec4(1);
  float stone = noise(p * 2.2 + c.w * 20.) * .6 + noise(p * 6.) * .4;
  float grain = noise(p * 13.) * .6 + noise(p * 31. + 9.) * .4;
  vec2 rough = vec2(dFdx(grain), -dFdy(grain)) * scale;
  float rim = 1. - smoothstep(0., .13, c.x);
  float light = dot(normalize(vec3(c.yz * rim * .9 + rough * mix(1.1, 5., dark), 1.)), normalize(vec3(.45, .6, .75)));

  if (dark > .5) {
    vec3 rock = mix(vec3(.028, .044, .092), vec3(.085, .112, .19), stone * .8 + c.w * .25) * (.25 + 1.05 * light);
    rock *= 1. - .6 * exp(-c.x * 34.);
    float wide = .006 + .055 * heat * heat;
    float core = (1. - smoothstep(wide * .35, wide, c.x)) * (.55 + .5 * noise(p * 6. + vec2(time * .12, -time * .2)));
    float hair = (1. - smoothstep(.0, .035, thin.x)) * smoothstep(.5, 1.1, heat) * .45;
    float halo = exp(-c.x * 15. / (.3 + heat)) * .3;
    vec3 col = rock + fire(clamp((core + hair) * min(heat * 1.35, 1.1) + halo * heat * heat, 0., 1.2));
    for (int i = 0; i < 3; i++) { // sparks fly up
      float s = 110. + 70. * float(i);
      vec2 q = px / s;
      q.y += time * (.42 - .08 * float(i));
      q.x += .35 * sin(q.y * 1.7 + float(i) * 2.);
      vec2 id = floor(q), r = hash2(id + float(i) * 31.);
      float d = length(fract(q) - .2 - .6 * r) * s;
      float on = step(.66, hash(id + float(i) * 7.)) * smoothstep(.1, .7, place) * (.55 + .45 * sin(time * 6. + r.x * 40.));
      col += on * (vec3(1., .62, .25) * exp(-d * d / 1.6) * 1.4 + vec3(1., .35, .08) * exp(-d * .22) * .13);
    }
    color = vec4(col, 1);
  } else {
    vec3 clay = mix(vec3(.905, .925, .962), vec3(1.), smoothstep(.55, .98, light + .16 * stone + .06 * c.w));
    float wide = .007 + .03 * heat, over = c.x / wide;
    clay *= 1. - .16 * exp(-max(c.x - wide, 0.) * 22.) * (.25 + heat);
    float turn = dot(c.yz, vec2(-.6, -.8)) * over;
    float shine = pow(.5 + .5 * sin(turn * 2.4 + fbm(p * 2.6) * 9. + time * .55), 3.);
    vec3 gold = mix(vec3(.56, .36, .08), vec3(.9, .66, .25), clamp(.55 + .45 * turn, 0., 1.)) + vec3(.42, .36, .22) * shine;
    float hairWide = .012 + .012 * heat;
    float calm = mix(.22, 1., smoothstep(.0, .35, place + warm));
    clay = mix(clay, vec3(.8, .6, .27), (1. - smoothstep(hairWide * .4, hairWide, thin.x)) * smoothstep(.45, 1., heat) * .7);
    color = vec4(mix(clay, gold, (1. - smoothstep(.8, 1.12, over)) * smoothstep(.02, .3, heat + .12) * calm), 1);
  }
}`,
};
