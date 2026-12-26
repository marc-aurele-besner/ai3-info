// Shader code for the storage cubes, patched into three's standard material.
// Every cube carries its place in each formation (f0 to f6) and the graphics
// card blends between two of them, so thousands of cubes cost almost nothing.
// Formations: 0 core, 1 Autonomys mark, 2 field, 3 tunnel, 4 planet,
// 5 square, 6 crown of weeks.

export const vertexHeader = /* glsl */ `
attribute vec3 f0, f1, f2, f3, f4, f5;
// The crown, and which week the cube belongs to (-1 for none).
attribute vec4 f6;
attribute vec4 rnd;
attribute float kind;
// The formation being left, the one being reached, and how far along.
uniform int uFrom, uTo;
uniform float uRaw, uMark, uWeek;
uniform float uT, uDock, uShow, uMine, uExtra, uLive;
uniform float uSize[7];
uniform vec3 uDir, uPtr;
varying float vKind, vGlow, vHot, vShade, vNow;
varying vec3 vP;
varying vec4 vQ;

// How far a cube has moved from the pool in the middle onto its column. The
// columns ahead of the current week are still being built, bottom first.
float grown() {
  float t = ((uWeek - f6.w) / 7. + 1.) * 1.7 - min(f6.y / 6.4, 1.) * .5 - rnd.w * .2;
  return smoothstep(0., 1., t);
}
vec3 place(int i) {
  if (i == 0) return f0;
  if (i == 1) {
    // Turns into place, then breathes: a slow wave, a few floating cubes, and
    // a lift under the pointer.
    float a = (1. - uMark) * 2.4;
    float c = cos(a), s = sin(a);
    float d = length(f1.xz);
    float drift = rnd.y > .965
      ? 1.3 * pow(max(0., sin(uT * .6 + rnd.x * 40.)), 4.) : 0.;
    float y = f1.y + uLive * (sin(d * 1.5 - uT * 1.5) * .09 + drift);
    vec2 g = f1.xz - uPtr.xy;
    y += uPtr.z * exp(-dot(g, g) * .8) * (.5 + rnd.w * 1.1);
    return vec3(f1.x * c - f1.z * s, y, f1.x * s + f1.z * c);
  }
  if (i == 2) return f2;
  if (i == 3) {
    vec3 p = f3;
    p.z = mod(p.z + uT * 2.2 + 60., 90.) - 66.;
    return p;
  }
  if (i == 4) return f4;
  if (i == 5) return f5;
  // The pool: a slow spiral disc that feeds the columns.
  float r = 1. + 4.4 * sqrt(rnd.y);
  float a = rnd.x * 6.2832 + r * .55 + uT * .5 / r;
  vec3 pool = vec3(cos(a) * r, (rnd.z - .5) * (1.6 - r * .22) - .1, sin(a) * r);
  float g = grown();
  vec3 p = mix(pool, f6.xyz, g);
  p.y += sin(g * 3.14159) * 1.8;
  return p;
}
float sized(int i) {
  if (i == 0) return uSize[0];
  if (i == 1) return uSize[1];
  if (i == 2) return uSize[2];
  if (i == 3) return uSize[3] * (.4 + rnd.y);
  if (i == 4) return uSize[4];
  if (i == 5) return uSize[5];
  return f6.w < 0. ? 0. : uSize[6] * mix(.42, 1., grown());
}
mat3 turn(vec3 a, float t) {
  float c = cos(t), s = sin(t), o = 1. - c;
  return mat3(
    o * a.x * a.x + c, o * a.x * a.y + a.z * s, o * a.z * a.x - a.y * s,
    o * a.x * a.y - a.z * s, o * a.y * a.y + c, o * a.y * a.z + a.x * s,
    o * a.z * a.x + a.y * s, o * a.y * a.z - a.x * s, o * a.z * a.z + c);
}
`;

