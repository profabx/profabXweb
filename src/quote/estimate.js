import {repairGeometry} from '../model/repair.js';
import {measureGeometry} from '../model/measure.js';
import {materials,materialById} from './catalog.js';
import {priceParts} from './pricing.js';
import {calculateQuote} from './calculate.js';
import {historicalBudget} from './inference.js';

const closedCache=new WeakMap();
function dimensions(part){
 const m=part.measurement||{};
 if(m.volumeReliable&&m.volumeMm3>0)return [m.volumeMm3,'实体净体积'];
 const g=part.geometry;
 const key=part.unit+':'+part.originalTransform?.elements?.join(',');
 if(g?.attributes?.position&&(g.index?.count??g.attributes.position.count)<=450000){
  let cached=closedCache.get(g);
  if(cached?.key!==key){
   let copy,volume;
   try{
    copy=repairGeometry(g).geometry;
    const result=measureGeometry(copy,part.originalTransform,part.unit);
    if(result.volumeReliable)volume=result.volumeMm3;
   }catch{/* Fall back to the measured surface without modifying the part. */}
   finally{copy?.dispose();}
   cached={key,volume};closedCache.set(g,cached);
  }
  if(cached.volume>0)return [cached.volume,'副本修复后闭合'];
 }
 const box=m.sizeMm?.reduce((a,b)=>a*(b>0?b:1),1);
 if(m.estimatedVolumeMm3>0&&(!box||m.estimatedVolumeMm3<=box))return [m.estimatedVolumeMm3,'开口向中心闭合估算'];
 if(box>0)return [box,'包围盒粗估（缺失厚度按 1 mm）'];
 return [0,'无有效尺寸，仅按单件起步预算'];
}
function median(rows,key){
 const a=rows.map(m=>m[key]).filter(v=>v>0).sort((x,y)=>x-y);
 return a[Math.floor(a.length/2)];
}
export function estimateWeight(p,rule){
  const c=p.config;
  const [mm3,basis]=dimensions(p),mat=materialById(c.materialId);
  const peers=materials.filter(m=>m.processes.includes(c.process));
  const family=mat.family&&peers.find(m=>m.name.toLowerCase()===mat.family.toLowerCase()&&m.priceG>0);
  const known=rule?.density||mat.density;
  const density=known||family?.density||median(peers,'density')||1;
  const weight=+c.pricingWeightG>0?+c.pricingWeightG:Math.max(.001,Math.round(mm3*density)/1000);
  return {mm3,basis,peers,mat,family,known,density,weight};
}
// Estimates exist only in the display model. Never write them to the order.
export function estimateQuote(parts,settings){
 const notes=[];
 const preview=priceParts(parts,settings).map((d,i)=>{
  const p=parts[i],c=p.config;
  if(!d.error)return p;
  if(!Number.isSafeInteger(+c.quantity)||+c.quantity<1||+c.pricingWeightG<0)throw Error(d.error);
  const {mm3,basis,peers,mat,family,known,density,weight}=estimateWeight(p,d.rule);
  const note=notes[i]={weight:mm3||+c.pricingWeightG>0?weight:null,basis:+c.pricingWeightG>0?'录入重量':basis+(known?'':' · 参考密度 '+density+' g/cm³')};
  const config={...c,pricingMode:'standard',pricingWeightG:weight};
  const projected={...p,config};
  const standard=priceParts([projected],settings)[0];
  if(!standard.error&&standard.unitFen>0){
   note.rate=standard.rate;note.basis+=' · '+standard.label;
   return projected;
  }
  try{
   const history=historicalBudget(c,mm3);
   if(history.unitYuan>0){
    note.basis+=' · 历史综合价（可能含后处理）';
    return {...projected,config:{...config,pricingMode:'manual',unitBaseYuan:history.unitYuan,pricingTransparent:false}};
   }
  }catch{/* No historical match in this volume and quantity band. */}
  const rate=Number(d.rule?.sampleRate)||mat.priceG||family?.priceG||median(peers,'priceG');
  const minimum=Math.max(1,d.rule?.pieceMin||0);
  note.rate=rate;
  note.basis+=' · '+(d.rule?.sampleRate?'打样费率':mat.priceG?'材料库参考价':family?family.name+' 参考价':'同工艺参考价')+' · 最低 ¥'+minimum+'/件';
  if(c.pricingTransparent&&!d.rule?.transparentRate)note.basis+=' · 未计透明处理';
  return {...projected,config:{...config,pricingMode:'manual',pricingTransparent:!!(c.pricingTransparent&&d.rule?.transparentRate),unitBaseYuan:Math.max(minimum,Math.round(weight*rate*100)/100)}};
 });
 const quote=calculateQuote(preview,settings);
 quote.lines.forEach((line,i)=>{if(notes[i])line.estimate=notes[i];});
 return {...quote,estimated:true};
}