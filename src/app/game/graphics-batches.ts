import * as T from 'three';
import type { Detail } from './graphics';

type Block = { group:T.Group };
type Placement = { block:Block; matrix:T.Matrix4; at:number; radius:number };
type Batch = { instances:T.InstancedMesh; far:T.InstancedMesh; locations:Placement[] };

/** 樹冠及綠籬的葉片均由兩個三角形組成，遠景只保留每隔一片的枝葉。 */
function distant(mesh:T.Mesh):T.BufferGeometry {
  const geometry=mesh.geometry, index=geometry.index;
  if (!index || Array.isArray(mesh.material) || mesh.material.alphaTest<=0) return geometry;
  const lighter=geometry.clone();
  const indices:number[]=[];
  for(let i=0;i<index.count;i+=12) {
    for(let j=0;j<6;j++) indices.push(index.getX(i+j));
  }
  lighter.setIndex(indices);
  return lighter;
}

function batchMesh(template:T.Mesh,count:number,near:boolean) {
  const mesh = new T.InstancedMesh(near?template.geometry:distant(template),template.material,count);
  mesh.castShadow=near && template.castShadow;
  mesh.receiveShadow=near && template.receiveShadow;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // 逐筆篩選的範圍會跟著車手移動，不依賴第一幀的外接球。
  mesh.frustumCulled=false;
  mesh.renderOrder=!Array.isArray(template.material) && template.material.alphaTest>0?2:0;
  return mesh;
}

/** 合併多次出現的樹木、護欄、電線桿和信箱，近景與遠景各畫一次。 */
export class SceneryBatches {
  private readonly batches:Batch[]=[];
  private lastSection=NaN;
  private lastDetail:Detail|undefined;

  constructor(root:T.Group,blocks:Block[]) {
    root.updateMatrixWorld(true);
    const meshes=new Map<T.BufferGeometry,{mesh:T.Mesh;block:Block}[]>();
    for (const block of blocks) {
      block.group.traverse(obj=>{
        if (!(obj instanceof T.Mesh) || obj.matrixWorld.determinant()<0) return;
        let collection=meshes.get(obj.geometry);
        if(!collection) meshes.set(obj.geometry,collection=[]);
        collection.push({mesh:obj,block});
      });
    }
    const bounds=new T.Sphere();
    for (const collection of meshes.values()) {
      const template=collection[0].mesh;
      if (collection.length<3 || collection.some(({mesh})=>mesh.material!==template.material)) continue;
      template.geometry.computeBoundingSphere();
      const locations=collection.map(({mesh,block})=>{
        bounds.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
        mesh.removeFromParent();
        return {block,matrix:mesh.matrixWorld,at:-bounds.center.z,radius:bounds.radius};
      });
      const instances=batchMesh(template,collection.length,true);
      const far=batchMesh(template,collection.length,false);
      this.batches.push({instances,far,locations});
      root.add(instances,far);
    }
    root.traverse(obj=>{
      obj.matrixAutoUpdate=false;
      obj.matrixWorldAutoUpdate=false;
    });
  }

  update(position:number,detail:Detail) {
    const section=Math.floor(position);
    if (this.lastSection===section && this.lastDetail===detail) return;
    this.lastSection=section;
    this.lastDetail=detail;
    for(const {instances,far,locations} of this.batches) {
      instances.count=far.count=0;
      for(const item of locations) {
        if(!item.block.group.visible) continue;
        const distance=item.at-section;
        if (distance+item.radius < -7) continue;
        const target=distance-item.radius < 32-detail*3 ? instances : far;
        target.setMatrixAt(target.count++,item.matrix);
      }
      instances.visible=instances.count>0;
      far.visible=far.count>0;
      instances.instanceMatrix.needsUpdate=true;
      far.instanceMatrix.needsUpdate=true;
    }
  }
}