/** Replaces <beginnormal_vertex>: works out where the cube is and its turn. */
export const vertexPlacement = /* glsl */ `
int iA = uFrom;
int iB = uTo;
// Cubes leave in an order that suits what they are about to build: the mark
// grows from its middle, the crown unwinds it like a clock hand, the planet
// fills from its pole and the square from its centre.
float order = rnd.w;
if (iB == 1) order = mix(order, length(f1.xz) / 6., .75);
else if (iB == 6) order = mix(order, atan(f1.x, -f1.z) / 6.2832 + .5, .8);
else if (iB == 4) order = mix(order, .5 - f4.y / 7.4, .8);
else if (iB == 5) order = mix(order, max(abs(f5.x), abs(f5.z)) / 1.92, .7);
float m = smoothstep(order * .5, order * .5 + .5, uRaw);
float arc = sin(m * 3.14159);
vec3 at = mix(place(iA), place(iB), m);
vec3 away = normalize(rnd.xyz - .5);
at += away * arc * .9 + vec3(-at.z, .8 + rnd.x, at.x) * arc * .3;
float crown = (iA == 6 ? 1. - m : 0.) + (iB == 6 ? m : 0.);
float sz = mix(sized(iA), sized(iB), m);
vKind = crown > .5 || kind > 2.5 ? 0. : kind;
vP = position;
vQ = rnd;
float isMark = max(0., uMark * 2. - 1.);
vec2 fromPointer = f1.xz - uPtr.xy;
vGlow = isMark * uLive * .6
  * pow(max(0., sin(length(f1.xz) * 1.5 - uT * 1.5)), 6.);
vHot = isMark * uPtr.z * exp(-dot(fromPointer, fromPointer) * .8);
if (kind > 2.5) sz *= crown;
else if (kind > 1.5) {
  // The visitor's own cubes fly in from outside.
  float d = smoothstep(rnd.y * .5, rnd.y * .5 + .5, uDock);
  at += (uDir * 7. + away * 2.) * (1. - d) * (1. - crown);
  sz *= max(crown, uMine * min(1., d * 3.));
} else if (kind > .5) sz *= max(crown, uExtra);
sz *= uShow;
// Neighbours keep light out of the gaps between packed cubes.
float packed = (iA == 1 || iA == 4 || iA == 5 ? 1. - m : 0.)
  + (iB == 1 || iB == 4 || iB == 5 ? m : 0.);
float loose = mix(iA == 3 ? 1. : 0., iB == 3 ? 1. : 0., m);
mat3 rot = turn(normalize(away + vec3(.01)),
  (rnd.z * 6.28 + uT * (.3 + rnd.x * .7)) * loose + arc * 4.);
if (iB == 4 || iA == 4) {
  // On the planet every cube faces outwards.
  float w = iA == 4 ? 1. - m : m;
  vec3 n = normalize(at + vec3(1e-4));
  vec3 q = normalize(cross(vec3(0., 1., 0.), n) + vec3(1e-4));
  if (w > .6) rot = mat3(q, cross(n, q), n);
}
if (crown > 0.) {
  float g = grown();
  // Columns face outwards. Cubes still in the pool tumble.
  rot = turn(vec3(0., 1., 0.), atan(f6.x, f6.z) * g * crown)
    * turn(normalize(away + vec3(.01)),
      (rnd.z * 6.28 + uT * .4) * (1. - g) * crown) * rot;
}
float inward = iA == 4 || iB == 4 ? position.z : position.y;
vShade = 1. - packed * .8 * (1. - smoothstep(-.35, .5, inward));
float since = f6.w - uWeek;
vNow = crown * step(0., f6.w) * exp(-since * since * 2.5) * grown();
vec3 objectNormal = rot * normal;
`;

/** Replaces <begin_vertex>. */
export const vertexPosition = /* glsl */ `
vec3 transformed = rot * (position * sz) + at;
`;

export const fragmentHeader = /* glsl */ `
uniform float uT;
varying float vKind, vGlow, vHot, vShade, vNow;
varying vec3 vP;
varying vec4 vQ;
float hash1(float n) { return fract(sin(n) * 43758.5453); }
`;

