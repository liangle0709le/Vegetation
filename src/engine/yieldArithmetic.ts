import type { YieldComponents } from '../types/simulation';

// The legacy factors carry no field calibration. Multiply before rounding.
// Grain units are 10,000 heads/mu × kernels/head × g/1,000 kernels ÷ 100.
export function componentEstimate(base:YieldComponents, head:number, grain:number, mass:number, stage:number) {
  const rawCount=base.paniclesPerMu*head;
  const rawNumber=base.grainsPerPanicle*grain;
  const rawWeight=base.thousandGrainWeight*mass;
  const estimatedYield=Math.round(rawCount*rawNumber*rawWeight/100*stage);
  const yieldComponents:YieldComponents={
    paniclesPerMu: Math.round(rawCount*100)/100,
    grainsPerPanicle: Math.round(rawNumber*10)/10,
    thousandGrainWeight: Math.round(rawWeight*100)/100,
  };
  return {estimatedYield,yieldComponents};
}
