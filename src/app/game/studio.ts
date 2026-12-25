import * as T from 'three';
import { Cyclist } from './cyclist';
import type { BikeColor, WardrobeTab, Outfit } from './wardrobe';

type View = { y:number; z:number; span:number; angle:number };
const views:Record<WardrobeTab, View> = {
  set:    {y:.94, z:0, span:2.16, angle:2.12},
  bike:   {y:.51, z:0, span:1.86, angle:1.82},
  head:   {y:1.63, z:-.27, span:.85, angle:2.54},
  top:    {y:1.31, z:-.07, span:1.06, angle:2.37},
  bottom: {y:.75, z:.10, span:1.17, angle:1.25},
  gloves: {y:.91, z:-.52, span:.84, angle:2.60},
  shoes:  {y:.37, z:0, span:.91, angle:1.84},
  bag:    {y:1.29, z:.24, span:.90, angle:.4}
};

// 僅在試穿、改變視角或調整畫面大小時繪製。關閉衣櫃後釋放預覽用的 WebGL 資源。
export class Studio {
  private readonly renderer:T.WebGLRenderer;
  private readonly camera=new T.OrthographicCamera(-1,1,1,-1,.05,24);
  private readonly scene=new T.Scene();
  private readonly observer:ResizeObserver;
  private model?:Cyclist;
  private angle=views.set.angle;
  private view=views.set;
  private frame=0;

  constructor(private canvas:HTMLCanvasElement) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
    this.renderer.setPixelRatio(Math.max(1.25,Math.min(2,devicePixelRatio)));
    const key=new T.DirectionalLight(0xfff4d6,2.35);
    key.position.set(3,4,-3);
    const rim=new T.DirectionalLight(0xc7f8ff,2.4);
    rim.position.set(-2,2,3);
    this.scene.add(key,rim,new T.HemisphereLight(0xffffff,0xf8e8d6,1.7));
    this.observer=new ResizeObserver(()=>this.draw());
    this.observer.observe(canvas);
  }

  dress(outfit:Outfit, bikeColor:BikeColor) {
    if (this.model) {
      this.scene.remove(this.model.root);
      this.model.dispose();
    }
    this.model=new Cyclist(outfit,bikeColor);
    this.model.showBikeOnly(this.view===views.bike);
    this.model.update(.067,5,0,0,0);
    this.scene.add(this.model.root);
    this.draw();
  }
  repaint(color:BikeColor) {
    this.model?.repaint(color);
    this.draw();
  }
  focus(category:WardrobeTab) {
    this.view=views[category];
    this.model?.showBikeOnly(category==='bike');
    this.angle=this.view.angle;
    this.draw();
  }
  rotate(delta:number) {
    this.angle+=delta;
    this.draw();
  }
  private draw() {
    if(this.frame) return;
    this.frame=requestAnimationFrame(()=>{
      this.frame=0;
      const w=this.canvas.clientWidth, h=this.canvas.clientHeight;
      if(!w || !h) return;
      const current=this.renderer.getSize(new T.Vector2());
      if(current.x!==w || current.y!==h) this.renderer.setSize(w,h,false);
      const aspect=w/h;
      const {y,z,span}=this.view;
      const top=this.view===views.bike ? Math.max(.77,span*.5/aspect) : span*.5/Math.min(aspect,1);
      Object.assign(this.camera,{left:-top*aspect,right:top*aspect,top,bottom:-top});
      this.camera.position.set(Math.sin(this.angle)*5, y+.84, z+Math.cos(this.angle)*5);
      this.camera.lookAt(0,y,z);
      this.camera.updateProjectionMatrix();
      this.renderer.render(this.scene,this.camera);
    });
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.model?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
