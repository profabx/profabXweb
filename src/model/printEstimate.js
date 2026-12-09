import {volumeEstimate} from './measure.js';
export const printableProcesses=['FDM','LCD','SLA','SLM','SLS','MJF'];
export function infillPercent(value,fallback=100){if(value==null||value===''||!Number.isFinite(Number(value)))return fallback;return Math.max(0,Math.min(100,Number(value)));}
export function assessInfill(part,density){if(!printableProcesses.includes(part.config.process))return null;const source=volumeEstimate(part.measurement);if(!source)return null;const percent=infillPercent(part.config.printInfillPercent,part.config.process==='FDM'?15:100),volumeCm3=source.volumeMm3/1000*percent/100;return {percent,volumeCm3,massG:Number.isFinite(density)&&density>0?volumeCm3*density:null,reliableGeometry:source.reliable};}
