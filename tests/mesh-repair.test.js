import test from 'node:test';import assert from 'node:assert/strict';import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Matrix4} from 'three';import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';import {repairGeometry,repairPart,restorePartMesh} from '../src/model/repair.js';import {measureGeometry,volumeEstimate} from '../src/model/measure.js';
const openBox=()=>{const g=new BoxGeometry(10,10,10).toNonIndexed();g.setAttribute('position',new Float32BufferAttribute(Array.from(g.attributes.position.array).slice(18),3));return g;};
test('repairs a planar missing box face without changing the input',()=>{const g=openBox(),before=Array.from(g.attributes.position.array),r=repairGeometry(g),m=measureGeometry(r.geometry);assert.equal(r.report.filledLoops,1);assert.equal(m.volumeReliable,true,m.issues.join(';'));assert(Math.abs(m.volumeMm3-1000)<1e-6);assert.deepEqual(Array.from(g.attributes.position.array),before);});
test('removes reversed duplicate faces and degenerates',()=>{const g=new BoxGeometry(10,10,10).toNonIndexed(),a=Array.from(g.attributes.position.array);a.push(...a.slice(0,9),0,0,0,0,0,0,0,0,0);g.setAttribute('position',new Float32BufferAttribute(a,3));const r=repairGeometry(g);assert.equal(r.report.duplicates,1);assert.equal(r.report.degenerate,1);assert.equal(measureGeometry(r.geometry).volumeReliable,true);});
test('removes disconnected zero-thickness sheet while keeping small closed parts',()=>{const sheet=new BufferGeometry();sheet.setAttribute('position',new Float32BufferAttribute([20,0,0,22,0,0,20,2,0],3));const r=repairGeometry(mergeGeometries([new BoxGeometry(10,10,10).toNonIndexed(),new BoxGeometry(1,1,1).toNonIndexed().translate(30,0,0),sheet].map(g=>{g.deleteAttribute('normal');g.deleteAttribute('uv');return g;})));assert.equal(r.report.sheetFaces,1);const m=measureGeometry(r.geometry);assert.equal(m.volumeReliable,true,m.issues.join(';'));assert(Math.abs(m.volumeMm3-1001)<1e-5);});
test('repairs inconsistent local winding and leaves closed cavities unchanged',()=>{const g=new BoxGeometry(10,10,10).toNonIndexed(),a=Array.from(g.attributes.position.array);[a[12],a[15]]=[a[15],a[12]];[a[13],a[16]]=[a[16],a[13]];[a[14],a[17]]=[a[17],a[14]];g.setAttribute('position',new Float32BufferAttribute(a,3));assert.equal(measureGeometry(repairGeometry(g).geometry).volumeReliable,true);});
test('open mesh estimates are translation invariant and remain explicitly unreliable',()=>{const g=openBox(),a=measureGeometry(g),b=measureGeometry(g,new Matrix4().makeTranslation(1000,2000,3000));assert.equal(a.volumeReliable,false);assert.equal(volumeEstimate(a).reliable,false);assert(Math.abs(a.estimatedVolumeMm3-b.estimatedVolumeMm3)<1e-5);});
test('original mesh can be restored after repair including JSON-persisted backup',()=>{const g=openBox(),p={geometry:g,originalTransform:new Matrix4(),unit:'mm',config:{pricingWeightG:12}};const repaired=repairPart(p);assert.equal(repaired.measurement.volumeReliable,true);repaired.meshRepairOriginal=JSON.parse(JSON.stringify(repaired.meshRepairOriginal));const restored=restorePartMesh(repaired);assert.deepEqual(Array.from(restored.geometry.attributes.position.array),Array.from(g.attributes.position.array));assert.equal(restored.measurement.volumeReliable,false);assert.equal(restored.config.pricingWeightG,12);});

test('non-planar opening is reported instead of guessed',()=>{const g=openBox(),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)===5&&p.getY(i)===5&&p.getZ(i)===5)p.setX(i,6);const r=repairGeometry(g);assert.equal(r.report.filledLoops,0);assert(r.report.skippedLoops>0);assert.equal(measureGeometry(r.geometry).volumeReliable,false);});
test('closed inner cavity survives automatic cleanup',()=>{const inner=new BoxGeometry(8,8,8).toNonIndexed(),p=inner.attributes.position;for(let i=0;i<p.count;i+=3)for(let k=0;k<3;k++){const t=p.array[(i+1)*3+k];p.array[(i+1)*3+k]=p.array[(i+2)*3+k];p.array[(i+2)*3+k]=t;}const r=repairGeometry(mergeGeometries([new BoxGeometry(10,10,10).toNonIndexed(),inner]));const m=measureGeometry(r.geometry);assert.equal(m.volumeReliable,true,m.issues.join(';'));assert.equal(m.cavityCount,1);assert(Math.abs(m.volumeMm3-488)<1e-5);assert.equal(r.report.filledLoops,0);});

test('planar remnants touching a closed solid do not change bounds or grow caps',()=>{
 for(const tip of [[5,5,5,5,5,-5,50,5,0],[5,5,5,50,5,0,50,5,20]]){
  const box=new BoxGeometry(10,10,10).toNonIndexed();
  box.setAttribute('position',new Float32BufferAttribute([...box.attributes.position.array,...tip],3));
  const {geometry,report}=repairGeometry(box);
  assert.equal(report.sheetFaces,1);assert.equal(report.filledLoops,0);
  geometry.computeBoundingBox();assert.equal(geometry.boundingBox.max.x,5);
  assert.equal(measureGeometry(geometry).volumeReliable,true);
  assert.equal(repairGeometry(geometry).report.sheetFaces,0);
 }
});
test('flat sheet alone never gains a coincident back cap',()=>{
 const sheet=new BufferGeometry();
 sheet.setAttribute('position',new Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
 assert.equal(repairGeometry(sheet).report.filledFaces,0);
});
