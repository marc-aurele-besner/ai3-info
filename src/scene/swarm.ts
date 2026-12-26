import {
  BoxGeometry,
  CanvasTexture,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type Scene,
  Shape,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  type WebGLRenderer,
} from "three";
import { formatBytes } from "@/utils/storage";
import {
  columnTop,
  CROWN_PITCH,
  CROWN_RADIUS,
  crownPlaces,
  planCrown,
  type Week,
  weekAngle,
} from "./crown";
import {
  type CubePlan,
  drawnCubes,
  markLayout,
  MAX_CUBES,
  PLANET_RADIUS,
  planetCubeSize,
  SQUARE_SIDE,
  squarePitch,
  YOUR_DIRECTION,
} from "./cubes";
import { textTexture } from "./label";
import type { Chapter, ChapterId } from "./descent";
import {
  fragmentColor,
  fragmentGlow,
  fragmentHeader,
  fragmentRoughness,
  vertexHeader,
  vertexPlacement,
  vertexPosition,
} from "./cubeShader";

/**
 * The formation of each chapter: its number in the cube shader. The core's
 * cells take over from the cubes at both ends.
 */
const formations: Record<ChapterId, number> = {
  arrive: 0,
  space: 1,
  history: 6,
  chain: 2,
  blocks: 3,
  sandbox: 4,
  place: 5,
  explore: 0,
};
/** Formations laid out from the reading. The crown never changes. */
const FORMATIONS = 6;
/** Radius of the Autonomys mark the cubes form. */
const MARK_RADIUS = 6;
/** Distance between cubes in the field around the glass jar. */
const FIELD_GAP = 2.35;
const TRAIN_LENGTH = 16;
const TRAIN_GAP = 2.35;
/** Blocks that arrived since the last reading roll in at this pace. */
const BLOCKS_PER_SECOND = 0.7;

type Point = [x: number, y: number, z: number];
type Block = Mesh<BoxGeometry, MeshStandardMaterial>;

/** "Nov 2024" */
const shortMonth = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** A repeatable random sequence, so a reading always looks the same. */
function sequence(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** A cube with chamfered edges, so every one catches the light. */
function chamferedCube() {
  const side = new Shape();
  side.moveTo(-0.43, -0.43);
  side.lineTo(0.43, -0.43);
  side.lineTo(0.43, 0.43);
  side.lineTo(-0.43, 0.43);
  const cube = new ExtrudeGeometry(side, {
    depth: 0.86,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 1,
    steps: 1,
  });
  cube.translate(0, 0, -0.43);
  cube.computeVertexNormals();
  return cube;
}

/** Places around the jar, nearest first, with a clear line of sight to it. */
function fieldPlaces(count: number, jar: boolean): Point[] {
  const side = Math.ceil(Math.cbrt(count * 1.12 + 60));
  const half = Math.floor(side / 2);
  const places: Point[] = [];
  for (let i = 0; i < side ** 3; i++) {
    const x = Math.floor(i / side ** 2) - half;
    const y = (Math.floor(i / side) % side) - half;
    const z = (i % side) - half;
    if (jar && !x && !y && !z) continue;
    const along = x * 0.45 + y * 0.3 + z * 0.84;
    const off = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along));
    if (along > 0.3 && along < 6 && off < 1.35) continue;
    places.push([x * FIELD_GAP, y * FIELD_GAP, z * FIELD_GAP]);
  }
  const distance = ([x, y, z]: Point) => x * x + y * y + z * z;
  return places.sort((a, b) => distance(a) - distance(b));
}

export type SwarmFrame = {
  /** Progress through the chapters. */
  f: number;
  /** The week the crown is built up to. */
  week: number;
  time: number;
  delta: number;
  reducedMotion: boolean;
  /** Latest block number, or 0 without a reading. */
  height: number;
  /** Where the pointer meets the plane of the mark. */
  pointer: Vector3 | null;
  /** Where the camera is. */
  eye: Vector3;
};

