import * as THREE from 'three';
import { VillaGeometry, type Point } from './villas-geometry';
import { villaRandom, type VillaSurface } from './villas-materials';

type Roof = 'hip' | 'gable' | 'flat';
interface Design {
  wall: number;
  wood: number;
  frame: number;
  roof: number;
  front: number;
  garage: number;
  leftRoof: Roof;
  rightRoof: Roof;
  upstairs: 'left' | 'right' | 'both';
}

const designs: Design[] = [
  { wall: 0xfff2d9, wood: 0xb57847, frame: 0x403b38, roof: 0x566570, front: -3.7,
    garage: -5.2, leftRoof: 'hip', rightRoof: 'hip', upstairs: 'left' },
  { wall: 0xf5f1e8, wood: 0xcc8a4f, frame: 0x383d3d, roof: 0x545657, front: -4.9,
    garage: -3.1, leftRoof: 'flat', rightRoof: 'flat', upstairs: 'both' },
  { wall: 0xffebcf, wood: 0x955432, frame: 0x423b39, roof: 0x9c5b43, front: -3.35,
    garage: -5.6, leftRoof: 'gable', rightRoof: 'hip', upstairs: 'left' },
  { wall: 0xe1d3c3, wood: 0x78533a, frame: 0x353f42, roof: 0x45535e, front: -3.25,
    garage: -4.5, leftRoof: 'hip', rightRoof: 'gable', upstairs: 'right' },
  { wall: 0xfffced, wood: 0x97633d, frame: 0x434747, roof: 0x444647, front: -4.05,
    garage: -5.7, leftRoof: 'flat', rightRoof: 'flat', upstairs: 'right' },
  { wall: 0xf2e6ce, wood: 0xd49b61, frame: 0x263235, roof: 0x465969, front: -5.05,
    garage: -3.55, leftRoof: 'gable', rightRoof: 'flat', upstairs: 'both' },
];

const rear = -13.55;
const level = 3.32;
const stone = 0xd2c7b4;

class House extends VillaGeometry {
  private readonly style: Design;
  private readonly random: () => number;
  private readonly mirrored: boolean;

  constructor(private readonly index: number) {
    super();
    this.style = designs[index];
    this.random = villaRandom(index + 194);
    this.mirrored = index % 2 === 1;
  }

  private room(x: number, y: number, front: number, width: number, height: number,
               type: VillaSurface = 'plaster'): void {
    const { wall, wood } = this.style;
    const paint = type === 'cedar' ? wood : type === 'stone' ? stone : wall;
    this.box(x, y, (front + rear) / 2, width, height, front - rear, paint, type, 0.69);
    if (!y) {
      this.box(x, 0, (front + rear) / 2, width + 0.04, 0.29, front - rear + 0.05,
        0xaba59b, 'stone', 0.45);
    }
  }

