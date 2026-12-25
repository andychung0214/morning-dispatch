import * as THREE from 'three';
import { Parts, Point, sides, vec } from './cyclist-geometry';
import type { StyleId } from './wardrobe';
import { costumeHead, hat } from './cyclist-wear-head';
import { backpack, cuff, glove, outfitHips, pants, shirt, shoes, sleeves } from './cyclist-wear';

const green = 0x075640, shade = 0x033b32, seam = 0x277663;
const ink = 0x1d2330, graphite = 0x333843, black = 0x141a1f;
const white = 0xfff6df, coolWhite = 0xdedccd, gold = 0xe8b857;
const skin = 0xcc8256, tan = 0xe4a273, warm = 0xbb6745;
const leather = 0x8c4420, leatherEdge = 0x52281a, chestnut = 0xaf5d2d;

export const hipHeight = 1.043;
export const hipZ = .243;
export const shoulder = (s: number): Point => [s*.169,.536,-.012];

/** 背部的轉印圖案貼合衣料弧度，避免平面文字穿過肩胛。 */
function lettering() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff5da';
  ctx.textAlign = 'center';
  ctx.font = 'italic 1000 100px Arial, sans-serif';
  ctx.fillText('DISPATCH',256,91,480);
  ctx.fillStyle = '#e9b95b';
  ctx.fillRect(36,106,440,8);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const ink = new THREE.MeshStandardMaterial({map:texture, alphaTest:.4, roughness:.87});
  const decal = new THREE.PlaneGeometry(.254,.069,16,2);
  const p = decal.getAttribute('position');
  for (let i=0; i<p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i,.002 + (.112-y*.12) * Math.sqrt(1-(x/.193)**2));
  }
  decal.computeVertexNormals();
  const mesh = new THREE.Mesh(decal,ink);
  mesh.position.set(0,.463,.001);
  return mesh;
}

export function addLettering(bike: THREE.Group, body: THREE.Mesh, top: StyleId = 'classic') {
  if (typeof document === 'undefined') return;
  const back = lettering();
  const frameInk=top==='classic' ? back.material.clone() : back.material;
  if (top === 'classic') body.add(back);
  else back.geometry.dispose();
  for (const s of sides) {
    const decal = new THREE.PlaneGeometry(.322,.04,4,8);
    const p = decal.getAttribute('position');
    for (let i=0; i<p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const radius = .031 - .0095*s*x;
      p.setZ(i,Math.sqrt(radius*radius-y*y)+.0006);
    }
    decal.computeVertexNormals();
    const mesh = new THREE.Mesh(decal, frameInk);
    const right = vec(0,.394*s,-.497*s).normalize();
    const front = vec(s,0,0);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,vec().crossVectors(front,right),front));
    mesh.position.set(0,.471,-.1505);
    bike.add(mesh);
  }
  return frameInk;
}

export function pelvis(material: THREE.Material, bottom: StyleId = 'classic') {
  const m = new Parts();
  if (bottom !== 'classic') outfitHips(m,bottom);
  else m.form(ink,[
    [-.088,.032,.024,.013],[-.079,.112,.067,.025],[-.051,.142,.104,.027],
    [.004,.156,.125,.014],[.058,.148,.113,-.019],[.098,.133,.101,-.059],
    [.132,.085,.064,-.06],[.138,.01,.01,-.07],
  ],undefined,undefined,20);
  const mesh = m.mesh(material);
  mesh.position.set(0,hipHeight,hipZ);
  return mesh;
}