/** The network's storage as cubes, one glass jar and a train of blocks. */
export class Swarm {
  readonly group = new Group();
  private readonly geometry = new InstancedBufferGeometry();
  private readonly places: InstancedBufferAttribute[] = [];
  private readonly kind: InstancedBufferAttribute;
  private readonly cubes: Mesh;
  private readonly jar = new Group();
  private readonly fill: Mesh;
  /** How full the jar was at earlier dates, etched on its glass. */
  private readonly etchings: { group: Group; bytes: number }[] = [];
  /** Fill of the jar at the first sample and today, 0 to 1. */
  private level = { first: 0, now: 0 };
  /** Year marks and readings that stand on the crown. */
  private readonly crownLabels = new Group();
  private readonly train: Block[] = [];
  private readonly trainGroup = new Group();
  private readonly uniforms = {
    uFrom: { value: 0 },
    uTo: { value: 1 },
    uRaw: { value: 0 },
    uMark: { value: 0 },
    uWeek: { value: 0 },
    uT: { value: 0 },
    uSize: { value: [0.045, 0.1, 0.8, 0.2, 0.13, 0.045, CROWN_PITCH * 0.9] },
    uDock: { value: 1 },
    uShow: { value: 1 },
    uMine: { value: 0 },
    uExtra: { value: 0 },
    uDir: { value: new Vector3(...YOUR_DIRECTION) },
    uPtr: { value: new Vector3() },
    uLive: { value: 0 },
  };
  /** What the cubes are laid out for: empty without a reading, null at first. */
  private key: string | null = null;
  private mine = 0;
  private extra = 0;
  private chainFitsOneCube = false;
  /** How far the visitor's cubes have landed, 0 to 1. */
  private dock = 1;
  /** The block at the head of the train. It follows the reading smoothly. */
  private head = 0;
  private readonly crownCubes: number;
  /** Position of each chapter on this page. */
  private readonly at: Partial<Record<ChapterId, number>>;

