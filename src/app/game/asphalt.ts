import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

const width = 1024;
const height = 2048;
const length = 27;
type Random = () => number;
type Context = CanvasRenderingContext2D;

// 以週期性的雜訊疊出大面積褪色、柏油顆粒和細小石屑。末列銜接下一段路面。
function noiseLayer(field: Float32Array, columns: number, rows: number, intensity: number, random: Random) {
  const values = Float32Array.from({ length: columns * rows }, () => (random() - 0.5) * intensity);
  for (let y = 0; y < height; y++) {
    const v = y * rows / height;
    const row = Math.floor(v);
    const weight = v - row;
    const a = row * columns;
    const b = ((row + 1) % rows) * columns;
    const stride = width / columns;
    for (let i = 0; i < columns; i++) {
      const j = (i + 1) % columns;
      let value = values[a + i] * (1 - weight) + values[b + i] * weight;
      const step = (values[a + j] * (1 - weight) + values[b + j] * weight - value) / stride;
      let pixel = y * width + i * stride;
      for (let x = 0; x < stride; x++) {
        field[pixel++] += value;
        value += step;
      }
    }
  }
}

function roadSurface(ctx: Context, random: Random) {
  const grain = new Float32Array(width * height);
  noiseLayer(grain, 8, 27, 12, random);
  noiseLayer(grain, 32, 108, 9, random);
  noiseLayer(grain, 128, 432, 11, random);
  noiseLayer(grain, 512, 1728, 38, random);
  const pixels = ctx.createImageData(width, height);
  const data = pixels.data;
  const shades = new Float32Array(width);
  const distances = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const offset = Math.abs((x + 0.5) * 8 / width - 4);
    distances[x] = offset;
    const rut = Math.min(Math.abs(offset - 0.79), Math.abs(offset - 2.43));
    const track = Math.exp(-(rut * rut) / 0.09);
    const shoulder = Math.min(1, Math.max(0, (offset - 2.94) * 1.4));
    const base = offset > 3.72 ? 159 : 104 - track * 8 + shoulder * 6;
    const seam = Math.max(0, 1 - Math.abs(offset - 3.72) / 0.026) * 48;
    shades[x] = base - seam;
  }
  for (let y = 0; y < height; y++) {
    const dash = Math.abs(((y * length / height) % 9) - 4.5);
    for (let x = 0; x < width; x++) {
      const offset = distances[x];
      const gutter = offset > 3.72;
      const i = y * width + x;
      const stone = random() - 0.5;
      const noise = grain[i] + stone * 45 + (stone > 0.456 ? 26 : 0);
      const sideLine = Math.abs(offset - 3.28) < 0.064 + grain[i] * 0.00065;
      const centerLine = offset < 0.055 + grain[i] * 0.0006 && dash < 2.25 + grain[i] * 0.0007;
      const paint = (sideLine || centerLine) && noise > -29;
      const value = paint ? 216 + noise * 0.69 : shades[x] + noise * (gutter ? 0.59 : 1);
      data[i * 4] = value + (gutter || paint ? 4 : -3);
      data[i * 4 + 1] = value;
      data[i * 4 + 2] = value + (gutter || paint ? -10 : 2);
      data[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
}

function drains(ctx: Context) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 3.86, 0);
    for (let y = 0.75; y < length; y += 1.5) {
      ctx.fillStyle = '#423c35a6';
      ctx.fillRect(-0.14, y, 0.28, 0.014);
      ctx.fillStyle = '#fffdf591';
      ctx.fillRect(-0.14, y + 0.014, 0.28, 0.009);
    }
    for (let y = side < 0 ? 2.52 : 4.02; y < length - 0.55; y += 6) {
      ctx.fillStyle = '#434849';
      ctx.fillRect(-0.13, y, 0.26, 0.53);
      ctx.fillStyle = '#878986';
      ctx.fillRect(-0.114, y + 0.02, 0.228, 0.49);
      for (let i = 0; i < 11; i++) {
        const top = y + i * 0.043 + 0.035;
        ctx.fillStyle = '#252929';
        ctx.fillRect(-0.1, top, 0.2, 0.027);
        ctx.fillStyle = '#d2d1c8';
        ctx.fillRect(-0.1, top + 0.027, 0.2, 0.007);
      }
      ctx.fillStyle = '#797d7e';
      ctx.fillRect(-0.007, y + 0.02, 0.014, 0.49);
    }
    ctx.restore();
  }
}

