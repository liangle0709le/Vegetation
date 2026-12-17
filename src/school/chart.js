import {colors} from './data.js';
import {esc} from './common.js';

// Linear scales. A missing measurement breaks a line, and all series use the same zero.
export function lineChart(root,{series,unit,labels,lo,hi,current,baseline,onPick,xText,description,points=false,width=0}){
 const W=Math.max(280,width||Math.floor(root.getBoundingClientRect().width)||620);
 const H=W<480?222:245,L=W<480?48:58,R=W-20,T=14,B=H-36;
 const x=n=>hi===lo?(R+L)/2:L+(R-L)*(n-lo)/(hi-lo);
 const ymax=Math.max(1,...series.flat().filter(p=>p&&p.x>=lo&&p.x<=hi).map(p=>p.y));
 const mul=10**Math.floor(Math.log10(ymax));
 const ceiling=[1,1.2,1.6,2,2.4,3.2,4,5,6,8,10].map(n=>n*mul).find(n=>n>=ymax);
 const y=n=>B-(B-T)*n/ceiling;
 let body='';
 for(let i=0;i<=4;i++){
   const n=ceiling*i/4;
   body+=`<path d="M${L} ${y(n)}H${R}" stroke="#dce3d9"/><text x="${L-9}" y="${y(n)+4}" text-anchor="end">${+n.toFixed(2)}</text>`;
 }
 const parts=Math.min(hi-lo,W<520?3:6);
 for(let j=0;j<=parts;j++){
   const v=parts?Math.round(lo+(hi-lo)*j/parts):lo;
   body+=`<text x="${x(v)}" y="${B+23}" text-anchor="${parts&&j===parts?'end':'middle'}">${esc(xText(v))}</text>`;
 }
 if(baseline!=null&&current>baseline)body+=`<rect data-interval="" x="${x(baseline)}" y="${T}" width="${x(current)-x(baseline)}" height="${B-T}" fill="#efba46" opacity=".17"/>`;
 if(current!=null)body+=`<path stroke="#5a6859" stroke-dasharray="4 3" d="M${x(current)} ${T}V${B}"/>`;
 const dots=[];
 series.forEach((line,i)=>{
   let path='',start=true;
   line.forEach(p=>{
     if(!p||p.x<lo||p.x>hi){start=true;return}
     const cx=x(p.x),cy=y(p.y);
     path+=(start?'M':'L')+cx+' '+cy;start=false;
     if(points||p.x===current) dots.push(`<circle cx="${cx}" cy="${cy}" r="${p.x===current?5:3.6}" stroke="white" stroke-width="1.3" fill="${colors[i]}"><title>${esc(labels[i]+' · '+xText(p.x)+' · '+p.y+' '+unit)}</title></circle>`);
   });
   body+=`<path d="${path}" fill="none" stroke="${colors[i]}" stroke-width="2.6" stroke-dasharray="${['none','10 4','5 3','2 4'][i]}" stroke-linejoin="round" stroke-linecap="round"/>`;
 });
 root.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(description)}">${body}${dots.join('')}</svg>`;
 if(onPick){
   root.style.cursor='crosshair';
   root.onclick=e=>{
     const box=root.getBoundingClientRect();
     const dx=(e.clientX-box.left)/box.width*W;
     onPick(Math.min(hi,Math.max(lo,Math.round(lo+(hi-lo)*(dx-L)/(R-L)))));
   };
 }
}

