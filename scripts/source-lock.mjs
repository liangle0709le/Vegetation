// The statements in legacy-audit refer to these exact papers and tables.
export function validateSources(refs,kp,cma){
 for(const [id,key,url] of [
   [1,'cardinal-temps',kp],[2,'rice-3point-cma',cma],
   [5,'wheat-vernalization','http://www.hbnxb.net/CN/Y2024/V39/IS1/45'],
   [14,'wheat-base-temp','https://ijpp.gau.ac.ir/article_1267_5516bc51d137246e9188c8ee29092420.pdf']
 ]){
   const found=refs.filter(r=>r.id===id||r.key===key);
   if(found.length!==1||found[0].id!==id||found[0].key!==key||found[0].url!==url)
     throw Error('Recheck source '+id+' ('+key+') before exporting');
 }
}
