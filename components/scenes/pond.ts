import { createSchool } from "./fish";
import { drawLilies } from "./lilies";
import { common, type Painting } from "./painting";

// A pond seen from above, with a fish for each of your projects. Click the water, and they come to see if it's food.
export const painting: Painting = {
  prepare(gl, place) {
    // Fish and lilies are two flat pictures. The program below puts them in the water, with shadows, light and waves.
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const [fish, pads] = ["fish", "pads"].map((name, i) => {
      gl.uniform1i(place(name), i);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const picture = document.createElement("canvas").getContext("2d")!;
      const send = () => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture.canvas);
      };
      return { picture, send };
    });
    const school = createSchool();

    return {
      fit(width, height, sharpness) {
        for (const { picture } of [fish, pads]) {
          picture.canvas.width = width * sharpness;
          picture.canvas.height = height * sharpness;
          picture.setTransform(sharpness, 0, 0, sharpness, 0, 0);
        }
        drawLilies(pads.picture, width, height);
        pads.send();
        school.fit(width, height);
      },
      draw(passed) {
        school.move(passed);
        school.draw(fish.picture);
        fish.send();
      },
      touch: school.feed,
      setCount: school.setCount,
    };
  },
  code: common + /* glsl */ `
uniform sampler2D fish, pads;
// The net of light that the sun draws on the ground of a pool.
float caustic(vec2 p, float t) {
  p = mod(p, 6.2831) - 250.;
  vec2 i = p;
  float c = 1.;
  for (int n = 0; n < 5; n++) {
    float k = t * (1. - 3.5 / float(n + 1));
    i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x));
    c += 1. / length(vec2(p.x / (sin(i.x + k) / .005), p.y / (cos(i.y + k) / .005)));
  }
  return pow(abs(1.17 - pow(c / 5., 1.4)), 8.);
}
// A soft shadow: how much of the picture lies around this place?
float cover(sampler2D s, vec2 px, float r) {
  float a = 0.;
  for (float i = 0.; i < 14.; i++) a += texture(s, (px + r * sqrt((i + .5) / 14.) * vec2(cos(i * 2.4), sin(i * 2.4))) / size).a;
  return a / 14.;
}
void main() {
  vec2 px = pixel(), g = vec2(0);
  for (int i = 0; i < 16; i++) { // rings on the water
    if (spots[i].w <= 0.) continue;
    vec2 d = px - spots[i].xy;
    float r = length(d) + .01, age = spots[i].z, w = r - age * 120.;
    g += d / r * cos(w * .17) * exp(-w * w / 1500.) * exp(-age * .95) * spots[i].w;
  }
  vec2 calm = vec2(noise(px / 95. + time * .22), noise(px / 95. + 40. - time * .19)) - .5;
  vec2 q = px + g * 15. + calm * 9.; // the water bends what lies below it

  vec2 cell = q / 58., n = floor(cell);
  float near = 8., tone = 0., second = 8.; // stones on the ground
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = n + vec2(i, j);
    float d = length(o + .15 + .7 * hash2(o) - cell);
    if (d < near) { second = near; near = d; tone = hash(o + 7.); } else second = min(second, d);
  }
  float gap = smoothstep(.02, .3, second - near), deep = fbm(px / 430. + 3.);
  float sun = .7 * caustic(q / 70., time * .42) + .3 * caustic(q.yx / 113. + 2., time * .33);
  vec3 col;
  if (dark > .5) {
    col = mix(vec3(.012, .045, .085), vec3(.03, .115, .175), deep) * (.78 + .2 * gap + .36 * tone * gap);
    col += vec3(.10, .34, .46) * sun * .5;
  } else {
    col = mix(vec3(.745, .885, .915), vec3(.885, .955, .965), deep) * (.965 + .02 * gap + .035 * tone * gap);
    col += vec3(.55, .5, .45) * sun * .55;
  }
  float low = max(cover(fish, q - vec2(20, 30), 10.), cover(pads, q - vec2(26, 40), 17.));
  col *= 1. - (dark > .5 ? .62 : .30) * low * vec3(1., .82, .74);

  // Behind the words the fish swim deeper, so you can read them.
  float words = size.x < 768. ? smoothstep(330., 270., px.y) : smoothstep(.56, .46, px.x / size.x) * smoothstep(.62, .52, px.y / size.y);
  vec4 f = texture(fish, q / size) * (1. - (size.x < 768. ? .8 : .62) * words);
  f.rgb *= dark > .5 ? .86 : 1.;
  f.rgb += f.a * sun * .16;
  col = col * (1. - f.a) + f.rgb;
  col = mix(col, dark > .5 ? vec3(.02, .10, .16) : vec3(.80, .93, .95), .10);

  // The water shines where it slopes towards the light.
  float gleam = dot(g + calm * .22, normalize(vec2(-.6, -.8)));
  col += (dark > .5 ? vec3(.45, .68, .85) : vec3(1)) * (smoothstep(.12, .8, gleam) * .55);
  col -= smoothstep(.12, .9, -gleam) * (dark > .5 ? .03 : .12);

  // The leaves lie on top and rock a little.
  vec2 b = px + g * 3. + 2.2 * vec2(sin(time * .6 + px.y * .004), cos(time * .5 + px.x * .004));
  vec4 l = texture(pads, b / size);
  color = vec4(col * (1. - l.a) + l.rgb * (dark > .5 ? vec3(.56, .66, .74) : vec3(1)), 1);
}`,
};
