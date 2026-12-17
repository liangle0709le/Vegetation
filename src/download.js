export function csvText(rows){
 const safe=x=>{
   let v=String(x??'');
   if(typeof x==='string'&&/^[\s]*[=+@-]/.test(v))v="'"+v;
   return '"'+v.replaceAll('"','""')+'"';
 };
 return '\uFEFF'+rows.map(row=>row.map(safe).join(',')).join('\r\n');
}
export function csvFile(name,rows){
 download(name,csvText(rows),'text/csv;charset=utf-8');
}
export function download(name,content,type='text/plain;charset=utf-8'){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}));
 a.href=url;a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),15000);
}
