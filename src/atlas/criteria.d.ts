import type {AtlasStage} from './stages.js';
export function criterion(id:string,index:number):AtlasStage & {page:string;code:string;ref:string;section:string;general:boolean;citation:string;url:string};
