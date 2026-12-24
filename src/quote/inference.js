import {inferenceModels,inferenceVersion} from './inferenceModels.js';
export function inferredPrice(part){
 const c=part.config,q=Number(c.quantity),m=part.measurement;
 if(!Number.isSafeInteger(q)||q<1)throw Error('推测数量必须为正整数');
 if(m?.volumeReliable!==true||!Number.isFinite(m.volumeMm3)||m.volumeMm3<=0)throw Error('推测需可靠的正值零件体积');
 return historicalBudget(c,m.volumeMm3);
}
export function historicalBudget(c,mm3){
 const q=Number(c.quantity);
 if(!Number.isSafeInteger(q)||q<1||!Number.isFinite(mm3)||mm3<=0)throw Error('缺少有效数量或体积');
 const band=q<=5?'1–5':q<=20?'6–20':'21+',model=inferenceModels.find(x=>x.process===c.process&&x.materialId===c.materialId&&x.quantityBand===band);
 if(!model)throw Error('当前工艺、材料或数量区间没有历史样本');
 const volume=mm3/1000;if(volume<model.volumeMin/3||volume>model.volumeMax*3)throw Error('零件体积超出历史推测范围');
 const round=n=>Math.round(n*100)/100,unitYuan=round(Math.max(model.observedUnitMin,volume*model.rate));
 // The envelope is a sensitivity range, not a statistical confidence interval.
 const lowYuan=round(Math.min(unitYuan,Math.max(model.observedUnitMin*.5,volume*model.rateMin*.5))),highYuan=round(Math.max(unitYuan,model.observedUnitMin*1.5,volume*model.rateMax*1.5));
 return {version:inferenceVersion,unitYuan,lowYuan,highYuan,volumeCm3:volume,samples:model.samples,cases:model.cases,quantityBand:band,confidence:model.cases>=3?'低':'很低',note:'历史综合单价按净体积比例推测；可能含后处理与历史优惠，不代表切片耗材或工时；区间为敏感性范围'};
}
