import * as THREE from 'three';

type Painter = (context: CanvasRenderingContext2D, random: () => number) => void;

export function villaRandom(seed: number): () => number {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

function texture(paint: Painter, size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d')!, villaRandom(3141));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

function grain(ctx: CanvasRenderingContext2D, random: () => number, strength: number): void {
  const n = ctx.canvas.width;
  const pixels = ctx.getImageData(0, 0, n, n);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const difference = (random() + random() - 1) * strength;
    for (let j = i; j < i + 3; j++) pixels.data[j] += difference;
  }
  ctx.putImageData(pixels, 0, 0);
}

const plaster: Painter = (ctx, random) => {
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 720; i++) {
    ctx.fillStyle = 'rgba(50,45,35,0.026)';
    ctx.fillRect(random() * 256, random() * 256, random() * 4, random() * 15);
  }
  grain(ctx, random, 22);
};

const cedar: Painter = (ctx, random) => {
  for (let i = 0; i < 16; i++) {
    const x = i * 32;
    const value = Math.floor(207 + random() * 46);
    ctx.fillStyle = 'rgb(' + value + ',' + value + ',' + value + ')';
    ctx.fillRect(x, 0, 32, 512);
    for (let j = 0; j < 85; j++) {
      const start = random() * 512;
      const u = x + random() * 32;
      ctx.strokeStyle = random() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(32,21,5,0.09)';
      ctx.lineWidth = 0.4 + random() * 1.3;
      ctx.beginPath();
      ctx.moveTo(u, start - 270);
      ctx.quadraticCurveTo(u + random() * 10 - 5, start - 112, u, start);
      ctx.stroke();
    }
    ctx.fillStyle = '#514338';
    ctx.fillRect(x, 0, 1.6, 512);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 1.7, 0, 1, 512);
  }
  grain(ctx, random, 10);
};

const masonry: Painter = (ctx, random) => {
  ctx.fillStyle = '#7a7972';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    for (let x = y % 128 === 0 ? 0 : -64; x < 512; x += 128) {
      const value = Math.floor(182 + random() * 68);
      ctx.fillStyle = 'rgb(' + value + ',' + value + ',' + (value - 3) + ')';
      ctx.fillRect(x, y, 126, 62);
      ctx.fillStyle = '#f8f8f6';
      ctx.fillRect(x, y, 126, 2);
      ctx.fillStyle = '#a9a7a2';
      ctx.fillRect(x, y + 60, 126, 2);
      for (let i = 0; i < 100; i++) {
        ctx.fillStyle = 'rgba(93,77,55,0.075)';
        ctx.fillRect(x + random() * 126, y + random() * 62, 6 + random() * 18, random() * 6);
      }
    }
  }
  grain(ctx, random, 26);
};

const roof: Painter = (ctx, random) => {
  for (let x = 0; x < 512; x += 64) {
    const roll = ctx.createLinearGradient(x, 0, x + 64, 0);
    roll.addColorStop(0, '#808184');
    roll.addColorStop(0.09, '#eff3f5');
    roll.addColorStop(0.22, '#b9b9b9');
    roll.addColorStop(0.28, '#838587');
    roll.addColorStop(0.89, '#dfe0df');
    roll.addColorStop(1, '#737476');
    ctx.fillStyle = roll;
    ctx.fillRect(x, 0, 64, 512);
  }
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = 'rgba(5,10,15,0.55)';
    ctx.fillRect(0, y, 512, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.50)';
    ctx.fillRect(0, y - 2, 512, 2);
  }
  grain(ctx, random, 16);
};

