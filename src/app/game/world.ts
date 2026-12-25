import * as T from 'three';
import { Cyclist } from './cyclist';
import { Run, clamp, damp, mailboxX } from './run';
import { Shore } from './shore';
import { bend, yaw } from './path';
import { parcel } from './post';
import { setOf, slots, type BikeColor, type Outfit } from './wardrobe';
import { bufferSize, DetailController, detailLevels, type Quality } from './graphics';

const V = T.Vector3;

function contactShadow() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d')!;
  const fill=ctx.createRadialGradient(64,64,0,64,64,64);
  fill.addColorStop(0,'rgba(13,10,8,.66)');
  fill.addColorStop(1,'rgba(13,10,8,0)');
  ctx.fillStyle=fill; ctx.fillRect(0,0,128,128);
  const shadow=new T.Mesh(new T.PlaneGeometry(.68,2.5),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=.022;
  return shadow;
}

export class World {
  readonly marker={x:0,y:0,visible:false};
  readonly ready:Promise<void>;
  private readonly renderer:T.WebGLRenderer;
  private readonly nativeAA=matchMedia('(pointer: coarse)').matches;
  private multisample?:T.WebGLRenderTarget;
  private readonly output=new T.Scene();
  private readonly scene=new T.Scene();
  private readonly camera=new T.PerspectiveCamera(54,1,.06,260);
  private readonly sky = new T.Texture();
  private readonly light=new T.DirectionalLight(0xffe6bf,3.48);
  private rider = new Cyclist();
  private outfit = setOf('classic');
  private readonly contact = contactShadow();
  private readonly shore = new Shore(new Run().stops);
  private readonly parcels = { paper:parcel('paper'), milk:parcel('milk') };
  private readonly petals = new T.InstancedMesh(
    new T.SphereGeometry(.032,5,3),new T.MeshBasicMaterial({color:0xffd1dd}),112);
  private readonly dummy = new T.Object3D();
  private readonly guide = new T.InstancedMesh(
    new T.SphereGeometry(.034,7,5),new T.MeshBasicMaterial({transparent:true}),15);
  private readonly pulse = new T.Mesh(
    new T.RingGeometry(.91,1,44), new T.MeshBasicMaterial({color:0xffdc54,transparent:true,depthWrite:false}));
  private readonly hand = new V();
  private readonly end = new V();
  private readonly temp = new V();
  private readonly look = new V();
  private width=1;
  private height=1;
  private cameraX=0;
  private cameraSide=1;
  private viewLead=0;
  private readonly performance = new DetailController();
  private qualityMode:Quality;
  private readonly noMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private canvas:HTMLCanvasElement, quality:Quality) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:this.nativeAA,alpha:false,powerPreference:'high-performance'});
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=T.PCFShadowMap;
    this.ready = new T.TextureLoader().loadAsync('sky.jpg').then(texture=>{
      this.sky.copy(texture);
      this.sky.colorSpace=T.SRGBColorSpace;
      this.sky.needsUpdate=true;
      this.scene.background=this.sky;
    });
    this.scene.fog = new T.FogExp2(0xacbfcd,.014);
    this.scene.add(this.light,this.light.target,new T.HemisphereLight(0xe7f2ff,0xcabfb4,1.48));
    this.light.castShadow = true;
    const shadow=this.light.shadow;
    Object.assign(shadow.camera,{left:-16,right:16,top:18,bottom:-18,near:.5,far:86});
    shadow.camera.updateProjectionMatrix();
    shadow.normalBias=.018; shadow.bias=-.00015;
    shadow.radius=2;
    this.rider.root.add(this.contact);
    this.petals.frustumCulled=false;
    this.guide.frustumCulled=false;
    this.scene.add(this.guide,this.pulse);
    this.scene.add(this.shore.root,this.rider.root,this.parcels.paper,this.parcels.milk,this.petals);
    this.qualityMode=quality;
    this.quality(quality);
  }

  quality(mode:Quality) {
    this.qualityMode=mode;
    // WebGL 建立後無法變更原生抗鋸齒。桌機只有精緻模式使用額外的多重取樣緩衝區。
    if (mode==='high' && !this.nativeAA && !this.multisample) {
      this.multisample=new T.WebGLRenderTarget(1,1,{
        samples:Math.min(4,this.renderer.capabilities.maxSamples), colorSpace:T.SRGBColorSpace,
        resolveDepthBuffer:false
      });
      this.output.background=this.multisample.texture;
    } else if (mode!=='high' && this.multisample) {
      this.multisample.dispose();
      this.output.background=null;
      this.multisample=undefined;
    }
    this.performance.reset(mode,this.canvas.clientWidth<800);
    this.resize();
  }

  get bufferSize() {
    return {width:this.canvas.width,height:this.canvas.height};
  }

  dress(outfit:Outfit,bikeColor:BikeColor) {
    if (slots.every(key=>this.outfit[key]===outfit[key])) {
      this.rider.repaint(bikeColor);
      return;
    }
    const next=new Cyclist(outfit,bikeColor);
    next.root.add(this.contact);
    this.rider.root.removeFromParent();
    this.rider.dispose();
    this.rider=next;
    this.outfit={...outfit};
    this.scene.add(this.rider.root);
  }

  private applyDetail() {
    const level=detailLevels[this.performance.detail];
    const shadow = this.light.shadow, size=level.shadow;
    if (shadow.mapSize.x!==size) {
      shadow.mapSize.set(size,size);
      shadow.map?.dispose();
      shadow.map=null;
    }
    (this.scene.fog as T.FogExp2).density=level.fog;
    const next=bufferSize(this.width,this.height,devicePixelRatio,this.qualityMode,this.performance.detail);
    this.multisample?.setSize(next.width,next.height);
    if (next.width!==this.canvas.width || next.height!==this.canvas.height) {
      this.renderer.setSize(next.width,next.height,false);
    }
  }
  resize() {
    const wasCompact=this.width<800;
    this.width=this.canvas.clientWidth || innerWidth;
    this.height=this.canvas.clientHeight || innerHeight;
    if(wasCompact!==(this.width<800)) this.performance.reset(this.qualityMode,this.width<800);
    this.applyDetail();
    this.camera.aspect=this.width/this.height;
    this.camera.updateProjectionMatrix();
  }
  reset(run:Run) {
    this.resize();
    this.cameraX=run.x;
    this.cameraSide=run.target?.side ?? 1;
    this.viewLead=0;
    this.marker.visible=false;
  }

  private delivery(run:Run) {
    const f=run.flight;
    this.parcels.milk.visible=f?.item==='milk';
    this.parcels.paper.visible=f?.item==='paper';
    if(!f)return;
    const model=this.parcels[f.item], side=f.target.side;
    const phase=clamp(f.age/f.duration,0,1);
    const t=clamp((phase-.27)/.73,0,1);
    if(phase<=.27 || this.hand.lengthSq()===0) this.rider.handPosition(side,this.hand);
    const hit=f.result==='perfect'||f.result==='good';
    this.end.set(bend(f.landing)+side*(mailboxX-.23),hit?1.4:.25,-f.landing+.1);
    model.position.copy(this.hand).lerp(this.end,t);
    model.position.y+=4*t*(1-t)*(f.item==='paper'?1.12:.82);
    model.rotation.set(t*Math.PI*(f.item==='paper'?2:.33),t*side*1.55,Math.sin(t*6.28)*side*.6);
    model.scale.setScalar(1+.23*Math.sin(t*Math.PI));
  }

  private aiming(run:Run,tips:boolean) {
    const target=run.target;
    const dots=this.guide;
    dots.visible=tips && run.canThrow && run.error>=-run.window;
    if(target && dots.visible) {
      const s=run.progress, side=target.side;
      const end=run.ready ? target.at : s+run.range;
      dots.material.color.setHex(run.ready?0xffda45:0xfff9eb);
      dots.material.opacity=run.ready ? .98 : .56;
      for(let i=0;i<dots.count;i++) {
        const t=(i+1)/(dots.count+1);
        const x0=bend(s)+run.x+side*.67;
        const x1=bend(end)+side*(mailboxX-.23);
        const arc=4*t*(1-t)*(target.item==='paper'?1.12:.82);
        this.dummy.position.set(x0+(x1-x0)*t,1.4+arc,-s-.45-(end-s-.45)*t);
        this.dummy.scale.setScalar(1+t*.62);
        this.dummy.updateMatrix();
        dots.setMatrixAt(i,this.dummy.matrix);
      }
      dots.instanceMatrix.needsUpdate=true;
    }
    const last=run.stops[run.index-1], fb=run.feedback;
    this.pulse.visible=!!last && !!fb?.points && fb.age<.45 && !this.noMotion;
    if(this.pulse.visible && fb) {
      this.pulse.position.set(bend(last.at)+last.side*(mailboxX-.32),1.4,-last.at+.2);
      this.pulse.lookAt(this.camera.position);
      this.pulse.scale.setScalar(.18+fb.age*2.3);
      this.pulse.material.opacity=1-fb.age/.45;
    }
  }

  private follow(run:Run,dt:number) {
    const s=run.progress;
    const portrait=clamp((1.12-this.camera.aspect)*1.7,0,1);
    const yawHere=yaw(s);
    this.cameraX = damp(this.cameraX,run.x*(.85+.15*portrait),6+6*portrait,dt);
    const lead=run.target ? run.target.side*clamp((27-run.distance)/15,0,1):0;
    this.viewLead=damp(this.viewLead,lead,3.8,dt);
    // 從投擲手這一側跟車，避免投擲軌跡與箱口在畫面中重疊。
    this.cameraSide=damp(this.cameraSide,run.target?.side ?? this.cameraSide,1.7,dt);
    const back=3.9+1.94*portrait;
    const offset=this.noMotion ? 0 : (1.23-Math.abs(run.x)*.18)*(1-portrait)*this.cameraSide;
    this.camera.position.set(bend(s-back)+this.cameraX+offset,2.02+.48*portrait,back-s);
    const reach = clamp(1.53-this.viewLead*run.x*.38, .68, 2.61);
    this.look.set(bend(s+6)+this.cameraX*(.84+.16*portrait)+this.viewLead*(.84+(reach-.84)*portrait),.48,-s-6);
    this.camera.fov=53.5+16*portrait+(run.speed-6)*.58;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.look);
    if(!this.noMotion)this.camera.rotateZ(-.012*run.lean);
    this.camera.updateMatrixWorld();
    // 遠景跟隨鏡頭方向，保持山稜在地平線上方。
    const skyW = Math.min(.98,.54*this.camera.aspect);
    this.sky.repeat.set(skyW,.96);
    this.sky.offset.set(clamp(.5-skyW/2-.22*yawHere+.025,0,1-skyW),-.54);
    const target=run.target;
    this.marker.visible=!!target && run.distance>1;
    if(target) {
      const p=this.temp.set(bend(target.at)+target.side*mailboxX,1.96,-target.at).project(this.camera);
      this.marker.x=clamp((1+p.x)*this.width*.5,68,this.width-68);
      this.marker.y=clamp((1-p.y)*this.height*.5-6, this.width<530?161:124,this.height-83);
    }
  }

  private flutter(run: Run) {
    this.petals.visible=!this.noMotion;
    if(this.noMotion)return;
    const time=run.time;
    for(let i=0; i<this.petals.count; i++) {
      const p=(i*17.67+1100-run.progress)%37;
      const y=(i*3.17+150-time*(.5+i%5*.08))%8;
      const s=run.progress+p-4;
      this.dummy.position.set(bend(s)+Math.sin(time*.52+i)*1.2+Math.sin(i*12.35)*5.2,y,-s);
      this.dummy.rotation.set(time+i,time*.72+i*3,i+time*1.43);
      this.dummy.scale.set(.52,.12,.94);
      this.dummy.updateMatrix();
      this.petals.setMatrixAt(i,this.dummy.matrix);
    }
    this.petals.instanceMatrix.needsUpdate=true;
  }

  render(run:Run,dt:number,tips=true) {
    if(this.performance.sample(dt)) this.applyDetail();
    const s=run.progress, f=run.flight;
    this.rider.root.position.set(bend(s)+run.x,.005,-s);
    this.rider.root.rotation.y=yaw(s)-run.lean*.24;
    this.rider.update(dt,run.speed,run.lean,f?.target.side??0,f ? f.age/f.duration:0);
    if (!f) this.hand.setScalar(0);
    this.delivery(run);
    this.shore.update(s,run.time,this.performance.detail,run.lap);
    this.light.target.position.set(bend(s+8),0,-s-8);
    this.light.position.copy(this.light.target.position).add(this.temp.set(-29,23,-15));
    this.follow(run,dt);
    this.aiming(run,tips);
    this.flutter(run);
    if(this.multisample) this.renderer.setRenderTarget(this.multisample);
    this.renderer.render(this.scene,this.camera);
    if(this.multisample) {
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.output,this.camera);
    }
  }
  destroy() {
    const geometries=new Set<T.BufferGeometry>();
    const materials=new Set<T.Material>();
    this.scene.traverse(obj=>{
      if(obj instanceof T.InstancedMesh) obj.dispose();
      if(obj instanceof T.Mesh){
        geometries.add(obj.geometry);
        for (const material of [obj.material].flat()) materials.add(material);
      }
    });
    geometries.forEach(g=>g.dispose());
    materials.forEach(m=>{
      for (const value of Object.values(m)) if(value instanceof T.Texture)value.dispose();
      m.dispose();
    });
    this.sky.dispose();
    this.light.shadow.dispose();
    this.multisample?.dispose();
    this.renderer.dispose();
  }
}
