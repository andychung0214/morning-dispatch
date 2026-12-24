import * as THREE from 'three';

type TreeKind = 'cherry' | 'green' | 'pine' | 'hedge';
type Random = () => number;
type Point = THREE.Vector3;
const { Vector3, Color } = THREE;
const tau = Math.PI * 2;
const up = new Vector3(0, 1, 0);
const variants = new Map<TreeKind, THREE.Group>();

function generator(seed: number): Random {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canvas(size: number) {
  const surface = document.createElement('canvas');
  surface.width = surface.height = size;
  return surface.getContext('2d')!;
}

function texture(context: CanvasRenderingContext2D) {
  const map = new THREE.CanvasTexture(context.canvas);
  map.anisotropy = 2;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// 四組不同輪廓的小枝共用一張貼圖，遠處仍能保留花葉間透出的天空。
function foliageMap(kind: TreeKind, random: Random) {
  const ctx = canvas(512);
  const cherry = kind === 'cherry';
  const pine = kind === 'pine';
  const colors = {
    cherry: ['#ae6475', '#dc8fa3', '#f7a9be', '#ffc2d4', '#ffdee5', '#fff2f3'],
    pine: ['#16362d', '#224e37', '#376138', '#4a753f', '#658343', '#90a654'],
    green: ['#27512d', '#3e6b2a', '#5c8a32', '#78a43a', '#9cb941', '#c4d76b'],
    hedge: ['#193f27', '#315626', '#48702e', '#638735', '#82a848', '#a4bf53'],
  }[kind];
  const leaf = new Path2D();
  if (cherry) {
    for (let i = 0; i < 5; i++) {
      const angle = i * tau / 5;
      leaf.moveTo(0, 0);
      leaf.arc(Math.cos(angle) * 0.59, Math.sin(angle) * 0.59, 0.46, 0, tau);
    }
  } else if (pine) {
    for (let i = 0; i < 12; i++) {
      const angle = (random() - 0.5) * 2.7;
      const radius = (0.65 + random() * 0.5);
      leaf.moveTo(-0.055, 0);
      leaf.lineTo(Math.sin(angle) * radius, -Math.cos(angle) * radius);
      leaf.lineTo(0.055, 0);
    }
  } else {
    leaf.moveTo(0, 0);
    leaf.bezierCurveTo(-0.42, -0.2, -0.27, -0.75, 0, -1);
    leaf.bezierCurveTo(0.25, -0.67, 0.36, -0.25, 0, 0);
  }
  for (let tile = 0; tile < 4; tile++) {
    ctx.save();
    ctx.translate((tile % 2) * 256, Math.floor(tile / 2) * 256);
    const sprays: number[][] = [];
    const sprigs = pine ? 40 : 26;
    for (let i = 0; i < sprigs; i++) {
      const angle = i * 2.4 + random() * 0.45;
      const distance = Math.sqrt(i / sprigs) * (66 + random() * 33);
      const x = 128 + Math.cos(angle) * distance;
      const y = 122 + Math.sin(angle) * distance * 0.91;
      const size = 8 + random() * 14;
      sprays.push([x, y, size]);
      ctx.strokeStyle = cherry ? '#91575b' : '#495027';
      ctx.lineWidth = 0.52 + random() * 0.5;
      ctx.beginPath();
      ctx.moveTo(126, 208);
      ctx.quadraticCurveTo((x + 122) / 2, 136 + random() * 52, x, y);
      ctx.stroke();
    }
    for (const [x, y, size] of sprays.reverse()) {
      const brightness = (150 - y) * 0.012 + random() * 1.9;
      for (let i = 0; i < (pine ? 29 : 19); i++) {
        const angle = i * 2.4 + random() * 0.32;
        const radius = Math.sqrt(random()) * size;
        const scale = (cherry ? 4.8 : pine ? 11 : 12) * (0.72 + random() * 0.66);
        const tint = Math.floor(i / 17 + random() * 2.7 + brightness);
        ctx.fillStyle = colors[Math.min(5, Math.max(0, tint))];
        ctx.save();
        ctx.translate(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        ctx.rotate(pine ? random() * 1.7 - 0.85 : angle + 1.2 + random() * 0.6);
        ctx.scale(scale, scale);
        ctx.fill(leaf);
        if (cherry) {
          ctx.fillStyle = '#f58a8f';
          ctx.fillRect(-0.16, -0.16, 0.32, 0.32);
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
  return texture(ctx);
}

let woodMaterial: THREE.MeshLambertMaterial | undefined;
function bark() {
  if (woodMaterial) return woodMaterial;
  const ctx = canvas(256);
  const random = generator(81);
  ctx.fillStyle = '#bba999';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = random() > 0.5 ? '#ffffff37' : '#2f211b54';
    ctx.fillRect(random() * 256, random() * 256, 0.5 + random() * 3, 3 + random() * 42);
  }
  for (let i = 0; i < 350; i++) {
    ctx.fillStyle = random() > 0.5 ? '#fffce987' : '#281605a6';
    ctx.fillRect(random() * 256, random() * 256, 2 + random() * 13, 0.4 + random() * 1.5);
  }
  const map = texture(ctx);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  woodMaterial = new THREE.MeshLambertMaterial({ map, vertexColors: true });
  return woodMaterial;
}

// 枝幹和花葉各自合併為一個網格，複製時共用緩衝區和材質。
class Geometry {
  private positions: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];
  readonly indices: number[] = [];

  get count() { return this.positions.length / 3; }

  vertex(p: Point, n: Point, color: THREE.Color, u: number, v: number) {
    this.positions.push(p.x, p.y, p.z);
    this.normals.push(n.x, n.y, n.z);
    this.colors.push(color.r, color.g, color.b);
    this.uvs.push(u, v);
  }

  mesh(material: THREE.Material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

function makePlant(kind: TreeKind) {
  const root = new THREE.Group();
  const trunk = new Geometry();
  const foliage = new Geometry();
  const random = generator({ cherry: 12, green: 36, pine: 47, hedge: 53 }[kind]);
  const pine = kind === 'pine';
  const cherry = kind === 'cherry';
  const hedge = kind === 'hedge';
  const wood = new Color(cherry ? 0x856362 : pine ? 0x956b4f : 0x8b765d);
  const radial = (theta: number, r: number, y: number) =>
    new Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);

  function branch(path: Point[], radii: number[], sides: number) {
    let basis = new Vector3(1, 0, 0);
    let length = 0;
    for (let ring = 0; ring < path.length; ring++) {
      const p = path[ring];
      const prev = path[ring - 1] ?? p;
      const next = path[ring + 1] ?? p;
      const dir = next.clone().sub(prev).normalize();
      const lateral = new Vector3().crossVectors(dir, basis).normalize();
      basis = new Vector3().crossVectors(lateral, dir).normalize();
      length += p.distanceTo(prev);
      for (let j = 0; j <= sides; j++) {
        const angle = j * tau / sides;
        const normal = basis.clone().multiplyScalar(Math.cos(angle))
          .addScaledVector(lateral, Math.sin(angle));
        const pos = p.clone().addScaledVector(normal, radii[ring]);
        const tint = wood.clone().multiplyScalar(0.74 + 0.22 * random() + normal.y * 0.1);
        const a = trunk.count;
        trunk.vertex(pos, normal, tint, j / sides, length * 0.85);
        if (ring && j) {
          const b = a - sides - 1;
          trunk.indices.push(b - 1, b, a, b - 1, a, a - 1);
        }
      }
    }
  }

  function cluster(center: Point, width: number, height: number, cards: number) {
    const rotation = random() * tau;
    const tint = new Color().setRGB(0.91 + random() * 0.15, 0.92 + random() * 0.12, 0.94);
    const brightness = hedge ? 0.52 + center.y * 0.49
      : 0.77 + (center.y - 3) * 0.082;
    for (let i = 0; i < cards; i++) {
      const tile = Math.floor(random() * 4);
      const angle = rotation + i * 2.4 + random() * 0.54;
      const tilt = (i / cards - 0.45) * 2.65 + random() * 0.28;
      const local = radial(angle, Math.cos(tilt), Math.sin(tilt));
      const position = center.clone().add(new Vector3(
        local.x * width * 0.24, local.y * height * 0.24, local.z * width * 0.24,
      ));
      const side = radial(angle + Math.PI / 2, width * (0.34 + random() * 0.26), 0);
      const vertical = radial(angle, -Math.sin(tilt) * width * 0.42, Math.cos(tilt) * height * 0.45);
      const first = foliage.count;
      for (let j = 0; j < 4; j++) {
        const u = j % 2;
        const v = Math.floor(j / 2);
        const offset = side.clone().multiplyScalar(2 * u - 1).addScaledVector(vertical, 2 * v - 1);
        const pos = position.clone().add(offset);
        const normal = local.clone().multiplyScalar(0.46)
          .addScaledVector(up, 0.56).addScaledVector(offset.normalize(), 0.70);
        normal.x += pos.x * 0.16;
        normal.z += pos.z * 0.16;
        normal.normalize();
        const color = tint.clone().multiplyScalar(brightness * (0.8 + 0.2 * v + random() * 0.17));
        foliage.vertex(pos, normal, color, (tile % 2 + u) / 2, (Math.floor(tile / 2) + v) / 2);
      }
      foliage.indices.push(first, first + 1, first + 3, first, first + 3, first + 2);
    }
  }

  if (hedge) {
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 3; j++) {
        for (const side of [-1, 1]) {
          cluster(new Vector3(-1.68 + i * 0.42, 0.27 + j * 0.36 + random() * 0.04, side * 0.18),
            0.65, 0.68, 6);
        }
      }
    }
  } else {
    const height = pine ? 7.6 : cherry ? 6.1 : 7.35;
    const fork = pine ? 2.7 : cherry ? 1.65 : 2.25;
    const spine = [
      new Vector3(0, -0.07, 0), new Vector3(0.04, 0.36, 0.01),
      new Vector3(-0.06, fork * 0.62, -0.07), new Vector3(-0.18, fork, 0),
      new Vector3(0.09, fork + 0.82, 0.17), new Vector3(0.26, height * 0.7, -0.09),
      new Vector3(0.02, height * 0.88, 0.12), new Vector3(0.38, height, 0),
    ];
    branch(spine, [0.41, 0.28, 0.24, 0.23, 0.17, 0.12, 0.08, 0.025], 9);
    for (let j = 0; j < 6; j++) {
      const a = j * tau / 6;
      branch([radial(a, 0.1, 0.43), radial(a + 0.1, 0.35, 0.1), radial(a, 0.74, -0.045)],
        [0.14, 0.12, 0.025], 4);
    }
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4 + random() * 0.27;
      const t = i / 11;
      const radius = (pine ? 2.3 - t * 1.5 : (cherry ? 2.75 : 2.35) - t * t * 1.45)
        * (0.87 + random() * 0.24);
      const start = 3 + t * (pine ? 3.9 : 3.5);
      const base = spine[Math.floor(start)].clone().lerp(spine[Math.ceil(start)], start % 1);
      const lift = pine ? 0.44 + random() * 0.5
        : Math.min(1.7 + random() * 0.63, height - base.y + random() * 0.28);
      const bend = base.clone().add(radial(angle - 0.22, radius * 0.38, lift * 0.33));
      const elbow = base.clone().add(radial(angle + 0.13, radius * 0.72, lift * 0.46));
      const end = base.clone().add(radial(angle, radius, lift));
      const thickness = 0.13 - 0.07 * t;
      branch([base, bend, elbow, end], [thickness, thickness * 0.78, thickness * 0.51, 0.018], 5);
      cluster(end, 1.86, pine ? 0.85 : 1.84, 7);
      for (let j = 0; j < 3; j++) {
        const origin = j === 0 ? bend : elbow;
        const lateral = angle + (j === 1 ? -1 : 1) * (0.75 + random() * 1.1);
        const tip = origin.clone().add(radial(lateral, 0.47 + random() * 0.63,
          pine ? 0.22 + random() * 0.36 : 0.57 + random() * 0.99));
        const middle = origin.clone().lerp(tip, 0.48).add(radial(angle, 0.15, -0.14));
        branch([origin, middle, tip], [0.052, 0.034, 0.009], 3);
        cluster(tip, 1.48 + random() * 0.46, pine ? 0.83 : 1.72, 6);
      }
      cluster(elbow.clone().addScaledVector(up, pine ? 0.28 : 0.59), 1.68, pine ? 0.81 : 1.71, 5);
    }
    cluster(spine[7], 2.3, pine ? 1.25 : 2.56, 9);
    root.add(trunk.mesh(bark()));
  }
  const leaves = new THREE.MeshLambertMaterial({
    map: foliageMap(kind, random), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.46,
  });
  // 法線取自樹冠曲面，從葉片背面看過去也沿用同一個受光方向。
  leaves.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    );
  };
  // 花葉互相交疊，使用頂點明暗取代自體陰影，避免樹冠出現直線接縫。
  const crown = foliage.mesh(leaves);
  crown.receiveShadow = false;
  root.add(crown);
  return root;
}

export function createTree(kind: TreeKind): THREE.Group {
  let plant = variants.get(kind);
  if (!plant) {
    plant = makePlant(kind);
    variants.set(kind, plant);
  }
  return plant.clone();
}
