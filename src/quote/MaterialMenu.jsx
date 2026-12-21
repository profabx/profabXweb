import {useState} from 'react';
import {materials,materialById,supplierFor,suppliersForProcess,otherSupplier,suggestUnitPrice,isOutsourced} from './catalog.js';
import {standardPricingChange} from './pricing.js';

export default function MaterialMenu({c,m,t,row,onUpdate}){
 const material=materialById(c.materialId);
 const suppliers=suppliersForProcess(c.process);
 const [filter,setFilter]=useState(()=>supplierFor(c));
 const visible=materials.filter(x=>x.processes.includes(c.process)&&(!filter||(x.supplier||otherSupplier)===filter));
 const current=visible.includes(material);
 const choose=id=>{
  const supplier=supplierFor({process:c.process,materialId:id});
  onUpdate({...standardPricingChange(),materialId:id,materialSupplier:supplier,materialGrade:'',supplyTemper:'',
   unitBaseYuan:suggestUnitPrice(m,c.process,id)});
 };
 const field=(name,options,value,change)=><label className={row?'':'field-row'} style={row?{display:'block'}:undefined}>
  {!row&&<span>{t(name)}</span>}
  <select className={row?'quote-edit-material':''} aria-label={(row?row+' ':'')+t(name)} value={value} onChange={e=>change(e.target.value)}>{options}</select>
 </label>;
 return <>
  {(suppliers.length>1||!row)&&field('材料厂商',<>
   {suppliers.length>1&&<option value="">全部厂家</option>}
   {suppliers.map(name=><option key={name} value={name}>{t(name)}</option>)}
  </>,filter,setFilter)}
  {field('材料',<>
   {!current&&<option disabled value="">请选择材料</option>}
   {visible.map(x=><option key={x.id} value={x.id}>{t(x.name)}{!row&&isOutsourced(c)?' · '+t('外包'):''}</option>)}
  </>,current?c.materialId:'',choose)}
  {!current&&<small>当前仍为 {material.name}，选定材料后生效</small>}
 </>;
}
