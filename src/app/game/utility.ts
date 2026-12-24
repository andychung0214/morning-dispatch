import * as THREE from 'three';
import { Parts, type Point } from './cyclist-geometry';

const steel = 0x737c7b;
const zinc = 0xb4bab4;
const paint = 0xf7f5e9;
const cable = 0x242629;
const hardware = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.32, roughness: 0.51 });
const matte = new THREE.MeshLambertMaterial({ vertexColors: true });
const reflector = new THREE.MeshBasicMaterial({ vertexColors: true });

let poleModel: THREE.Group | undefined;
let railModel: THREE.Group | undefined;

/** 右側路燈與配電線。電線兩端高度相同，跨距 27 公尺。 */
export function utilityPole(): THREE.Group {
  if (poleModel) return poleModel.clone();
  const pole = new Parts();
  const fittings = new Parts();
  const lines = new Parts();
  const glass = new Parts();

  pole.form(0xa8a69e, [
    [0, 0.192, 0.192, 0, 0, 0x676965], [0.32, 0.18, 0.18, 0, 0, 0x83847f],
    [2.3, 0.16, 0.16], [10.1, 0.105, 0.105], [10.12, 0.001, 0.001],
  ], undefined, undefined, 12);
  // 防撞警示帶、金屬束環與桿號牌。
  for (let i = 0; i < 8; i++) {
    const y = 0.34 + i * 0.125;
    pole.rod(i % 2 ? 0x292e2c : 0xf2b944, [0, y, 0], [0, y + 0.125, 0], 0.183, 0.183, 12);
  }
  for (const y of [0.34, 1.34, 1.94, 2.25, 4.73, 5.49, 6.37, 7.78, 8.58, 9.72]) {
    const radius = 0.196 - 0.007 * y;
    fittings.rod(steel, [0, y, 0], [0, y + 0.06, 0], radius, radius, 12);
  }
  fittings.block(0x315766, [-0.17, 2.12, 0], [0.035, 0.36, 0.18]);
  for (const y of [2.02, 2.08, 2.21]) {
    fittings.block(paint, [-0.19, y, 0], [0.006, 0.024, 0.12]);
  }
  fittings.rod(zinc, [0.06, 0, 0.18], [0.06, 4.25, 0.18], 0.027);
  fittings.block(steel, [0.05, 4.36, 0.195], [0.26, 0.38, 0.16]);
  fittings.block(zinc, [0.05, 4.36, 0.28], [0.24, 0.35, 0.02]);

  // 弧形懸臂、斜撐與燈罩。
  fittings.tube(steel, [[-0.08, 5.52, 0], [-0.54, 5.8, 0],
    [-1.23, 6.03, 0], [-2.03, 6.12, 0]], 0.055, 8, 8);
  fittings.rod(steel, [-0.09, 4.76, 0], [-1.24, 6.02, 0], 0.025);
  fittings.oval(steel, [-2.24, 6.12, 0], [0.48, 0.115, 0.225], undefined, 12);
  fittings.oval(zinc, [-2.24, 6.08, 0], [0.51, 0.055, 0.24], undefined, 12);
  glass.oval(0xfff3d5, [-2.29, 6.035, 0], [0.37, 0.057, 0.175]);

  // 變壓器及其接線。
  fittings.block(steel, [0.37, 7.84, 0], [0.94, 0.12, 0.24]);
  fittings.rod(steel, [0, 7.15, 0], [0.69, 7.8, 0], 0.034);
  fittings.rod(0x929c98, [0.55, 7.88, 0], [0.55, 8.8, 0], 0.295, 0.295, 12);
  for (const y of [7.94, 8.73, 8.81]) {
    fittings.rod(steel, [0.55, y, 0], [0.55, y + 0.055, 0], 0.325, 0.325, 12);
  }
  fittings.oval(zinc, [0.55, 8.86, 0], [0.324, 0.045, 0.324]);
  for (const z of [-0.13, 0.13]) {
    fittings.rod(paint, [0.55, 8.88, z], [0.55, 9.08, z], 0.066, 0.044);
    lines.tube(cable, [[0.55, 9.07, z], [0.86, 9.3, z], [1.09, 10.02, 0]], 0.015);
  }

  const span = (x: number, y: number, sag: number, radius: number) => {
    const points: Point[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      points.push([x, y - 4 * sag * t * (1 - t), -27 * t]);
    }
    lines.tube(cable, points, radius, 16, 5);
  };
  fittings.block(steel, [0, 9.74, 0], [2.5, 0.106, 0.12]);
  for (const x of [-1.09, -0.35, 1.09]) {
    fittings.rod(steel, [0, 9.04, 0], [x, 9.74, 0], 0.025);
    fittings.rod(0xd0dbcf, [x, 9.76, 0], [x, 10.03, 0], 0.058);
    for (const y of [9.88, 9.98]) {
      fittings.rod(0x91a69f, [x, y, 0], [x, y + 0.038, 0], 0.102);
    }
    span(x, 10.02, 0.89 + x * 0.07, 0.017);
  }
  for (const [x, y, sag] of [[-0.42, 7.22, 0.62], [0.28, 7.22, 0.74], [0.22, 6.39, 0.51]]) {
    fittings.block(steel, [x / 2, y, 0], [Math.abs(x) + 0.12, 0.068, 0.09]);
    span(x, y, sag, 0.025);
  }
  const wires = lines.mesh(matte);
  const light = glass.mesh(reflector);
  wires.castShadow = light.castShadow = light.receiveShadow = false;
  poleModel = new THREE.Group();
  poleModel.add(pole.mesh(matte), fittings.mesh(hardware), wires, light);
  return poleModel.clone();
}