  private roof(x: number, y: number, front: number, width: number, shape: Roof): void {
    const { frame, roof, wall, wood } = this.style;
    const span = width + 1.04;
    const depth = front - rear + 1.24;
    const near = front + 0.72, far = near - depth;
    const left = x - span / 2, right = x + span / 2;
    const z = (near + far) / 2;
    this.box(x, y - 0.18, z, span - 0.14, 0.18, depth - 0.12, wood, 'cedar');
    if (shape === 'flat') {
      this.box(x, y, z, span, 0.27, depth, wall, 'plaster');
      this.box(x, y + 0.27, z, span + 0.04, 0.06, depth + 0.04, frame);
      return;
    }
    this.box(x, y, z, span, 0.14, depth, frame);
    const edge = y + 0.14;
    const hip = shape === 'hip';
    const cut = hip ? span / 2 : 0;
    const top = edge + (hip ? 1.32 : 2.18);
    const ridgeA: Point = [x, top, near - cut];
    const ridgeB: Point = [x, top, far + cut];
    const a: Point = [left, edge, near], b: Point = [right, edge, near];
    const c: Point = [right, edge, far], d: Point = [left, edge, far];
    for (const [start, end, r1, r2] of [[b, c, ridgeB, ridgeA], [d, a, ridgeA, ridgeB]]) {
      this.quad('tile', roof, start, end, r1, r2, [0, 0, depth / 2.35, span / 4.4], 1, cut / 2.35);
      if (!hip) this.quad('cedar', wood, end, start, r2, r1, [0, 0, depth / 2.35, span / 4.4]);
    }
    this.rafter(ridgeA, ridgeB, 0.18, frame);
    for (const [p, q, r] of [[a, b, ridgeA], [c, d, ridgeB]]) {
      if (hip) {
        this.quad('tile', roof, p, q, r, r, [0, 0, span / 2.35, span / 4.4], 1, span / 4.7);
      } else {
        const face = p === a ? front : rear;
        const cap: Point = [x, top, face];
        this.quad('plaster', wall, [p[0], edge, face], [q[0], edge, face], cap, cap,
          [0, 0, 2, 1], 0.92, 1);
      }
      this.rafter(p, r, 0.13, frame);
      this.rafter(q, r, 0.13, frame);
    }
    if (!hip) {
      this.box(x, edge, front + 0.05, 0.16, top - edge, 0.12, wood);
      this.box(x, edge + 0.68, front + 0.06, span * 0.65, 0.13, 0.12, wood);
    }
  }

  private window(x: number, y: number, z: number, width: number, height: number,
                 side = 0, panes = 3): void {
    const { frame } = this.style;
    const local = (u: number, v: number, distance: number): Point => side
      ? [x + side * distance, y + v, z - side * u]
      : [x + u, y + v, z + distance];
    const trim = (u: number, v: number, w: number, h: number, d: number, color: number) =>
      this.box(...local(u, v, 0.05), side ? d : w, h, side ? w : d, color);
    const left = -width / 2, right = width / 2;
    this.quad('glass', this.random() > 0.5 ? 0xe4eeff : 0xfff4e6,
      local(left, 0, 0.025), local(right, 0, 0.025),
      local(right, height, 0.025), local(left, height, 0.025),
      [this.random(), 0, width / 3.6, 1]);
    trim(0, -0.08, width + 0.18, 0.095, 0.25, frame);
    trim(0, height, width + 0.18, 0.1, 0.19, frame);
    for (let i = 0; i <= panes; i++) {
      trim(left + i * width / panes, 0, i === 0 || i === panes ? 0.1 : 0.055, height, 0.12, frame);
    }
    if (height > 2) trim(0, height - 0.37, width, 0.046, 0.1, frame);
  }

  private awning(x: number, y: number, z: number, width: number, depth: number): void {
    const { wood, frame } = this.style;
    this.box(x, y, z + depth / 2, width, 0.14, depth, wood, 'cedar');
    this.box(x, y + 0.14, z + depth / 2, width + 0.06, 0.095, depth + 0.06, frame);
    for (let u = -width / 2 + 0.25; u < width / 2; u += 0.74) {
      this.box(x + u, y - 0.1, z + depth / 2, 0.084, 0.13, depth - 0.04, wood);
    }
  }

  private balcony(x: number, y: number, z: number, width: number, depth: number): void {
    const { wall, frame, wood } = this.style;
    const front = z + depth;
    this.box(x, y - 0.22, z + depth / 2, width, 0.23, depth, wall, 'plaster');
    this.box(x, y, z + depth / 2, width, 0.06, depth, frame);
    this.box(x, y + 1.06, front - 0.07, width, 0.075, 0.14, frame);
    for (const side of [-1, 1]) {
      this.box(x + side * (width / 2 - 0.07), y, z + depth / 2, 0.14, 1.08, depth, wall, 'plaster');
    }
    if (this.index % 3 === 1) {
      this.box(x, y, front, width, 0.85, 0.15, wall, 'plaster');
      for (let i = -2; i <= 2; i++) this.box(x + i * width / 5, y + 0.85, front, 0.06, 0.22, 0.07, frame);
    } else {
      const count = Math.ceil(width / 0.2);
      const timber = this.index % 2 === 0;
      this.box(x, y + 0.12, front - 0.07, width, 0.08, 0.07, frame);
      for (let i = 1; i < count; i++) {
        this.box(x - width / 2 + i * width / count, y + 0.16, front - 0.07,
          timber ? 0.112 : 0.045, 0.9, 0.075, timber ? wood : frame);
      }
    }
    this.planter(x + width * 0.24, y + 0.06, front - 0.48, 1.38);
  }

