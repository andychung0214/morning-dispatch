import * as T from 'three';
import { bend, yaw } from './path';
import { createTree } from './trees';
import { villaRandom } from './villas-materials';

const tau = Math.PI * 2;
type Point = T.Vector3;
let stone: T.MeshLambertMaterial | undefined;

function sandstone() {
  if (stone) return stone;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rng = villaRandom(451);
  const pixels = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const v = y + 3.5 * Math.sin(tau * x / 256) + 1.7 * Math.sin(tau * (x - y) / 64);
      const stratum = Math.sin(v * tau / 32) + Math.sin(v * tau / 8);
      const value = 207 + rng() * 50 + stratum * 11 - (stratum < -1.52 ? 32 : 0);
      const p = 4 * (y * 256 + x);
      pixels.data[p] = pixels.data[p + 1] = pixels.data[p + 2] = value;
      pixels.data[p + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return stone = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide });
}

class Batch {
  private positions: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];
  private faces: number[] = [];
  private normals: number[] = [];

  get count() { return this.positions.length / 3; }

  vertex(p: Point, color: T.Color, u = (p.x + p.z) * 0.47, v = p.y * 0.52, normal?: Point) {
    this.positions.push(p.x, p.y, p.z);
    this.colors.push(color.r, color.g, color.b);
    this.uvs.push(u, v);
    if (normal) this.normals.push(normal.x, normal.y, normal.z);
  }

  quad(a: number, b: number, c: number, d: number) {
    this.faces.push(a, b, c, a, c, d);
  }

  mesh(material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.faces);
    if (this.normals.length) g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    else g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.receiveShadow = true;
    return m;
  }
}

// 距離邊緣、海拔、岩層顏色。靠近水線處的玄武岩較暗。
const ledge = [
  [-0.17, 0.085, 0x7b8347], [0.56, 0.15, 0x889548], [0.92, -0.14, 0x788045],
  [1.18, -0.83, 0xa89e86], [1.09, -1.31, 0x524e46], [1.77, -1.54, 0xb5ad9d],
  [2.01, -2.5, 0x78746d], [1.94, -2.88, 0x534f4b], [2.79, -3.18, 0x9d998e],
  [3.09, -4.62, 0x767677], [3.86, -5.4, 0x464c4a],
];

