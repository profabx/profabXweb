import {filaments} from './filaments.js';
import {pricingRule} from './pricingStandards.js';
import {printerProfiles} from '../placement/printers.js';
export const processes=['FDM','LCD','SLA','CNC','激光切割','SLM','SLS','MJF','硅胶复模'];
// Preserve the existing process ownership configuration in one place.
export const inHouseProcesses=['FDM','LCD'];
export const isExternalProcess=process=>(process==='注塑'||processes.includes(process))&&!inHouseProcesses.includes(process);
export const isOutsourced=config=>isExternalProcess(config.process);
export function processLabel(process,t=value=>value){return `${t(process)}${isExternalProcess(process)?` · ${t('外包')}`:''}`;}
export const finalProcesses=['注塑','CNC',...processes.filter(p=>p!=='CNC')];
const metalSource='https://cncpasaulis.lt/en/charts/material-density-and-bar-weight-chart/';
const plasticSource='https://eicac.co.uk/plastic-properties/';
const cncStock=[
 ['6082','铝合金 6082',2.70],['7075','铝合金 7075',2.81],
 ['304','不锈钢 304',7.93],['316','不锈钢 316',8.00],
 ['s235','结构钢 S235',7.85],['c45','碳钢 C45',7.85],['42crmo4','合金钢 42CrMo4',7.85],
 ['cu','纯铜',8.96],['brass','黄铜 CuZn39Pb3',8.47],['ti','钛合金 Ti6Al4V',4.43],
 ['pmma','亚克力 PMMA',1.19,plasticSource],['pp','聚丙烯 PP',0.91,plasticSource],
 ["pom-c","POM-C",1.41,"https://www.ensingerplastics.com/en/shapes/acetal-tecaform-ah-natural"],
 ["pa6","PA6",1.14,"https://www.ensingerplastics.com/en/shapes/pa6-tecamid-6-natural"],
 ["ptfe","PTFE",2.15,"https://www.ensingerplastics.com/en-gb/shapes/tecaflon-ptfe-natural"],
 ["abs","ABS",1.04,"https://www.ensingerplastics.com/en/shapes/tecaran-abs-grey"]
].map(([id,name,density,densitySource=metalSource])=>({
 id:'cnc_'+id,name,processes:['CNC'],density,densitySource,priceG:0,
 note:'按成品净体积估重，具体密度以供料规格为准。毛坯及加工费人工核价。'
}));
const cncWood=[
 ["walnut","黑胡桃木",609,"https://www.americanhardwood.org/sites/default/files/publications/download/2024-05/AHEC_Species_Guide_2024_2ndEdition_English.pdf#page=27"],
 ["white_oak","白橡木",769,"https://www.americanhardwood.org/sites/default/files/publications/download/2021-05/8168_AHEC_Species_Guide_March21_update_DIGITAL_Spreads_AW_01_compressed.pdf#page=20"],
 ["red_oak","红橡木",705,"https://www.americanhardwood.org/sites/default/files/publications/download/2021-05/8168_AHEC_Species_Guide_March21_update_DIGITAL_Spreads_AW_01_compressed.pdf#page=6"],
 ["cherry","樱桃木",561,"https://www.americanhardwood.org/sites/default/files/publications/download/2021-05/8168_AHEC_Species_Guide_March21_update_DIGITAL_Spreads_AW_01_compressed.pdf#page=13"],
 ["hard_maple","硬枫木",705,"https://americanhardwood.org/en/american-hardwood/american-hard-maple"],
 ["basswood","椴木",417,"https://www.americanhardwood.org/en/american-hardwood/american-basswood"],
 ["ash","白蜡木",673,"https://www.americanhardwood.org/sites/default/files/publications/download/2021-05/8168_AHEC_Species_Guide_March21_update_DIGITAL_Spreads_AW_01_compressed.pdf#page=16"],
 ["yellow_birch","黄桦木",689,"https://www.americanhardwood.org/sites/default/files/publications/download/2017-04/AHEC%20Sustainable%20American%20Hardwoods.pdf#page=27"]
].map(([id,species,kgPerM3,densitySource])=>({
 id:'cnc_wood_'+id,name:'实木 · 美国'+species,processes:['CNC'],density:kgPerM3/1000,densitySource,priceG:0,
 note:'美国阔叶木外销委员会（AHEC）含水率 12% 时的平均密度。按成品净体积估重，实际重量随木料和含水率变化，需人工核价。'
}));
export const materials=[
 {id:'pla',name:'PLA',processes:['FDM'],density:1.24,priceG:0.45,note:'刚度较好，耐热性有限'},
 {id:'petg',name:'PETG',processes:['FDM'],density:1.27,priceG:0.45,note:'兼顾韧性，需关注表面拉丝'},
 {id:'abs',name:'ABS',processes:['FDM'],density:1.04,priceG:0.65,note:'关注收缩、翘曲与层间应力'},
 {id:'tpu',name:'TPU',processes:['FDM','MJF'],density:1.21,priceG:1.1,note:'柔性材料，尺寸与支撑需复核'},
 {id:'esun_tpe83a',name:'易生 eSUN TPE-83A',supplier:'易生 eSUN',family:'TPE',grade:'83A',processes:['FDM'],density:1.14,priceG:0,densityBasis:'manufacturer',densitySource:'https://www.esun3d.com/elastic-tpe-83a-product',nozzleC:[220,250],bedC:[45,60],note:'柔性 TPE；官网参考密度 1.14 g/cm³；需复核送料、回抽和支撑，价格待人工核定'},
 {id:'xbc_peba90a',name:'鑫博川 PEBA 90A',supplier:'鑫博川',family:'PEBA',grade:'90A',processes:['FDM'],density:1.02,priceG:0,densityBasis:'printed-part-pending',densitySourceNote:'用户提供 XBC PEBA 性能表；打印体参考值，原图单位疑似误写，需供应商确认 g/cm³；尚未独立核验官网/淘宝密度',nozzleC:[230,230],note:'高弹材料；1.02 为所提供性能表的打印体参考密度，非已核验的原料真密度；单位及批次待确认，价格人工核定'},
 {id:'xbc_peba85a',name:'鑫博川 PEBA 85A',supplier:'鑫博川',family:'PEBA',grade:'85A',processes:['FDM'],density:.98,priceG:0,densityBasis:'printed-part-pending',densitySourceNote:'用户提供 XBC PEBA 性能表；打印体参考值，原图单位疑似误写，需供应商确认 g/cm³；尚未独立核验官网/淘宝密度',nozzleC:[230,230],note:'高弹材料；0.98 为所提供性能表的打印体参考密度，非已核验的原料真密度；单位及批次待确认，价格人工核定'},
 {id:'xbc_peba80a',name:'鑫博川 PEBA 80A',supplier:'鑫博川',family:'PEBA',grade:'80A',processes:['FDM'],density:.88,priceG:0,densityBasis:'printed-part-pending',densitySourceNote:'用户提供 XBC PEBA 性能表；打印体参考值，原图单位疑似误写，需供应商确认 g/cm³；尚未独立核验官网/淘宝密度',nozzleC:[230,230],note:'高弹材料；0.88 为所提供性能表的打印体参考密度，非已核验的原料真密度；单位及批次待确认，价格人工核定'},
 {id:'bambu_tpu85a',name:'拓竹 TPU 85A',supplier:'拓竹',family:'TPU',grade:'85A',processes:['FDM'],density:1.18,priceG:0,densityBasis:'manufacturer',densitySource:'https://store.bblcdn.eu/s8/default/7b6892a53de543c2a357415aff537f49/Bambu_TPU_85A_Technical_Data_Sheet_a7233668-497b-487f-af8a-3adb49fafaa1.pdf',nozzleC:[200,250],bedC:[30,35],nozzleMm:[.6,.8],drying:'热风烘箱 70°C / 8h（按官方 TDS）',note:'柔性 TPU；ISO 1183 密度 1.18 g/cm³；干燥与送料路径按设备指南确认，价格人工核定'},
 {id:'inslogic_pc_abs',name:'Inslogic PC-ABS',supplier:'Inslogic',family:'PC-ABS',processes:['FDM'],density:1.08,priceG:0,densityBasis:'manufacturer',densitySource:'https://www.inslogic3d.com/products/inslogic-pc-abs-filament',nozzleC:[260,280],bedC:[100,110],nozzleMm:[.4,.6],drying:'70°C / 12h 或 80°C / 6h',heatDeflectionC:103,heatDeflectionLoadMpa:.45,note:'PC/ABS 共混；密度 1.08 g/cm³；103°C 为 0.45MPa 下热变形温度，非长期使用温度；建议加热腔体，价格人工核定'},
 {id:'peba',name:'PEBA',processes:['FDM'],density:null,priceG:1.5,note:'弹性体；计价重量和风险需确认'},
 {id:'ppa_cf',name:'PPA-CF',processes:['FDM'],density:null,priceG:0,note:'按项目难度人工报价'},
 {id:'pps_cf',name:'PPS-CF',processes:['FDM'],density:null,priceG:0,note:'按项目难度人工报价'},
 {id:'pa_cf',name:'PA-CF',processes:['FDM'],density:null,priceG:2.5,note:'风险浮动；需录入计价重量'},
 {id:'pa_gf',name:'PA-GF',processes:['FDM'],density:null,priceG:2.5,note:'风险浮动；需录入计价重量'},
 {id:'pas10',supplier:'黑格',name:'PAS10（标准树脂）',processes:['LCD'],density:1.3,priceG:.8,note:'截图密度1.3；手办玩具类型'},
 {id:'lcd_3280',name:'3280陶瓷树脂',processes:['LCD'],density:3,priceG:0,note:'截图密度3；按项目人工核价'},
 {id:'lcd_70a',name:'70A（测试中）',processes:['LCD'],density:1.3,priceG:0,note:'测试中软胶；按项目人工核价'},
 {id:'pau20',supplier:'黑格',name:'PAU20（类PC黑色）',processes:['LCD'],density:1.3,priceG:1.8,note:'高韧性工程件，耐久2–4年'},
 {id:'pat10',supplier:'黑格',name:'PAT10（高透）',processes:['LCD'],density:1.3,priceG:1.5,note:'透明处理可另加3元/g，耐久2–4年'},
 {id:'pau11',supplier:'黑格',name:'PAU11（类ABS灰色）',processes:['LCD'],density:1.3,priceG:.9,note:'手办玩具类型'},
 {id:'cmyk',name:'CMYK树脂',processes:['LCD'],density:1.3,priceG:1.5,note:'可调色，耐久2–4年'},
 {id:'resin_black',name:'黑色树脂',processes:['SLA'],density:null,priceG:1,note:'增值后处理按零件评估；需录入计价重量'},
 {id:'resin_translucent',name:'半透明树脂',processes:['SLA'],density:null,priceG:1,note:'表面后处理多；需录入计价重量'},
 {id:'pa12gb',name:'PA12GB',processes:['SLS'],density:null,priceG:2.8,note:'批量区间需人工核定，录入计价重量'},
 {id:'pa12cf',name:'PA12CF',processes:['SLS'],density:null,priceG:5,note:'批量区间需人工核定，录入计价重量'},
 {id:'pa11',name:'PA11',processes:['SLS'],density:null,priceG:4,note:'韧性强；批量区间需人工核定'},
 {id:'peek',name:'PEEK',processes:['SLS'],density:null,priceG:0,note:'按项目难度人工报价'},
 {id:'pp',name:'PP',processes:['MJF'],density:null,priceG:0,note:'按项目报价，风险评估后浮动'},
 {id:'resin',name:'标准光敏树脂',processes:['LCD','SLA'],density:1.12,priceG:0.85,note:'关注脆性、支撑痕与后固化'},
 {id:'tough',name:'韧性光敏树脂',processes:['LCD','SLA'],density:1.15,priceG:1.4,note:'性能依赖树脂牌号及后固化'},
 {id:'alsi10mg',name:'铝合金 AlSi10Mg',processes:['SLM'],density:2.67,priceG:0,densitySource:'https://www.eos.info/05-datasheet-images/Assets_MDS_Metal/EOS_Aluminium_AlSi10Mg/Material_Datasheet_EOS_Aluminium_AlSi10Mg_EN.pdf',note:'SLM 金属打印；EOS AlSi10Mg 公开资料参考密度 2.67 g/cm³，用于几何估重；实际致密度按供应商工艺确认，价格人工核定'},
 {id:'al',name:'铝合金 6061',processes:['CNC','SLM'],density:2.7,priceG:0.3,note:'CNC 关注刀具可达性与装夹；SLM 按供应商方案人工核价'},
 {id:'steel',name:'不锈钢',processes:['CNC','激光切割','SLM'],density:7.85,priceG:0.5,note:'需确认牌号与热处理'},
 {id:'nylon',name:'PA12 尼龙',processes:['SLS','MJF'],density:1.01,priceG:1.3,note:'关注吸湿、尺寸稳定及表面粗糙度'},
 ...cncStock,
 ...cncWood,
 ...filaments,
 {id:'pu',name:'PU 聚氨酯',processes:['硅胶复模'],density:1.1,priceG:1,note:'需确认母模、模具寿命与收缩率'}
];
export const devices=['P2S','P1S','X2D','H2D','H2S','Reflex Turbo'].map(id=>({id,name:id==='Reflex Turbo'?'黑格 Reflex Turbo':`拓竹 ${id}`,process:id==='Reflex Turbo'?'LCD':'FDM',verified:true,size:[...printerProfiles[id].modes[0].size],source:printerProfiles[id].source}));
export const postOptions=['无','去支撑 / 打磨','喷砂','喷漆','抛光','阳极氧化','染色','丝印'];
export function materialById(id){return materials.find(m=>m.id===id)||materials[0];}
export function suggestUnitPrice(m,process,materialId){const rule=pricingRule(process,materialId);if(!rule||typeof rule.sampleRate!=='number')return 0;const density=rule.density??materialById(materialId).density,mass=m?.volumeReliable&&Number.isFinite(density)&&density>0?m.volumeMm3/1000*density:0;return Math.round(Math.max(rule.pieceMin,mass*rule.sampleRate)*100)/100;}

export const otherSupplier='其他厂商';
export const materialSuppliers=[...new Set(materials.map(m=>m.supplier).filter(Boolean))];
export function supplierFor({process,materialId}){
 return materials.find(m=>m.id===materialId&&m.processes.includes(process))?.supplier||otherSupplier;
}
export function suppliersForProcess(process){
 const available=materials.filter(m=>m.processes.includes(process));
 const names=materialSuppliers.filter(name=>available.some(m=>m.supplier===name));
 if(!names.length||available.some(m=>!m.supplier))names.push(otherSupplier);
 return names;
}