  private lamp(x: number, y: number, z: number): void {
    this.box(x, y, z + 0.04, 0.18, 0.39, 0.12, 0x3b3532);
    this.box(x, y + 0.04, z + 0.12, 0.15, 0.31, 0.09, 0xffecc1);
    for (const v of [0, 0.35]) this.box(x, y + v, z + 0.1, 0.21, 0.045, 0.22, 0x332e2d);
  }

  private foyer(): void {
    const { frame, wood, wall } = this.style;
    const z = -5.65;
    this.room(0.25, 0, z, 4.5, 2 * level, this.index % 2 ? 'cedar' : 'stone');
    this.box(0, 0.32, z + 0.07, 1.5, 2.49, 0.14, frame);
    this.box(0, 0.34, z + 0.15, 1.31, 2.37, 0.09, wood, 'cedar');
    this.box(0.45, 1, z + 0.26, 0.039, 0.97, 0.078, 0xdbb778);
    this.window(1.21, 0.46, z, 0.51, 2.25, 0, 1);
    this.lamp(-1.07, 1.74, z);
    this.awning(0.05, 2.98, z, 3.67, 1.82);
    for (const u of [-1.57, 1.63]) this.box(u, 0.32, z + 1.51, 0.145, 2.65, 0.145, frame);
    this.box(0, 0, z + 0.98, 3.54, 0.34, 1.98, stone, 'stone');
    this.box(0, 0, z + 2.21, 2.25, 0.17, 0.52, stone, 'stone');
    this.window(0.25, 3.92, z, 3.58, 2.01);
    this.box(0.25, 6.49, (rear + z) / 2, 5.34, 0.33, z - rear + 1.03, wall, 'plaster');
    this.box(0.25, 6.82, (rear + z) / 2, 5.39, 0.06, z - rear + 1.05, frame);
    if (this.index % 2 === 0) {
      for (let i = 0; i < 8; i++) this.box(-1.55 + i * 0.15, 3.58, z + 0.29, 0.075, 2.9, 0.22, wood);
    }
  }

  private livingRoom(): void {
    const { front, upstairs, leftRoof, frame, wood } = this.style;
    const twoFloors = upstairs !== 'right';
    this.room(-5.2, 0, front, 6.4, level, this.index === 4 ? 'cedar' : 'plaster');
    this.window(-5.2, 0.56, front, 4.93, 2.1, 0, 4);
    this.window(-8.4, 0.89, front - 2.1, 2.82, 1.7, -1);
    this.window(-8.4, 1.45, front - 6.72, 2.22, 0.9, -1, 2);
    this.box(-5.2, 0.05, front + 0.59, 5.86, 0.35, 1.18, wood, 'cedar');
    this.box(-8.13, 0, front + 0.12, 0.089, twoFloors ? 6.55 : 3.23, 0.092, frame);
    this.box(-8.49, 0.08, rear + 0.26, 0.091, twoFloors ? 6.55 : 3.2, 0.092, frame);
    this.awning(-8.45, 2.76, front - 3.67, 0.24, 3.13);
    if (twoFloors) {
      const setback = this.index === 1 ? 0.62 : 0;
      const upper = front - setback;
      this.room(-5.2, level, upper, 6.4, level, this.index === 1 || this.index === 5 ? 'cedar' : 'plaster');
      this.window(-5.2, 3.65, upper, 4.36, 2.31, 0, 4);
      this.window(-8.4, 4.21, upper - 2.5, 3.21, 1.55, -1, 3);
      this.window(-8.4, 4.15, upper - 6.67, 2.38, 1.71, -1, 2);
      this.balcony(-5.2, level, upper, 6.47, 1.32 + setback);
      this.roof(-5.2, 2 * level, upper, 6.4, leftRoof);
    } else {
      this.roof(-5.2, level, front, 6.4, leftRoof);
    }
    if (this.index === 2 || this.index === 4) {
      for (const x of [-7.75, -2.65]) this.box(x, 0.37, front + 1.02, 0.14, 2.79, 0.14, wood);
    }
  }

