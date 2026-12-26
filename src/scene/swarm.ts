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
  MeshStandardMaterial,
  type PerspectiveCamera,
  type Scene,
  Shape,
  SRGBColorSpace,
  Vector3,
  type WebGLRenderer,
} from "three";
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
import {
  fragmentColor,
  fragmentGlow,
  fragmentHeader,
  fragmentRoughness,
  vertexHeader,
  vertexPlacement,
  vertexPosition,
} from "./cubeShader";

const FORMATIONS = 6;
/** Radius of the Autonomys mark the cubes form. */
const MARK_RADIUS = 6;
/** Distance between cubes in the field around the glass jar. */
const FIELD_GAP = 2.35;
const TRAIN_LENGTH = 16;
const TRAIN_GAP = 2.35;

type Point = [x: number, y: number, z: number];
type Block = Mesh<BoxGeometry, MeshStandardMaterial>;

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
  /** Progress through the formations, 0 to 6. */
  f: number;
  time: number;
  delta: number;
  reducedMotion: boolean;
  /** Latest block number, or 0 without a reading. */
  height: number;
  /** Where the pointer meets the plane of the mark. */
  pointer: Vector3 | null;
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
  private readonly train: Block[] = [];
  private readonly trainGroup = new Group();
  private readonly uniforms = {
    uF: { value: 0 },
    uT: { value: 0 },
    uSize: { value: [0.045, 0.1, 0.8, 0.2, 0.13, 0.045, 0.045] },
    uDock: { value: 1 },
    uShow: { value: 1 },
    uMine: { value: 0 },
    uExtra: { value: 0 },
    uDir: { value: new Vector3(...YOUR_DIRECTION) },
    uPtr: { value: new Vector3() },
    uLive: { value: 0 },
  };
  private key = "";
  private mine = 0;
  private chainFitsOneCube = false;
  /** How far the visitor's cubes have landed, 0 to 1. */
  private dock = 1;
  private newest = 0;
  /** How far the train still has to move after a new block, 1 to 0. */
  private slide = 0;

  constructor(
    scene: Scene,
    private readonly font: string,
  ) {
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
        color: "#6fd0ea",
        emissive: "#1f7f9c",
        emissiveIntensity: 0.9,
        roughness: 0.3,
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
    this.group.add(this.cubes, this.jar, this.trainGroup);
    scene.add(this.group);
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
      this.geometry.instanceCount = 0;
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

    this.uniforms.uSize.value = [
      0.045,
      mark.pitch * MARK_RADIUS * 0.87,
      0.8,
      Math.min(0.42, 0.17 * Math.sqrt(5279 / total)),
      planetCubeSize(shown),
      (SQUARE_SIDE / columns) * 0.9,
      0.045,
    ];
    for (const places of this.places) places.needsUpdate = true;
    this.kind.needsUpdate = true;
    this.geometry.instanceCount = total;
    if (!first && mine !== mineBefore)
      this.dock = Math.min(this.dock, mine > mineBefore ? 0.35 : 0.7);

    const level = Math.max(0.01, Math.min(1, plan.chain));
    this.fill.scale.set(0.96, level * 0.96, 0.96);
    this.fill.position.y = -0.48 + level * 0.48;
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
  warm(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, height: number) {
    this.cubes.visible = this.jar.visible = this.trainGroup.visible = true;
    if (height >= TRAIN_LENGTH)
      for (let back = 0; back < TRAIN_LENGTH; back++) {
        const block = this.wagon(height, back);
        this.label(block, height - back, back === 0);
        renderer.initTexture(block.material.map!);
      }
    const count = this.geometry.instanceCount;
    this.geometry.instanceCount = Math.max(1, count);
    const culled: Group[] = [this.jar, this.trainGroup];
    const setCulling = (value: boolean) =>
      culled.forEach((group) =>
        group.traverse((part) => {
          part.frustumCulled = value;
        }),
      );
    setCulling(false);
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    setCulling(true);
    this.geometry.instanceCount = count;
  }

  /** Moves everything on. Returns true while something is still settling. */
  update({ f, time, delta, reducedMotion, height, pointer }: SwarmFrame) {
    const near = (chapter: number, width: number) =>
      clamp((width - Math.abs(f - chapter)) / (width * 0.5));
    const u = this.uniforms;
    u.uF.value = Math.max(0, Math.min(5.9999, f));
    u.uT.value = time;
    u.uLive.value = reducedMotion ? 0 : near(1, 0.9);

    const lift = u.uPtr.value;
    const follow = 1 - Math.exp(-7 * delta);
    if (pointer) {
      // Jump to the pointer while the lift is flat, then glide after it.
      const k = lift.z < 0.02 ? 1 : follow;
      lift.x += (pointer.x - lift.x) * k;
      lift.y += (pointer.z - lift.y) * k;
    }
    lift.z += ((pointer && !reducedMotion ? near(1, 0.7) : 0) - lift.z) * follow;

    u.uMine.value = clamp((f - 3.55) * 3) * clamp((5.9 - f) * 5);
    u.uExtra.value = near(2, 0.8);
    const landing = f > 3.4;
    if (!landing) this.dock = 0;
    else if (this.dock < 1)
      this.dock = reducedMotion ? 1 : Math.min(1, this.dock + delta * 0.75);
    u.uDock.value = this.dock;
    u.uShow.value = Math.min(1, f * 12, Math.max(0, (6 - f) * 6));
    this.cubes.visible =
      this.geometry.instanceCount > 0 && u.uShow.value > 0.001;

    const jar = near(2, 0.5);
    this.jar.visible = this.chainFitsOneCube && !!this.key && jar > 0;
    this.jar.scale.setScalar(0.8 * jar || 0.001);

    if (this.newest && height > this.newest && !reducedMotion) this.slide = 1;
    this.newest = height;
    this.slide =
      this.slide > 0.002 ? this.slide * (1 - Math.min(1, delta * 2.4)) : 0;
    const train = near(3, 0.7);
    this.trainGroup.visible = height >= TRAIN_LENGTH && train > 0;
    if (this.trainGroup.visible)
      for (let back = 0; back < TRAIN_LENGTH; back++) {
        const block = this.wagon(height, back);
        this.label(block, height - back, back === 0);
        block.position.set(0, 0, 8.5 - (back - this.slide) * TRAIN_GAP);
        block.scale.setScalar(
          Math.max(0.001, train * (back ? 1 : 1 - this.slide * 0.8)),
        );
        block.rotation.z = back ? 0 : this.slide * 1.6;
      }
    return (this.dock < 1 && landing) || this.slide > 0;
  }
}
