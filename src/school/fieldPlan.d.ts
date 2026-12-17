import type {PlotTerrainType} from '../types/simulation';
import type {Field} from '../scene/sandbox';
export type FieldCrop='wheat'|'rice'|'maize'|'sorghum'|'soybean'|'peanut'|'rapeseed'|'cotton'|'potato'|'sunflower'|'rose'|'lily'|'lotus'|'hibiscus'|'daffodil'|'cosmos'|'marigold'|'zinnia'|'daisy'|'poppy'|'apple'|'pear'|'peach'|'citrus'|'grape'|'cherry'|'plum'|'lemon'|'persimmon'|'strawberry'|'tomato'|'cucumber'|'eggplant'|'pepper'|'pumpkin'|'pea'|'bean'|'carrot'|'radish'|'lettuce';
export const groups:FieldCrop[][];
export const CROP_METADATA:Record<FieldCrop,{label:string}>;
export const TERRAIN_METADATA:Record<PlotTerrainType,{label:string}>;
export const landGuide:Partial<Record<PlotTerrainType,{question:string,answer:string,ref:string,url:string}>>;
export const housePages:Partial<Record<PlotTerrainType,string>>;
export function fieldLink(fields:Field[]):string;
