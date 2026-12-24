import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Float32BufferAttribute} from 'three';
import {materials} from '../src/quote/catalog.js';
import {estimateQuote} from '../src/quote/estimate.js';
import {calculateQuote} from '../src/quote/calculate.js';
const settings={automaticScope:'inhouse',taxPercent:0,discountPercent:0};
function part(process,materialId){return {id:materialId,measurement:{volumeReliable:false,sizeMm:[10,10,10]},config:{process,materialId,quantity:2,pricingMode:'standard',pricingScheme:'material',postUnitYuan:0,setupYuan:0}};}
test('open box preview closes copy and preserves strict pricing',()=>{
 const p=part('FDM','pla'),g=p.geometry=new BoxGeometry(10,10,10).toNonIndexed();
 g.setAttribute('position',new Float32BufferAttribute(g.attributes.position.array.slice(18),3));
 const q=estimateQuote([p],settings);
 assert.match(q.lines[0].estimate.basis,/副本/);assert.equal(q.lines[0].estimate.weight,1.24);
 assert.equal(q.totalFen,5000);assert.equal(g.attributes.position.count,30);assert.throws(()=>calculateQuote([p],settings));
});
test('every selectable process and grade gets a nonzero budget for open geometry',()=>{
 for(const m of materials)for(const process of m.processes){
 const p=part(process,m.id),q=estimateQuote([p],settings);
 assert(q.totalFen>0,m.id);assert(q.lines[0].estimate.weight>0,m.id);
 }
});
test('mixed order keeps manual prices, fees, quantity and discount',()=>{
 const p=part('CNC','al'),b=part('CNC','steel');
 Object.assign(b.config,{pricingMode:'manual',unitBaseYuan:100,setupYuan:5});
 const q=estimateQuote([p,b],{...settings,discountPercent:10,discountReason:'test'});
 assert.equal(q.lines[1].amountFen,20500);assert.equal(q.totalFen,q.baseFen-Math.round(q.baseFen*.1));
});

test('estimated unit never becomes a confirmed external price and invalid quantities stay blocked',()=>{
 const p=part('CNC','cnc_wood_walnut');
 const before=JSON.stringify(p);
 const preview=estimateQuote([p],settings);
 assert.equal(preview.lines[0].estimate.weight,0.609);
 assert.equal(JSON.stringify(p),before);
 assert.throws(()=>calculateQuote([p],settings),/外包/);
 p.config.quantity=0;
 assert.throws(()=>estimateQuote([p],settings),/数量/);
});