/** 直接採用道路的世界座標。每段只需兩個網格，海側別墅另加一棵黑松。 */
export function coast(at: number, villa: boolean): T.Group {
  const group = new T.Group();
  const rng = villaRandom(741 + at * 137);
  const rocks = new Batch();
  const scrub = new Batch();
  const leafMaterial = (createTree('hedge').children[0] as T.Mesh<T.BufferGeometry, T.Material>).material;

  function bush(base: Point, width: number, height: number) {
    const tint = new T.Color().setRGB(1.12 + rng() * 0.48, 1.02 + rng() * 0.32, 0.72 + rng() * 0.25);
    for (let i = 0; i < 10; i++) {
      const tile = Math.floor(rng() * 4);
      const angle = i * 2.4 + rng() * 0.5;
      const dir = new T.Vector3(Math.sin(angle), 0, Math.cos(angle));
      const side = new T.Vector3(dir.z, 0, -dir.x);
      const center = base.clone().addScaledVector(dir, width * rng() * 0.33);
      const first = scrub.count;
      const h = height * (0.59 + rng() * 0.62);
      for (let j = 0; j < 4; j++) {
        const u = j % 2, v = Math.floor(j / 2);
        const p = center.clone().addScaledVector(side, (u - 0.5) * width);
        p.y += (v - 0.13) * h;
        p.addScaledVector(dir, v * width * 0.18);
        const n = dir.clone().addScaledVector(side, u - 0.5);
        n.y = 0.6 + v;
        scrub.vertex(p, tint.clone().multiplyScalar(0.31 + v * 0.98),
          (tile % 2 + u) / 2, (Math.floor(tile / 2) + v) / 2, n.normalize());
      }
      scrub.quad(first, first + 1, first + 3, first + 2);
    }
  }

  // 同一個曲面網格容納稜角岩塊與步道暖光矮燈，避免每個細節各自繪製。
  function solid(p: Point, profile: number[][], scale: number, facets: number, rough: boolean) {
    const spin = rough ? rng() * tau : Math.PI / 4;
    for (let ring = 0; ring < profile.length; ring++) {
      const [y, radius, hex] = profile[ring];
      const start = rocks.count;
      for (let i = 0; i < facets; i++) {
        const a = spin + i * tau / facets;
        const r = scale * radius * (rough ? 0.74 + rng() * 0.46 : 1);
        const vertex = p.clone();
        vertex.x += Math.sin(a) * r;
        vertex.z += Math.cos(a) * r;
        vertex.y += scale * (y + (rough ? rng() * 0.26 : 0));
        const color = new T.Color(hex).multiplyScalar(hex === 0xffcf79 ? 2.4 : rough ? 0.76 + rng() * 0.43 : 1);
        rocks.vertex(vertex, color);
        if (ring) {
          const j = (i + 1) % facets;
          rocks.quad(start - facets + i, start - facets + j, start + j, start + i);
        }
      }
    }
  }

  // 左側別墅的地基跟隨房屋方向，沿三個臨海面連續包覆岩層。
  const angle = yaw(at), sin = Math.sin(angle), cos = Math.cos(angle);
  const house = (along: number, depth: number, y: number) =>
    new T.Vector3(bend(at) - 6.24 - sin * along - cos * depth, y, -at - cos * along + sin * depth);
  const outer = (t: number, radius: number, y: number) => {
    if (t < 16) return house(-10 - radius, t + 0.28, y);
    if (t < 18) return house(-10 - (18 - t) * radius / 2, 16.28 + (t - 16) * radius / 2, y);
    if (t <= 38) return house(t - 28, 16.28 + radius, y);
    if (t <= 40) return house(10 + (t - 38) * radius / 2, 16.28 + (40 - t) * radius / 2, y);
    return house(10 + radius, 56.28 - t, y);
  };
  const road = (t: number, radius: number, y: number) => {
    const s = at - 13.5 + t;
    return new T.Vector3(bend(s) - 6.35 - radius, y, -s);
  };
  const edge = villa ? outer : road;
  const end = villa ? 56 : 27;
  let previousRow = 0;
  for (let i = 0; i <= end; i++) {
    // 一般路段在首尾固定斷面，前後兩塊地形共用相同的邊界。
    const variation = i === 0 || i === end ? 0 : 1;
    const bulge = (rng() - 0.25) * variation;
    const row = rocks.count;
    for (let j = 0; j < ledge.length; j++) {
      const [radius, y, hex] = ledge[j];
      const amp = variation * Math.min(j * 0.18, 1);
      const offset = radius + amp * (bulge + rng() * 0.51);
      const p = edge(i, offset, y + amp * (rng() - 0.5) * 0.54);
      const n = rocks.count;
      rocks.vertex(p, new T.Color(hex).multiplyScalar(0.81 + rng() * 0.35));
      if (i && j) rocks.quad(previousRow + j - 1, n - 1, n, previousRow + j);
    }
    previousRow = row;
    if (i === end) break;
    if (rng() < 0.71 || villa) {
      const tall = villa && i > 2 && i < 54;
      bush(edge(i + rng(), 0.55, 0.09), 1.14 + rng() * 0.74, tall ? 0.98 + rng() * 1.12 : 0.43 + rng() * 0.83);
    }
    if (i % 2 === 0) {
      solid(edge(i + rng(), 2.96 + rng() * 1.7, -5.23),
        [[-0.55, 1.02, 0x56595a], [0.39, 0.94, 0x777575], [0.71, 0.52, 0x979287], [0.77, 0, 0xb1aa94]],
        0.79 + rng() * 1.52, 6, true);
    }
    if (rng() < (villa ? 0.64 : 0.31)) {
      const depth = rng() * 2.8;
      const t = i + rng();
      const scale = 0.71 + rng() * 0.82;
      solid(edge(t, 0.61 + depth * 0.58, -0.91 - depth),
        [[-1.37, 0.4, 0x47463e], [-0.69, 1.07, 0x666664], [0.28, 0.85, 0x8f8777],
          [0.57, 0.48, 0xb3a994], [0.61, 0, 0xa2a280]], scale, 6, true);
      if (depth < 0.92) {
        bush(edge(t, 0.93 + depth * 0.58, -0.93 - depth + scale * 0.61),
          1.15 + rng() * 0.67, 0.57 + rng() * 0.51);
      }
    }
  }
  for (const t of villa ? [4, 51] : [6, 20]) {
    solid(edge(t, 0.23, 0.08), [
      [0, 0.175, 0x373d3e], [0.12, 0.15, 0x43474a], [0.61, 0.11, 0x373d3e],
      [0.64, 0.135, 0xffcf79], [0.82, 0.135, 0xffcf79], [0.84, 0.20, 0x41494b],
      [0.91, 0.125, 0x42504d], [0.93, 0, 0x4d5550],
    ], 1, 4, false);
  }
  if (villa) {
    const pine = createTree('pine');
    pine.position.copy(house(-8.9, 16.39, 0.12));
    pine.rotation.y = rng() * tau;
    pine.scale.setScalar(0.85 + rng() * 0.29);
    group.add(pine);
  }
  group.add(rocks.mesh(sandstone()), scrub.mesh(leafMaterial));
  return group;
}
