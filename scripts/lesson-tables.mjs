// Same functions as the classroom download buttons, bundled to include the TS
// cultivar catalogue. Never include old engine tables in a student package.
import {classroomBuild as build} from './classroom-inputs.mjs';
import {checkClassTables} from './published-assets.mjs';
import {mkdir,writeFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const out=process.argv[2];
if(!out)throw Error('Pass an output directory');
const entry=`
 import {seedRows} from './school/seedData.js';
 import {frostTable} from './school/frostData.js';
 import {rotationRows,termRows} from './school/rotation.js';
 import {bloomRows} from './school/bloomData.js';
 import {climateRows} from './school/roomData.js';
 import {ladyRows} from './school/ladyData.js';
 import {waterRows} from './school/waterData.js';
 import {taskRows} from './atlas/plantHunt.js';
 import {houseRows} from './atlas/houseSources.js';
 import {stageRows} from './atlas/stageRows.js';
 import {catalogueRows,photoRows} from './atlas/varieties.js';
 import {healthRows} from './school/healthRows.js';
 import {visitRows} from './school/visitData.js';
 import {exportRows as wheatRows} from './school/harvestData.js';
 import {exportRows} from './school/maizeDensity.js';
 import {exportHistory} from './school/maizeWeeks.js';
 import {lettuceRows} from './school/lettuceData.js';
 import {downloads} from './school/phenology.js';
 export {csvText} from './download.js';
 import {canopyRows} from './school/canopyData.js';
 import {soilRows} from './school/rootWater.js';
 export const tables={
  'Seed-emergence':seedRows(),
  'Fruit-frost':frostTable(),
  'Wheat-canopy':canopyRows(),
  'Soil-water':soilRows(),
  'Rotation':rotationRows(),'Solar-terms':termRows(),
  'Rapeseed':bloomRows(),'Stage-sources':stageRows(),'Ladybird':ladyRows(),'Water-comparison':waterRows(),'Atlas-tasks':taskRows(),'House-parts':houseRows(),'Greenhouse-hours':climateRows(),'Varieties':catalogueRows(),'Photo-sources':photoRows(),'Health-sources':healthRows(),
  'Flower-visits':visitRows(),'Wheat-harvest':wheatRows(),'Maize-density':exportRows(),'Maize-weeks':exportHistory(),'Phenology':downloads(),'Lettuce-samples':lettuceRows()
 };
`;
const result=await build({stdin:{contents:entry,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},
 bundle:true,write:false,platform:'node',format:'esm'});
const {tables,csvText}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
await mkdir(resolve(out),{recursive:true});
checkClassTables(await readdir(resolve(out),{recursive:true}),Object.keys(tables));
for(const [name,rows] of Object.entries(tables)){
 if(rows.length<2||rows.some(r=>r.length!==rows[0].length||r.includes(undefined)))
   throw Error('Check columns: '+name);
 await writeFile(join(out,name+'.csv'),csvText(rows),'utf8');
 console.log(name,rows.length-1);
}
