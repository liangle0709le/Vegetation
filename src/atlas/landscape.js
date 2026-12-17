// Small vector field studies for the centre of the dial. All distances are illustrative.
function stalk(kind,x,y,s,tilt,ripe){
 const corn=kind==='maize',rice=kind==='rice';
 const green=ripe&&!corn?'#ab762f':'#326845',light=ripe&&!corn?'#e8ad40':'#86ab4a';
 let shape='<path d="M0 5 Q-4 -42 0 -79" fill="none" stroke="'+green+'" stroke-width="'+(corn?5:2.2)+'"/>';
 for(let i=0;i<4;i++){
   const side=i%2?1:-1;
   shape+='<path transform="translate(-1 '+(-9-i*14)+') scale('+side+' 1)" d="'+(corn?'M0 1 Q16 -44 36 -22 Q15 -30 0 10Z':'M0 1 Q9 -25 22 -29 Q12 -19 0 6Z')+'" fill="'+(i%2?light:green)+'"/>';
 }
 if(ripe){
   if(corn)shape+='<g transform="translate(1 -27) rotate(23)"><rect x="-6" y="-37" width="12" height="34" rx="6" fill="#ffbc3d"/><path d="M-3 -33V-9 M2 -33V-12" stroke="#ca7724" stroke-dasharray="2 1" stroke-width="2"/><path d="M-9 -31Q2 -21 0 1Q10 -8 10 -28Q4 -18 3 -16Z" fill="#9db643"/></g><path d="M0 -75l-9 -17M0 -75V-100M0 -75l9 -17" stroke="#9d712d" stroke-width="2"/>';
   else if(rice){
     shape+='<path d="M0 -76Q7 -102 29 -64" fill="none" stroke="#906525" stroke-width="1.5"/>';
     for(let i=0;i<6;i++){
       const x=4+4*i,y=-83+i*i*.6;
       shape+='<path d="M'+x+' '+y+'q9 7 7 19" stroke="#a07b32" fill="none"/>';
       for(let j=0;j<4;j++)shape+='<ellipse cx="'+(x+3+j*1.5)+'" cy="'+(y+4+j*5)+'" rx="1.8" ry="3.4" fill="'+(j%2?'#ffc74b':'#e79d29')+'"/>';
     }
   }else{
     for(let i=0;i<7;i++)for(const side of [-1,1]){
       shape+='<g transform="translate(0 '+(-74-i*4)+') scale('+side+' 1)"><path d="M0 0L8 -21" stroke="#976325" stroke-width=".8"/><path d="M0 0Q-1 -6 6 -9Q7 -3 0 0" fill="'+(side===1?'#ffe08a':'#f9bd40')+'" stroke="#ab7123" stroke-width=".55"/></g>';
     }
   }
 }
 return '<g transform="translate('+x+' '+y+') rotate('+tilt+') scale('+s+')">'+shape+'</g>';
}

export function landscape(index,crop,ripe){
 const season=Math.floor(index/6);
 const sky=['#b8dcd2','#9dd5d8','#f6cc97','#b8ccdb'][season];
 const hills=['#80af93','#679e81','#b69863','#8ba4a4'][season];
 const base=ripe?'#dba346':season===3?'#7e977e':'#81ad56';
 const paddy=crop==='rice'&&!ripe;
 let out='<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset=".64" stop-color="#fff4d0"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h400v400H0z"/>';
 out+='<circle fill="#fff2bf" cx="285" cy="128" r="31"/><path fill="#fffdf1" opacity=".8" d="M237 148q12 -9 22 -6q14 -17 30 0q21 -6 42 6ZM32 118q15 -8 24 -4q13 -19 33 1q14 -3 28 3Z"/>';
 out+='<path fill="'+hills+'" opacity=".48" d="M0 185Q53 127 103 163T215 175T348 153L400 140V240H0Z"/><path fill="'+hills+'" d="M0 170Q70 146 155 201Q235 226 310 176Q354 153 400 175V239H0Z"/>';
 out+='<path fill="#fff1cc" d="M79 183h43v25H79zM105 191h45v18h-45z"/><path fill="#44594e" d="M72 184l11 -12h32l12 12zM97 193l13 -11h32l15 11zM88 189h6v8h-6zM123 197h9v11h-9z"/>';
 for(let i=0;i<33;i++){
   let x=i*13,h=12+(i*17)%23;
   if(x>75&&x<151)continue;
   out+='<ellipse cx="'+x+'" cy="'+(209-h/2)+'" rx="'+(7+i%6)+'" ry="'+h+'" fill="'+(i%2?'#385e4e':'#4f7960')+'"/>';
 }
 out+='<path d="M0 205Q160 198 400 213V400H0Z" fill="'+(paddy?'#86bbb1':base)+'"/>';
 for(let j=-6;j<=6;j++)out+='<path d="M'+(204+j*24)+' 207L'+(205+j*108)+' 400h43Z" fill="'+(paddy?'#e9efcc':ripe?'#ffdb77':'#d0dc77')+'" opacity=".78"/>';
 out+='<path d="M0 222Q191 211 400 233L400 238Q180 214 0 226Z" fill="#f6e4ad"/>';
 for(let i=0;i<3;i++)for(let j=0;j<24;j++){
   const x=7+j*17+(i%2)*6,y=244+i*26+(j*17)%9;
   out+='<path d="M'+x+' '+y+'q-3 -14 -10 -18q9 2 11 8q3 -14 10 -15q-6 9 -8 25z" fill="'+(ripe?'#b88532':'#436e3f')+'" opacity=".65"/>';
 }
 for(let j=0;j<14;j++)out+=stalk(crop,12+29*j,362+Math.sin(j)*12,.75+j%4*.1,-17+(j*31)%35,ripe);
 for(let j=0;j<9;j++)out+=stalk(crop,24+j*45,422,1.35+j%3*.19,-17+(j*43)%35,ripe);
 return out;
}
