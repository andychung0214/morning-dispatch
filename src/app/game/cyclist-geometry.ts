import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Point = [number, number, number];
// 沿 Y 軸排列的橢圓截面，依序為高度、左右半徑、前後半徑、前後偏移、左右偏移、顏色。
export type Section = [number, number, number, number?, number?, number?];
export const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const sides = [-1, 1] as const;
const origin: Point = [0, 0, 0];
const axis = vec(0, 1, 0);

/** 同一個關節的所有細節合併成單一網格，保留頂點色與各自的法線。 */
export class Parts {
  private readonly vertices: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly indices: number[] = [];

  private append(geometry: THREE.BufferGeometry, color: number, at: Point, tilt: Point) {
    const offset = this.vertices.length / 3;
    geometry.rotateX(tilt[0]).rotateY(tilt[1]).rotateZ(tilt[2]).translate(...at);
    const rgb = new THREE.Color(color);
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const tint = geometry.getAttribute('color');
    for (let i = 0; i < position.count; i++) {
      this.vertices.push(position.getX(i), position.getY(i), position.getZ(i));
      this.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      if (tint) this.colors.push(tint.getX(i), tint.getY(i), tint.getZ(i));
      else this.colors.push(rgb.r, rgb.g, rgb.b);
    }
    if (geometry.index) {
      for (const i of geometry.index.array) this.indices.push(offset + i);
    } else {
      for (let i = 0; i < position.count; i++) this.indices.push(offset + i);
    }
    geometry.dispose();
  }

  form(color: number, rows: Section[], at: Point = origin, tilt: Point = origin, steps = 16) {
    const geometry = new THREE.BufferGeometry();
    const vertices: number[] = [], colors: number[] = [], indices: number[] = [];
    for (const [height, width, depth, z = 0, x = 0, tint = color] of rows) {
      const rgb = new THREE.Color(tint);
      const offset = vertices.length / 3;
      for (let i = 0; i < steps; i++) {
        const angle = i * Math.PI * 2 / steps;
        vertices.push(x + width * Math.sin(angle), height, z + depth * Math.cos(angle));
        colors.push(rgb.r, rgb.g, rgb.b);
        if (offset > 0) {
          const a = offset + i, b = offset + (i + 1) % steps;
          indices.push(a - steps, b - steps, a, b - steps, b, a);
        }
      }
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    this.append(geometry, color, at, tilt);
  }

  oval(color: number, at: Point, size: Point, tilt: Point = origin, steps = 10) {
    this.append(new THREE.SphereGeometry(1, steps, Math.ceil(steps * 0.6)).scale(...size), color, at, tilt);
  }

  block(color: number, at: Point, size: Point, radius = 0, tilt: Point = origin) {
    this.append(radius > 0 ? new RoundedBoxGeometry(...size, 1, radius) : new THREE.BoxGeometry(...size), color, at, tilt);
  }

  rod(color: number, a: Point, b: Point, from: number, to = from, steps = 8) {
    const direction = vec(...b).sub(vec(...a));
    const geometry = new THREE.CylinderGeometry(to, from, direction.length(), steps, 1, true);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(axis, direction.normalize()));
    this.append(geometry, color, [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2], origin);
  }

  tube(color: number, points: Point[], radius: number, segments = points.length * 2, steps = 6) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => vec(...p)));
    this.append(new THREE.TubeGeometry(curve, segments, radius, steps), color, origin, origin);
  }

  hoop(color: number, at: Point, radius: number, thickness: number, segments = 32, steps = 5) {
    this.append(new THREE.TorusGeometry(radius, thickness, steps, segments), color, at, [0, Math.PI/2, 0]);
  }

  mesh(material: THREE.Material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
