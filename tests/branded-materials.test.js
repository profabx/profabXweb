import test from 'node:test';import assert from 'node:assert/strict';import {materials,materialById,materialSuppliers,suggestUnitPrice} from '../src/quote/catalog.js';import {billingWeightState} from '../src/quote/pricing.js';import {calculateQuote} from '../src/quote/calculate.js';
const cases=[['esun_tpe83a',1.14,'易生 eSUN'],['xbc_peba90a',1.02,'鑫博川'],['xbc_peba85a',.98,'鑫博川'],['xbc_peba80a',.88,'鑫博川'],['bambu_tpu85a',1.18,'拓竹'],['inslogic_pc_abs',1.08,'Inslogic']];
test('branded FDM grades use separate density records and preserve generic materials',()=>{assert.equal(new Set(materials.map(m=>m.id)).size,materials.length);for(const [id,density,supplier] of cases){const m=materialById(id);assert.deepEqual(m.processes,['FDM']);assert.equal(m.density,density);assert.equal(m.supplier,supplier);assert(materialSuppliers.includes(supplier));const p={measurement:{volumeReliable:true,volumeMm3:1000},config:{materialId:id,process:'FDM'}};assert.equal(billingWeightState(p).value,density);}assert.equal(materialById('peba').density,null);assert.equal(materialById('tpu').density,1.21);});
test('unverified PEBA printed density provenance cannot be mistaken for manufacturer verification',()=>{for(const id of ['xbc_peba90a','xbc_peba85a','xbc_peba80a']){const m=materialById(id);assert.equal(m.densityBasis,'printed-part-pending');assert(!m.densitySource);assert.match(m.densitySourceNote,/单位|确认/);}for(const id of ['esun_tpe83a','bambu_tpu85a','inslogic_pc_abs'])assert(materialById(id).densitySource.startsWith('https://'));});
test('new brand materials never inherit unsupported generic rates or generate free automatic quotes',()=>{for(const [id] of cases){const p={id,name:id,measurement:{volumeReliable:true,volumeMm3:1000},config:{process:'FDM',materialId:id,quantity:1,pricingMode:'standard',pricingScheme:'material',unitBaseYuan:0,postUnitYuan:0,setupYuan:0}};assert.equal(suggestUnitPrice(p.measurement,'FDM',id),0);assert.throws(()=>calculateQuote([p],{automaticScope:'inhouse',discountPercent:0,taxPercent:0}),/人工报价/);}});

test('FDM supplier records retain independent density and require confirmed rates',()=>{
 for(const [name,count] of [['拓竹',42],['巴斯夫 BASF',15],['Polymaker',13]]){
  const rows=materials.filter(m=>m.supplier===name);
  assert(rows.length>=count);
  for(const material of rows){
   assert(material.density>0 && material.densitySource.startsWith('https://'));
   const measurement={volumeReliable:true,volumeMm3:1000};
   assert.equal(billingWeightState({measurement,config:{process:'FDM',materialId:material.id}}).value,material.density);
   assert.equal(suggestUnitPrice(measurement,'FDM',material.id),0);
  }
 }
});

import {supplierFor,suppliersForProcess,processes} from '../src/quote/catalog.js';
test('supplier choices require a compatible grade, ignoring stale supplier defaults',()=>{
 for(const process of processes){
  const choices=suppliersForProcess(process);
  if(process==='LCD')assert.deepEqual(choices,['黑格','其他厂商']);
  else if(process!=='FDM')assert.deepEqual(choices,['其他厂商']);
  for(const m of materials.filter(m=>m.processes.includes(process))){
   const name=supplierFor({process,materialId:m.id,materialSupplier:'拓竹'});
   assert.equal(name,m.supplier||'其他厂商');
   assert(choices.includes(name));
  }
 }
 assert(!suppliersForProcess('FDM').includes('创想'));
 assert.equal(supplierFor({process:'LCD',materialId:materials.find(m=>m.supplier==='拓竹').id}),'其他厂商');
});

test('verified filament densities and CNC stock weights',()=>{
 for(const [name,d] of [["ABS",1.05],["PA6-CF",1.09],["PC",1.2],["PC FR",1.18],["PLA Basic",1.24],["PLA Matte",1.31],["PPA-CF",1.25]]){
  const m=materials.find(m=>m.name==='拓竹 '+name);
  assert.equal(m.density,d);assert(m.densitySource.includes('bblcdn'));
 }
 assert.deepEqual(materials.filter(m=>m.supplier==='黑格').map(m=>m.id).sort(),['pas10','pat10','pau11','pau20']);
 const stock=materials.filter(m=>m.id.startsWith('cnc_'));
 assert.equal(stock.length,24);
 const woods=stock.filter(m=>m.id.startsWith('cnc_wood_'));
 assert.deepEqual(woods.map(m=>m.density).sort(),[0.417,0.561,0.609,0.673,0.689,0.705,0.705,0.769]);
 assert(woods.every(m=>m.processes.join()==='CNC'&&m.note.includes('12%')));
 for(const m of stock){
  const p={id:m.id,name:m.name,measurement:{volumeReliable:true,volumeMm3:1000},config:{materialId:m.id,process:'CNC',quantity:1,pricingMode:'standard',pricingScheme:'material'}};
  assert.equal(billingWeightState(p).value,m.density);
  assert.throws(()=>calculateQuote([p],{automaticScope:'inhouse',taxPercent:0,discountPercent:0}),/外包项目/);
 }
});
