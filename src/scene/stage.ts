import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Fog,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Points,
  PointsMaterial,
  Raycaster,
  Scene,
  ShaderMaterial,
  Sphere,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type Texture,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { planCubes } from "./cubes";
import type { Week } from "./crown";
import { chaptersFor, type Pose, wheelZoom } from "./descent";
import { Finish } from "./finish";
import { loadRing } from "./ring";
import { Swarm } from "./swarm";

export type Metric = "space" | "chain" | "blocks";
export type ModelView = "station" | "storage";
export type Reading = {
  height: number;
  /** Formatted as on the page, for the ring's plaque. */
  pledged: string;
  chain: string;
  pledgedBytes: number | null;
  chainBytes: number | null;
};
/** What the visitor has chosen, and what the network reports. */
export type StageSettings = {
  view: ModelView;
  layout: "globe" | "grid";
  metric: Metric;
  spread: number;
  playing: boolean;
  reducedMotion: boolean;
  selected: number | null;
  /** The visitor's storage in bytes. */
  contribution: number;
  reading: Reading | null;
};

export const STATION_CELLS = 64;
export const LAB_CELLS = 125;

const LOGO = "/images/Autonomys.svg";
const metricColors: Record<Metric, string> = {
  space: "#576eb2",
  chain: "#5ca0b8",
  blocks: "#8e8bce",
};

const clamp = (value: number, low = 0, high = 1) =>
  Math.max(low, Math.min(high, value));
const mix = (from: number, to: number, k: number) => from + (to - from) * k;

function canvasTexture(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { context: canvas.getContext("2d")!, texture: new CanvasTexture(canvas) };
}

/** A soft round glow that fades to nothing before its edge. */
function glowTexture() {
  const { context, texture } = canvasTexture(256, 256);
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 20; i++)
    gradient.addColorStop(
      i / 20,
      `rgba(96,140,255,${(0.85 * (1 - i / 20) ** 3).toFixed(4)})`,
    );
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return texture;
}

/** A dark room with a few soft strips, so the metal has something to reflect. */
function reflections(renderer: WebGLRenderer) {
  const room = new Scene();
  const box = new BoxGeometry(1, 1, 1);
  const strips: [at: number[], size: number[], color: string, power: number][] =
    [
      [[0, 9, 0], [14, 0.2, 5], "#c9d6ff", 5],
      [[0, 2, 10], [16, 1, 0.2], "#6f8be6", 3],
      [[-10, 3, 0], [0.2, 3, 14], "#8ea6f5", 3],
      [[10, 4, -2], [0.2, 1.4, 10], "#e9efff", 5],
      [[0, -7, 0], [8, 0.2, 8], "#2546a8", 2.4],
    ];
  for (const [at, size, color, power] of strips) {
    const strip = new Mesh(
      box,
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }),
    );
    strip.position.fromArray(at);
    strip.scale.fromArray(size);
    room.add(strip);
  }
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.03);
  generator.dispose();
  disposeTree(room);
  return target;
}

function disposeTree(root: Object3D) {
  root.traverse((node) => {
    if (!(node instanceof Mesh || node instanceof LineSegments || node instanceof Points || node instanceof Sprite))
      return;
    node.geometry.dispose();
    for (const material of [node.material].flat() as Material[]) {
      for (const value of Object.values(material))
        if ((value as Texture | null)?.isTexture) (value as Texture).dispose();
      material.dispose();
    }
  });
}

/**
 * The 3D view behind the page. It renders only when something moves, only
 * while it is on screen, and leaves the scroll wheel to the page.
 *
 * Give it a pose for the scroll position (`setPose`) and the visitor's choices
 * (`configure`), and it glides there.
 */
export class Stage {
  private readonly renderer: WebGLRenderer;
  private readonly canvas: HTMLCanvasElement;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(28, 1, 0.1, 400);
  private readonly fog = new Fog("#01040d", 10, 60);
  private readonly environment;
  private readonly finish: Finish;
  /** Index of the last chapter, where the visitor flies the model. */
  private readonly last: number;
  /** Index of each chapter this file cares about. */
  private readonly at: { space: number; chain: number; sandbox: number };
  private readonly coreLight = new PointLight("#4f7dff", 90, 0, 1.6);
  private readonly swarm: Swarm;
  private readonly font: string;

