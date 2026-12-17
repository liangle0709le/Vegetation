import * as THREE from 'three';
import {schedules} from '../atlas/stages.js';
import {criterion} from '../atlas/criteria.js';
import type {GrowthStage,PlotState} from '../types/simulation';

// Four rows on the clear terrace west of the plots. The camera and tree
// instances share these coordinates so the centre tree remains in view.
export const orchardRows = {
  pear: {name:'梨',z:3,x:-35.6,firstSeed:1},
  apple: {name:'苹果',z:3,x:-32.8,firstSeed:6},
  peach: {name:'桃',z:3,x:-30,firstSeed:11},
  citrus: {name:'柑橘',z:3,x:-27.2,firstSeed:15},
};
export type FruitSpecies=keyof typeof orchardRows;
export const fruits=Object.keys(orchardRows) as FruitSpecies[];
export const stageList=(crop:string)=>schedules[crop].stages;
export const stageInfo=criterion;
export const stageLink=(id:string,index:number)=>'./atlas.html?stage='+stageList(id)[index].key+'#'+id;
export const crowdPath=(id:string,index:number)=>'atlas/crowds/'+id+'-'+stageList(id)[index].key+'.glb';

// The legacy game stores five animation bands. Students select a precise
// atlas phase independently. Neither direction is a phenology prediction.
export function atlasIndex(id:string,band:number,progress=0){
 const n=stageList(id).length;
 const position=Math.max(0,Math.min(5,band+Math.max(0,Math.min(1,progress))));
 return Math.min(n-1,Math.floor(position*n/5));
}
export function visualIndex(plot:PlotState|import('./sandbox').Field){
 return 'growthStage' in plot?plot.atlasPhase??atlasIndex(plot.cropType,plot.growthStage,plot.stageProgress):plot.atlasPhase;
}
export function bandForPhase(id:string,index:number){
 const fraction=index/(stageList(id).length-1);
 const position=fraction*5;
 const band=Math.min(4,Math.floor(position)) as GrowthStage;
 return {band,progress:position-band};
}
export function crowdGeometry(scene:THREE.Object3D){
 const mesh=scene.children.find(obj=>obj instanceof THREE.Mesh) as THREE.Mesh|undefined;
 if(!mesh)throw Error('No plant in atlas crowd model');
 const geometry=mesh.geometry;
 if(!geometry.hasAttribute('normal'))geometry.computeVertexNormals();
 if(!geometry.boundingSphere)geometry.computeBoundingSphere();
 return geometry;
}
