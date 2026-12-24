import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Parts } from './cyclist-geometry';
import type { Parcel } from './run';

const red = 0xf2381c;
const orange = 0xff5424;
const darkRed = 0x9b2117;
const steel = 0x8e908b;
const ink = 0x251d1b;
const white = 0xfff9e9;
const tau = Math.PI * 2;

type Painter = (ctx: CanvasRenderingContext2D) => void;

// 紋理左上角留白給純頂點色零件，將標籤與本體合成一次繪製。
function assemble(parts: Parts, labels: THREE.BufferGeometry[], paint: Painter, gloss: number): THREE.Group {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 512, 512);
  paint(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshPhongMaterial({
    map, vertexColors: true, specular: 0x686058, shininess: gloss,
  });
  const mesh = parts.mesh(material);
  const body = mesh.geometry;
  const count = body.getAttribute('position').count;
  const uv = new THREE.BufferAttribute(new Float32Array(count * 2), 2);
  for (let i = 0; i < count; i++) uv.setXY(i, 0.095, 0.905);
  body.setAttribute('uv', uv);
  for (const label of labels) {
    const colors = new Float32Array(label.getAttribute('position').count * 3);
    label.setAttribute('color', new THREE.BufferAttribute(colors.fill(1), 3));
  }
  mesh.geometry = mergeGeometries([body, ...labels]);
  for (const geometry of [body, ...labels]) geometry.dispose();
  const root = new THREE.Group();
  root.add(mesh);
  return root;
}

function labelUV(geometry: THREE.BufferGeometry, x: number, y: number, w: number, h: number) {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (x + uv.getX(i) * w) / 512, 1 - (y + (1 - uv.getY(i)) * h) / 512);
  }
  return geometry;
}

function postalMarks(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#f2381c';
  ctx.fillRect(0, 108, 512, 404);
  ctx.fillStyle = '#fff5d9';
  ctx.fillRect(129, 150, 254, 36);
  ctx.fillRect(129, 222, 254, 36);
  ctx.fillRect(235, 258, 42, 104);
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px Arial, sans-serif';
  ctx.fillText('P O S T', 256, 443);
  ctx.fillStyle = '#fff8dd';
  ctx.fillRect(140, 0, 372, 108);
  ctx.fillStyle = '#473a2e';
  ctx.font = 'bold 29px "Yu Gothic", sans-serif';
  ctx.fillText('集配時刻', 326, 38);
  ctx.fillRect(159, 52, 334, 3);
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('07:30     12:00     16:30', 326, 91);
}

function letterbox(): THREE.Group {
  const p = new Parts();
  p.block(0x88817a, [0, 0.033, 0], [0.44, 0.066, 0.39], 0.022);
  p.form(red, [
    [0.064, 0.147, 0.147, 0, 0, darkRed], [0.092, 0.147, 0.147],
    [0.109, 0.107, 0.107], [0.146, 0.095, 0.095], [0.195, 0.092, 0.092],
    [0.201, 0.082, 0.082], [0.64, 0.082, 0.082], [0.66, 0.12, 0.12],
    [0.69, 0.12, 0.12, 0, 0, darkRed],
  ], [0, 0, 0], [0, 0, 0], 20);
  for (const x of [-0.165, 0.165]) {
    for (const z of [-0.137, 0.137]) p.rod(steel, [x, 0.064, z], [x, 0.079, z], 0.019, 0.016, 6);
  }
  p.block(darkRed, [0, 0.688, 0], [0.59, 0.06, 0.41], 0.012);
  p.block(red, [0, 1.1, -0.036], [0.793, 0.81, 0.474], 0.033);
  p.block(darkRed, [0, 1.493, -0.017], [0.808, 0.045, 0.536], 0.01);
  p.block(red, [0, 1.544, -0.017], [0.84, 0.089, 0.584], 0.033);
  // 箱口由上下門片、側框和內襯構成，中心保留在離地 1.28 公尺處。
  p.block(ink, [0, 1.28, 0.203], [0.698, 0.196, 0.01]);
  p.block(darkRed, [0, 0.957, 0.217], [0.762, 0.482, 0.056], 0.012);
  p.block(red, [0, 0.963, 0.238], [0.728, 0.452, 0.04], 0.012);
  p.block(red, [0, 1.426, 0.218], [0.765, 0.127, 0.082], 0.013);
  p.block(orange, [0, 1.198, 0.257], [0.718, 0.026, 0.07], 0.008);
  p.block(red, [0, 1.38, 0.281], [0.741, 0.05, 0.185], 0.015, [0.15, 0, 0]);
  p.block(orange, [0, 1.367, 0.373], [0.733, 0.014, 0.009]);
  for (const side of [-1, 1]) {
    p.block(red, [side * 0.353, 1.286, 0.23], [0.055, 0.187, 0.073]);
    p.block(darkRed, [side * 0.351, 1.28, 0.268], [0.014, 0.148, 0.014]);
    p.block(steel, [side * 0.349, 0.923, 0.264], [0.026, 0.084, 0.024]);
    p.block(darkRed, [side * 0.349, 0.923, 0.278], [0.014, 0.038, 0.01]);
  }
  p.block(0x56362c, [0, 0.838, 0.262], [0.299, 0.096, 0.018]);
  const mark = (width: number) => labelUV(new THREE.PlaneGeometry(width, width * 0.76), 18, 130, 476, 362);
  const labels = [
    mark(0.382).translate(0, 1.039, 0.26),
    ...[-1, 1].map(side =>
      mark(0.435).rotateY(side * Math.PI / 2).translate(side * 0.399, 1.153, -0.035)),
    labelUV(new THREE.PlaneGeometry(0.281, 0.081), 142, 2, 368, 104).translate(0, 0.838, 0.273),
  ];
  return assemble(p, labels, postalMarks, 32);
}

