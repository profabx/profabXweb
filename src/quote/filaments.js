// Bambu Studio BBL @base profiles including inherited values. Support-only media excluded.
const bambu=[
 ["ABS",1.04,"ABS",[240,280],"GFB00"],
 ["ABS-GF",1.08,"ABS-GF",[240,280],"GFB50"],
 ["ASA",1.05,"ASA",[240,280],"GFB01"],
 ["ASA-Aero",0.99,"ASA-AERO",[240,280],"GFB02"],
 ["ASA-CF",1.02,"ASA-CF",[250,280],"GFB51"],
 ["PA-CF",1.09,"PA-CF",[260,300],"GFN03"],
 ["PA6-CF",1.1,"PA6-CF",[260,300],"GFN05"],
 ["PA6-GF",1.14,"PA-GF",[260,300],"GFN08"],
 ["PAHT-CF",1.06,"PA-CF",[260,300],"GFN04"],
 ["PC",1.185,"PC",[260,290],"GFC00"],
 ["PC FR",1.19,"PC",[260,290],"GFC01"],
 ["PET-CF",1.29,"PET-CF",[260,290],"GFT01"],
 ["PETG Basic",1.25,"PETG",[230,270],"GFG00"],
 ["PETG HF",1.28,"PETG",[230,270],"GFG02"],
 ["PETG Matte",1.25,"PETG",[230,270],"GFG03"],
 ["PETG Translucent",1.25,"PETG",[230,270],"GFG01"],
 ["PETG-CF",1.25,"PETG-CF",[240,270],"GFG50"],
 ["PLA Aero",1.21,"PLA-AERO",[210,260],"GFA11"],
 ["PLA Basic",1.26,"PLA",[190,240],"GFA00"],
 ["PLA Dynamic",1.26,"PLA",[190,240],"GFA13"],
 ["PLA Galaxy",1.19,"PLA",[190,240],"GFA15"],
 ["PLA Glow",1.26,"PLA",[190,240],"GFA12"],
 ["PLA Lite",1.4,"PLA",[190,240],"GFA18"],
 ["PLA Marble",1.22,"PLA",[190,240],"GFA07"],
 ["PLA Matte",1.32,"PLA",[190,240],"GFA01"],
 ["PLA Metal",1.25,"PLA",[190,240],"GFA02"],
 ["PLA Pure",1.24,"PLA",[190,220],"GFA19"],
 ["PLA Silk",1.32,"PLA",[190,240],"GFA05"],
 ["PLA Silk+",1.27,"PLA",[190,240],"GFA06"],
 ["PLA Sparkle",1.26,"PLA",[190,240],"GFA08"],
 ["PLA Tough",1.26,"PLA",[190,240],"GFA09"],
 ["PLA Tough+",1.21,"PLA",[220,250],"GFA10"],
 ["PLA Translucent",1.22,"PLA",[190,240],"GFA17"],
 ["PLA Wood",1.21,"PLA",[190,240],"GFA16"],
 ["PLA-CF",1.22,"PLA-CF",[210,250],"GFA50"],
 ["PPA-CF",1.17,"PPA-CF",[280,320],"GFN06"],
 ["PPS-CF",1.26,"PPS-CF",[310,340],"GFT02"],
 ["TPU 90A",1.24,"TPU",[200,240],"GFU03"],
 ["TPU 95A",1.22,"TPU",[200,250],"GFU01"],
 ["TPU 95A HF",1.22,"TPU",[200,250],"GFU00"],
 ["TPU for AMS",1.26,"TPU-AMS",[220,240],"GFU02"]
];
const basf=[
 ['PLA',1.248],['PET',1.329],['ABS',1.04],['PP',.911],['rPET',1.273],['BVOH',1.138],['HIPS',1.023],['PPSU',1.272],
 ['PLA PRO1',1.25],['ABS Fusion+',1.075],['ASA',1.069],['PC/ABS FR',1.167],['PP GF30',1.066],['PA6 GF30',1.519],['PC GF30',1.176]
];
const poly=[
 ['PolyLite PLA',1.17],['PolyLite PLA Pro',1.23],['PolyLite ABS',1.04],['PolyLite PC',1.19],
 ['PolyMax PLA',1.21],['PolyMax PETG',1.24],['PolyMax PC',1.19],['PolyFlex TPU90',1.21],['PolyFlex TPU95',1.22],
 ['PolyMide CoPA',1.12],['Fiberon PA6-CF20',1.17],['Fiberon PA6-GF25',1.2],['Panchroma Matte',1.37]
];
function records(brand,supplier,items,source,basis){
 return items.map(([grade,density,family,nozzleC,profileId])=>{
  const slug=grade.toLowerCase().replaceAll('+',' plus').replace(/[^a-z0-9]+/g,'-');
  return {id:brand+'_'+slug.replaceAll('-','_'),name:supplier+' '+(brand==='basf'?'Ultrafuse ':'')+grade,
   supplier,grade,profileId,family:family||grade.split(' ')[brand==='basf'?0:1],processes:['FDM'],density,priceG:0,
   densityBasis:basis,densitySource:source||'https://shop.polymaker.com/products/'+slug,nozzleC,
   note:({profile:'Bambu Studio 基础配置，实际参数随机型变化',dry:'BASF 干燥打印件密度（ISO 1183-1）',manufacturer:'Polymaker 产品页密度（ISO 1183）'})[basis]+'。仅供估重，需人工核价。'}
 })
}
export const filaments=[
 ...records('bambu','拓竹',bambu,'https://github.com/bambulab/BambuStudio/tree/master/resources/profiles/BBL/filament','profile'),
 ...records('basf','巴斯夫 BASF',basf,'https://move.forward-am.com/hubfs/AES%20Documentation/General%20Resources/Filament%20Comparison.pdf?hsLang=en','dry'),
 ...records('polymaker','Polymaker',poly,null,'manufacturer')
];