export function satchel(m: Parts) {
  // 肩帶、包身、側邊滾條與黃銅扣具
  const strap: Point[] = [
    [-.126,.532,-.077],[-.115,.586,-.044],[-.115,.594,.018],
    [-.134,.556,.067],[-.144,.464,.083],[-.126,.39,.097],[-.055,.249,.136],
  ];
  for (let i=1; i<strap.length; i++) {
    m.rod(leatherEdge,strap[i-1],strap[i],.017,.017,8);
  }
  m.tube(chestnut,strap.slice(2).map(([x,y,z]) => [x,y,z+.015]),.005);
  m.tube(leather,[strap[0],[-.07,.468,-.126],[.033,.34,-.126],[.141,.23,-.063],[.169,.172,.071],[.175,.17,.132]],.016);
  m.block(leatherEdge,[.036,.15,.148],[.335,.161,.093],.023);
  m.block(leather,[.036,.148,.158],[.329,.157,.089],.018);
  m.block(0x6a3219,[.036,.177,.2],[.326,.114,.022],.011);
  m.block(chestnut,[.036,.183,.205],[.326,.106,.02],.01);
  m.rod(0xcf8d54,[-.119,.136,.215],[.189,.136,.215],.0018);
  for (const s of sides) {
    const x = .036+s*.111;
    m.block(leatherEdge,[x,.14,.216],[.022,.116,.006],.002);
    m.block(gold,[x,.121,.22],[.029,.024,.007],.002);
    m.block(leather,[x,.122,.225],[.02,.014,.004]);
    m.oval(gold,[x,.153,.219],[.0035,.0035,.003]);
  }
  // 信封壓紋
  m.block(leatherEdge,[.036,.184,.217],[.059,.036,.003]);
  m.tube(gold,[[.012,.196,.219],[.036,.18,.219],[.06,.196,.219]],.0018,4,4);
  // 捲報以不同角度露出包口，頂端顯示層層捲起的紙邊。
  for (const [x,y,a] of [[.119,.37,.31],[.215,.329,.55]]) {
    const at: Point = [x,y,.14];
    const tilt: Point = [0,0,-a];
    m.form(white,[
      [-.188,.027,.027],[-.111,.027,.027],[-.109,.028,.028,0,0,leather],
      [-.099,.028,.028,0,0,leather],[-.098,.027,.027],[-.031,.027,.027],
      [-.03,.027,.027,0,0,graphite],[-.019,.027,.027,0,0,graphite],[-.018,.027,.027],
      [0,.027,.027],[.001,.021,.021,0,0,coolWhite],[.001,.017,.017,0,0,graphite],
      [.001,.014,.014],[.001,.009,.009],[.001,.006,.006,0,0,ink],[0,.001,.001,0,0,ink],
    ],at,tilt,12);
    for (let i=0; i<7; i++) {
      const p = .041+i*.006;
      m.block(0x948e83,[x-p*Math.sin(a),y-p*Math.cos(a),.167],[.029,.002,.001],0,tilt);
    }
  }
}

export function cyclingShirt(m: Parts) {
  m.form(green,[
    [.012,.131,.097,-.001,0,shade],[.062,.157,.127,.003,0,shade],[.076,.155,.125,.003],
    [.118,.15,.119,.002],[.174,.144,.11,.003],[.22,.142,.109,.003],
    [.248,.147,.112,.002],[.265,.147,.106,0,0,shade],[.284,.149,.108],
    [.339,.163,.115],[.407,.186,.118],[.465,.192,.11],[.507,.193,.104],
    [.539,.182,.098],[.567,.152,.085],[.594,.095,.072],
    [.604,.071,.065,0,0,shade],[.62,.07,.064,0,0,shade],[.621,.01,.01],
  ],undefined,undefined,28);
  for (const s of sides) {
    m.tube(seam,[[s*.146,.232,.003],[s*.159,.334,.032],[s*.176,.426,.041],[s*.122,.56,.065],[s*.079,.594,.05]],.0025);
    m.tube(shade,[[s*.073,.601,.028],[s*.11,.59,.032],[s*.155,.565,.018],[s*.178,.548,.011]],.0035);
  }
  m.tube(white,[[-.062,.608,.031],[0,.608,.067],[.062,.608,.031]],.0027);
  m.tube(ink,[[0,.21,-.107],[0,.403,-.118],[0,.526,-.1],[0,.609,-.061]],.0037);
}

export function jersey(material: THREE.Material, top: StyleId = 'classic', bag: StyleId = 'classic') {
  const m = new Parts();
  if (top === 'classic') cyclingShirt(m);
  else shirt(m,top);
  m.rod(skin,[0,.576,0],[0,.678,.027],.067,.061,14);
  if (bag === 'classic') satchel(m);
  else backpack(m,bag);
  return m.mesh(material);
}