  private readonly ring = new Group();
  private ringMaterials: { material: Material; opacity: number }[] = [];
  private readonly plaque = canvasTexture(1024, 512);
  private plaqueKey = "";
  private logo: HTMLImageElement | null = null;

  private readonly glassCube = new Group();
  private readonly glassMaterials: { material: Material; opacity: number }[];
  private readonly glow: Sprite;
  private readonly model = new Group();
  private readonly cells: InstancedMesh;
  private readonly cellState = Array.from({ length: LAB_CELLS }, () => ({
    at: new Vector3(),
    size: 0,
  }));
  private readonly lab = new Group();
  private readonly satellite: Mesh;
  private satelliteSize = 0.15;
  private readonly stars: Points;
  private readonly streaks: LineSegments;
  private readonly streakUniforms = {
    v: { value: new Vector3() },
    o: { value: 0 },
  };

  private settings: StageSettings = {
    view: "station",
    layout: "globe",
    metric: "space",
    spread: 15,
    playing: false,
    reducedMotion: false,
    selected: null,
    contribution: 0,
    reading: null,
  };
  private goal: Pose | null = null;
  /** Drags spring back in the guided chapters, and stay put in the last one. */
  private springs = true;
  /** The camera now, on its way to the goal. */
  private pose: Pose | null = null;
  private readonly orbit = { az: 0, el: 0, zoom: 1 };
  /** Blend from the ring (0) to the storage lab (1). */
  private labMix = 0;
  /** Progress of the arrival, when the ring flies in. */
  private arrival: number | null = null;
  private readonly parallax = { x: 0, y: 0 };
  /** Whether shaders were compiled ahead of the first scroll. */
  private warmed = false;
  /** Picture quality, lowered on devices that cannot keep up. */
  private quality = 1;
  private slowness = 0;
  /** Whether the last frame asked for another one. */
  private flowing = false;
  private time = 0;
  private spin = 0;
  private readonly velocity = new Vector3();
  private readonly lastPosition = new Vector3();

  private width = 0;
  private height = 0;
  private frameId = 0;
  private lastFrame = 0;
  private onScreen = true;
  private disposed = false;
  private hovered = -1;
  private readonly pressed = new Map<number, [x: number, y: number]>();
  /** Mouse position over the stage, -1 to 1 from the centre. */
  private look: [x: number, y: number] | null = null;
  private readonly cleanup = new AbortController();
  private readonly intersection: IntersectionObserver;
  private readonly resize: ResizeObserver;

  private readonly scratch = {
    object: new Object3D(),
    color: new Color(),
    vector: new Vector3(),
    ray: new Vector3(),
  };

