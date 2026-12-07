import test from 'node:test';import assert from 'node:assert/strict';
import {calculateQuote} from '../src/quote/calculate.js';
const settings={discountPercent:0,taxPercent:0};
const part=(id,materialId='pla',weight=100,quantity=1,process='FDM',extra={})=>({id,name:id,measurement:{volumeReliable:false},config:{process,materialId,quantity,finalProcess:'FDM',unitBaseYuan:0,postUnitYuan:0,setupYuan:0,pricingMode:'standard',pricingWeightG:weight,...extra}});
test('standard PLA applies sample/batch rates and group floor',()=>{assert.equal(calculateQuote([part('a')],settings).baseFen,5000);assert.equal(calculateQuote([part('a','pla',100,2)],settings).baseFen,8000);assert.equal(calculateQuote([part('a','pla',100,2)],{...settings,pricingProduction:'batch'}).baseFen,5000);});
test('minimum is once per process/material, not once per model',()=>{const q=calculateQuote([part('a','pla',1),part('b','pla',1)],settings);assert.equal(q.baseFen,5000);assert.equal(q.lines.reduce((n,l)=>n+l.minimumTopupFen,0),4920);assert.equal(calculateQuote([part('a','pla',1),part('b','abs',1)],settings).baseFen,10000);});
test('finishing/setup are additional to manufacturing floor, discount before tax',()=>{const q=calculateQuote([part('a','pla',1,1,'FDM',{postUnitYuan:2,setupYuan:5})],{discountPercent:10,taxPercent:1});assert.equal(q.baseFen,5700);assert.equal(q.netFen,5130);assert.equal(q.totalFen,5181);});
test('range rates and project rates never receive fabricated prices',()=>{assert.throws(()=>calculateQuote([part('a','resin',100,1,'SLA')],{...settings,pricingProduction:'batch'}),/区间/);assert.equal(calculateQuote([part('a','resin',100,1,'SLA',{pricingRateYuan:.45})],{...settings,pricingProduction:'batch'}).baseFen,4500);assert.throws(()=>calculateQuote([part('a','resin',100,1,'SLA',{pricingRateYuan:.8})],{...settings,pricingProduction:'batch'}),/区间/);assert.throws(()=>calculateQuote([part('a','ppa_cf')],settings),/人工/);});
test('LCD density and PAT10 transparent finishing follow source',()=>{const p=part('a','pat10',10,1,'LCD',{pricingTransparent:true});const q=calculateQuote([p],settings);assert.equal(q.baseFen,11000);assert.equal(q.lines[0].postFen,3000);});
test('manual project prices retain stated order floor',()=>{assert.equal(calculateQuote([part('a','lcd_3280',10,1,'LCD',{pricingMode:'manual',unitBaseYuan:120})],settings).baseFen,40000);});
test('handle numeric tiers, exact boundary and no double discount',()=>{for(const [n,unit]of [[1,320],[20,320],[21,308],[100,308],[101,304],[200,304],[201,300],[300,300],[301,290],[400,290],[401,280]]){assert.equal(calculateQuote([part('a','pla',165,n,'FDM',{pricingScheme:'handle'})],settings).baseFen,n*unit*100);}});
test('project preset quantity is aggregated and Truffle uses listed prices',()=>{const q=calculateQuote([part('a','pla',1,60,'FDM',{pricingScheme:'handle'}),part('b','pla',1,60,'FDM',{pricingScheme:'handle'})],settings);assert.equal(q.baseFen,120*30400);assert.equal(calculateQuote([part('a','pla',450,201,'FDM',{pricingScheme:'truffle'})],settings).baseFen,201*41500);});
test('invalid/missing weight blocks standards, while legacy amounts are unchanged',()=>{for(const n of [-1,0,Infinity])assert.throws(()=>calculateQuote([part('a','pla',n)],settings));assert.throws(()=>calculateQuote([part('a','pla','')],settings),/重量/);const p=part('a');delete p.config.pricingMode;p.config.unitBaseYuan=100;p.config.quantity=2;p.config.postUnitYuan=10;p.config.setupYuan=20;assert.equal(calculateQuote([p],settings).baseFen,24000);});
test('quoted LCD densities drive explicitly labelled geometric estimates',()=>{const p=part('a','pau20','',1,'LCD');p.measurement={volumeReliable:true,volumeMm3:1000};const q=calculateQuote([p],settings);assert.equal(q.lines[0].pricing.weight,1.3);assert.match(q.lines[0].pricing.weightSource,/几何估重/);assert.equal(q.totalFen,6000);});
test('batch minimums in SLA do not reuse sample order minimums',()=>{assert.equal(calculateQuote([part('a','resin',1,1,'SLA',{pricingRateYuan:.3})],{...settings,pricingProduction:'batch'}).baseFen,200);assert.equal(calculateQuote([part('a','resin_black',1,1,'SLA')],{...settings,pricingProduction:'batch'}).baseFen,400);});
test('unknown process rates require explicit manual pricing and malformed modes are rejected',()=>{assert.throws(()=>calculateQuote([part('a','al',1,1,'CNC')],settings),/人工/);assert.throws(()=>calculateQuote([part('a')],{...settings,pricingProduction:'invented'}));assert.throws(()=>calculateQuote([part('a','pla',100,1,'FDM',{pricingScheme:'unknown'})],settings));});
test('group charge, row amounts and integer rounding remain consistent',()=>{const q=calculateQuote([part('b','pla',.13,3),part('a','pla',.27,4)],{discountPercent:7.5,taxPercent:1});assert.equal(q.baseFen,5600);assert.equal(q.baseFen,q.lines.reduce((sum,l)=>sum+l.amountFen,0));assert.equal(q.totalFen,5232);});
test('agreed group maximum compares total gram fee, total piece minimum and order minimum',()=>{const q=calculateQuote([part('large','pla',500),part('small','pla',1)],settings);assert.equal(q.baseFen,20040);});
test('gram charges round the row total rather than multiplying a rounded unit estimate',()=>{assert.equal(calculateQuote([part('a','pla',33.333,1000)],{...settings,pricingProduction:'batch'}).baseFen,833325);assert.equal(calculateQuote([part('a','pat10',.3342,100,'LCD',{pricingTransparent:true})],settings).baseFen,18026);});
import {recordActivity} from '../src/project/activity.js';
test('pricing weights and production mode are included in the financial activity log',()=>{const before={id:'audit',parts:[part('a')],history:[],quoteSettings:{...settings,pricingProduction:'sample'}};const changed=recordActivity(before,{...before,parts:[{...before.parts[0],config:{...before.parts[0].config,pricingWeightG:110}}]},1000);assert(changed.history.at(-1).changes.some(c=>c.key==='a.pricingWeightG'));const batch=recordActivity(changed,{...changed,quoteSettings:{...changed.quoteSettings,pricingProduction:'batch'}},3000);assert.equal(batch.history.at(-1).changes[0].after,'批量');});
test('clearing project manual prices cannot silently become a zero quote',()=>{for(const scheme of ['handle','truffle'])for(const value of ['',null,undefined])assert.throws(()=>calculateQuote([part('a','pla',100,1,'FDM',{pricingScheme:scheme,pricingMode:'manual',unitBaseYuan:value})],settings),/价格/);});

