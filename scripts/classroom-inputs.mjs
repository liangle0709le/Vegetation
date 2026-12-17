// Apply to actual browser build graphs, including dynamic imports. Checking
// before tree shaking also covers JSON and fallback paths hidden by minification.
export function checkInputs(inputs,label){
 const engine=new Set(),bad=new Set();
 let count=0;
 for(const raw of inputs){
   const path=raw.replaceAll('\\','/').replaceAll('\0','').split(/[?#]/)[0];
   const entry=path.match(/(?:^|\/)src\/(.+)$/i)?.[1];
   if(entry){
     count++;
     if(/^engine\//i.test(entry)){
       engine.add(entry);
       if(entry!=='engine/cultivars.ts')bad.add(entry);
     }
   }
   if(/(?:^|\/)(?:scripts\/(?:legacy-audit|bio-bibliography|.*-review|gbif-.*|family-(?:paths|crosscheck)|ena-classification|rank-evidence|crop-notes|animal-names|plant-names)|(?:Legacy-fields|Bio-citations|Family-paths|Terrain-notes|Crop-notes|Plant-names|House-gaps|Wheat-scope|AquaCrop-comparison|Synonyms|FAO56-Kc|[\w-]+-review)\.csv)/i.test(path))bad.add(path);
 }
 if(bad.size)throw Error(label+' includes unreviewed data: '+[...bad].join(', '));
 if(!count)throw Error(label+' input graph is missing');
 return label+' · '+count+' source modules · engine: '+([...engine].join(', ')||'none');
}
export const checkClassroom={
 name:'classroom-source-check',apply:'build',
 generateBundle(){
  console.log(checkInputs(this.getModuleIds(),'Vite production'));
 }
};
export async function classroomBuild(config){
 const {build}=await import('esbuild');
 const built=await build({...config,write:false,metafile:true});
 console.log(checkInputs(Object.keys(built.metafile.inputs),config.entryPoints?.[0]||'lesson tables'));
 return built;
}
