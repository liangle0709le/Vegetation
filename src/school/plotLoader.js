// Request both graphs in the same turn. A failed 3D import cannot reject
// the lesson, even if the browser rejects the dependency before the UI arrives.
export function loadPlots(){
 const lesson=import('./plots.js');
 const beds=import('./farm.js').catch(()=>null);
 return lesson.then(({plots})=>({plots:(lab,id,trial)=>plots(lab,id,trial,beds)}));
}
