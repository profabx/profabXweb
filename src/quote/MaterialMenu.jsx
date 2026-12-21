import {useState} from 'react';
import {materials,materialById,materialSuppliers,suggestUnitPrice,isOutsourced} from './catalog.js';
import {standardPricingChange} from './pricing.js';

export default function MaterialMenu({c,m,t,row,onUpdate}){
 const material=materialById(c.materialId);
 const [filter,setFilter]=useState(material.supplier||'');
 const fdm=c.process==='FDM';
 const available=materials.filter(x=>x.processes.includes(c.process));
 const visible=available.filter(x=>!fdm||!filter||x.supplier===filter||(!x.supplier&&filter==='创想'));
 const current=visible.includes(material)&&!(filter&&!material.supplier&&c.materialSupplier!==filter);
 const choose=id=>{
  const supplier=materialById(id).supplier||filter||(!material.supplier&&c.materialSupplier)||'拓竹';
  onUpdate({...standardPricingChange(),materialId:id,materialSupplier:supplier,materialGrade:'',supplyTemper:'',
   unitBaseYuan:suggestUnitPrice(m,c.process,id)});
 };
 const field=(name,options,value,change)=><label className={row?'':'field-row'} style={row?{display:'block'}:undefined}>
  {!row&&<span>{t(name)}</span>}
  <select className={row?'quote-edit-material':''} aria-label={(row?row+' ':'')+t(name)} value={value} onChange={e=>change(e.target.value)}>{options}</select>
 </label>;
 return <>
  {(fdm||!row)&&field('材料厂商',<>
   {fdm&&<option value="">全部厂家</option>}
   {[...new Set([...materialSuppliers,c.materialSupplier].filter(Boolean))].map(name=><option key={name} value={name}>{t(name)}</option>)}
  </>,fdm?filter:c.materialSupplier||'拓竹',fdm?setFilter:name=>onUpdate({materialSupplier:name}))}
  {field('材料',<>
   {!current&&<option disabled value="">请选择材料</option>}
   {visible.map(x=><option key={x.id} value={x.id}>{t(x.name)}{!row&&isOutsourced(c)?' · '+t('外包'):''}</option>)}
  </>,current?c.materialId:'',choose)}
  {!current&&<small>当前仍为 {material.name}，选定材料后生效</small>}
 </>;
}
