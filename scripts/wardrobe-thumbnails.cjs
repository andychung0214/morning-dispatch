// 執行 node scripts/wardrobe-thumbnails.cjs，使用與遊戲相同的騎士模型離線繪製縮圖。
const { buildSync } = require('esbuild');
const { chromium } = require('playwright');
const { mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function drawWardrobe({ T, Cyclist, Parts, kit, wear, styles, categories, setOf, bikeColors }) {
  const width = 320;
  const renderer = new T.WebGLRenderer({ antialias:true, alpha:true });
  renderer.setSize(width * 2, width * 2);
  const output = document.createElement('canvas');
  output.width = output.height = width;
  const ctx = output.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const catalog = document.createElement('canvas');
  const tile = 146;
  catalog.width = styles.length * tile;
  catalog.height = Object.keys(categories).length * tile;
  const sheet = catalog.getContext('2d');
  sheet.fillStyle = '#122522';
  sheet.fillRect(0, 0, catalog.width, catalog.height);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .5, 8);
  const scene = new T.Scene();
  const light = (color, intensity, x, y, z) => {
    const sun = new T.DirectionalLight(color, intensity);
    sun.position.set(x, y, z-3);
    sun.target.position.set(0,0,-3);
    camera.add(sun,sun.target);
  };
  scene.add(camera, new T.HemisphereLight(0xe5f6ff, 0xffe3d3, 1.38));
  light(0xfff1d8, 2.05, -3.5, 5, 3.1);
  light(0xd2eaff, .83, 4, 1.2, 2);
  light(0xbcf3ff, 2.4, 2.5, 2.2, -4);
  const fabric = new T.MeshStandardMaterial({vertexColors:true,roughness:.74});

  // 原版的短袖和短褲與皮膚合併在同一個網格，縮圖僅保留衣物。
  function crop(mesh, end) {
    const original=mesh.geometry;
    const positions=original.getAttribute('position');
    const indices=original.index.array;
    const keep=[];
    for (let i=0; i<indices.length; i+=3) {
      const face=indices.subarray(i,i+3);
      if (face.every(n=>positions.getY(n)<end)) keep.push(...face);
    }
    mesh.geometry=original.clone().setIndex(keep).toNonIndexed();
    mesh.material=fabric;
  }

  // 僅在縮圖將骨架拉直，讓左右袖口、衣襬與鞋面都能辨識。
  function pose(rider, id, category) {
    const group = new T.Group();
    const {body, head, hips, limbs} = rider;
    const set = category === 'set';
    function part(source, x=0, y=0, z=0) {
      const copy = source.clone(false);
      copy.position.set(x,y,z);
      copy.rotation.set(0,0,0);
      copy.scale.setScalar(1);
      group.add(copy);
      return copy;
    }
    function isolated(classic, alternative) {
      const parts = new Parts();
      if (id === 'classic') classic(parts);
      else alternative(parts, id);
      const mesh = parts.mesh(fabric);
      group.add(mesh);
    }
    if (set || category === 'head') {
      part(head,0,.734,.018).rotation.set(.036,.12,-.035);
    }
    if (set) part(body);
    if (category === 'top') isolated(kit.cyclingShirt, wear.shirt);
    if (category === 'bag') isolated(kit.satchel, wear.backpack);
    if (category === 'bottom') part(hips);
    for (const {s, upper, lower, hand, thigh, calf, shoe} of limbs) {
      if (set || category === 'top') {
        const arm = part(upper,...kit.shoulder(s));
        arm.rotation.set(-Math.PI+.08,0,s*(set ? .22 : .42),'ZXY');
        if (!set && id==='classic') crop(arm,.224);
        if (set || id!=='classic') {
          const elbow = arm.localToWorld(new T.Vector3(0,.31,0));
          const forearm = part(lower,...elbow.toArray());
          forearm.rotation.set(-Math.PI+.18,0,s*(set?-.08:.22),'ZXY');
        }
      }
      if (category === 'bottom') {
        const leg = part(thigh,s*.083,0,0);
        leg.rotation.set(-Math.PI+.11,0,s*.15,'ZXY');
        if (id==='classic') crop(leg,.351);
        if (id !== 'classic') {
          const knee = leg.localToWorld(new T.Vector3(0,.444,0));
          part(calf,...knee.toArray()).rotation.set(Math.PI-.1,0,s*.08,'ZXY');
        }
      }
      if (category === 'gloves') {
        const glove = part(hand,s*.050,s*.018,-.02*s);
        glove.rotation.set(.13,-s*.14,-.35);
        if (s<0) glove.scale.x=-1;
      }
      if (category === 'shoes') {
        const foot = part(shoe,s*.064,0,-s*.039);
        foot.rotation.y=-s*.06;
      }
    }
    return group;
  }

  function draw(group, category) {
    const views = {
      set:[.55,.04,-1], head:[.74,.16,-1], top:[.38,.14,-1], bike:[1,.08,-.18],
      bottom:[.46,.21,1], gloves:[.08,.42,1], shoes:[.93,.68,-.73], bag:[.51,.36,1],
    };
    camera.position.set(...views[category]).normalize().multiplyScalar(3);
    camera.lookAt(0,0,0);
    camera.updateMatrixWorld();
    group.updateMatrixWorld();
    const box = new T.Box3();
    const p = new T.Vector3();
    // 以攝影機座標量測物件輪廓，避免耳朵、皇冠與背帶被裁掉。
    for (const mesh of group.children) {
      const pos = mesh.geometry.getAttribute('position');
      const project = new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
      for (let i=0; i<pos.count; i++) box.expandByPoint(p.fromBufferAttribute(pos,i).applyMatrix4(project));
    }
    const center = box.getCenter(new T.Vector3());
    const size = box.getSize(new T.Vector3());
    const portrait=category==='set';
    const half = portrait ? size.x*.56 : Math.max(size.x,size.y)*.54;
    camera.left=center.x-half;
    camera.right=center.x+half;
    const halfHeight=half*output.height/output.width;
    camera.top=portrait ? box.max.y+half*.09 : center.y+halfHeight;
    camera.bottom=camera.top-2*halfHeight;
    camera.updateProjectionMatrix();
    scene.add(group);
    renderer.render(scene,camera);
    ctx.clearRect(0,0,output.width,output.height);
    ctx.drawImage(renderer.domElement,0,0,output.width,output.height);
    scene.remove(group);
    for (const mesh of group.children) if(mesh.material===fabric)mesh.geometry.dispose();
    return output.toDataURL('image/webp',.94);
  }

  const files = {};
  styles.forEach(({id},col)=>{
    const rider = new Cyclist(setOf(id));
    Object.keys(categories).forEach((category,row)=>{
      const name = category+'-'+id;
      files[name]=draw(pose(rider,id,category),category);
      const x = col*tile, y=row*tile;
      sheet.fillStyle='#2c443e';
      sheet.fillRect(x+2,y+2,tile-4,tile-4);
      sheet.drawImage(output,x+10,y+2,tile-20,tile-20);
      sheet.font='12px sans-serif';
      sheet.textAlign='center';
      sheet.fillStyle='#ffffff';
      sheet.fillText(name,x+tile/2,y+tile-7);
    });
    rider.dispose();
  });
  output.width=480;
  output.height=288;
  ctx.imageSmoothingQuality='high';
  renderer.setSize(output.width*2,output.height*2);
  const rider=new Cyclist();
  for (const color of bikeColors) {
    rider.repaint(color);
    files['bike-'+color]=draw(rider.bikeRoot,'bike');
  }
  rider.rig.add(rider.bikeRoot);
  rider.dispose();
  renderer.dispose();
  return { files, sheet:catalog.toDataURL('image/png') };
}

async function main() {
  const result = buildSync({
    stdin:{
      resolveDir:path.join(root,'src/app/game'),
      contents:`
        import * as T from 'three';
        import { Cyclist } from './cyclist';
        import { Parts } from './cyclist-geometry';
        import * as kit from './cyclist-kit';
        import * as wear from './cyclist-wear';
        import { styles, categories, setOf, bikeColors } from './wardrobe';
        window.models = { T, Cyclist, Parts, kit, wear, styles, categories, setOf, bikeColors };
      `,
    },
    bundle:true, write:false,
  });
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    await page.addScriptTag({content:result.outputFiles[0].text});
    const {files, sheet}=await page.evaluate('('+drawWardrobe+')(window.models)');
    function save(name,url) {
      const file=path.join(root,name);
      mkdirSync(path.dirname(file),{recursive:true});
      writeFileSync(file,Buffer.from(url.split(',')[1],'base64'));
    }
    for (const [name,url] of Object.entries(files)) save('public/wardrobe/'+name+'.webp',url);
    save('preview/wardrobe-thumbnails.png',sheet);
    console.log('已建立 '+Object.keys(files).length+' 張造型縮圖。');
  } finally {
    await browser.close();
  }
}

main().catch(err=>{console.error(err);process.exitCode=1});
