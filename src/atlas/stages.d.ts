export interface AtlasStage {key:string; label:string; note:string}
export const schedules:Record<string,{section:string;page:number;initial:number;stages:AtlasStage[]}>;
export function stageSource(id:string):[string,string];
