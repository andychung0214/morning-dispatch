import { Component, ChangeDetectorRef, ElementRef, HostListener, OnDestroy, ViewChild, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { A11yModule } from '@angular/cdk/a11y';
import { RideAudio } from './game/audio';
import { Run, Parcel, finishLine, clamp, stopCount } from './game/run';
import type { World } from './game/world';
import type { Quality } from './game/graphics';
import { Icon } from './icon';
import { Wardrobe } from './wardrobe';
import { available, level, restoreCollection, styles, type Appearance, type Collection } from './game/wardrobe';

type Mode = 'home' | 'loading' | 'ride' | 'pause' | 'result' | 'failed';
type Panel = 'help' | 'settings' | 'wardrobe' | null;
interface Prefs extends Collection { audio: boolean; quality: Quality; theme: string; tips: boolean; loop: boolean; stats:boolean; best: number; streak: number; }
const preferenceKey = 'morning-dispatch.v1';

@Component({
  selector: 'md-game',
  imports: [Icon, Wardrobe, MatButtonModule, A11yModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnDestroy {
  @ViewChild('canvas', {static:true}) private canvas!: ElementRef<HTMLCanvasElement>;
  private readonly cd = inject(ChangeDetectorRef);
  private world?: World;
  private rideAudio = new RideAudio();
  private keys = new Set<string>();
  private pointers = new Map<number,string>();
  private frame = 0;
  private last = 0;
  private destroyed = false;
  mode: Mode = 'home';
  panel: Panel = null;
  game = new Run();
  prefs: Prefs = {audio:true, quality:'auto', theme:'forest', tips:true, loop:false, stats:false, best:0, streak:0, ...restoreCollection({})};
  fps=0;
  private frames=0;
  private sampleStart=0;
  unlocked = '';
  private unlockedAt = 0;
  get rank() { return level(this.prefs.points); }
  get unlockVisible() { return this.unlocked && this.game.time-this.unlockedAt<2.6; }
  get resolution() { return this.world?.bufferSize; }
  newRecord = false;
  fullscreen = false;
  readonly canFullscreen = !!document.fullscreenEnabled;
  readonly qualities = [['auto','自動'],['high','精緻'],['low','流暢']] as const;
  readonly themes = [['forest','森林綠'],['wine','酒紅色'],['blue','倫敦藍']] as const;
  readonly names = {paper:'報紙', milk:'羊奶'};
  readonly messages = {perfect:'完美命中',good:'投遞成功',late:'太晚出手',early:'太早出手',wrong:'物品送錯',passed:'錯過信箱'};
  readonly count = stopCount;
  readonly petals = Array.from({length:17}, (_,i) => ({
    x: (i*43)%102, size: 4+(i*7)%10, duration: 10+i%5*2, delay: -(i*7.7)%16
  }));
  get speed() { return Math.round(this.game.speed * 3.6); }
  get percent() { return 100 * clamp(this.game.progress/finishLine,0,1); }
  get distance() { return Math.ceil(this.game.distance); }
  get marker() { return this.world?.marker ?? { x:0, y:0, visible:false }; }
  get aimX() { return clamp(50 - this.game.error*4, 0, 100); }
  get mark() { return this.game.hits === this.count && this.game.perfect >= 12 ? 'S' : this.game.hits >= 15 ? 'A' : this.game.hits >= 12 ? 'B' : this.game.hits >= 8 ? 'C' : 'D'; }
  constructor() {
    try {
      const prev = JSON.parse(localStorage.getItem(preferenceKey) ?? '{}');
      this.prefs = {...this.prefs, ...prev, ...restoreCollection(prev)};
    } catch { /* 私密瀏覽仍可進行配送。 */ }
    if (!this.prefs.audio) this.rideAudio.setEnabled(false);
  }

  save() {
    try { localStorage.setItem(preferenceKey,JSON.stringify(this.prefs)); } catch { /* 無法儲存時使用本次紀錄。 */ }
  }
  @HostListener('window:storage',['$event']) syncProgress(event:StorageEvent) {
    if (event.key!==preferenceKey || !event.newValue) return;
    // 另一分頁剛解鎖或換裝時，避免本頁下次儲存設定蓋掉新進度。
    try {
      const saved:Prefs=JSON.parse(event.newValue);
      const collection=restoreCollection(saved);
      if (collection.points>=this.prefs.points) Object.assign(this.prefs,collection);
      if (Number.isSafeInteger(saved.best)) this.prefs.best=Math.max(this.prefs.best,saved.best);
      if (Number.isSafeInteger(saved.streak)) this.prefs.streak=Math.max(this.prefs.streak,saved.streak);
    } catch { /* 忽略不完整的存檔。 */ }
  }
  wear({outfit,bikeColor}:Appearance) {
    if(!available(outfit,this.prefs.points)) return;
    this.prefs.outfit=outfit;
    this.prefs.bikeColor=bikeColor;
    this.save();
    this.panel=null;
    if (this.mode==='pause' && this.world) {
      this.world.dress(outfit,bikeColor);
      this.world.render(this.game,0,this.prefs.tips);
    }
  }
  private reward(points:number) {
    const previous=this.rank;
    this.prefs.points+=points;
    if(this.rank>previous) {
      this.unlocked=styles[this.rank-1].name;
      this.unlockedAt=this.game.time;
    }
    this.save();
  }
  sound() {
    this.prefs.audio = !this.prefs.audio;
    this.rideAudio.setEnabled(this.prefs.audio);
    this.save();
  }
  quality(value: Quality) {
    this.prefs.quality = value;
    this.world?.quality(value);
    if (this.mode === 'pause') this.world?.render(this.game, 0, this.prefs.tips);
    this.save();
  }
  async screen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* 在限制全螢幕的內嵌瀏覽器中保留目前大小。 */ }
  }
  @HostListener('document:fullscreenchange') screenChanged() { this.fullscreen = !!document.fullscreenElement; }
  @HostListener('window:resize') resize() {
    this.world?.resize();
    if (this.mode === 'pause') this.world?.render(this.game, 0, this.prefs.tips);
  }
  @HostListener('window:blur') blur() { this.pause(); }
  @HostListener('document:visibilitychange') visibility() { if (document.hidden) this.pause(); }

  async start() {
    if (this.mode === 'loading') return;
    this.rideAudio.unlock();
    this.panel = null;
    this.clearInput();
    this.mode = 'loading';
    this.game = new Run();
    this.newRecord = false;
    this.unlocked = '';
    try {
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const { World } = await import('./game/world');
      if (this.destroyed) return;
      if (!this.world) this.world = new World(this.canvas.nativeElement, this.prefs.quality);
      await this.world.ready;
      if (this.destroyed) return;
      this.world.dress(this.prefs.outfit,this.prefs.bikeColor);
      this.world.reset(this.game);
      this.world.render(this.game,0,this.prefs.tips);
      this.resume();
      if (document.hidden) this.pause();
    } catch (e) {
      console.error(e);
      this.world?.destroy();
      this.world=undefined;
      this.mode = 'failed';
    }
    this.cd.markForCheck();
  }
  private clearInput() {
    this.keys.clear();
    this.pointers.clear();
    cancelAnimationFrame(this.frame);
  }
  pause() {
    if (this.mode !== 'ride') return;
    this.mode = 'pause';
    this.rideAudio.pause();
    this.clearInput();
    this.cd.markForCheck();
  }
  resume() {
    this.panel = null;
    this.rideAudio.unlock();
    this.mode = 'ride';
    this.last = performance.now();
    this.sampleStart=this.last;
    this.frames=this.fps=0;
    this.frame = requestAnimationFrame(this.tick);
  }
  home() {
    this.mode = 'home';
    this.panel = null;
    this.rideAudio.pause();
    this.clearInput();
  }
  private finish() {
    this.newRecord = this.game.score > this.prefs.best;
    this.prefs.best = Math.max(this.game.score,this.prefs.best);
    this.prefs.streak = Math.max(this.game.bestStreak,this.prefs.streak);
    this.save();
    if (this.prefs.loop) {
      this.unlockedAt-=this.game.time;
      this.game=this.game.nextLap();
      this.frame=requestAnimationFrame(this.tick);
      return;
    }
    this.mode = 'result';
    this.rideAudio.pause();
    this.clearInput();
  }

  private tick = (now: number) => {
    if (this.mode !== 'ride') return;
    const dt = clamp((now-this.last)/1000, 0, 0.1);
    if(this.prefs.stats) {
      this.frames++;
      if(now-this.sampleStart>=1000) {
        this.fps=Math.round(1000*this.frames/(now-this.sampleStart));
        this.frames=0;
        this.sampleStart=now;
      }
    }
    this.last = now;
    const index = this.game.index;
    const steer = Number(this.held('right'))-Number(this.held('left'));
    const pace = Number(this.held('up'))-Number(this.held('down'));
    this.game.advance(dt,steer,pace);
    this.rideAudio.ride(this.game.speed);
    if (index !== this.game.index) {
      const points=this.game.feedback?.points ?? 0;
      if (points) this.reward(points);
      this.rideAudio.effect(points ? 'hit' : 'miss');
    }
    this.world!.render(this.game,dt,this.prefs.tips);
    if (this.game.ended) this.finish();
    else this.frame = requestAnimationFrame(this.tick);
    this.cd.detectChanges();
  };

  held(action:string) {
    if (this.keys.has(action)) return true;
    for (const pressed of this.pointers.values()) if (pressed===action) return true;
    return false;
  }
  hold(e:PointerEvent, action:string) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId,action);
  }
  @HostListener('window:pointerup',['$event'])
  @HostListener('window:pointercancel',['$event'])
  release(e:PointerEvent) { this.pointers.delete(e.pointerId); }
  toss(item: Parcel) {
    if (this.mode === 'ride' && this.game.toss(item)) this.rideAudio.effect('throw');
  }
  private directions: Record<string,string> = {KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down'};
  @HostListener('window:keyup',['$event']) keyup(e: KeyboardEvent) { this.keys.delete(this.directions[e.code]); }
  @HostListener('window:keydown',['$event']) keydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === 'Escape' && !e.repeat) {
      if (this.panel) this.panel = null;
      else if (this.mode === 'pause') this.resume();
      else this.pause();
      return;
    }
    if (this.panel) return;
    if (e.code === 'Enter' && this.mode === 'home' && !(e.target instanceof HTMLButtonElement)) { void this.start(); return; }
    if (e.code === 'KeyP' && this.mode === 'pause' && !e.repeat) { this.resume(); return; }
    if (this.mode !== 'ride') return;
    const dir = this.directions[e.code];
    if (dir) { e.preventDefault(); this.keys.add(dir); return; }
    if (e.repeat) return;
    if (e.code === 'KeyP') this.pause();
    if (e.code === 'KeyJ' || e.code === 'Digit1') this.toss('paper');
    if (e.code === 'KeyK' || e.code === 'Digit2') this.toss('milk');
  }
  ngOnDestroy() {
    this.destroyed = true;
    this.clearInput();
    this.rideAudio.destroy();
    this.world?.destroy();
  }
}
