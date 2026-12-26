import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/**
 * Normals for a model that ships only positions: smooth across a surface,
 * sharp where faces meet at more than about 35 degrees. Larger faces count for
 * more: the simplified ring has sliver triangles whose slightly tilted normals
 * would otherwise leave blotches on its flat faces.
 */
function creased(source: BufferGeometry): BufferGeometry {
  const from = source.getAttribute("position");
  const index = source.getIndex()!;
  const count = index.count;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const faces = new Float32Array(count);
  const areas = new Float32Array(count / 3);
  const facesAt: number[][] = [];

  for (let i = 0; i < count; i++) {
    const vertex = index.getX(i);
    positions[i * 3] = from.getX(vertex);
    positions[i * 3 + 1] = from.getY(vertex);
    positions[i * 3 + 2] = from.getZ(vertex);
  }
  for (let i = 0; i < count; i += 3) {
    const o = i * 3;
    const ax = positions[o + 3] - positions[o];
    const ay = positions[o + 4] - positions[o + 1];
    const az = positions[o + 5] - positions[o + 2];
    const bx = positions[o + 6] - positions[o];
    const by = positions[o + 7] - positions[o + 1];
    const bz = positions[o + 8] - positions[o + 2];
    const x = ay * bz - az * by;
    const y = az * bx - ax * bz;
    const z = ax * by - ay * bx;
    const area = Math.hypot(x, y, z);
    const length = area || 1;
    areas[i / 3] = area;
    faces[i] = x / length;
    faces[i + 1] = y / length;
    faces[i + 2] = z / length;
    for (let k = 0; k < 3; k++) (facesAt[index.getX(i + k)] ??= []).push(i);
  }
  for (let i = 0; i < count; i++) {
    const own = i - (i % 3);
    let x = 0;
    let y = 0;
    let z = 0;
    for (const other of facesAt[index.getX(i)]) {
      const dot =
        faces[own] * faces[other] +
        faces[own + 1] * faces[other + 1] +
        faces[own + 2] * faces[other + 2];
      if (dot <= 0.82) continue;
      const area = areas[other / 3];
      x += faces[other] * area;
      y += faces[other + 1] * area;
      z += faces[other + 2] * area;
    }
    const length = Math.hypot(x, y, z) || 1;
    normals[i * 3] = x / length;
    normals[i * 3 + 1] = y / length;
    normals[i * 3 + 2] = z / length;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  return geometry;
}

/** The Autonomys ring, with its materials and their full opacity. */
export async function loadRing() {
  const { scene } = await new GLTFLoader().loadAsync("/models/ring.glb");
  const metal = { side: DoubleSide, transparent: true, fog: false };
  const blue = new MeshStandardMaterial({
    ...metal,
    color: "#4a86e8",
    metalness: 0.85,
    roughness: 0.18,
    emissive: "#1f4fc4",
    emissiveIntensity: 0.55,
  });
  const steel = new MeshStandardMaterial({
    ...metal,
    color: "#6d7690",
    metalness: 1,
    roughness: 0.38,
    // Bright enough to catch the light without glaring once glow is added.
    envMapIntensity: 0.7,
  });
  const deep = new MeshStandardMaterial({
    ...metal,
    color: "#10162a",
    metalness: 0.9,
    roughness: 0.4,
  });
  const screen = new MeshStandardMaterial({
    ...metal,
    color: "#0a1530",
    metalness: 0.3,
    roughness: 0.12,
    opacity: 0.82,
  });
  const materials: Record<string, MeshStandardMaterial> = {
    light_strip: blue,
    rin_base: deep,
    screen_handles: steel,
    screen,
    side_pattern: blue,
    middle_frame: steel,
    top_pattern: steel,
  };
  const ring = new Group();
  scene.updateMatrixWorld();
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const part = new Mesh(creased(node.geometry), materials[node.name] ?? steel);
    part.applyMatrix4(node.matrixWorld);
    ring.add(part);
    node.geometry.dispose();
  });
  return {
    ring,
    materials: [
      { material: blue, opacity: 1 },
      { material: steel, opacity: 1 },
      { material: deep, opacity: 1 },
      { material: screen, opacity: 0.82 },
    ],
  };
}
