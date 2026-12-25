import * as THREE from 'three';
import { Parts, Point, sides } from './cyclist-geometry';
import { bikePaints, defaultBikeColor, type BikeColor } from './wardrobe';

const black = 0x161b1c, tire = 0x212323, rubber = 0x2c3031;
const alloy = 0xadb4b3, steel = 0x69767b, carbon = 0x30373c;
const ivory = 0xfff6d8, brass = 0xc49655;
export const wheelRadius = .34, crankLength = .171;
export const bottomBracket: Point = [0, .274, .098];
export const grip = (s: number): Point => [s * .207, .885, -.538];

function wheel(rear: boolean, material: THREE.Material) {
  const parts = new Parts();
  const hub: Point = [0, 0, 0];
  // 輪胎、棕色胎壁及碳纖維深框共用一組旋轉截面。
  parts.form(tire, [
    [.009,.279,.279,0,0,black], [-.009,.279,.279,0,0,black],
    [-.013,.29,.29,0,0,carbon], [-.014,.311,.311,0,0,black],
    [-.0145,.314,.314,0,0,0xba8e5d], [-.015,.326,.326,0,0,0xd7b783],
    [-.013,.329,.329], [-.009,.337,.337], [0,.34,.34,0,0,0x373633],
    [.009,.337,.337], [.013,.329,.329], [.015,.326,.326,0,0,0xd7b783],
    [.0145,.314,.314,0,0,0xba8e5d], [.014,.311,.311,0,0,black],
    [.013,.29,.29,0,0,carbon], [.009,.279,.279,0,0,black],
  ], hub, [0,0,-Math.PI/2], 60);
  parts.rod(steel, [-.055,0,0],[rear ? .068 : .055,0,0], .012);
  for (const s of sides) {
    const x = s > 0 && rear ? .019 : .029 * s;
    parts.rod(carbon, [x-.004,0,0],[x+.004,0,0],.026,.026,16);
    for (let i = 0; i < 12; i++) {
      const a = (i + s * .25) * Math.PI / 6;
      const b = a + (i%2 ? 1 : -1) * .85;
      parts.rod(steel, [x,.023*Math.sin(b),.023*Math.cos(b)], [0,.281*Math.sin(a),.281*Math.cos(a)], .00125,.00125,4);
    }
    // 框貼與氣嘴
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      for (let j = 0; j < 3; j++) {
        const b = a + j * .047;
        parts.block(j === 0 ? alloy : steel, [s*.0135,.3*Math.sin(b),.3*Math.cos(b)], [.001,.009,.016], 0, [-b,0,0]);
      }
    }
  }
  parts.rod(alloy, [0,-.279,0],[0,-.256,0], .0026);
  // 左側碟盤
  parts.hoop(alloy,[-.041,0,0],.071,.0055,32,4);
  for (let i=0; i<6; i++) {
    const a = Math.PI*i/3;
    parts.rod(steel,[-.041,.012*Math.sin(a),.012*Math.cos(a)],[-.041,.069*Math.sin(a+.2),.069*Math.cos(a+.2)],.007,.0038,4);
  }
  if (rear) {
    for (let i=0; i<9; i++) {
      const radius = .061 - i*.0046;
      parts.rod(i%2 ? steel : alloy,[.025+i*.004,0,0],[.029+i*.004,0,0],radius,radius-.005,20);
    }
  }
  const mesh = parts.mesh(material);
  mesh.position.set(0,wheelRadius,rear ? .51 : -.51);
  return mesh;
}