  constructor(
    scene: Scene,
    private readonly font: string,
    private readonly chapters: Chapter[],
    weeks: Week[],
  ) {
    const crown = planCrown(weeks);
    this.at = Object.fromEntries(chapters.map(({ id }, index) => [id, index]));
    const cube = chamferedCube();
    this.geometry.setAttribute("position", cube.getAttribute("position"));
    this.geometry.setAttribute("normal", cube.getAttribute("normal"));
    for (let i = 0; i < FORMATIONS; i++) {
      const places = new InstancedBufferAttribute(
        new Float32Array(MAX_CUBES * 3),
        3,
      );
      this.places.push(places);
      this.geometry.setAttribute(`f${i}`, places);
    }
    const random = sequence(11);
    this.geometry.setAttribute(
      "rnd",
      new InstancedBufferAttribute(
        Float32Array.from({ length: MAX_CUBES * 4 }, random),
        4,
      ),
    );
    const columns = new Float32Array(MAX_CUBES * 4);
    for (let i = 0; i < MAX_CUBES; i++) columns[i * 4 + 3] = -1;
    const standing = crown ? crownPlaces(crown) : [];
    columns.set(standing.flat());
    this.crownCubes = standing.length;
    this.geometry.setAttribute("f6", new InstancedBufferAttribute(columns, 4));
    this.kind = new InstancedBufferAttribute(new Float32Array(MAX_CUBES), 1);
    this.geometry.setAttribute("kind", this.kind);
    this.geometry.instanceCount = 0;

    const material = new MeshStandardMaterial({
      roughness: 0.36,
      metalness: 0.3,
      envMapIntensity: 0.55,
    });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader =
        vertexHeader +
        shader.vertexShader
          .replace("#include <beginnormal_vertex>", vertexPlacement)
          .replace("#include <begin_vertex>", vertexPosition);
      shader.fragmentShader =
        fragmentHeader +
        shader.fragmentShader
          .replace("#include <color_fragment>", fragmentColor)
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>${fragmentRoughness}`,
          )
          .replace("#include <emissivemap_fragment>", fragmentGlow);
    };
    this.cubes = new Mesh(this.geometry, material);
    this.cubes.frustumCulled = false;

    // The jar: one cube of glass, filled to scale with the whole chain.
    const box = new BoxGeometry(1, 1, 1);
    this.fill = new Mesh(
      box,
      new MeshStandardMaterial({
        color: "#2f9fc6",
        emissive: "#0f7ea6",
        emissiveIntensity: 0.7,
        roughness: 0.5,
      }),
    );
    this.jar.add(
      new Mesh(
        box,
        new MeshStandardMaterial({
          color: "#9db5ff",
          transparent: true,
          opacity: 0.16,
          roughness: 0.05,
          depthWrite: false,
        }),
      ),
      new LineSegments(
        new EdgesGeometry(box),
        new LineBasicMaterial({ color: "#e6ecff" }),
      ),
      this.fill,
    );

    this.etch(weeks);
    this.labelCrown(weeks);

    // The train: the latest blocks, each with its number.
    const wagon = new BoxGeometry(1.7, 1.7, 1.7);
    for (let i = 0; i < TRAIN_LENGTH; i++) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 512;
      const face = new CanvasTexture(canvas);
      face.colorSpace = SRGBColorSpace;
      face.anisotropy = 8;
      const block: Block = new Mesh(
        wagon,
        new MeshStandardMaterial({
          map: face,
          emissiveMap: face,
          emissive: "#ffffff",
          emissiveIntensity: 0.5,
          roughness: 0.35,
          metalness: 0.2,
          transparent: true,
        }),
      );
      this.train.push(block);
      this.trainGroup.add(block);
    }
    this.group.add(this.cubes, this.jar, this.trainGroup, this.crownLabels);
    scene.add(this.group);
  }

  /** Marks the chain's size at the first sample and at every new year. */
  private etch(weeks: Week[]) {
    const line = new BoxGeometry(1.012, 0.006, 1.012);
    const plate = new PlaneGeometry(0.44, 0.11);
    weeks.forEach(({ date, chainBytes }, i) => {
      if (i && date.slice(0, 4) === weeks[i - 1].date.slice(0, 4)) return;
      const group = new Group();
      const text = new Mesh(
        plate,
        new MeshBasicMaterial({
          map: textTexture(shortMonth(date), this.font, "plain"),
          color: "#04203a",
          transparent: true,
          depthWrite: false,
          fog: false,
        }),
      );
      text.position.set(-0.24, 0.05, 0.508);
      group.add(
        new Mesh(line, new MeshBasicMaterial({ color: "#04203a", fog: false })),
        text,
      );
      this.jar.add(group);
      this.etchings.push({ group, bytes: chainBytes });
    });
  }

  /** Stands the years, the peak and the latest week on the crown. */
  private labelCrown(weeks: Week[]) {
    const plan = planCrown(weeks);
    if (!plan) return;
    const stand = (text: string, week: number, y: number, size: number) => {
      const label = new Sprite(
        new SpriteMaterial({
          map: textTexture(text, this.font),
          color: "#e6edff",
          transparent: true,
          depthTest: false,
          fog: false,
        }),
      );
      const angle = weekAngle(week, weeks.length);
      const out = y < 0 ? 0.75 : 0;
      label.position.set(
        Math.sin(angle) * (CROWN_RADIUS + out),
        y,
        Math.cos(angle) * (CROWN_RADIUS + out),
      );
      label.scale.set(size * 4, size, 1);
      label.userData.week = week;
      this.crownLabels.add(label);
    };
    weeks.forEach(({ date }, i) => {
      if (i && date.slice(0, 4) !== weeks[i - 1].date.slice(0, 4))
        stand(date.slice(0, 4), i, -1.1, 0.8);
    });
    const { columns, peak } = plan;
    const last = weeks.length - 1;
    for (const week of new Set([peak, last]))
      stand(
        formatBytes(Number(weeks[week].pledgedBytes.toPrecision(3))),
        week,
        columnTop(columns[week]) + 0.55,
        0.62,
      );
  }

  /** Lays the cubes out in every formation. Does nothing if nothing changed. */
  arrange(plan: CubePlan | null) {
    const key = plan
      ? [plan.unit, plan.pledged, plan.chain.toFixed(3), plan.yours].join()
      : "";
    if (key === this.key) return;
    const first = !this.key;
    const mineBefore = this.mine;
    this.key = key;
    if (!plan) {
      // The weekly history does not need a live reading.
      for (let i = 0; i < this.crownCubes; i++) this.kind.setX(i, 3);
      this.kind.needsUpdate = true;
      this.geometry.instanceCount = this.crownCubes;
      this.mine = 0;
      return;
    }

    const { pledged, extra, mine, total } = drawnCubes(plan);
    const network = pledged + extra;
    this.mine = mine;
    this.chainFitsOneCube = plan.chain < 1;
    const put = (formation: number, i: number, [x, y, z]: Point) =>
      this.places[formation].setXYZ(i, x, y, z);

    const mark = markLayout(pledged);
    const field = fieldPlaces(total, this.chainFitsOneCube);
    const random = sequence(11);
    for (let i = 0; i < total; i++) {
      this.kind.setX(i, i < pledged ? 0 : i < network ? 1 : 2);

      const cell = i % 64;
      const inner = Math.floor(i / 64);
      put(0, i, [
        (1.5 - (cell % 4)) * 0.49 + ((inner % 5) - 2) * 0.045,
        (1.5 - (Math.floor(cell / 4) % 4)) * 0.49 +
          ((Math.floor(inner / 5) % 5) - 2) * 0.045,
        (1.5 - Math.floor(cell / 16)) * 0.49 +
          (Math.floor(inner / 25) - 2) * 0.045,
      ]);

      const inMark = i % pledged;
      const [x, z] = mark.cells[inMark % mark.cells.length];
      const layer = Math.floor(inMark / mark.cells.length);
      put(1, i, [
        x * MARK_RADIUS,
        ((mark.layers - 1) / 2 - layer) * mark.pitch * MARK_RADIUS,
        z * MARK_RADIUS,
      ]);

      put(2, i, field[i]);

      const angle = random() * Math.PI * 2;
      const radius = 3.4 + 2.9 * Math.sqrt(random());
      put(3, i, [
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        -66 + random() * 90,
      ]);
    }

    // On the planet and in the square, the visitor's cubes take the places
    // nearest the viewer. Extra chain cubes are hidden there, so they simply
    // share a pledged cube's place.
    const shown = pledged + mine;
    const direction = this.uniforms.uDir.value;
    const point = new Vector3();
    const planet: { at: Point; rank: number }[] = [];
    const square: { at: Point; rank: number }[] = [];
    const columns = Math.ceil(Math.sqrt(shown));
    const pitch = squarePitch(shown);
    for (let i = 0; i < shown; i++) {
      point.setFromSphericalCoords(
        PLANET_RADIUS,
        Math.acos(1 - (2 * (i + 0.5)) / shown),
        Math.PI * (1 + Math.sqrt(5)) * i,
      );
      planet.push({ at: [point.x, point.y, point.z], rank: -point.dot(direction) });
      const x = ((i % columns) - (columns - 1) / 2) * pitch;
      const z = (Math.floor(i / columns) - (columns - 1) / 2) * pitch;
      square.push({
        at: [x, 0, z],
        rank: Math.max(Math.abs(x), Math.abs(z)) + Math.hypot(x, z) * 0.01,
      });
    }
    planet.sort((a, b) => a.rank - b.rank);
    square.sort((a, b) => a.rank - b.rank);
    for (let i = 0; i < total; i++) {
      const slot =
        i < pledged
          ? mine + i
          : i < network
            ? mine + ((i - pledged) % pledged)
            : i - network;
      put(4, i, planet[slot].at);
      put(5, i, square[slot].at);
    }

    // Cubes that only the crown needs start from the others' places.
    const drawn = Math.max(total, this.crownCubes);
    for (let i = total; i < drawn; i++) {
      this.kind.setX(i, 3);
      for (const places of this.places)
        places.copyAt(i, places, i % total);
    }

    this.uniforms.uSize.value = [
      0.045,
      mark.pitch * MARK_RADIUS * 0.87,
      0.8,
      Math.min(0.42, 0.17 * Math.sqrt(5279 / total)),
      planetCubeSize(shown),
      (SQUARE_SIDE / columns) * 0.9,
      CROWN_PITCH * 0.9,
    ];
    this.extra = extra;
    for (const places of this.places) places.needsUpdate = true;
    this.kind.needsUpdate = true;
    this.geometry.instanceCount = drawn;
    if (!first && mine !== mineBefore)
      this.dock = Math.min(this.dock, mine > mineBefore ? 0.35 : 0.7);

    const now = Math.max(0.01, Math.min(1, plan.chain));
    const [oldest] = this.etchings;
    this.level = {
      first: oldest ? Math.min(now, oldest.bytes / plan.unit) : now,
      now,
    };
    // Marks too close together to read are left out, and so are any above the
    // chain's size today, which belong to sample data.
    let free = 0;
    for (const { group, bytes } of this.etchings) {
      const level = bytes / plan.unit;
      group.visible = level >= free && level < now - 0.12;
      group.position.y = -0.48 + level * 0.96;
      if (group.visible) free = level + 0.12;
    }
  }

  /** Writes a block's number on its faces, once. */
  private label(block: Block, height: number, newest: boolean) {
    const tag = `${height}${newest ? "*" : ""}`;
    if (block.name === tag) return;
    block.name = tag;
    const face = block.material.map as CanvasTexture<HTMLCanvasElement>;
    const context = face.image.getContext("2d");
    if (!context) return;
    context.fillStyle = newest ? "#0d6b4c" : "#1c2f78";
    context.fillRect(0, 0, 512, 512);
    context.strokeStyle = newest ? "#90e4c3" : "#7f9bf0";
    context.lineWidth = 20;
    context.strokeRect(10, 10, 492, 492);
    context.fillStyle = "#ffffff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `700 68px ${this.font}`;
    context.fillText(height.toLocaleString("en-US"), 256, 266);
    face.needsUpdate = true;
  }

  /** The block whose number is `back` below the newest. Reused by number. */
  private wagon(height: number, back: number) {
    return this.train[(height - back) % TRAIN_LENGTH];
  }

  /**
   * Compiles shaders and uploads block faces up front instead of in the middle
   * of a scroll. It draws everything once into a single pixel, because
   * compiling alone leaves the last step to the first visible frame.
   */
  warm(renderer: WebGLRenderer, height: number, draw: () => void) {
    this.cubes.visible = this.jar.visible = this.trainGroup.visible = true;
    this.crownLabels.visible = true;
    if (height >= TRAIN_LENGTH)
      for (let back = 0; back < TRAIN_LENGTH; back++) {
        const block = this.wagon(height, back);
        this.label(block, height - back, back === 0);
        renderer.initTexture(block.material.map!);
      }
    const count = this.geometry.instanceCount;
    this.geometry.instanceCount = Math.max(1, count);
    const culled = [this.jar, this.trainGroup, this.crownLabels];
    const setCulling = (value: boolean) =>
      culled.forEach((group) =>
        group.traverse((part) => {
          part.frustumCulled = value;
        }),
      );
    setCulling(false);
    draw();
    setCulling(true);
    this.geometry.instanceCount = count;
  }

  /** Moves everything on. Returns true while something is still settling. */
  update({ f, week, time, delta, reducedMotion, height, pointer, eye }: SwarmFrame) {
    /** 1 at a chapter, falling to 0 at `width` chapters away from it. */
    const near = (chapter: ChapterId, width: number) =>
      clamp(
        (width - Math.abs(f - (this.at[chapter] ?? Infinity))) / (width * 0.5),
      );
    const { sandbox = Infinity } = this.at;
    const last = this.chapters.length - 1;
    const u = this.uniforms;
    const from = Math.max(0, Math.min(last - 1, Math.floor(f)));
    u.uFrom.value = formations[this.chapters[from].id];
    u.uTo.value = formations[this.chapters[from + 1].id];
    u.uRaw.value = clamp(f - from);
    u.uMark.value = clamp(1 - Math.abs(f - (this.at.space ?? Infinity)));
    u.uWeek.value = week;
    u.uT.value = time;
    u.uLive.value = reducedMotion ? 0 : near("space", 0.9);

    const lift = u.uPtr.value;
    const follow = 1 - Math.exp(-7 * delta);
    if (pointer) {
      // Jump to the pointer while the lift is flat, then glide after it.
      const k = lift.z < 0.02 ? 1 : follow;
      lift.x += (pointer.x - lift.x) * k;
      lift.y += (pointer.z - lift.y) * k;
    }
    lift.z +=
      ((pointer && !reducedMotion ? near("space", 0.7) : 0) - lift.z) * follow;

    u.uMine.value =
      clamp((f - sandbox + 0.45) * 3) * clamp((last - 0.1 - f) * 5);
    u.uExtra.value = this.extra ? near("chain", 0.8) : 0;
    const landing = f > sandbox - 0.6;
    if (!landing) this.dock = 0;
    else if (this.dock < 1)
      this.dock = reducedMotion ? 1 : Math.min(1, this.dock + delta * 0.75);
    u.uDock.value = this.dock;
    u.uShow.value = Math.min(1, f * 12, Math.max(0, (last - f) * 6));
    if (!this.key) u.uShow.value *= near("history", 0.6);
    this.cubes.visible =
      this.geometry.instanceCount > 0 && u.uShow.value > 0.001;

    const jar = near("chain", 0.5);
    this.jar.visible = this.chainFitsOneCube && !!this.key && jar > 0;
    this.jar.scale.setScalar(0.8 * jar || 0.001);

    // The jar fills from the first sample to today while the page flies in.
    const { first: before, now } = this.level;
    const filled = near("chain", 0.12);
    const level = reducedMotion ? now : before + (now - before) * filled;
    this.fill.scale.set(0.96, Math.max(0.01, level) * 0.96, 0.96);
    this.fill.position.y = -0.48 + level * 0.48;

    const crown = near("history", 0.5);
    this.crownLabels.visible = crown > 0;
    for (const label of this.crownLabels.children as Sprite[]) {
      const reached = clamp((week - label.userData.week) / 2 + 1);
      // Years on the far side would show through the ring.
      const { x, z } = label.position;
      const facing =
        label.position.y > 0
          ? 1
          : clamp((x * eye.x + z * eye.z) / Math.hypot(x, z) / Math.hypot(eye.x, eye.z) * 3 - 1);
      label.material.opacity = crown * reached * facing;
    }

    // A few blocks arrive between two readings. They roll in one by one. After
    // a long pause, or on another network, only the last few do.
    if (reducedMotion || !this.head || height < this.head) this.head = height;
    else if (height > this.head) {
      this.head = Math.max(this.head, height - 8);
      const pace = Math.max(BLOCKS_PER_SECOND, (height - this.head) / 8);
      this.head = Math.min(height, this.head + delta * pace);
    }
    const front = Math.ceil(this.head);
    // Each block eases into its place instead of sliding past at one speed.
    const step = 1 - (front - this.head);
    const slide = front === this.head ? 0 : 1 - step * step * (3 - 2 * step);
    const train = near("blocks", 0.7);
    this.trainGroup.visible = height >= TRAIN_LENGTH && train > 0;
    if (this.trainGroup.visible)
      for (let back = 0; back < TRAIN_LENGTH; back++) {
        const block = this.wagon(front, back);
        this.label(block, front - back, back === 0);
        block.position.set(0, 0, 8.5 - (back - slide) * TRAIN_GAP);
        block.scale.setScalar(
          Math.max(0.001, train * (back ? 1 : 1 - slide * 0.8)),
        );
        block.rotation.z = back ? 0 : slide * 1.6;
        // The newest block arrives with a flash.
        block.material.emissiveIntensity = back ? 0.5 : 0.9 + slide * 2.2;
      }
    return (this.dock < 1 && landing) || this.head < height;
  }
}