// 在玻璃上保留天空、對街樹梢與半透明窗簾的不同明暗層次。
const glazing: Painter = (ctx, random) => {
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#6393af');
  sky.addColorStop(0.32, '#b5d5dc');
  sky.addColorStop(0.61, '#506a69');
  sky.addColorStop(1, '#27383e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1450; i++) {
    const x = random() * 512;
    const y = 160 + Math.sin(x / 60) * 73 + random() * 330;
    ctx.fillStyle = random() < 0.55 ? 'rgba(42,62,56,0.5)' : 'rgba(71,98,83,0.45)';
    ctx.beginPath();
    ctx.arc(x, y, 2 + random() * 15, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [x, width] of [[-10, 123], [330, 40], [370, 23], [473, 54]]) {
    for (let i = x; i < x + width; i += 2) {
      ctx.fillStyle = 'rgba(247,237,220,' + (0.46 + 0.1 * Math.sin(i / 3)) + ')';
      ctx.fillRect(i, 0, 2, 512);
    }
  }
  const shade = ctx.createLinearGradient(0, 0, 0, 512);
  shade.addColorStop(0, 'rgba(3,22,36,0.62)');
  shade.addColorStop(0.25, 'rgba(12,30,43,0.18)');
  shade.addColorStop(1, 'rgba(10,25,32,0.50)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 512, 512);
  grain(ctx, random, 5);
};

const planting: Painter = (ctx, random) => {
  for (let group = 0; group < 4; group++) {
    ctx.save();
    ctx.translate((group % 2) * 512 + 256, Math.floor(group / 2) * 512 + 484);
    const leaf = (x: number, y: number, angle: number, radius: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * 0.46, angle, 0, 2 * Math.PI);
      ctx.fill();
    };
    for (let i = 0; i < 75; i++) {
      const x = (random() - 0.5) * 420;
      const y = -(180 + random() * 205) * (1 - x * x / 76000);
      ctx.strokeStyle = '#413e1e';
      ctx.lineWidth = 3 + random() * 6;
      ctx.beginPath();
      ctx.moveTo(x / 4, 0);
      ctx.quadraticCurveTo(x * 0.92, -108, x, y);
      ctx.stroke();
    }
    for (let i = 0; i < 4600; i++) {
      const angle = random() * Math.PI * 2;
      const r = Math.sqrt(random());
      const x = Math.cos(angle) * r * 224;
      const y = -200 + Math.sin(angle) * r * 201 + 0.0006 * x * x;
      const l = 12 + random() * 19 - y / 17 + Math.sin(x / 32 - y / 28) * 6;
      const hue = 75 + group * 11 + random() * 19;
      leaf(x, y, 1.8 + x / 200 + random() * 1.9, 6 + random() * 12,
        'hsl(' + hue + ', 43%, ' + l + '%)');
    }
    if (group > 0) {
      for (let i = 0; i < 43; i++) {
        const x = (random() - 0.5) * 386;
        const y = -134 - random() * 255 + 0.0019 * x * x;
        const hue = [0, 350, 222, 49][group];
        for (let j = 0; j < 19; j++) {
          const a = random() * 6.28;
          const r = random() * 24;
          const l = (group === 3 ? 80 : 54) + random() * 22;
          leaf(x + Math.sin(a) * r, y + Math.cos(a) * r, a, 5 + random() * 6,
            'hsl(' + (hue + random() * 18) + ', 74%, ' + l + '%)');
        }
      }
    }
    ctx.restore();
  }
};

const nameplates: Painter = ctx => {
  ctx.fillStyle = '#303634';
  ctx.fillRect(0, 0, 512, 512);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbe8c6';
  ['高 橋', '山 田', '石 川', '小 林', '松 本', '宮 崎'].forEach((name, i) => {
    const x = (i % 2) * 256;
    const y = Math.floor(i / 2) * 160;
    ctx.font = '500 60px "Yu Mincho", "Microsoft JhengHei", serif';
    ctx.fillText(name, x + 128, y + 60);
    ctx.font = '34px Georgia, serif';
    ctx.fillText('3 – ' + (i * 3 + 4), x + 128, y + 118);
  });
};

function makePalette() {
  const surface = (map: THREE.Texture) =>
    new THREE.MeshLambertMaterial({ map, vertexColors: true });
  return {
    plaster: surface(texture(plaster, 256)),
    stone: surface(texture(masonry)),
    cedar: surface(texture(cedar)),
    tile: surface(texture(roof)),
    metal: new THREE.MeshLambertMaterial({ vertexColors: true }),
    glass: new THREE.MeshBasicMaterial({ map: texture(glazing), vertexColors: true }),
    plate: new THREE.MeshBasicMaterial({ map: texture(nameplates), vertexColors: true }),
    plants: new THREE.MeshLambertMaterial({
      map: texture(planting, 1024),
      vertexColors: true,
      alphaTest: 0.48,
      side: THREE.DoubleSide,
    }),
  };
}

type Palette = ReturnType<typeof makePalette>;
export type VillaSurface = keyof Palette;
let shared: Palette | undefined;

export function villaPalette(): Palette {
  return shared ??= makePalette();
}
