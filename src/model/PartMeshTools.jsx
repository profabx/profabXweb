import InfillAssessment from './InfillAssessment.jsx';
import {volumeEstimate} from './measure.js';
import {materialById} from '../quote/catalog.js';
export default function PartMeshTools({part,onRepair,onRestore,onInfillChange,disabled}){
 const estimate=volumeEstimate(part.measurement),density=materialById(part.config.materialId).density,report=part.meshRepairReport;
 const number=n=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2}).format(n);
 return <div className="part-mesh-tools"><div className="part-volume" aria-label={part.name+' 体积估算'}>{estimate?<><span>{estimate.reliable?'体积':'估算体积'} {number(estimate.volumeMm3/1000)} cm³</span>{Number.isFinite(density)&&density>0&&<span>实体参考重量 {number(estimate.volumeMm3/1000*density)} g</span>}</>:<span>体积待修复</span>}</div><InfillAssessment part={part} density={density} disabled={disabled} onChange={onInfillChange}/><div className="part-mesh-actions"><button type="button" disabled={disabled} onClick={onRepair} aria-label={'自动修复 '+part.name}>自动修复</button>{part.meshRepairOriginal&&<button type="button" disabled={disabled} onClick={onRestore} aria-label={'恢复原模型 '+part.name}>恢复原模型</button>}</div>{report&&<details><summary>修复结果{part.measurement.volumeReliable?' · 已闭合':' · 待复核'}</summary><p>补面 {report.filledLoops} 处；重复面 {report.duplicates}；零厚度片体 {report.sheetFaces} 面；退化面 {report.degenerate}；调整方向 {report.reoriented} 面。{report.skippedLoops>0&&`有 ${report.skippedLoops} 处复杂开口未补面。`}</p></details>}{!estimate?.reliable&&<small>未闭合或结构异常，估算仅供参考</small>}</div>;
}
