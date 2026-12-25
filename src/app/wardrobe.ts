import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, input, output } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { Icon } from './icon';
import { available, bikeColors, bikePaints, categories, equipped, level, styles, tryOn,
  type Appearance, type BikeColor, type WardrobeTab, type Outfit, type Style } from './game/wardrobe';
import type { Studio } from './game/studio';

@Component({
  selector:'md-wardrobe',
  imports:[Icon,A11yModule],
  templateUrl:'./wardrobe.html',
  styleUrl:'./wardrobe.scss',
  host:{'(click)':'cancel.emit()'}
})
export class Wardrobe implements OnInit, AfterViewInit, OnDestroy {
  readonly points=input.required<number>();
  readonly outfit=input.required<Outfit>();
  readonly bikeColor=input.required<BikeColor>();
  readonly apply=output<Appearance>();
  readonly cancel=output<void>();
  @ViewChild('preview') private preview!:ElementRef<HTMLCanvasElement>;
  private readonly cd=inject(ChangeDetectorRef);
  private studio?:Studio;
  private destroyed=false;
  private drag?:{id:number;x:number};
  readonly categories={...categories,bike:'車色'};
  readonly tabs=Object.keys(this.categories) as WardrobeTab[];
  readonly bikeColors=bikeColors;
  readonly bikePaints=bikePaints;
  readonly styles=styles;
  readonly number=new Intl.NumberFormat('zh-TW');
  private draft!:Outfit;
  category:WardrobeTab='set';
  paint!:BikeColor;
  displayed!:Outfit;
  ready=false;
  failed=false;
  detail=false;
  get rank() { return level(this.points()); }
  get next():Style | undefined { return this.styles[this.rank]; }
  get progress() {
    const floor=this.styles[this.rank-1].threshold;
    return this.next ? (this.points()-floor)/(this.next.threshold-floor)*100 : 100;
  }
  get selected() { return this.category==='bike' ? this.paint : equipped(this.displayed,this.category); }
  get active() { return this.category==='bike' ? this.bikeColor() : equipped(this.outfit(),this.category); }
  get option() { return styles.find(s=>s.id===this.selected); }
  get blocked() { return !available(this.displayed,this.points()); }
  get name() {
    if(this.category==='bike') return bikePaints[this.paint].name;
    return this.category==='set' ? this.option?.name ?? '自由混搭' : this.option?.[this.category];
  }
  get missing() { return Math.max(0,(this.option?.threshold ?? 0)-this.points()); }
  ngOnInit() {
    this.draft=this.displayed=this.outfit();
    this.paint=this.bikeColor();
  }

  async ngAfterViewInit() {
    try {
      const {Studio}=await import('./game/studio');
      if(this.destroyed) return;
      this.studio=new Studio(this.preview.nativeElement);
      this.studio.dress(this.displayed,this.paint);
      this.studio.focus(this.detail ? this.category : 'set');
      this.ready=true;
    } catch {
      this.failed=true;
    }
    this.cd.markForCheck();
  }
  changeTab(category: WardrobeTab) {
    if(category===this.category) return;
    // 未解鎖的試穿僅影響當前頁籤，離開時回到先前的合法搭配。
    if(this.blocked) this.show(this.draft);
    this.category=category;
    this.detail=category!=='set';
    this.studio?.focus(category);
  }
  select(style:Style) {
    if(this.category==='bike') return;
    const outfit=tryOn(this.draft,this.category,style.id);
    if(available(outfit,this.points())) this.draft=outfit;
    this.show(outfit);
  }
  repaint(color:BikeColor) {
    this.paint=color;
    this.studio?.repaint(color);
  }
  reset() {
    this.draft=this.outfit();
    this.paint=this.bikeColor();
    this.show(this.draft);
    this.changeTab('set');
    this.studio?.focus('set');
  }
  save() {
    if(!this.blocked) this.apply.emit({outfit:this.displayed,bikeColor:this.paint});
  }
  private show(outfit:Outfit) {
    this.displayed=outfit;
    this.studio?.dress(outfit,this.paint);
  }
  zoom() {
    this.detail=!this.detail;
    this.studio?.focus(this.detail ? this.category : 'set');
  }
  turn(direction:number) {
    this.studio?.rotate(direction*Math.PI/4);
  }
  begin(event:PointerEvent) {
    if(!event.isPrimary) return;
    this.preview.nativeElement.setPointerCapture(event.pointerId);
    this.drag={id:event.pointerId,x:event.clientX};
  }
  move(event:PointerEvent) {
    if(this.drag?.id!==event.pointerId) return;
    this.studio?.rotate((this.drag.x-event.clientX)*Math.PI*2/this.preview.nativeElement.clientWidth);
    this.drag.x=event.clientX;
  }
  end(event:PointerEvent) {
    if(this.drag?.id===event.pointerId) this.drag=undefined;
  }
  ngOnDestroy() {
    this.destroyed=true;
    this.studio?.destroy();
  }
}
