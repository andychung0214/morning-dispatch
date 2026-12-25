import * as T from 'three';
import { asphalt } from './asphalt';
import { createTree } from './trees';
import { rail, utilityPole } from './utility';
import { createVilla } from './villas';
import { postbox } from './post';
import { villaRandom } from './villas-materials';
import { firstStop, spacing, mailboxX, lapLength, type Stop } from './run';

import { bend, yaw } from './path';
import { coast } from './coast';
import { detailLevels, type Detail } from './graphics';
import { SceneryBatches } from './graphics-batches';

// 沿道路中心線建立帶狀網格。地面與路緣在彎道處共用同一組取樣點。
function strip(x1:number,x2:number,y1:number,y2:number,material:T.Material,repeat=1) {
  const pos:number[] = [], uv:number[] = [], triangles:number[] = [];
  for (let s=-54;s<=675;s+=1.5) {
    const n=pos.length/3;
    pos.push(bend(s)+x1,y1,-s,bend(s)+x2,y2,-s);
    uv.push(0,s/repeat,1,s/repeat);
    if(n>0) triangles.push(n-2,n-1,n,n,n-1,n+1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const surface = new T.Mesh(geometry,material);
  surface.receiveShadow = true;
  return surface;
}

function paving() {
  const rnd = villaRandom(552);
  const c = document.createElement('canvas');
  c.width=512; c.height=512;
  const g=c.getContext('2d')!;
  g.fillStyle='#726e61'; g.fillRect(0,0,512,512);
  for (let j=0;j<6;j++) for(let i=-1;i<4;i++) {
    g.fillStyle='hsl(38 13% ' + (64+rnd()*12)+'%)';
    g.fillRect(i*128+(j%2)*64,Math.floor(j*512/6),126,84);
  }
  for(let i=0;i<56000;i++) {
    g.fillStyle= rnd()>.5?'#26211b20':'#ffffff40';
    g.fillRect(rnd()*512,rnd()*512,rnd()*2,rnd()*2);
  }
  const t=new T.CanvasTexture(c);
  t.wrapS=t.wrapT=T.RepeatWrapping; t.colorSpace=T.SRGBColorSpace; t.anisotropy=4;
  return t;
}

function sea() {
  const c=document.createElement('canvas');
  c.width=c.height=512;
  const g=c.getContext('2d')!, rnd=villaRandom(72);
  g.fillStyle='#408eab';g.fillRect(0,0,512,512);
  for(let i=0;i<11000;i++) {
    g.fillStyle=rnd()>.5?'#b8edf78a':'#11466663';
    if(rnd()>.97)g.fillStyle='#fff5c9ef';
    g.fillRect(rnd()*512,rnd()*512,1+rnd()*14,1+rnd()*1.1);
  }
  const t=new T.CanvasTexture(c);
  t.wrapS=t.wrapT=T.RepeatWrapping; t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=2;
  const material = new T.ShaderMaterial({
    uniforms: { ripples:{value:t}, time:{value:0} },
    vertexShader:`
      varying vec3 surface;
      void main(){
        vec4 v=modelMatrix*vec4(position,1.);
        surface=v.xyz;
        gl_Position=projectionMatrix*viewMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 surface;
      uniform sampler2D ripples;
      uniform float time;
      void main(){
        vec3 rel=surface-cameraPosition;
        float d=length(rel);
        vec2 p=surface.xz*.034;
        float a=texture2D(ripples,p+vec2(time*.002,time*.008)).g;
        float b=texture2D(ripples,p*.53-vec2(time*.006,time*.004)).g;
        float light=pow(max(0.,dot(normalize(rel.xz),normalize(vec2(-.6,-1.)))),18.);
        vec3 col=mix(vec3(.025,.26,.31),vec3(.045,.19,.295),smoothstep(8.,115.,d));
        col+=vec3(.065,.16,.26)*(a+b-.51)*1.5;
        col+=vec3(1.,.78,.42)*light*(.18+smoothstep(.57,.88,a+b)*1.3);
        gl_FragColor=vec4(mix(col,vec3(.35,.51,.63),smoothstep(60.,265.,d)),1.);
        #include <colorspace_fragment>
      }`
  });
  material.addEventListener('dispose',()=>t.dispose());
  const ocean = new T.Mesh(new T.PlaneGeometry(460,1200),material);
  ocean.renderOrder=1;
  ocean.rotation.x=-Math.PI/2; ocean.position.set(-225,-5,-250);
  return ocean;
}

export class Shore {
  readonly root = new T.Group();
  private readonly blocks: {at:number;group:T.Group;opening?:boolean;restart?:boolean}[] = [];
  private readonly ocean = sea();
  private readonly batches:SceneryBatches;

  constructor(stops: Stop[]) {
    const road=new T.MeshLambertMaterial({map:asphalt()});
    const walk=new T.MeshLambertMaterial({map:paving()});
    const curb=new T.MeshLambertMaterial({color:0xb1aa9a,side:T.DoubleSide});
    const grass=new T.MeshLambertMaterial({color:0x63713a});
    this.root.add(strip(-4,4,0,0,road,spacing),this.ocean);
    for(const side of [-1,1]) {
      this.root.add(strip(side*4,side*4,0,.12,curb));
      const edge = side>0 ? 4 : -6.35;
      this.root.add(strip(edge,edge+2.35,.12,.12,walk,2.4));
    }
    this.root.add(strip(6.15,58,.08,.08,grass),strip(-6.35,-6.35,-6,.12,curb));
    const houses = Array.from({length:6},(_,i)=>createVilla(i));
    const random=villaRandom(1234);
    const brownstone = new T.MeshStandardMaterial({map:paving(),color:0xc1baa8});
    brownstone.map!.repeat.set(9,1);
    const wallTemplate = new T.Mesh(new T.BoxGeometry(1.1,1.85,27.35),brownstone);
    wallTemplate.castShadow = wallTemplate.receiveShadow = true;

    for(let i=-2; i<stops.length; i++) {
      const stop = stops[i];
      const at = firstStop + i*spacing;
      const group=new T.Group();
      this.blocks.push({at,group,opening:i<0}); this.root.add(group);
      group.add(coast(at,stop?.side===-1));
      const place = (obj:T.Object3D,x:number,s:number,y=.12,angle=0) => {
        obj.position.set(bend(s)+x,y,-s);
        obj.rotation.y = yaw(s)+angle;
        group.add(obj);
        return obj;
      };
      const plant = (kind:'cherry'|'green'|'pine',x:number,s:number,scale:number) => {
        const tree=place(createTree(kind),x,s,.11,random()*Math.PI*2);
        tree.scale.setScalar(scale*(.9+random()*.2));
      };
      if(stop) {
        const side = stop.side;
        const villa=place(houses[i%6].clone(),side*6.24,at,.12,-side*Math.PI/2);
        if (side===-1) {
          const lot = new T.Mesh(new T.BoxGeometry(16,5.98,20),curb);
          lot.position.set(0,-3.04,-8);
          villa.add(lot);
        }
        place(postbox(),side*mailboxX,at,.12,-side*1.13);
        plant(i%3===0?'cherry':'green',side*6.85,at+8.5,1.05);
        plant(i%2===0?'pine':'green',side*8.3,at-8.7,.88);
        plant('green',side*15.6,at+9.2,1.24);
      }
      if(stop?.side!==1) {
        place(wallTemplate.clone(),7.25,at,.92);
        for(let j=-3;j<=3;j++) {
          const hedge = place(createTree('hedge'),6.7,at+j*3.85,.85,Math.PI/2);
          hedge.scale.set(1.22,1.3,1.1);
        }
        for(let j=-2;j<=2;j++) {
          plant((j+i)%3===0?'cherry':j%2?'green':'pine',7.9+random()*3,at+j*5,1.18);
        }
      }
      if(stop?.side!==-1) {
        for(let j=-1;j<=1;j++) {
          const s=at+j*9-4.5;
          const fence=place(rail(),-4.53,s);
          this.connect(fence,s,9);
        }
        if(i%3!==1) plant(i%2?'green':'cherry',-5.95,at-7,1.16);
        if(i%3===0) plant('pine',-6,at+8,.93);
      }
      plant(i%3===0?'pine':'green',6.12,at-11.9,1.15);
      plant('pine',14.6,at-12.4,1.85);
      const s=at-6.2;
      this.connect(place(utilityPole(),5.52,s),s,spacing);
      if ((i>=0 && i<5) || i>=stops.length-2) {
        const repeat=group.clone();
        const shift = i<5 ? lapLength : -lapLength;
        repeat.position.z=-shift;
        this.blocks.push({at:at+shift,group:repeat,restart:shift<0});
        this.root.add(repeat);
      }
    }
    this.batches=new SceneryBatches(this.root,this.blocks);
  }

  private connect(model:T.Object3D,s:number,length:number) {
    const dx=bend(s+length)-bend(s);
    model.rotation.y=-Math.atan2(dx,length);
    model.scale.z=Math.hypot(length,dx)/length;
  }
  update(s:number,time:number,detail:Detail,lap:number) {
    this.ocean.material.uniforms['time'].value=time;
    for (const block of this.blocks) {
      const distance=block.at-Math.floor(s);
      block.group.visible=distance>=-24 && distance<detailLevels[detail].distance
        && !(block.opening && lap>1) && !(block.restart && lap===1);
    }
    this.batches.update(s,detail);
  }
}
