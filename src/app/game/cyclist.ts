import * as THREE from 'three';
import { bottomBracket, buildBike, crankLength, grip, wheelRadius } from './cyclist-bike';
import { sides, vec } from './cyclist-geometry';
import { addLettering, arms, helmet, hipHeight, hipZ, jersey, legs, pelvis, shoulder } from './cyclist-kit';

const { clamp, smoothstep } = THREE.MathUtils;

/** 雙節反向運動學。用關節彎曲方向指定膝蓋或手肘所在的平面。 */
class Joint {
  private readonly along = vec();
  private readonly normal = vec();
  private readonly across = vec();
  private readonly basis = new THREE.Matrix4();
  readonly pivot = vec();

  solve(from: THREE.Vector3, to: THREE.Vector3, pole: THREE.Vector3, upper: number, lower: number) {
    const dir = this.along.subVectors(to,from);
    const distance = Math.max(.0001,dir.length());
    dir.divideScalar(distance);
    const projected = (distance*distance + upper*upper - lower*lower) / (2*distance);
    const bend = Math.sqrt(Math.max(0,upper*upper-projected*projected));
    const perpendicular = this.normal.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize();
    this.pivot.copy(from).addScaledVector(dir,projected).addScaledVector(perpendicular,bend);
  }

  pose(part: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3, length: number) {
    const y = this.along.subVectors(to,from);
    part.scale.y = y.length()/length;
    y.normalize();
    const z = this.normal.set(-1,0,0).cross(y).normalize();
    const x = this.across.crossVectors(y,z);
    this.basis.makeBasis(x,y,z);
    part.quaternion.setFromRotationMatrix(this.basis);
    part.position.copy(from);
  }
}

/** 地面為 Y=0，前進方向 -Z，模型以兩輪接地點的中點為原點。 */
export class Cyclist {
  readonly root = new THREE.Group();
  private readonly rig = new THREE.Group();
  private readonly bike = buildBike(this.rig);
  private readonly fabric = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.79});
  private readonly body = jersey(this.fabric);
  private readonly hips = pelvis(this.fabric);
  private readonly head = helmet(this.fabric);
  private readonly joint = new Joint();
  private readonly limbs = sides.map(s => ({
    s, ...legs(this.fabric,s), ...arms(this.fabric),
    shoulder:vec(...shoulder(s)), grip:vec(...grip(s)), hip:vec(.085*s,0,-.009),
  }));
  private readonly ankle = vec();
  private readonly start = vec();
  private readonly wrist = vec();
  private readonly palm = vec();
  private readonly pole = vec();
  private phase = 0;

  constructor() {
    this.root.add(this.rig);
    this.rig.add(this.body,this.hips,this.head);
    addLettering(this.rig,this.body);
    for (const limb of this.limbs) {
      this.rig.add(limb.thigh,limb.calf,limb.shoe,limb.upper,limb.lower,limb.hand);
    }
    this.update(0,0,0,0,0);
  }

  handPosition(side: number, output: THREE.Vector3) {
    return this.limbs[side > 0 ? 1 : 0].hand.localToWorld(output.set(0,.06,0));
  }

  /** dt 為秒，速率為公尺／秒，傾斜和投擲方向以正值表示右側。 */
  update(dt: number, speed: number, lean: number, throwSide: number, throwPhase: number) {
    const cadence = Math.min(10.5,speed * 1.22);
    this.phase = (this.phase - cadence*dt) % (Math.PI * 2);
    this.bike.front.rotation.x = (this.bike.front.rotation.x - speed*dt/wheelRadius) % (Math.PI * 2);
    this.bike.rear.rotation.x = this.bike.front.rotation.x;
    this.bike.crank.rotation.x = this.phase;
    const pedal = Math.sin(this.phase), lift = Math.cos(this.phase);
    const sway = pedal*Math.min(1,speed/6);
    const bank = clamp(lean,-1,1);
    this.rig.rotation.z = -.19*bank + .012*sway;

    const t = clamp(throwPhase,0,1);
    const reach = smoothstep(t,.08,.34) * (1-smoothstep(t,.5,1));
    const windup = smoothstep(t,0,.15) * (1-smoothstep(t,.15,.34));
    const turn = (reach + .75*windup)*throwSide;
    this.hips.rotation.z = -.027*lift;
    this.body.position.set(.005*sway,hipHeight+.005*sway*sway,hipZ);
    this.body.rotation.set(-.87+.046*Math.abs(turn),-.106*turn,.067*bank-.029*sway,'ZYX');
    this.body.updateMatrix();
    this.head.position.set(0,.736,.074).applyMatrix4(this.body.matrix);
    this.head.rotation.set(-.13+.025*lift*lift,-.45*turn-.13*bank,.112*bank-.019*sway,'YXZ');

    for (const l of this.limbs) {
      const s = l.s;
      l.shoe.position.set(s*.104,bottomBracket[1]+s*crankLength*lift,bottomBracket[2]+s*crankLength*pedal);
      l.shoe.rotation.x = -.115 + .109*s*pedal;
      this.ankle.set(0,.08,.105).applyQuaternion(l.shoe.quaternion).add(l.shoe.position);
      this.start.copy(l.hip).applyQuaternion(this.hips.quaternion).add(this.hips.position);
      this.joint.solve(this.start,this.ankle,this.pole.set(s*.077,0,-1),.444,.438);
      this.joint.pose(l.thigh,this.start,this.joint.pivot,.444);
      this.joint.pose(l.calf,this.joint.pivot,this.ankle,.438);

      const toss = throwSide === s ? reach : 0;
      const pull = throwSide === s ? windup : 0;
      this.start.copy(l.shoulder).applyMatrix4(this.body.matrix);
      this.palm.copy(l.grip);
      if (pull > 0) this.palm.lerp(this.pole.set(s*.346,1.235,.011),pull);
      if (toss > 0) {
        const follow = smoothstep(t,.32,.72);
        this.palm.lerp(this.pole.set(s*(.81-.118*follow),1.54-.18*follow,-.29-.31*follow),toss);
      }
      this.wrist.copy(this.palm);
      this.wrist.x -= s*.06*toss;
      this.wrist.y += .055*(1-toss) - .008*toss;
      this.wrist.z += .032;
      this.joint.solve(this.start,this.wrist,this.pole.set(s*.35,-.14+.62*pull,1),.31,.299);
      this.joint.pose(l.upper,this.start,this.joint.pivot,.31);
      this.joint.pose(l.lower,this.joint.pivot,this.wrist,.299);
      this.joint.pose(l.hand,this.wrist,this.palm,.06);
    }
  }
}