export function helmet(material: THREE.Material, head: StyleId = 'classic') {
  const m = new Parts();
  if (head === 'shiba' || head === 'space' || head === 'duck') {
    costumeHead(m,head);
    return m.mesh(material);
  }
  // 頭部朝向 -Z，顴骨、下顎及後頸用不同截面。
  m.form(tan,[
    [-.113,.018,.024,-.057,0,warm],[-.102,.041,.048,-.04,0,skin],
    [-.086,.052,.061,-.027],[-.061,.066,.077,-.009],
    [-.029,.077,.093],[.012,.079,.1],[.065,.067,.079],[.091,.02,.023],
  ],undefined,undefined,18);
  m.oval(tan,[0,-.037,-.092],[.015,.027,.015],[.26,0,0]);
  m.oval(0x87402e,[0,-.074,-.086],[.021,.0024,.003]);
  m.oval(0x332320,[0,.003,.04],[.082,.086,.071]);
  m.oval(0x271c19,[0,-.041,.056],[.071,.041,.039]);
  for (const s of sides) {
    m.oval(0x392621,[s*.071,.004,.009],[.013,.049,.056]);
    m.oval(skin,[s*.079,-.033,.015],[.013,.025,.017],[.31,0,0]);
    m.oval(warm,[s*.088,-.035,.015],[.005,.015,.009]);
    if (head === 'classic') {
      m.tube(black,[[s*.086,.011,-.033],[s*.073,-.074,-.015],[s*.055,-.102,-.026],[0,-.113,-.042]],.005);
      m.rod(black,[s*.083,.003,.065],[s*.071,-.077,-.017],.005);
    }
    m.tube(black,[[s*.084,-.002,.021],[s*.083,-.012,-.042],[s*.048,-.015,-.087]],.005);
    m.oval(0x172936,[s*.037,-.016,-.088],[.044,.026,.015],[0,-s*.34,0]);
  }
  if (head !== 'classic') {
    hat(m,head);
    return m.mesh(material);
  }
  m.oval(black,[0,.035,.015],[.091,.055,.12],[-.05,0,0],20);
  m.form(white,[
    [.007,.076,.101,.014,0,coolWhite],[.01,.091,.124,.014,0,coolWhite],[.021,.103,.141,.017],
    [.049,.109,.139,.015],[.074,.103,.13,.011],[.098,.088,.105,.009],
    [.119,.061,.075,.007],[.132,.031,.042,.005],[.136,.001,.001,.005],
  ],undefined,undefined,24);
  // 透氣槽、後方反光條、調節環
  for (const s of sides) {
    m.oval(black,[s*.022,.112,.005],[.013,.019,.085],[-.035,0,-s*.18],14);
    m.oval(black,[s*.067,.091,.005],[.014,.016,.079],[0,0,-s*.55],14);
    m.oval(ink,[s*.096,.062,-.007],[.013,.013,.072],[0,0,-s*.84],12);
    m.oval(black,[s*.026,.066,.137],[.015,.018,.037],[.81,s*.14,0],12);
    m.oval(black,[s*.066,.052,.117],[.013,.014,.029],[.67,s*.43,0],12);
    m.tube(green,[[s*.005,.031,.159],[s*.05,.032,.14],[s*.095,.033,.081],[s*.106,.036,.007]],.004);
  }
  m.block(black,[0,-.008,.116],[.078,.019,.01],.004);
  m.oval(graphite,[0,-.009,.123],[.018,.015,.006]);
  return m.mesh(material);
}

function cyclingShorts(upper: Parts, lower: Parts, s: number) {
  upper.form(ink,[
    [-.067,.012,.012],[-.05,.061,.065],[0,.081,.101],[.074,.083,.1],
    [.132,.081,.095],[.196,.079,.086,-.006],[.258,.073,.076,-.008],
    [.309,.064,.067,-.007],[.326,.064,.064,-.004,0,graphite],[.35,.063,.064,-.003,0,graphite],
    [.351,.061,.061,-.003,0,skin],[.384,.058,.058,-.004,0,tan],[.416,.053,.056,-.006,0,tan],
    [.448,.05,.052,-.006,0,tan],[.478,.036,.037,-.005,0,skin],[.49,.013,.012,-.005,0,warm],
  ]);
  upper.oval(tan,[0,.444,-.003],[.052,.054,.054],undefined,14);
  upper.tube(graphite,[[-s*.076,.036,.051],[-s*.08,.136,.024],[-s*.076,.22,.006],[-s*.064,.33,.003]],.0025);
  upper.rod(white,[-s*.066,.298,.01],[-s*.063,.326,.01],.004);
  lower.form(tan,[
    [-.032,.01,.01],[-.017,.038,.041],[.009,.048,.048],[.042,.046,.048,.002],
    [.086,.049,.053,.012],[.132,.05,.055,.016],[.171,.047,.05,.015],[.21,.039,.041,.012],
    [.24,.034,.037,.01,0,skin],[.244,.035,.038,.01,0,coolWhite],[.26,.035,.037,.01,0,white],
    [.265,.035,.037,.01,0,green],[.278,.033,.035,.01,0,green],
    [.28,.033,.035,.01,0,white],[.291,.032,.034,.009,0,white],
    [.294,.032,.034,.009,0,gold],[.298,.032,.034,.009,0,gold],
    [.3,.032,.034,.009,0,white],[.38,.029,.032,.003,0,white],[.422,.031,.033,0,0,white],
    [.446,.033,.035,0,0,coolWhite],[.458,.026,.027,0,0,coolWhite],
  ],undefined,undefined,12);
}