  private garage(): void {
    const { garage: z, upstairs, rightRoof, frame, wood } = this.style;
    const cladding = this.index % 2 === 1 ? 'stone' : 'plaster';
    this.room(5.4, 0, z, 5.8, level, cladding);
    this.box(5.4, 0, z + 0.034, 4.89, 2.74, 0.12, frame);
    const painted = this.index === 1 || this.index === 3;
    const door = painted ? (this.index === 1 ? 0x687276 : 0xded7c6) : wood;
    this.box(5.4, 0.1, z + 0.098, 4.66, 2.52, 0.06, door, painted ? 'metal' : 'cedar');
    const sections = this.index % 3 === 1 ? 10 : 6;
    for (let i = 1; i < sections; i++) {
      this.box(5.4, i * 2.58 / sections, z + 0.132, 4.66, 0.021, 0.02, frame);
    }
    if (this.index % 3 === 2) {
      for (let i = -2; i <= 2; i++) {
        this.window(5.4 + i * 0.88, 2.26, z + 0.13, 0.63, 0.21, 0, 1);
      }
    }
    this.box(8.42, 0, z - 0.15, 0.1, upstairs === 'left' ? 3.2 : 6.57, 0.11, frame);
    this.lamp(2.75, 1.84, z);
    this.lamp(8.06, 1.84, z);
    this.window(8.3, 1.63, z - 3.47, 3.26, 0.89, 1, 3);
    if (upstairs !== 'left') {
      const upper = z - 0.25;
      this.room(5.4, level, upper, 5.8, level, this.index === 3 ? 'cedar' : 'plaster');
      this.window(5.4, 3.8, upper, 4.3, 2.04, 0, 4);
      this.window(8.3, 4.04, upper - 2.55, 3.43, 1.8, 1);
      this.window(8.3, 4.21, upper - 6.74, 1.85, 1.53, 1, 2);
      if (this.index === 5) this.awning(5.4, 2.99, z, 5.89, 1.05);
      else this.balcony(5.4, level, upper, 5.84, 1.23);
      this.roof(5.4, 2 * level, upper, 5.8, rightRoof);
    } else {
      this.roof(5.4, level, z, 5.8, rightRoof);
    }
  }

  private shrub(x: number, y: number, z: number, width: number, height: number, kind: number): void {
    const orientation = this.random() * Math.PI;
    for (let i = 0; i < 4; i++) {
      const angle = orientation + i * Math.PI / 4;
      const u = Math.cos(angle) * width / 2;
      const v = Math.sin(angle) * width / 2;
      const top = y + height * (0.87 + this.random() * 0.13);
      const tint = i % 2 ? 0xfcf8e2 : 0xdeefa9;
      this.quad('plants', tint, [x - u, y, z - v], [x + u, y, z + v],
        [x + u - v * 0.18, top, z + v + u * 0.18], [x - u - v * 0.18, top, z - v + u * 0.18],
        [(kind % 2) * 0.5 + 0.004, kind < 2 ? 0.504 : 0.004, 0.492, 0.492], 0.46);
    }
  }

  private planter(x: number, y: number, z: number, width: number): void {
    this.box(x, y, z, width, 0.36, 0.54, 0xb6805c, 'plaster');
    this.box(x, y + 0.32, z, width + 0.05, 0.09, 0.58, 0xd4a284);
    this.box(x, y + 0.405, z, width - 0.09, 0.03, 0.48, 0x4e392e);
    for (let i = -1; i <= 1; i++) {
      this.shrub(x + i * width * 0.31, y + 0.34, z, width * 0.52,
        0.64 + this.random() * 0.32, 1 + this.index % 3);
    }
  }