function manhole(ctx: Context, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  const circle = (radius: number, color: string) => {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  circle(0.37, '#28272566');
  circle(0.353, '#373737');
  circle(0.337, '#83827b');
  circle(0.315, '#2b2b2a');
  circle(0.296, '#484846');
  for (let ring = 2; ring <= 5; ring++) {
    const count = 7 * ring;
    for (let i = 0; i < count; i++) {
      ctx.rotate(2 * Math.PI / count);
      ctx.fillStyle = '#252726';
      ctx.fillRect(-0.017, ring * 0.054 - 0.008, 0.034, 0.027);
      ctx.fillStyle = '#767673';
      ctx.fillRect(-0.017, ring * 0.054 - 0.016, 0.034, 0.023);
    }
    ctx.rotate(0.09);
  }
  circle(0.079, '#82817a');
  circle(0.061, '#404241');
  for (let i = 0; i < 5; i++) {
    ctx.rotate(2 * Math.PI / 5);
    ctx.beginPath();
    ctx.ellipse(0, 0.028, 0.011, 0.021, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#98978c';
    ctx.fill();
  }
  ctx.restore();
}

function weathering(ctx: Context, random: Random) {
  function fissure(x: number, y: number, heading: number, steps: number, width: number) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < steps; i++) {
      const direction = heading + (random() - 0.5) * 1.5;
      x += 0.054 * Math.cos(direction);
      y += 0.054 * Math.sin(direction);
      ctx.lineTo(x, y);
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = '#2726248a';
    ctx.stroke();
    if (steps > 15) fissure(x, y, heading - 0.68, 13, 0.006);
  }
  fissure(-3.69, 3.2, 0.38, 28, 0.013);
  fissure(1.04, 11.6, 1.77, 39, 0.009);
  fissure(3.62, 14.3, 2.55, 31, 0.013);
  fissure(-2.26, 21.1, 1.24, 25, 0.008);

  const petal = new Path2D();
  petal.moveTo(0, 0);
  petal.bezierCurveTo(-0.032, -0.016, -0.022, -0.056, 0, -0.038);
  petal.bezierCurveTo(0.019, -0.055, 0.026, -0.022, 0, 0);
  for (let i = 0; i < 95; i++) {
    const edge = i < 67;
    const x = edge ? (i % 2 ? 1 : -1) * (3.68 - random() ** 2 * 1.26) : random() * 6 - 3;
    const y = edge ? 3.2 + (i % 4) * 6 + random() * 2.8 : 0.2 + random() * 26.6;
    const size = 0.62 + random() * 0.67;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(random() * Math.PI * 2);
    ctx.scale(size, size);
    ctx.fillStyle = random() < 0.5 ? '#ffccd5d6' : '#ffe5ebf0';
    ctx.fill(petal);
    ctx.restore();
  }
}

let surface: CanvasTexture | undefined;

/** 對應寬 8 公尺、長 27 公尺的路面。畫布上方為前進方向。 */
export function asphalt(): CanvasTexture {
  if (surface) return surface;
  let seed = 72097;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  roadSurface(ctx, random);
  ctx.translate(width / 2, 0);
  ctx.scale(width / 8, height / length);
  drains(ctx);
  manhole(ctx, 1.68, 8.1);
  weathering(ctx, random);
  surface = new CanvasTexture(canvas);
  surface.colorSpace = SRGBColorSpace;
  surface.wrapS = surface.wrapT = RepeatWrapping;
  surface.anisotropy = 8;
  return surface;
}
