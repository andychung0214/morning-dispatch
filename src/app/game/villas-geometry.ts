import * as THREE from 'three';
import { villaPalette, type VillaSurface } from './villas-materials';

export type Point = [number, number, number];
type Rectangle = [number, number, number, number];

class Faces {
  readonly positions: number[] = [];
  readonly uvs: number[] = [];
  readonly colors: number[] = [];
  readonly indices: number[] = [];

  mesh(material: THREE.Material): THREE.Mesh {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }
}

// 直接依材質累積靜態四邊形，欄杆、窗框等細部不需個別繪製。
export class VillaGeometry {
  private readonly surfaces = new Map<VillaSurface, Faces>();
  private readonly tint = new THREE.Color();

  quad(type: VillaSurface, color: number, a: Point, b: Point, c: Point, d: Point,
       [u, v, w, h]: Rectangle = [0, 0, 1, 1], base = 1, inset = 0): void {
    let faces = this.surfaces.get(type);
    if (!faces) {
      faces = new Faces();
      this.surfaces.set(type, faces);
    }
    const index = faces.positions.length / 3;
    faces.positions.push(...a, ...b, ...c, ...d);
    const { r, g, b: blue } = this.tint.setHex(color);
    for (const multiplier of [base, base, 1, 1]) {
      faces.colors.push(r * multiplier, g * multiplier, blue * multiplier);
    }
    faces.uvs.push(u, v, u + w, v, u + w - inset, v + h, u + inset, v + h);
    faces.indices.push(index, index + 1, index + 2, index, index + 2, index + 3);
  }

  // x、z 位於底面中央，y 為底面高度。紋理依世界座標中的公尺數換算。
  box(x: number, y: number, z: number, width: number, height: number, depth: number,
      color: number, type: VillaSurface = 'metal', shade = 0.88): void {
    const x0 = x - width / 2, x1 = x + width / 2;
    const z0 = z - depth / 2, z1 = z + depth / 2;
    const y1 = y + height;
    const a: Point = [x0, y, z1], b: Point = [x1, y, z1];
    const c: Point = [x1, y, z0], d: Point = [x0, y, z0];
    const e: Point = [x0, y1, z1], f: Point = [x1, y1, z1];
    const g: Point = [x1, y1, z0], h: Point = [x0, y1, z0];
    const scale = type === 'stone' ? 1.85 : type === 'cedar' ? 2.45 : 3;
    const w = width / scale, t = height / scale, l = depth / scale;
    this.quad(type, color, a, b, f, e, [0, 0, w, t], shade);
    this.quad(type, color, b, c, g, f, [0, 0, l, t], shade);
    this.quad(type, color, c, d, h, g, [0, 0, w, t], shade);
    this.quad(type, color, d, a, e, h, [0, 0, l, t], shade);
    this.quad(type, color, e, f, g, h, [0, 0, w, l]);
    if (y > 0.1) this.quad(type, color, d, c, b, a, [0, 0, w, l]);
  }

  rafter(from: Point, to: Point, size: number, color: number): void {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const along = end.clone().sub(start).normalize();
    const width = new THREE.Vector3(0, 1, 0).cross(along).setLength(size / 2);
    const height = along.clone().cross(width);
    const point = (center: THREE.Vector3, x: number, y: number): Point =>
      center.clone().addScaledVector(width, x).addScaledVector(height, y).toArray();
    const profile = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) {
      const [x, y] = profile[i], [u, v] = profile[(i + 1) % 4];
      this.quad('metal', color, point(start, x, y), point(start, u, v),
        point(end, u, v), point(end, x, y));
    }
  }

  group(mirrored: boolean): THREE.Group {
    const palette = villaPalette();
    const root = new THREE.Group();
    for (const [name, faces] of this.surfaces) {
      const mesh = faces.mesh(palette[name]);
      mesh.name = name;
      if (mirrored) mesh.scale.x = -1;
      mesh.castShadow = name !== 'glass' && name !== 'plate';
      mesh.receiveShadow = true;
      root.add(mesh);
    }
    return root;
  }
}