  private fence(): void {
    const { wood, wall, frame } = this.style;
    const material = this.index % 2 === 0 ? 'stone' : 'plaster';
    const tint = material === 'stone' ? stone : wall;
    const timber = this.index % 3 !== 1;
    const height = timber ? 0.72 : 1.08;
    for (const [x, width] of [[-5.48, 8.7], [1.98, 1.76], [8.91, 1.84]]) {
      this.box(x, 0, -0.37, width, height, 0.3, tint, material, 0.54);
      this.box(x, height, -0.37, width + 0.03, 0.075, 0.34, frame);
      if (timber) {
        for (let i = 0; i < 4; i++) this.box(x, 0.85 + i * 0.14, -0.34, width, 0.095, 0.05, wood);
      }
    }
    for (const x of [-9.63, -7.1, -4.45, -1.44, 1.34, 2.67, 8.2, 9.63]) {
      const post = Math.abs(x) < 1.6;
      const h = post ? 1.65 : timber ? 1.38 : 1.22;
      const w = post ? 0.78 : 0.39;
      this.box(x, 0, -0.36, w, h, 0.51, tint, material, 0.62);
      this.box(x, h, -0.36, w + 0.045, 0.08, 0.56, frame);
    }
    const u = (this.index % 2) * 0.5 + 0.015;
    const v = 1 - (Math.floor(this.index / 2) + 1) * 160 / 512;
    this.box(-1.44, 1.03, -0.092, 0.55, 0.35, 0.044, 0x655840);
    this.quad('plate', 0xffffff, [-1.7, 1.04, -0.068], [-1.18, 1.04, -0.068],
      [-1.18, 1.37, -0.068], [-1.7, 1.37, -0.068],
      [this.mirrored ? u + 0.47 : u, v, this.mirrored ? -0.47 : 0.47, 160 / 512]);
    this.lamp(1.34, 1.73, -0.36);
  }

  private grounds(): void {
    const { garage } = this.style;
    this.box(0, -0.16, -7.44, 19.94, 0.19, 14.84, 0x768b44, 'plaster');
    for (let i = 0; i < 6; i++) this.box(0, 0.03, -0.27 - i * 0.52, 1.83, 0.046, 0.49,
      i % 2 ? 0xd8d0c2 : 0xc6beb3, 'plaster');
    for (let i = 0; i < 3; i++) {
      this.box(3.74 + i * 1.65, 0.03, garage / 2, 1.59, 0.036, -garage,
        i === 1 ? 0xc9c4b9 : 0xd5cfc4, 'plaster');
    }
    for (let i = 0; i < 9; i++) {
      this.shrub(-8.82 + i * 0.91, 0.04, -1.28, 1.53, 1.43 + this.random() * 0.91,
        i % 2 ? 0 : 1 + this.index % 3);
    }
    for (const side of [-1, 1]) {
      this.box(side * 9.01, 0.03, -7.83, 1.84, 0.12, 13.68, 0x555036, 'plaster');
      for (let i = 0; i < 7; i++) {
        this.shrub(side * 9.03, 0.03, -1.94 - i * 1.79, 1.79, 1.47 + this.random() * 1.51, 0);
        this.shrub(side * 9.32, 0.12, -1.28 - i * 1.83, 1.21,
          0.88 + this.random() * 0.86, 1 + this.index % 3);
      }
    }
    this.planter(1.92, 0.04, -1.42, 1.09);
    this.planter(-1.73, 0.05, -3.12, 1.07);
    this.fence();
  }

  make(): THREE.Group {
    this.grounds();
    this.foyer();
    this.livingRoom();
    this.garage();
    const root = this.group(this.mirrored);
    root.name = 'Villa ' + (this.index + 1);
    return root;
  }
}

/** 六種房型共用材質。入口朝 +Z，宅地前緣位於 z=0。 */
export function createVilla(index: number): THREE.Group {
  return new House(index % designs.length).make();
}
