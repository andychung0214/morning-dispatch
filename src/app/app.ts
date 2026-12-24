import { Component, ChangeDetectorRef, ElementRef, HostListener, OnDestroy, ViewChild, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { A11yModule } from '@angular/cdk/a11y';
import { RideAudio } from './game/audio';
import { Run, Parcel, finishLine, clamp, stopCount } from './game/run';
import type { World } from './game/world';

@Component({
  selector: 'md-icon',
  template: '<svg aria-hidden="true" viewBox="0 0 24 24"><use [attr.href]="\'icons.svg#\' + name()" /></svg>'
})
class Icon { name = input.required<string>(); }

type Mode = 'home' | 'loading' | 'ride' | 'pause' | 'result' | 'failed';
type Panel = 'help' | 'settings' | null;
type Quality = 'auto' | 'high' | 'low';
interface Prefs { audio: boolean; quality: Quality; theme: string; tips: boolean; loop: boolean; best: number; streak: number; }
const preferenceKey = 'morning-dispatch.v1';

@Component({
  selector: 'md-game',
  imports: [Icon, MatButtonModule, A11yModule],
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
  prefs: Prefs = {audio:true, quality:'auto', theme:'forest', tips:true, loop:false, best:0, streak:0};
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
      this.prefs = {...this.prefs, ...prev};
    } catch { /* 私密瀏覽仍可進行配送。 */ }
    if (!this.prefs.audio) this.rideAudio.setEnabled(false);
  }

  save() {
    try { localStorage.setItem(preferenceKey,JSON.stringify(this.prefs)); } catch { /* 無法儲存時使用本次紀錄。 */ }
  }
  sound() {
    this.prefs.audio = !this.prefs.audio;
    this.rideAudio.setEnabled(this.prefs.audio);
    this.save();
  }
  quality(value: Quality) {
    this.prefs.quality = value;
    this.world?.quality(value);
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
    try {
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const { World } = await import('./game/world');
      if (this.destroyed) return;
      if (!this.world) this.world = new World(this.canvas.nativeElement, this.prefs.quality);
      await this.world.ready;
      if (this.destroyed) return;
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
    this.last = now;
    const index = this.game.index;
    const steer = Number(this.held('right'))-Number(this.held('left'));
    const pace = Number(this.held('up'))-Number(this.held('down'));
    this.game.advance(dt,steer,pace);
    this.rideAudio.ride(this.game.speed);
    if (index !== this.game.index) this.rideAudio.effect(this.game.feedback?.points ? 'hit' : 'miss');
    this.world!.render(this.game,dt,this.prefs.tips);
    if (this.game.ended) this.finish();
    else this.frame = requestAnimationFrame(this.tick);
    this.cd.detectChanges();
  };

  held(action:string) { return this.keys.has(action) || [...this.pointers.values()].includes(action); }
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
