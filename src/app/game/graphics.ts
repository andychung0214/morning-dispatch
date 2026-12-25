export type Quality = 'auto' | 'high' | 'low';
export type Detail = 0 | 1 | 2;

export const detailLevels = [
  { shadow: 1536, distance: 129, fog: .0125 },
  { shadow: 1024, distance: 110, fog: .0145 },
  { shadow: 768, distance: 94, fog: .017 }
] as const;

const fullHD = 1920 * 1080;

// 桌機優先保留原生像素，小螢幕沿用原有的繪製比例。精緻模式讓較小的桌機也能超取樣。
export function bufferSize(width:number, height:number, dpr:number, mode:Quality, detail:Detail) {
  const compact = width < 800;
  const economy = mode === 'low' || (mode === 'auto' && compact);
  const pixels = width * height;
  const limit = economy ? 880000 : mode === 'auto' && detail === 2 ? fullHD : 2950000;
  let ratio = Math.min(dpr, economy ? .85 : mode === 'high' ? 1.65 : 1.5);
  if (!compact && !economy) {
    // 系統縮放到 200% 時，Full HD 桌機的瀏覽器可能只有 960 × 540 個 CSS 像素。
    const target = Math.sqrt(fullHD/pixels);
    ratio = Math.max(1,ratio,Math.min(dpr,target));
    if (mode === 'high') ratio=Math.max(ratio,Math.min(1.65,target));
  }
  const scale = Math.min(ratio,Math.sqrt(limit/pixels));
  return { width: Math.round(width*scale), height: Math.round(height*scale) };
}

// 使用時間窗過濾載入、切換選單等瞬時延遲。升級比降級慢，避免畫質在兩檔間反覆切換。
export class DetailController {
  private elapsed = 0;
  private frames = 0;
  private stable = 0;
  private cooldown = 0;
  private adaptive = false;
  detail:Detail = 1;

  reset(mode:Quality, compact:boolean) {
    this.adaptive = mode === 'auto' && !compact;
    this.detail = mode === 'high' ? 0 : this.adaptive ? 1 : 2;
    this.frames = this.elapsed = this.stable = 0;
    this.cooldown = .65;
  }

  sample(dt:number):boolean {
    if (!this.adaptive || dt<=0) return false;
    if (this.cooldown>0) {
      this.cooldown-=dt;
      return false;
    }
    this.elapsed+=Math.min(.1,dt);
    this.frames++;
    if (this.elapsed<1.15) return false;
    const fps=this.frames/this.elapsed;
    this.frames=this.elapsed=0;
    const previous=this.detail;
    if (fps<43) {
      this.stable=0;
      this.detail=previous===0?1:2;
    } else if (fps>=57 && previous>0) {
      if (++this.stable>=4) {
        this.detail=previous===2?1:0;
        this.stable=0;
      }
    } else this.stable=0;
    if (this.detail===previous) return false;
    this.cooldown=1.25;
    return true;
  }
}