function cleats(foot: Parts, s: number) {
  foot.block(black,[0,0,0],[.069,.017,.072],.006);
  foot.oval(black,[0,.016,.05],[.047,.014,.137],[-.035,0,0]);
  foot.oval(white,[0,.036,.044],[.049,.031,.133],[-.038,0,0],14);
  foot.oval(white,[0,.056,.106],[.042,.041,.067]);
  foot.oval(coolWhite,[0,.044,.159],[.034,.033,.015]);
  foot.block(green,[0,.048,.173],[.026,.032,.005],.002);
  foot.oval(black,[-s*.036,.074,.071],[.012,.009,.012]);
  foot.rod(coolWhite,[-.04,.056,.017],[.04,.056,.017],.009);
}

export function legs(material: THREE.Material, s: number, bottom: StyleId = 'classic', shoe: StyleId = 'classic') {
  const upper = new Parts(), lower = new Parts(), foot = new Parts();
  if (bottom === 'classic') cyclingShorts(upper,lower,s);
  else pants(upper,lower,s,bottom);
  // 鞋底局部原點是腳踏軸，腳踝在後上方。
  if (shoe === 'classic') cleats(foot,s);
  else shoes(foot,s,shoe);
  return { thigh:upper.mesh(material), calf:lower.mesh(material), shoe:foot.mesh(material) };
}

function cyclingSleeves(upper: Parts, lower: Parts) {
  upper.form(green,[
    [-.067,.013,.011],[-.051,.051,.052],[-.016,.07,.069],
    [.026,.073,.076],[.071,.067,.073],[.126,.06,.065],[.153,.06,.064,0,0,shade],
    [.159,.059,.064,0,0,white],[.191,.057,.061,0,0,white],
    [.195,.057,.061],[.203,.057,.06],[.206,.057,.06,0,0,gold],[.21,.057,.06,0,0,gold],
    [.213,.057,.06],[.223,.056,.059],[.224,.052,.055,0,0,skin],
    [.251,.048,.051,0,0,tan],[.304,.038,.04,0,0,tan],[.329,.032,.032,0,0,skin],[.346,.01,.01,0,0,warm],
  ],undefined,undefined,14);
  upper.oval(tan,[0,.31,0],[.042,.044,.044],undefined,14);
  lower.form(tan,[
    [-.021,.012,.012],[-.004,.034,.035],[.022,.041,.042],
    [.069,.047,.047],[.117,.042,.045],[.2,.034,.036],[.266,.029,.028,0,0,skin],
  ],undefined,undefined,12);
}

function halfFingerGloves(hand: Parts) {
  hand.oval(black,[0,.042,0],[.04,.057,.033]);
  hand.oval(graphite,[0,.042,.017],[.039,.035,.021]);
  hand.oval(skin,[.03,.059,-.019],[.015,.031,.014],[.4,0,-.44]);
  for (let i=0; i<4; i++) {
    hand.oval(tan,[(i-1.5)*.017,.082,-.014],[.009,.022,.011],[-.45,0,0],7);
  }
}

export function arms(material: THREE.Material, s: number, top: StyleId = 'classic', gloves: StyleId = 'classic') {
  const upper = new Parts(), lower = new Parts(), hand = new Parts();
  if (top === 'classic') cyclingSleeves(upper,lower);
  else sleeves(upper,lower,s,top);
  cuff(lower,gloves);
  if (gloves === 'classic') halfFingerGloves(hand);
  else glove(hand,s,gloves);
  return { upper:upper.mesh(material), lower:lower.mesh(material), hand:hand.mesh(material) };
}