/** Replaces <color_fragment>: a tiny storage unit, drawn without a texture. */
export const fragmentColor = /* glsl */ `
// Three finishes: deep blue metal, bright blue, pale ceramic.
float fin = vQ.z < .62 ? 0. : vQ.z < .94 ? 1. : 2.;
vec3 base = fin < .5
  ? mix(vec3(.03, .07, .34), vec3(.06, .14, .58), vQ.x)
  : fin < 1.5 ? vec3(.09, .19, .72) : vec3(.34, .46, .86);
if (vKind > 1.5) base = mix(vec3(.02, .46, .22), vec3(.05, .72, .38), vQ.x);
else if (vKind > .5) base = vec3(.10, .42, .55);
// How big one screen pixel is on this cube. Fine detail fades out before it
// can shimmer.
vec3 ap = abs(vP);
float px = max(length(dFdx(vP)), length(dFdy(vP)));
float fine = 1. - smoothstep(.07, .17, px);
bool cap = ap.y > ap.x && ap.y > ap.z;
vec2 face = cap ? vP.xz : ap.x > ap.z ? vP.zy : vP.xy;
float e = max(abs(face.x), abs(face.y));
float inset = 1. - smoothstep(.375 - px, .375 + px, e);
float line = smoothstep(.355 - px, .355 + px, e)
  * (1. - smoothstep(.385 - px, .385 + px, e));
float mark = 0., slot = 0., led = 0.;
if (cap) {
  // Top and bottom: the Autonomys mark, the same shape as insideMark().
  vec2 q = face / .29;
  float w = px / .29;
  float t = max(q.y, max(.866 * q.x - .5 * q.y, -.866 * q.x - .5 * q.y));
  float disc = 1. - smoothstep(1. - w, 1. + w, length(q));
  mark = disc * max(smoothstep(.69 - w, .69 + w, t),
    1. - smoothstep(.27 - w, .27 + w, t));
} else {
  // Sides: four drive bays, each with a blinking light. Decoration only.
  float v = (face.y + .32) / .16;
  float bay = floor(v), fv = fract(v);
  float inX = 1. - smoothstep(.31 - px, .31 + px, abs(face.x));
  float inY = step(0., v) * step(v, 4.);
  slot = inX * inY * smoothstep(.1, .1 + px * 6., fv)
    * (1. - smoothstep(.72, .72 + px * 6., fv));
  float h = hash1(bay * 7.13 + vQ.x * 91.7 + (ap.x > ap.z ? 3.1 : 0.));
  float on = .25 + .75 * step(.4, fract(h * 9. + uT * (.25 + h * .9)));
  vec2 lp = vec2(face.x - .22, (fv - .41) * .16);
  led = inY * (1. - smoothstep(.026, .026 + px * 1.2, length(lp))) * on;
}
vec3 body = mix(base * 1.2, base * (cap ? .22 : .5), inset);
body = mix(body, base * .16, slot);
diffuseColor.rgb = mix(base * (cap ? .62 : 1.), body, fine) * vShade;
vec3 lit = vKind > 1.5 ? vec3(.62, 1., .80)
  : fin > 1.5 ? vec3(.10, .24, .95) : vec3(.50, .70, 1.);
vec3 lamp = vKind > 1.5 ? vec3(.8, 1., .9)
  : hash1(vQ.y * 57.) > .8 ? vec3(.35, 1., .70) : vec3(.55, .85, 1.);
`;

/** Added after <roughnessmap_fragment>. */
export const fragmentRoughness = /* glsl */ `
roughnessFactor = mix(roughnessFactor,
  fin < .5 ? .36 : fin < 1.5 ? .46 : .6, fine);
`;

/** Replaces <emissivemap_fragment>. */
export const fragmentGlow = /* glsl */ `
// One cube in forty is awake: it shines slowly on and off.
float awake = step(.975, vQ.y) * pow(.5 + .5 * sin(uT * .9 + vQ.x * 40.), 3.);
totalEmissiveRadiance = (base * mix(.3, .14, fine) + base * vGlow * 1.1) * vShade
  + awake * lit * (cap ? 1.1 : .35) * (1. - fine * .75)
  + vNow * vec3(.16, .42, 1.) * .55
  + vHot * vec3(.02, .55, .30)
  + fine * (
    mark * mix(lit, vec3(.6, 1., .8), min(1., vHot))
      * (.95 + vGlow * 1.4 + vHot * 1.6)
    + line * mix(base, lit, .35) * (.35 + vGlow)
    + led * lamp * 1.5)
  + (1. - fine) * (cap ? .10 : .02) * lit;
`;