  constructor(
    private readonly host: HTMLElement,
    private readonly events: {
      onSelect: (cell: number | null) => void;
      onReady: () => void;
      onLost: () => void;
    },
    /** Weekly samples, for networks that have them. */
    weeks: Week[] = [],
  ) {
    const chapters = chaptersFor(weeks.length > 0);
    const indexOf = (chapter: string) =>
      chapters.findIndex(({ id }) => id === chapter);
    this.last = chapters.length - 1;
    this.at = {
      space: indexOf("space"),
      chain: indexOf("chain"),
      sandbox: indexOf("sandbox"),
    };
    this.renderer = new WebGLRenderer({
      // The scene is drawn into Finish's own smoothed target instead.
      antialias: false,
      alpha: true,
      powerPreference: "low-power",
    });
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.finish = new Finish(this.renderer);
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute("aria-hidden", "true");
    const mono = getComputedStyle(host).getPropertyValue("--font-geist-mono");
    this.font = mono.trim() ? `${mono.trim()}, monospace` : "monospace";

    const { scene } = this;
    this.environment = reflections(this.renderer);
    scene.environment = this.environment.texture;
    // Set before the first render: adding fog later recompiles every shader.
    scene.fog = this.fog;
    scene.add(new AmbientLight("#8ea2dc", 0.7), this.coreLight);
    const lamps: [color: string, power: number, at: [number, number, number]][] =
      [
        ["#a9bcff", 3.2, [30, 50, 40]],
        ["#566eb1", 3, [-40, 18, 30]],
        ["#9db5ff", 2.2, [-10, 30, -50]],
      ];
    for (const [color, power, at] of lamps) {
      const lamp = new DirectionalLight(color, power);
      lamp.position.set(...at);
      scene.add(lamp);
    }

    // The plaque: three readings, curved along the ring's screen.
    this.plaque.texture.colorSpace = SRGBColorSpace;
    this.plaque.texture.anisotropy = 8;
    const plaqueMaterial = new MeshBasicMaterial({
      map: this.plaque.texture,
      transparent: true,
      toneMapped: false,
      fog: false,
    });
    const plaque = new Mesh(
      new CylinderGeometry(10, 10, 1.8, 32, 1, true, -0.185, 0.37),
      plaqueMaterial,
    );
    plaque.position.set(0, -0.52, -2.1);
    this.ring.add(plaque);

    // The core: a glass cube, a glow and the cells.
    const cube = new BoxGeometry(3.9, 3.9, 3.9);
    const glass = new MeshStandardMaterial({
      color: "#5d7fe0",
      metalness: 0.1,
      roughness: 0.4,
      transparent: true,
      opacity: 0.1,
      side: DoubleSide,
      depthWrite: false,
      fog: false,
    });
    const edges = new LineBasicMaterial({
      color: "#7f9bf0",
      transparent: true,
      opacity: 0.4,
      fog: false,
    });
    this.glassMaterials = [
      { material: glass, opacity: 0.045 },
      { material: edges, opacity: 0.4 },
    ];
    this.glassCube.add(
      new Mesh(cube, glass),
      new LineSegments(new EdgesGeometry(cube), edges),
    );
    this.glow = new Sprite(
      new SpriteMaterial({
        map: glowTexture(),
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.glow.scale.setScalar(9);
    this.cells = new InstancedMesh(
      new BoxGeometry(1, 1, 1),
      new MeshStandardMaterial({
        roughness: 0.45,
        metalness: 0.1,
        envMapIntensity: 0.4,
        emissive: "#22408f",
        emissiveIntensity: 0.55,
      }),
      LAB_CELLS,
    );
    this.cells.frustumCulled = false;
    // Generous on purpose: the cells move, and taps must keep finding them.
    this.cells.boundingSphere = new Sphere(new Vector3(), 9);

    // Storage lab: two orbits and the visitor's green satellite.
    for (const [radius, width, opacity] of [
      [3.55, 0.014, 0.7],
      [3.7, 0.008, 0.35],
    ]) {
      const track = new Mesh(
        new TorusGeometry(radius, width, 8, 160),
        new MeshBasicMaterial({ color: "#7e91c6", transparent: true, opacity }),
      );
      track.rotation.set(Math.PI / 2.6, 0.3, 0);
      this.lab.add(track);
    }
    this.satellite = new Mesh(
      new IcosahedronGeometry(1, 1),
      new MeshStandardMaterial({
        color: "#90e4c3",
        roughness: 0.35,
        emissive: "#2f8f6c",
        emissiveIntensity: 0.5,
      }),
    );
    this.satellite.position.set(3.55, 0.25, 0);
    this.lab.add(this.satellite);
    this.model.add(this.cells, this.lab);

    const { stars, streaks } = this.makeStars();
    this.stars = stars;
    this.streaks = streaks;
    scene.add(this.ring, this.glassCube, this.glow, this.model, stars, streaks);
    this.swarm = new Swarm(scene, this.font, chapters, weeks);

    host.append(this.canvas);
    this.intersection = new IntersectionObserver((entries) => {
      this.onScreen = entries[entries.length - 1].isIntersecting;
      this.wake();
    });
    this.intersection.observe(host);
    this.resize = new ResizeObserver(() => this.fit());
    this.listen();
    void this.load(plaqueMaterial);
  }

  /** Called as the page scrolls. */
  setPose(pose: Pose, springs: boolean) {
    this.goal = pose;
    this.springs = springs;
    // The model takes pinches only where it is the visitor's to move. Next to
    // the story, a pinch still enlarges the page for people who need it.
    this.canvas.style.touchAction = springs ? "" : "pan-y";
    this.wake();
  }

  configure(settings: StageSettings) {
    this.settings = settings;
    this.wake();
  }

  resetView() {
    Object.assign(this.orbit, { az: 0, el: 0, zoom: 1 });
    this.spin = 0;
    this.wake();
  }

  zoom(factor: number) {
    this.orbit.zoom = clamp(this.orbit.zoom * factor, 0.45, 2.2);
    this.wake();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.cleanup.abort();
    this.intersection.disconnect();
    this.resize.disconnect();
    disposeTree(this.scene);
    this.environment.dispose();
    this.finish.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }

  private async load(plaqueMaterial: Material) {
    const logo = new Image();
    logo.src = LOGO;
    const [model] = await Promise.all([
      loadRing().catch((error) => {
        // The readings still have their cubes, so carry on without the ring.
        console.error("The ring model could not be loaded:", error);
        return null;
      }),
      logo.decode().then(
        () => (this.logo = logo),
        () => null,
      ),
      document.fonts.load(`700 62px ${this.font}`).catch(() => null),
    ]);
    if (this.disposed) {
      if (model) disposeTree(model.ring);
      return;
    }
    if (model) {
      this.ring.add(model.ring);
      this.ringMaterials = model.materials;
    }
    this.ringMaterials.push({ material: plaqueMaterial, opacity: 1 });
    // The first frame waits for the ring, so the arrival shows all of it.
    this.resize.observe(this.host);
    this.events.onReady();
  }

  private makeStars() {
    const count = 1500;
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const dots = new Float32Array(count * 3);
    const lines = new Float32Array(count * 6);
    const ends = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const z = random() * 2 - 1;
      const radius = 90 + random() * 120;
      const k = Math.sqrt(1 - z * z);
      const at = [
        Math.cos(angle) * k * radius,
        z * radius,
        Math.sin(angle) * k * radius,
      ];
      dots.set(at, i * 3);
      const near = at.map((value) => value * 0.32);
      lines.set([...near, ...near], i * 6);
      ends[i * 2 + 1] = 1;
    }
    const starGeometry = new BufferGeometry();
    starGeometry.setAttribute("position", new BufferAttribute(dots, 3));
    const stars = new Points(
      starGeometry,
      new PointsMaterial({
        color: "#cdd9ff",
        size: 1.4,
        fog: false,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.8,
      }),
    );
    // Stars stretch along the camera's path when it flies fast.
    const lineGeometry = new BufferGeometry();
    lineGeometry.setAttribute("position", new BufferAttribute(lines, 3));
    lineGeometry.setAttribute("e", new BufferAttribute(ends, 1));
    const streaks = new LineSegments(
      lineGeometry,
      new ShaderMaterial({
        uniforms: this.streakUniforms,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: `attribute float e; uniform vec3 v; varying float a;
          void main() {
            a = 1. - e;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position + v * e, 1.);
          }`,
        fragmentShader: `uniform float o; varying float a;
          void main() { gl_FragColor = vec4(.62, .74, 1., a * o); }`,
      }),
    );
    streaks.frustumCulled = false;
    return { stars, streaks };
  }

  private listen() {
    const { canvas } = this;
    const { signal } = this.cleanup;
    const raycaster = new Raycaster();
    const point = new Vector2();
    let moved = 0;
    let pinch = 0;

    const cellAt = (event: PointerEvent) => {
      if (!this.cells.visible) return -1;
      const box = canvas.getBoundingClientRect();
      point.set(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      );
      raycaster.setFromCamera(point, this.camera);
      return raycaster.intersectObject(this.cells)[0]?.instanceId ?? -1;
    };
    const hover = (cell: number) => {
      if (cell === this.hovered) return;
      this.hovered = cell;
      canvas.style.cursor = cell >= 0 ? "pointer" : "";
      this.wake();
    };

    canvas.addEventListener(
      "pointerdown",
      (event) => {
        this.pressed.set(event.pointerId, [event.clientX, event.clientY]);
        moved = 0;
        canvas.setPointerCapture(event.pointerId);
      },
      { signal },
    );
    canvas.addEventListener(
      "pointermove",
      (event) => {
        const before = this.pressed.get(event.pointerId);
        if (!before) {
          hover(cellAt(event));
          return;
        }
        const dx = event.clientX - before[0];
        const dy = event.clientY - before[1];
        this.pressed.set(event.pointerId, [event.clientX, event.clientY]);
        moved += Math.abs(dx) + Math.abs(dy);
        if (this.pressed.size === 2) {
          const [a, b] = [...this.pressed.values()];
          const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch && distance && !this.springs) this.zoom(pinch / distance);
          pinch = distance;
          return;
        }
        this.orbit.az -= dx * 0.006;
        this.orbit.el = clamp(this.orbit.el + dy * 0.005, -1.6, 1.2);
        this.wake();
      },
      { signal },
    );
    const release = (event: PointerEvent) => {
      if (
        this.pressed.delete(event.pointerId) &&
        moved < 6 &&
        event.type === "pointerup"
      ) {
        const cell = cellAt(event);
        this.events.onSelect(cell < 0 ? null : cell);
      }
      pinch = 0;
      this.wake();
    };
    canvas.addEventListener("pointerup", release, { signal });
    canvas.addEventListener("pointercancel", release, { signal });
    canvas.addEventListener("pointerleave", () => hover(-1), { signal });
    // The plain wheel belongs to the page. Only a trackpad pinch, which
    // browsers report as ctrl + wheel, zooms the model, and only where the
    // visitor moves it freely.
    canvas.addEventListener(
      "wheel",
      (event) => {
        if (!event.ctrlKey || this.springs) return;
        event.preventDefault();
        this.zoom(wheelZoom(event.deltaY));
      },
      { passive: false, signal },
    );
    canvas.addEventListener(
      "webglcontextlost",
      (event) => {
        event.preventDefault();
        this.events.onLost();
      },
      { signal },
    );
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse" || !this.onScreen) return;
        const box = this.host.getBoundingClientRect();
        this.look = [
          clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1, 1),
          clamp(((event.clientY - box.top) / box.height) * 2 - 1, -1, 1),
        ];
        this.wake();
      },
      { passive: true, signal },
    );
    document.addEventListener("visibilitychange", () => this.wake(), {
      signal,
    });
  }

  private fit() {
    this.width = this.host.clientWidth;
    this.height = this.host.clientHeight;
    if (!this.width || !this.height) return;
    // Sharp on small screens, and never more pixels than a laptop can fill.
    const sharpest = Math.sqrt(3.2e6 / (this.width * this.height));
    const ratio =
      Math.min(devicePixelRatio || 1, 2, sharpest) * this.quality;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height);
    this.finish.setSize(this.canvas.width, this.canvas.height);
    // Resizing clears the canvas, so draw again before the browser paints.
    this.render(performance.now());
  }

  /** Trades sharpness, then glow, for speed when frames keep coming late. */
  private keepUp(delta: number) {
    if (this.quality <= 0.5) return;
    // It takes a run of slow frames: about 40, or a dozen very slow ones.
    this.slowness = mix(
      this.slowness,
      delta > 0.038 ? 1 : 0,
      delta < 0.1 ? 0.03 : 0.1,
    );
    if (this.slowness < 0.7) return;
    this.slowness = 0;
    this.quality -= 0.25;
    this.finish.glow = this.quality > 0.5;
    this.fit();
  }

  private wake() {
    if (this.frameId || this.disposed || !this.onScreen || document.hidden)
      return;
    this.frameId = requestAnimationFrame((now) => {
      this.frameId = 0;
      this.render(now);
    });
  }

  private drawPlaque() {
    const { reading } = this.settings;
    const height = reading?.height.toLocaleString("en-US");
    const key = [height, reading?.pledged, reading?.chain, !!this.logo].join();
    if (key === this.plaqueKey) return;
    this.plaqueKey = key;
    const { context, texture } = this.plaque;
    context.clearRect(0, 0, 1024, 512);
    context.textBaseline = "middle";
    context.fillStyle = "#9db5ff";
    if (this.logo) {
      context.drawImage(this.logo, 40, 22, 560, 87);
      context.globalCompositeOperation = "source-in";
      context.fillRect(0, 0, 1024, 512);
      context.globalCompositeOperation = "source-over";
    }
    const rows = [
      ["Block height", height],
      ["Space pledged", reading?.pledged],
      ["Chain size", reading?.chain],
    ];
    rows.forEach(([label, value], row) => {
      const y = 196 + row * 116;
      context.font = `500 50px ${this.font}`;
      context.textAlign = "left";
      context.globalAlpha = 0.75;
      context.fillText(label!, 40, y);
      context.globalAlpha = 1;
      context.font = `${value ? "700 62px" : "500 42px"} ${this.font}`;
      context.textAlign = "right";
      context.fillText(value ?? "Awaiting reading", 990, y);
    });
    texture.needsUpdate = true;
  }

  /** Moves the cells towards the layout. Returns true while they move. */
  private placeCells(goal: Pose, k: number, visibility: number): boolean {
    const { layout, metric, selected } = this.settings;
    const station = (goal.view ?? this.settings.view) === "station";
    const spread = goal.spread ?? this.settings.spread;
    const { object, color, vector } = this.scratch;
    const m = this.labMix;
    let moving = false;

    for (let i = 0; i < LAB_CELLS; i++) {
      const cell = this.cellState[i];
      let size = 0;
      let angle = 0;
      vector.set(0, 0, 0);
      if (station) {
        if (i < STATION_CELLS) {
          const gap = 0.4 + spread * 0.006;
          const x = i % 4;
          const y = Math.floor(i / 4) % 4;
          const z = Math.floor(i / 16);
          vector.set((1.5 - x) * gap, (1.5 - y) * gap, (1.5 - z) * gap);
          size = 0.23;
          angle =
            Math.sin(x / 4 + this.time) +
            Math.sin(y / 4 + this.time) +
            Math.sin(z / 4 + this.time);
        }
      } else {
        size = 0.33;
        angle = i * 0.12 * m;
        if (layout === "grid") {
          const gap = 0.57 + spread * 0.005;
          vector.set(
            ((i % 5) - 2) * gap,
            ((Math.floor(i / 5) % 5) - 2) * gap,
            (Math.floor(i / 25) - 2) * gap,
          );
        } else
          vector.setFromSphericalCoords(
            1.85 + spread * 0.014,
            Math.acos(1 - (2 * (i + 0.5)) / LAB_CELLS),
            Math.PI * (1 + Math.sqrt(5)) * i,
          );
      }
      if (i === selected) size *= 1.5;

      if (cell.at.distanceToSquared(vector) > 1e-5) {
        cell.at.lerp(vector, k);
        moving = true;
      } else cell.at.copy(vector);
      if (Math.abs(cell.size - size) > 0.001) {
        cell.size = mix(cell.size, size, k);
        moving = true;
      } else cell.size = size;

      object.position.copy(cell.at);
      if (station) object.rotation.set(0, angle, angle * 2);
      else object.rotation.set(angle, i * 0.08, 0);
      object.scale.setScalar(Math.max(cell.size * visibility, 0.0001));
      object.updateMatrix();
      this.cells.setMatrixAt(i, object.matrix);
      this.cells.setColorAt(
        i,
        color.set(
          i === selected
            ? "#90e4c3"
            : i === this.hovered
              ? "#e7eeff"
              : i % 7 === 0
                ? "#9eb4ec"
                : metricColors[metric],
        ),
      );
    }
    this.cells.instanceMatrix.needsUpdate = true;
    this.cells.instanceColor!.needsUpdate = true;
    if (station)
      this.model.rotation.set(
        Math.sin(this.time / 4),
        Math.sin(this.time / 2),
        0,
      );
    else this.model.rotation.set(0.12, 0.2 + this.spin, -0.1);
    return moving;
  }

  /** Where the mouse meets the plane of the mark, while the mark is shown. */
  private pointerOnMark(f: number): Vector3 | null {
    if (
      !this.look ||
      this.settings.reducedMotion ||
      Math.abs(f - this.at.space) >= 0.7
    )
      return null;
    const { ray } = this.scratch;
    const from = this.camera.position;
    this.camera.updateMatrixWorld();
    ray
      .set(this.look[0], -this.look[1], 0.5)
      .unproject(this.camera)
      .sub(from);
    if (ray.y >= -1e-4) return null;
    ray.multiplyScalar(-from.y / ray.y).add(from);
    return ray.x ** 2 + ray.z ** 2 < 64 ? ray : null;
  }

  private render(now: number) {
    const { goal, camera, settings, orbit } = this;
    if (!goal || !this.width || !this.height || this.disposed) return;
    const { reducedMotion, reading } = settings;
    const delta = clamp((now - this.lastFrame) / 1000, 0, 0.1);
    this.lastFrame = now;
    const playing = settings.playing && !reducedMotion;
    if (playing) {
      this.time += delta;
      this.spin += delta * 0.13;
    }
    let moving = false;
    const station = (goal.view ?? settings.view) === "station";

    // The arrival. Someone who opens the page further down skips it.
    if (this.arrival === null) {
      this.arrival = reducedMotion || goal.f > 0.5 ? 1 : 0;
      if (!this.arrival)
        this.cellState.forEach((cell, i) => {
          const angle = i * 2.4;
          cell.at.set(
            Math.cos(angle) * 16,
            Math.sin(i * 1.7) * 12,
            Math.sin(angle) * 16,
          );
          cell.size = 0.4;
        });
    }
    if (this.arrival < 1) {
      this.arrival = Math.min(1, this.arrival + delta * 0.55);
      moving = true;
    }
    const birth = station ? 1 - (1 - this.arrival) ** 3 : 1;
    const k = reducedMotion
      ? 1
      : 1 - Math.exp((birth < 1 ? -2.6 : -7) * delta);

    const lab = station ? 0 : 1;
    if (Math.abs(this.labMix - lab) > 0.002) {
      this.labMix = mix(this.labMix, lab, k);
      moving = true;
    } else this.labMix = lab;
    const m = this.labMix;

    // The camera. Narrow screens step back so the model still fits.
    const wanted: Pose = {
      ...goal,
      dist: goal.dist * Math.max(1, goal.wide / (this.width / this.height)),
    };
    const pose = (this.pose ??= { ...wanted });
    for (const key of Object.keys(wanted) as (keyof Pose)[]) {
      const target = wanted[key];
      const current = pose[key];
      if (typeof target !== "number" || typeof current !== "number") continue;
      const away = target - current;
      const settled = Math.abs(away) <= 0.0006;
      const step = key === "f" && !reducedMotion ? 1 - Math.exp(-6 * delta) : k;
      Object.assign(pose, { [key]: settled ? target : current + away * step });
      if (!settled) moving = true;
    }
    if (this.springs && !this.pressed.size) {
      for (const axis of ["az", "el"] as const)
        if (Math.abs(orbit[axis]) > 0.001) {
          orbit[axis] *= 1 - k * 0.5;
          moving = true;
        }
      if (Math.abs(orbit.zoom - 1) > 0.001) {
        orbit.zoom = mix(orbit.zoom, 1, k * 0.5);
        moving = true;
      }
    }
    const [lookX, lookY] = (!reducedMotion && this.look) || [0, 0];
    this.parallax.x += (lookX - this.parallax.x) * k;
    this.parallax.y += (lookY - this.parallax.y) * k;
    if (
      Math.abs(lookX - this.parallax.x) + Math.abs(lookY - this.parallax.y) >
      0.002
    )
      moving = true;

    const el = clamp(
      pose.el + orbit.el - this.parallax.y * 0.05,
      -1.45,
      1.5,
    );
    const az =
      pose.az + orbit.az + this.parallax.x * 0.09 - (1 - birth) * 1.5;
    const distance = pose.dist * orbit.zoom * (1 + (1 - birth) * 0.9);
    camera.aspect = this.width / this.height;
    camera.position.set(
      pose.tx + distance * Math.sin(az) * Math.cos(el),
      pose.ty + distance * Math.sin(el),
      pose.tz + distance * Math.cos(az) * Math.cos(el),
    );
    camera.lookAt(pose.tx, pose.ty, pose.tz);
    camera.rotateZ(pose.roll);
    camera.setViewOffset(
      this.width,
      this.height,
      -pose.ox * this.width,
      pose.oy * this.height,
      this.width,
      this.height,
    );

    // The ring opens and fades as the storage lab takes over.
    const { f } = pose;
    const outside = Math.max(0, 1 - m * 1.6);
    const ringShown = outside * pose.ring * Math.min(1, birth * 1.4);
    const glassShown = outside * pose.glass * birth;
    this.ring.visible = ringShown > 0.01;
    this.ring.rotation.set(pose.tilt, (1 - birth) * -2.6, 0);
    this.ring.scale.setScalar(1 + m * 0.8);
    for (const { material, opacity } of this.ringMaterials)
      material.opacity = opacity * ringShown;
    this.glassCube.visible = glassShown > 0.01;
    for (const { material, opacity } of this.glassMaterials)
      material.opacity = opacity * glassShown;
    for (const part of [this.glassCube, this.model, this.glow])
      part.position.set(pose.cx, pose.cy, 0);
    this.glow.material.opacity = 0.36 * (1 - m * 0.75) * birth * pose.glow;
    const { last } = this;
    // Off while the glass jar stands where the light is.
    this.coreLight.intensity =
      50 *
      Math.max(
        0.05 * clamp(Math.abs(f - this.at.chain) - 0.2),
        1 - f * 0.97,
        Math.min(1, (f - last + 0.4) * 2.5),
      );
    this.stars.rotation.y = this.spin * 0.05;

    // The core's cells give way to the swarm, and return at the end.
    const cellsShown = Math.max(
      0,
      1 - f * 5,
      Math.min(1, (f - last + 0.25) * 5),
    );
    this.cells.visible = cellsShown > 0.01;
    if (this.placeCells(goal, k, cellsShown)) moving = true;
    this.lab.visible = m > 0.02;
    this.lab.scale.setScalar(0.6 + 0.4 * m);
    const satellite =
      0.15 + (Math.min(settings.contribution / 1e12, 1024) / 1024) * 0.24;
    if (Math.abs(this.satelliteSize - satellite) > 0.001) {
      this.satelliteSize = mix(this.satelliteSize, satellite, k);
      moving = true;
    } else this.satelliteSize = satellite;
    this.satellite.scale.setScalar(this.satelliteSize);
    this.drawPlaque();

    // The visitor's cubes join for the last chapters. They are laid out from
    // the start when that does not change the size of a cube, which avoids a
    // pause in the middle of the scroll.
    const height = reading?.height ?? 0;
    const alone = planCubes(
      reading?.pledgedBytes ?? null,
      reading?.chainBytes ?? null,
    );
    const together = planCubes(
      reading?.pledgedBytes ?? null,
      reading?.chainBytes ?? null,
      settings.contribution,
    );
    this.swarm.arrange(
      goal.f > this.at.sandbox - 0.5 || alone?.unit === together?.unit
        ? together
        : alone,
    );
    if (!this.warmed) {
      this.warmed = true;
      this.streaks.visible = true;
      this.swarm.warm(this.renderer, height, () =>
        this.finish.warm(this.scene, camera),
      );
    }
    const settling = this.swarm.update({
      f,
      week: pose.week,
      time: this.time,
      delta,
      reducedMotion,
      height,
      pointer: this.pointerOnMark(f),
      eye: camera.position,
    });
    if (settling) moving = true;
    const inField = Math.max(0, 1 - Math.abs(f - this.at.chain) * 1.6);
    this.fog.near = mix(60, 5, inField);
    this.fog.far = mix(200, 27, inField);

    const travelled = this.scratch.vector
      .subVectors(camera.position, this.lastPosition)
      .multiplyScalar(2.6);
    this.velocity.lerp(travelled, 0.25).clampLength(0, 14);
    this.lastPosition.copy(camera.position);
    this.streakUniforms.v.value.copy(this.velocity);
    const streak = reducedMotion
      ? 0
      : clamp((this.velocity.length() - 0.25) * 0.14, 0, 0.55);
    this.streakUniforms.o.value = streak;
    this.streaks.visible = streak > 0.01;
    if (this.streaks.visible) moving = true;

    this.finish.rush = streak;
    this.finish.render(this.scene, camera);
    // Time since the last frame says nothing after the model stood still.
    const flowing = this.flowing;
    this.flowing = moving || playing || this.pressed.size > 0;
    if (this.flowing) this.wake();
    if (flowing) this.keepUp(delta);
  }
}