function newspaper(): THREE.Group {
  const p = new Parts();
  const surface = new THREE.CylinderGeometry(0.055, 0.055, 0.43, 22, 1, true);
  surface.rotateZ(-Math.PI / 2);
  for (const sign of [-1, 1]) {
    p.rod(0xd2ae73, [sign * 0.088, 0, 0], [sign * 0.097, 0, 0], 0.056, 0.056, 22);
    p.hoop(white, [sign * 0.213, 0, 0], 0.052, 0.002, 22);
  }
  const end = (sign: number) => {
    const face = new THREE.RingGeometry(0.014, 0.055, 22);
    face.rotateY(sign * Math.PI / 2).translate(sign * 0.2149, 0, 0);
    return labelUV(face, 260, 4, 190, 190);
  };
  const center = new THREE.CylinderGeometry(0.014, 0.014, 0.43, 16, 1, true);
  center.scale(-1, 1, 1).rotateZ(-Math.PI / 2);
  return assemble(p, [labelUV(surface, 0, 204, 512, 304), end(-1), end(1),
    labelUV(center, 162, 58, 8, 8)], ctx => {
    ctx.fillStyle = '#43372f';
    ctx.fillRect(152, 50, 24, 24);
    ctx.fillStyle = '#fdf8ea';
    ctx.fillRect(0, 196, 512, 316);
    ctx.strokeStyle = '#a79b8b';
    ctx.lineWidth = 3;
    for (let r = 17; r < 96; r += 9) {
      ctx.beginPath();
      ctx.arc(355, 99, r, 0, tau);
      ctx.stroke();
    }
    ctx.fillStyle = '#171e1e';
    ctx.font = 'bold 49px "Yu Mincho", serif';
    ctx.fillText('湘 南 新 聞', 18, 266);
    ctx.fillText('湘 南 新 聞', 275, 266);
    ctx.fillRect(0, 278, 512, 4);
    for (let i = 0; i < 43; i++) {
      for (let j = 0; j < 4; j++) ctx.fillRect(i * 12 + 1, 294 + j * 54, 6, 36 + (i * 7 + j * 11) % 14);
    }
    ctx.fillStyle = '#687479';
    ctx.fillRect(52, 313, 132, 106);
    ctx.fillRect(334, 392, 128, 73);
  }, 8);
}

function bottle(): THREE.Group {
  const p = new Parts();
  p.form(white, [
    [-0.17, 0, 0], [-0.17, 0.047, 0.047, 0, 0, 0xc1d9d7],
    [-0.165, 0.058, 0.058], [-0.15, 0.061, 0.061], [0.03, 0.061, 0.061],
    [0.05, 0.058, 0.058], [0.094, 0.035, 0.035], [0.104, 0.033, 0.033],
    [0.128, 0.033, 0.033], [0.13, 0.037, 0.037], [0.14, 0.037, 0.037],
    [0.141, 0.033, 0.033], [0.142, 0, 0],
  ], [0, 0, 0], [0, 0, 0], 24);
  p.form(red, [
    [0.139, 0.036, 0.036], [0.142, 0.04, 0.04], [0.166, 0.04, 0.04],
    [0.17, 0.037, 0.037, 0, 0, orange], [0.17, 0, 0],
  ]);
  const band = new THREE.CylinderGeometry(0.0618, 0.0618, 0.11, 24, 1, true);
  band.rotateY(Math.PI / 2).translate(0, -0.05, 0);
  return assemble(p, [labelUV(band, 0, 256, 512, 144)], ctx => {
    ctx.fillStyle = '#125c56';
    ctx.fillRect(0, 256, 512, 144);
    ctx.fillStyle = '#fffde9';
    ctx.fillRect(0, 265, 512, 2);
    ctx.fillRect(0, 390, 512, 2);
    ctx.textAlign = 'center';
    for (const x of [128, 384]) {
      ctx.font = 'bold 46px "Yu Gothic", sans-serif';
      ctx.fillText('山羊乳', x, 331);
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.fillText('GOAT MILK', x, 367);
    }
  }, 47);
}

let post: THREE.Group | undefined;
const packages: Partial<Record<Parcel, THREE.Group>> = {};

export function postbox(): THREE.Group {
  return (post ??= letterbox()).clone();
}

export function parcel(item: Parcel): THREE.Group {
  return (packages[item] ??= item === 'milk' ? bottle() : newspaper()).clone();
}
