import {
  AdditiveBlending,
  type Camera,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  type Scene,
  ShaderMaterial,
  type Texture,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";

/** How many times the glow is halved in size. Each step doubles its reach. */
const STEPS = 5;

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const header = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tMap;
uniform vec2 uTexel;
`;

/** Halves the picture. The first pass also keeps only what is bright. */
const shrink = /* glsl */ `${header}
uniform bool uPick;
vec3 take(vec2 at) {
  // Capped, so one hot pixel cannot flicker as a whole square.
  return min(texture2D(tMap, vUv + at * uTexel).rgb, vec3(6.));
}
void main() {
  vec3 c = take(vec2(0.)) * 4. + take(vec2(-1., -1.)) + take(vec2(1., -1.))
    + take(vec2(-1., 1.)) + take(vec2(1., 1.));
  c /= 8.;
  if (uPick) {
    float light = max(c.r, max(c.g, c.b));
    float soft = clamp(light - .8, 0., 1.);
    c *= max(soft * soft * .5, light - 1.3) / max(light, 1e-4);
  }
  gl_FragColor = vec4(c, 1.);
}`;

/** Doubles it again, smoothly, on top of the sharper step below. */
const grow = /* glsl */ `${header}
void main() {
  vec3 c = vec3(0.);
  c += texture2D(tMap, vUv + vec2(-2., 0.) * uTexel).rgb;
  c += texture2D(tMap, vUv + vec2(2., 0.) * uTexel).rgb;
  c += texture2D(tMap, vUv + vec2(0., -2.) * uTexel).rgb;
  c += texture2D(tMap, vUv + vec2(0., 2.) * uTexel).rgb;
  c += texture2D(tMap, vUv + vec2(-1., -1.) * uTexel).rgb * 2.;
  c += texture2D(tMap, vUv + vec2(1., -1.) * uTexel).rgb * 2.;
  c += texture2D(tMap, vUv + vec2(-1., 1.) * uTexel).rgb * 2.;
  c += texture2D(tMap, vUv + vec2(1., 1.) * uTexel).rgb * 2.;
  gl_FragColor = vec4(c / 12. * .82, 1.);
}`;

/**
 * Puts the picture on the page. The canvas is see-through, and its colours are
 * premultiplied: glow without coverage adds light to whatever is behind it.
 */
const show = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tMap, tGlow;
uniform float uGlow, uRush;
void main() {
  // In fast flight the edges of the picture pull apart into colours.
  vec2 off = vUv - .5;
  vec2 split = off * dot(off, off) * uRush;
  vec4 c = texture2D(tMap, vUv);
  if (uRush > .0005) {
    c.r = texture2D(tMap, vUv - split).r;
    vec4 b = texture2D(tMap, vUv + split);
    c.b = b.b;
    c.a = max(c.a, b.a);
  }
  c.rgb += texture2D(tGlow, vUv).rgb * uGlow;
  gl_FragColor = c;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // A little noise hides the steps in the darkest gradients.
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  gl_FragColor.rgb += (n - .5) / 255. * step(.002, gl_FragColor.b);
}`;

/** Draws the scene in high range, adds a soft glow and tone-maps the result. */
export class Finish {
  /** Turned off on devices that cannot keep up. */
  glow = true;
  /** How fast the camera flies, from 0 to 1. */
  rush = 0;
  private readonly picture = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    samples: 4,
  });
  private readonly steps = Array.from(
    { length: STEPS },
    () =>
      new WebGLRenderTarget(1, 1, {
        type: HalfFloatType,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      }),
  );
  private readonly camera = new OrthographicCamera();
  private readonly shrink = this.pass(shrink, { uPick: { value: false } });
  private readonly grow = this.pass(grow, {}, true);
  private readonly show = this.pass(show, {
    tGlow: { value: null },
    uGlow: { value: 0 },
    uRush: { value: 0 },
  });
  private readonly quad = new Mesh(new PlaneGeometry(2, 2), this.show);

  constructor(private readonly renderer: WebGLRenderer) {
    this.quad.frustumCulled = false;
  }

  private pass(
    fragmentShader: string,
    uniforms: Record<string, { value: unknown }>,
    adds = false,
  ) {
    return new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        tMap: { value: null },
        uTexel: { value: new Vector2() },
        ...uniforms,
      },
      blending: adds ? AdditiveBlending : NoBlending,
      transparent: adds,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    });
  }

  setSize(width: number, height: number) {
    this.picture.setSize(width, height);
    this.steps.forEach((step, i) =>
      step.setSize(
        Math.max(1, width >> (i + 1)),
        Math.max(1, height >> (i + 1)),
      ),
    );
  }

  private draw(
    material: ShaderMaterial,
    from: Texture,
    to: WebGLRenderTarget | null,
  ) {
    const { width, height } = from.image as { width: number; height: number };
    material.uniforms.tMap.value = from;
    material.uniforms.uTexel.value.set(1 / width, 1 / height);
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.quad, this.camera);
  }

  render(scene: Scene, camera: Camera) {
    const { renderer, picture, steps } = this;
    renderer.setRenderTarget(picture);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.autoClear = false;
    if (this.glow) {
      steps.forEach((step, i) => {
        this.shrink.uniforms.uPick.value = i === 0;
        this.draw(this.shrink, i ? steps[i - 1].texture : picture.texture, step);
      });
      for (let i = STEPS - 1; i > 0; i--)
        this.draw(this.grow, steps[i].texture, steps[i - 1]);
    }
    this.show.uniforms.tGlow.value = steps[0].texture;
    this.show.uniforms.uGlow.value = this.glow ? 0.28 : 0;
    this.show.uniforms.uRush.value = this.rush * 0.09;
    this.draw(this.show, picture.texture, null);
    renderer.autoClear = true;
  }

  /**
   * Compiles the scene's shaders by drawing it into a single pixel. It must be
   * this target: shaders compiled for the screen would not be used again.
   */
  warm(scene: Scene, camera: Camera) {
    this.picture.scissorTest = true;
    this.picture.scissor.set(0, 0, 1, 1);
    this.renderer.setRenderTarget(this.picture);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.picture.scissorTest = false;
  }

  dispose() {
    for (const target of [this.picture, ...this.steps]) target.dispose();
    for (const material of [this.shrink, this.grow, this.show])
      material.dispose();
    this.quad.geometry.dispose();
  }
}
