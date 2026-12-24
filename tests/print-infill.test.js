import test from 'node:test';import assert from 'node:assert/strict';import {assessInfill,infillPercent} from '../src/model/printEstimate.js';import {pricingWeight} from '../src/quote/pricing.js';import {serializeProject} from '../src/project/schema.js';import {applySharedManufacturing} from '../src/quote/sharedParameters.js';
const part=(process='FDM',percent)=>({id:'a',name:'a',config:{process,materialId:process==='SLM'?'al':'pla',printInfillPercent:percent},measurement:{volumeReliable:true,volumeMm3:1000}});
test('infill defaults to solid and clamps invalid persisted settings',()=>{for(const value of [undefined,null,'',NaN])assert.equal(infillPercent(value),100);assert.equal(infillPercent(-1),0);assert.equal(infillPercent(120),100);assert.equal(infillPercent(0),0);});
test('slider assessment scales volume and mass for FDM and SLM without altering source or billing weight',()=>{for(const process of ['FDM','SLM'])for(const percent of [0,50,100]){const p=part(process,percent),before=JSON.stringify(p),result=assessInfill(p,2.7);assert.equal(result.volumeCm3,percent/100);assert(Math.abs(result.massG-2.7*percent/100)<1e-9);assert.equal(JSON.stringify(p),before);if(process==='FDM')assert.equal(pricingWeight(p).weight,1.24);}});
test('unknown density and open geometry do not become trusted material usage; CNC has no infill',()=>{const p=part('FDM',25);p.measurement={volumeReliable:false,estimatedVolumeMm3:2000};const a=assessInfill(p,null);assert.equal(a.reliableGeometry,false);assert.equal(a.massG,null);assert.equal(a.volumeCm3,.5);assert.equal(assessInfill(part('CNC',50),2.7),null);});
test('infill settings persist and apply to selected parts together',()=>{const a=part(),b={...part(),id:'b'},c={...part(),id:'c'};const updated=applySharedManufacturing([a,b,c],['a','b'],{printInfillPercent:35},a.config);assert.equal(updated[0].config.printInfillPercent,35);assert.equal(updated[1].config.printInfillPercent,35);assert.equal(updated[2].config.printInfillPercent,undefined);assert.equal(serializeProject({parts:updated}).parts[0].config.printInfillPercent,35);});

test('new FDM assessment defaults to 15 percent while other additive processes remain solid',()=>{assert.equal(assessInfill(part('FDM'),1.24).percent,15);assert.equal(assessInfill(part('SLM'),2.7).percent,100);assert.equal(assessInfill(part('FDM',80),1.24).percent,80);});

import {materials} from '../src/quote/catalog.js';
import {enforceCncInfill} from '../src/quote/sharedParameters.js';
test('all CNC grades stay solid on restore and mixed selection edits',()=>{
 for(const m of materials.filter(m=>m.processes.includes('CNC'))){
  const cnc=part('CNC',15);cnc.config.materialId=m.id;
  const fdm={...part('FDM',15),id:'b'};
  assert.equal(enforceCncInfill(cnc).config.printInfillPercent,100);
  const changed=applySharedManufacturing([cnc,fdm],['a','b'],{printInfillPercent:30},fdm.config);
  assert.deepEqual(changed.map(p=>p.config.printInfillPercent),[100,30]);
 }
});
