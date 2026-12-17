export const trees=['apple','pear','peach','citrus','cherry','plum','lemon','persimmon'];
// Ground planes in atlas drawing coordinates. Keep the full geometry below
// the bed so the same specimen can be lifted for underground observation.
export function ground(id,key){
 if(id==='potato')return key==='sprout'?1.02:.33;
 if(id==='peanut')return key==='sprout'?null:.33;
 if(id==='carrot'||id==='radish')return key==='sprout'?0:.33;
 if(id==='lotus'&&key==='sprout')return 0;
 if(['lily','daffodil'].includes(id)&&key==='sprout')return .54;
 if(id==='daffodil'&&key==='leaf')return -5.6;
 return null;
}