/** 海側護欄由 z = 0 延伸至 -9，鋼板正面朝向 +X。 */
export function rail(): THREE.Group {
  if (railModel) return railModel.clone();
  const fence = new Parts();
  const lens = new Parts();

  // 以折彎斷面呈現波浪狀鋼板，明暗會隨日照變化。
  const profile = [
    [0.114, 0.418], [0.114, 0.45], [0.188, 0.50], [0.188, 0.535],
    [0.114, 0.586], [0.114, 0.609], [0.188, 0.658], [0.188, 0.694],
    [0.114, 0.744], [0.114, 0.774],
  ];
  for (let i = 1; i < profile.length; i++) {
    const [x, y] = profile[i - 1], [u, v] = profile[i];
    const angle = -Math.atan2(u - x, v - y);
    fence.block(paint, [(x + u) / 2, (y + v) / 2, -4.5],
      [0.012, Math.hypot(u - x, v - y) + 0.005, 9], 0, [0, 0, angle]);
  }
  for (const z of [-1.5, -4.5, -7.5]) {
    fence.rod(0xdedfd8, [0, 0, z], [0, 0.742, z], 0.077);
    fence.block(0xbec4bf, [0, 0.032, z], [0.22, 0.064, 0.22]);
    fence.oval(paint, [0, 0.742, z], [0.081, 0.025, 0.081], undefined, 8);
    fence.block(zinc, [0.075, 0.596, z], [0.076, 0.24, 0.14]);
    for (const offset of [-0.047, 0.047]) {
      fence.oval(steel, [0.126, 0.597, z + offset], [0.016, 0.018, 0.018], undefined, 6);
    }
  }
  fence.block(paint, [0.036, 0.82, -4.5], [0.037, 0.19, 0.08]);
  fence.oval(steel, [0.04, 0.93, -4.5], [0.084, 0.084, 0.042]);
  lens.oval(0xffae27, [0.04, 0.93, -4.466], [0.067, 0.067, 0.019]);
  const amber = lens.mesh(reflector);
  amber.castShadow = amber.receiveShadow = false;
  railModel = new THREE.Group();
  railModel.add(fence.mesh(hardware), amber);
  return railModel.clone();
}
