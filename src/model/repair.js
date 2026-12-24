import {BufferGeometry,Float32BufferAttribute,Vector2,Vector3,ShapeUtils} from 'three';
import {measureGeometry} from './measure.js';
// Deliberately conservative: remove only duplicates/degenerates and disconnected
// planar sheets or planar remnants on an independently closed shell. Never delete a small closed solid just because it is small.
export function repairGeometry(input){
 const pos=input.attributes.position,ix=input.index?.array,vertices=[],ids=new Map(),faces=[],seen=new Set();
 const report={duplicates:0,degenerate:0,sheetFaces:0,filledLoops:0,filledFaces:0,skippedLoops:0,reoriented:0};
 const vertex=i=>{const p=[pos.getX(i),pos.getY(i),pos.getZ(i)],key=p.map(x=>Math.round(x*1e5)).join(',');if(!ids.has(key)){ids.set(key,vertices.length);vertices.push(p);}return ids.get(key);};
 const point=i=>new Vector3(...vertices[i]);
 for(let i=0;i<(ix?.length??pos.count);i+=3){const f=[0,1,2].map(j=>vertex(ix?ix[i+j]:i+j));if(new Set(f).size<3||point(f[1]).sub(point(f[0])).cross(point(f[2]).sub(point(f[0]))).lengthSq()<1e-16){report.degenerate++;continue;}const key=[...f].sort((a,b)=>a-b).join(',');if(seen.has(key)){report.duplicates++;continue;}seen.add(key);faces.push(f);}
 const edgesOf=fs=>{const map=new Map();fs.forEach((f,index)=>{for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],key=a<b?a+','+b:b+','+a;const entries=map.get(key)||[];entries.push({index,a,b});map.set(key,entries);}});return map;};
 let edges=edgesOf(faces),adj=faces.map(()=>[]);
 for(const entries of edges.values())if(entries.length===2){const [a,b]=entries,same=a.a===b.a;adj[a.index].push([b.index,same]);adj[b.index].push([a.index,same]);}
 const flip=new Int8Array(faces.length).fill(-1),components=[];
 for(let i=0;i<faces.length;i++)if(flip[i]<0){const stack=[i],component=[];flip[i]=0;while(stack.length){const n=stack.pop();component.push(n);for(const [j,same] of adj[n])if(flip[j]<0){flip[j]=flip[n]^(same?1:0);stack.push(j);}}components.push(component);}
 faces.forEach((f,i)=>{if(flip[i]){[f[1],f[2]]=[f[2],f[1]];report.reoriented++;}});
 const planar=component=>{const f=faces[component[0]],o=point(f[0]),normal=point(f[1]).sub(o).cross(point(f[2]).sub(o)).normalize();return component.every(i=>faces[i].every(v=>Math.abs(point(v).sub(o).dot(normal))<1e-5));};
 // Sheet classification uses ALL vertex connections, including non-manifold
 // junctions. A real thin wall attached to a defective solid must be retained.
 const parents=faces.map((_,i)=>i),root=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i;},owner=new Map();
 faces.forEach((f,i)=>f.forEach(v=>{if(owner.has(v))parents[root(i)]=root(owner.get(v));else owner.set(v,i);}));
 const groups=new Map();faces.forEach((_,i)=>{const id=root(i),list=groups.get(id)||[];list.push(i);groups.set(id,list);});
 const connected=[...groups.values()],planes=connected.map(planar),remove=new Set();if(planes.some(x=>!x))connected.forEach((c,i)=>{if(planes[i])for(const f of c)remove.add(f);});
 // At a non-manifold junction, split by manifold edges. A planar patch
 // can be discarded only if its neighbours close without the patch.
 const label=new Int32Array(faces.length);
 components.forEach((group,id)=>{for(const i of group)label[i]=id;});
 const closed=components.map(()=>true);
 for(const entries of edges.values()){
  if(entries.length===2)continue;
  const counts=new Map();
  for(const {index} of entries){const id=label[index];counts.set(id,(counts.get(id)||0)+1);}
  for(const [id,count] of counts)if(count!==2)closed[id]=false;
 }
 const solidVertices=new Set();
 components.forEach((group,id)=>{
  if(closed[id]&&!planar(group))for(const i of group)for(const v of faces[i])solidVertices.add(v);
 });
 if(solidVertices.size){
  const blocked=new Set();
  for(const entries of edges.values())if(entries.length>2){
   const open=entries.filter(e=>!closed[label[e.index]]);
   if(open.length>1)for(const e of open)blocked.add(label[e.index]);
  }
  components.forEach((group,id)=>{
   if(closed[id]||blocked.has(id)||remove.has(group[0])||!planar(group))return;
   if(group.some(i=>faces[i].some(v=>solidVertices.has(v))))for(const i of group)remove.add(i);
  });
 }
 let kept=faces.filter((_,i)=>!remove.has(i));report.sheetFaces=remove.size;edges=edgesOf(kept);
 // A standalone flat sheet has no volume. Capping it would double its surface.
 if(!planes.some(x=>!x))edges.clear();
 const boundary=[...edges.values()].filter(e=>e.length===1).map(e=>e[0]),next=new Map(),incoming=new Map();
 for(const e of boundary){const list=next.get(e.a)||[];list.push(e);next.set(e.a,list);incoming.set(e.b,(incoming.get(e.b)||0)+1);}
 const visited=new Set(),loops=[];
 for(const first of boundary){if(visited.has(first))continue;const loop=[];let e=first,closed=false;while(e&&!visited.has(e)&&loop.length<=10000){visited.add(e);loop.push(e.a);if(e.b===first.a){closed=true;break;}if(next.get(e.b)?.length!==1||incoming.get(e.b)!==1)break;e=next.get(e.b)[0];}if(closed&&loop.length>=3)loops.push(loop);else report.skippedLoops++;}
 const caps=[];
 for(const loop of loops){if(loop.length>2048){report.skippedLoops++;continue;}const o=point(loop[0]);let normal=new Vector3();for(let i=1;i+1<loop.length;i++){normal=point(loop[i]).sub(o).cross(point(loop[i+1]).sub(o));if(normal.lengthSq()>1e-14)break;}if(normal.lengthSq()<1e-14){report.skippedLoops++;continue;}normal.normalize();if(loop.some(v=>Math.abs(point(v).sub(o).dot(normal))>1e-4)){report.skippedLoops++;continue;}
  const axis=new Vector3(...(Math.abs(normal.x)<.8?[1,0,0]:[0,1,0])),u=normal.clone().cross(axis).normalize(),v=normal.clone().cross(u),project=id=>{const p=point(id).sub(o);return new Vector2(p.dot(u),p.dot(v));};
  const contour=[...loop].reverse(),coords=contour.map(project);
  // Coplanar nested boundaries need a joint surface reconstruction; do not
  // independently cap both and accidentally seal an intended passage.
  if(loops.some(other=>other!==loop&&other.every(id=>Math.abs(point(id).sub(o).dot(normal))<1e-4))){report.skippedLoops++;continue;}
  const orient=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);let crossing=false;
  for(let i=0;i<coords.length&&!crossing;i++)for(let j=i+2;j<coords.length;j++){if(i===0&&j===coords.length-1)continue;const a=coords[i],b=coords[(i+1)%coords.length],c=coords[j],d=coords[(j+1)%coords.length];if(orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0){crossing=true;break;}}
  if(crossing){report.skippedLoops++;continue;}
  const triangles=ShapeUtils.triangulateShape(coords,[]);if(triangles.length!==loop.length-2){report.skippedLoops++;continue;}
  for(const t of triangles){const f=t.map(i=>contour[i]),n=point(f[1]).sub(point(f[0])).cross(point(f[2]).sub(point(f[0])));if(n.dot(normal)>0)[f[1],f[2]]=[f[2],f[1]];caps.push(f);}report.filledLoops++;report.filledFaces+=triangles.length;
 }
 for(const f of caps)kept.push(f);
 // Remove orphan coordinates too: bounding boxes include unreferenced positions.
 const remap=new Int32Array(vertices.length).fill(-1),positions=[],indices=[];
 for(const f of kept)for(const id of f){
  if(remap[id]===-1){remap[id]=positions.length/3;positions.push(...vertices[id]);}
  indices.push(remap[id]);
 }
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return {geometry:g,report};
}
export function repairPart(part){const {geometry,report}=repairGeometry(part.geometry);const measurement=measureGeometry(geometry,part.originalTransform,part.unit);return {...part,geometry,measurement,meshRepairOriginal:part.meshRepairOriginal||{position:Array.from(part.geometry.attributes.position.array),index:part.geometry.index?Array.from(part.geometry.index.array):null},meshRepairReport:report,supportPaint:undefined,config:{...part.config,dyeUnitYuan:undefined}};}
export function restorePartMesh(part){if(!part.meshRepairOriginal)return part;const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(part.meshRepairOriginal.position,3));if(part.meshRepairOriginal.index)g.setIndex(part.meshRepairOriginal.index);g.computeVertexNormals();return {...part,geometry:g,measurement:measureGeometry(g,part.originalTransform,part.unit),meshRepairOriginal:undefined,meshRepairReport:undefined,supportPaint:undefined,config:{...part.config,dyeUnitYuan:undefined}};}