function frame(material: THREE.Material, color:BikeColor) {
  const {base,light}=bikePaints[color];
  const m = new Parts();
  const seat: Point = [0,.745,.236], head: Point = [0,.798,-.356], crown: Point = [0,.668,-.399];
  m.rod(base, bottomBracket, seat, .026, .019, 12);
  m.rod(light, seat, head, .017, .023, 12);
  m.rod(base, bottomBracket, crown, .034, .028, 12);
  m.rod(base, crown, head, .031, .029, 12);
  m.oval(base, bottomBracket, [.042,.032,.038]);
  m.oval(base, head, [.029,.015,.03]);
  m.oval(base, seat, [.019,.015,.022]);
  m.rod(black, [-.048,.274,.098],[.048,.274,.098],.022);
  for (const s of sides) {
    const rear: Point = [s*.067,.34,.51], front: Point = [s*.053,.34,-.51];
    m.tube(base,[[s*.019,.274,.098],[s*.053,.297,.24],rear],.012,6,8);
    m.rod(base,[s*.011,.697,.222],rear,.012,.009,8);
    m.rod(ivory,[s*.04,.512,.37],[s*.043,.49,.388],.011,.0108);
    m.oval(base,rear,[.009,.018,.021]);
    m.tube(base, [crown,[s*.041,.628,-.413],[s*.048,.448,-.472],front],.017,9,8);
    m.rod(ivory,[s*.049,.446,-.473],[s*.05,.411,-.486],.0178,.0178);
    m.rod(brass,[s*.05,.407,-.488],[s*.05,.399,-.49],.018,.018);
    m.oval(base,front,[.017,.019,.019]);
    for (const z of [.51,-.51]) m.oval(alloy,[s*(z>0 ? .076 : .067),.34,z],[.005,.01,.01]);
  }
  m.block(black,[-.045,.394,.472],[.032,.059,.032],.008,[.64,0,0]);
  m.block(black,[-.043,.394,-.474],[.032,.057,.035],.008,[-.64,0,0]);

  // 水壺與壺架
  m.form(ivory,[
    [0,.002,.002],[.003,.031,.031],[.01,.035,.035],[.122,.035,.035],
    [.125,.035,.035,0,0,base],[.141,.032,.032,0,0,base],
    [.151,.029,.029],[.164,.034,.034],[.172,.032,.032],
    [.174,.031,.031,0,0,black],[.182,.03,.03,0,0,black],
    [.192,.009,.009,0,0,carbon],[.204,.009,.009,0,0,black],
  ],[0,.387,.003],[.9,0,0],12);
  m.tube(black, [[-.014,.358,-.006],[-.036,.438,.069],[0,.469,.067],[.036,.438,.069],[.014,.358,-.006]],.0048);
  // 座管、座弓與後燈
  m.rod(black,seat,[0,.91,.284],.014,.014,10);
  m.rod(carbon,[0,.745,.236],[0,.763,.241],.021,.021,12);
  for (const s of sides) {
    m.tube(steel, [[s*.026,.942,.365],[s*.02,.912,.274],[s*.015,.943,.194]],.004);
  }
  m.oval(black,[0,.951,.31],[.077,.021,.088],[-.04,0,0],12);
  m.oval(black,[0,.949,.229],[.036,.019,.104]);
  m.block(carbon,[0,.839,.283],[.04,.065,.028],.008,[.25,0,0]);
  m.block(0xfc3527,[0,.842,.299],[.032,.047,.01],.005,[.25,0,0]);
  m.block(0xff9681,[0,.841,.305],[.022,.007,.002]);
  // 龍頭、彎把、煞變把與線管
  m.rod(black,head,[0,.846,-.339],.021,.021);
  m.rod(carbon,[0,.83,-.347],[0,.844,-.452],.022,.019);
  m.rod(black,[-.154,.844,-.452],[.154,.844,-.452],.017);
  m.oval(carbon,[0,.846,-.451],[.033,.025,.024]);
  for (const s of sides) {
    const x = s * .207;
    m.tube(rubber,[[s*.123,.844,-.452],[s*.184,.843,-.461],[x,.842,-.505],[x,.827,-.544],
      [x,.776,-.557],[s*.21,.718,-.496],[s*.216,.704,-.406]],.016,18,8);
    m.rod(ivory,[s*.118,.844,-.452],[s*.138,.844,-.452],.0175);
    m.oval(black,[s*.216,.704,-.406],[.016,.016,.009]);
    m.oval(black,[x,.863,-.54],[.022,.036,.049],[.73,0,0]);
    m.tube(carbon,[[x,.867,-.563],[x,.83,-.593],[x,.76,-.59],[x,.742,-.57]],.008);
    m.tube(black,[[x,.844,-.53],[s*.13,.713,-.44],[s*.02,.723,-.382]],.0028);
  }
  // 後變速器與鏈條
  m.rod(black,[.067,.34,.51],[.056,.249,.516],.012,.009);
  m.rod(carbon,[.056,.249,.516],[.048,.21,.466],.008);
  m.oval(carbon,[.055,.253,.519],[.012,.021,.021]);
  m.oval(black,[.049,.21,.466],[.007,.018,.018]);
  m.rod(steel,[.05,.376,.51],[.05,.371,.098],.004,.004,5);
  m.rod(steel,[.05,.191,.466],[.05,.176,.098],.004,.004,5);
  return m.mesh(material);
}

function crankset(material: THREE.Material) {
  const m = new Parts();
  m.hoop(steel,[.05,0,0],.094,.005);
  m.hoop(black,[.05,0,0],.086,.006);
  m.hoop(carbon,[.042,0,0],.066,.004);
  for (let i=0; i<5; i++) {
    const a = i*2*Math.PI/5;
    m.rod(carbon,[.05,0,0],[.05,.086*Math.sin(a),.086*Math.cos(a)],.015,.008,6);
    m.oval(alloy,[.056,.073*Math.sin(a),.073*Math.cos(a)],[.003,.005,.005],undefined,6);
  }
  for (const s of sides) {
    m.rod(black,[s*.061,0,0],[s*.065,s*crankLength,0],.018,.011);
    m.oval(black,[s*.062,0,0],[.017,.023,.023]);
    m.rod(steel,[s*.064,s*crankLength,0],[s*.108,s*crankLength,0],.006);
  }
  const mesh = m.mesh(material);
  mesh.position.set(...bottomBracket);
  return mesh;
}

export function buildBike(parent: THREE.Group, color:BikeColor=defaultBikeColor) {
  const finish = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .15 });
  const front = wheel(false,finish), rear = wheel(true,finish), crank = crankset(finish);
  const chassis=frame(finish,color);
  parent.add(chassis,front,rear,crank);
  function repaint(next:BikeColor) {
    if(color===next) return;
    // 保留輪組與曲柄的旋轉角度，讓暫停換色前後的踩踏動作連續。
    const {geometry}=frame(finish,next);
    chassis.geometry.dispose();
    chassis.geometry=geometry;
    color=next;
  }
  return {front,rear,crank,repaint};
}