import {selectablePricingSchemes,exportProjectSchedules} from '../src/quote/pricingStandards.js';
test('dedicated schedules are not offered for new quotations and are exported only for actual historical use',()=>{assert.deepEqual(selectablePricingSchemes.map(s=>s.id),['material']);assert.deepEqual(exportProjectSchedules([{config:{pricingScheme:'material'}}]),[]);const legacy=exportProjectSchedules([{config:{pricingScheme:'handle'}}]);assert.equal(legacy.length,1);assert.equal(legacy[0].name,'手柄项目 · 20260302');});

import {billingWeightState} from '../src/quote/pricing.js';
test('billing weight display automatically computes known net material mass and supports per-part manual override',()=>{const p=part('weight','pla','',1);p.measurement={volumeReliable:true,volumeMm3:2168,cavityCount:1};p.config.pricingWeightG='';const auto=billingWeightState(p);assert.equal(auto.manual,false);assert.equal(auto.autoAvailable,true);assert.equal(auto.value,2.688);assert.match(auto.source,/净体积/);p.config.pricingWeightG='5.5';const manual=billingWeightState(p);assert.equal(manual.manual,true);assert.equal(manual.value,'5.5');assert.equal(manual.autoAvailable,true);p.measurement.volumeReliable=false;assert.equal(billingWeightState(p).value,'5.5');p.config.pricingWeightG='';assert.equal(billingWeightState(p).available,false);assert.equal(billingWeightState(p).value,'');});

test('PETG uses PLA rates and minimums for sample and batch',()=>{
 for(const pricingProduction of ['sample','batch']){
  for(const weight of [1,1000]){
   const params={...settings,pricingProduction};
   assert.equal(calculateQuote([part('a','petg',weight,2)],params).totalFen,calculateQuote([part('a','pla',weight,2)],params).totalFen);
  }
 }
});

test('outsourced dyeing excludes legacy finishing until reviewed and charges once per unit',()=>{
 const p=part('a','pla',100,3,'FDM',{postProcess:'染色',postUnitYuan:80});
 assert.equal(calculateQuote([p],settings).totalFen,12000);
 assert.equal(calculateQuote([{...p,config:{...p.config,dyeUnitYuan:7.5}}],settings).totalFen,14250);
});

import {materials,materialById,isOutsourced,suggestUnitPrice} from '../src/quote/catalog.js';
test('SLM AlSi10Mg uses published solid density for weight but remains externally priced',()=>{
 const material=materialById('alsi10mg');assert.deepEqual(material.processes,['SLM']);assert.equal(material.density,2.67);assert(material.densitySource.includes('eos.info'));assert.equal(materialById('al').density,2.7);assert.deepEqual(materialById('al').processes,['CNC','SLM']);
 const p=part('slm','alsi10mg','',1,'SLM');p.measurement={volumeReliable:true,volumeMm3:1000};assert.equal(billingWeightState(p).value,2.67);assert(isOutsourced(p.config));assert.equal(suggestUnitPrice(p.measurement,'SLM',material.id),0);assert.throws(()=>calculateQuote([p],{...settings,automaticScope:'inhouse'}));assert(materials.filter(m=>m.processes.includes('SLM')).some(m=>m.id===material.id));
});

 test('SLM 6061 estimates mass with 2.70 density and requires external pricing',()=>{const p=part('6061','al','',1,'SLM');p.measurement={volumeReliable:true,volumeMm3:1000};assert.equal(billingWeightState(p).value,2.7);assert(isOutsourced(p.config));assert.equal(suggestUnitPrice(p.measurement,'SLM','al'),0);assert.throws(()=>calculateQuote([p],{...settings,automaticScope:'inhouse'}));});
