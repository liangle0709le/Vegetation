// Original vector studies. Plant size is fixed, never a proxy for measured mass or yield.
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const svg=(view,body,label)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view}" ${label?'role="img" aria-label="'+label+'"':'aria-hidden="true"'}>${body}</svg>`;
export const sprig=svg('36 36','<g stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="M5 31Q17 21 20 13M19 15Q15 4 30 3Q30 14 19 15ZM13 22Q0 19 5 8Q17 10 13 22ZM12 25Q20 15 31 22Q24 33 12 25Z"/></g>');
function salad(x,y,size){
 const leaves=[[-70,.98,'#417846'],[62,1,'#397545'],[-44,1.05,'#74a644'],[38,1.03,'#6b9b32'],[-19,1.05,'#a9c54d'],[12,1.06,'#85b335'],[56,.85,'#508938'],[-64,.83,'#659932'],[-36,.76,'#a9c44a'],[23,.85,'#bbd553'],[-6,.59,'#d9df71']];
 return `<g transform="translate(${x} ${y}) scale(${size})">${leaves.map(([a,s,c])=>`<g transform="rotate(${a}) scale(${s})">
  <path d="M0 2Q-7 -14 -16 -19Q-25 -23 -20 -30Q-30 -38 -20 -44Q-22 -52 -13 -52Q-10 -66 -2 -59Q9 -68 12 -56Q24 -53 19 -46Q28 -39 18 -32Q21 -25 13 -21Q6 -14 0 2Z" fill="${c}" stroke="#37622b" stroke-opacity=".33"/>
  <path d="M0 0Q-4 -22 1 -52M0 -15L-14 -32M-1 -22L13 -36M-1 -35L-10 -46M-1 -37L8 -48" fill="none" stroke="#f0f5a9" stroke-width="1.6" stroke-opacity=".69"/></g>`).join('')}</g>`;
}
export function cutaway(i){
 const fill=['#99643d','#b29166','#d2ecdf','#cde8de'][i];
 const b=i<2?`<path d="M22 89H198L183 166H37Z" fill="${fill}"/>
   ${many(56,j=>`<ellipse cx="${39+(j*29)%141}" cy="${94+(j*13)%68}" rx="${1+j%3}" ry="${1+j%2}" fill="${i===1&&j%3===0?'#fffcde':'#604225'}" opacity="${i===1&&j%3===0?.93:.37}"/>`)}
   ${i===1?'<path d="M25 73h33v8" fill="none" stroke="#356158" stroke-width="5"/><path d="M58 84q-7 9 0 10q7 -2 0 -10" fill="#6dd5e7"/>':''}`:
   `<rect x="24" y="89" width="172" height="76" fill="${fill}"/>
    <path d="M23 87h77m20 0h77" stroke="#749d94" stroke-width="7"/>
    ${i===2?'<path d="M23 142Q53 135 83 142T142 142T197 142V165H23Z" fill="#58afbf"/><path d="M54 152h36l-8 -5m8 5l-8 5M130 152h36l-8 -5m8 5l-8 5" fill="none" stroke="#f3fbf4" stroke-width="2"/>':
     [0,1].map(k=>`<g transform="translate(${k?220:0} 0) scale(${k?-1:1} 1)"><path d="M24 136h19v-6l9 2v12l-9 3v-5H24" fill="#42756e"/><path d="M56 135l42 -27M57 139l39 -6M57 142l39 10" stroke="#3996b8" stroke-dasharray="1 5" stroke-linecap="round" stroke-width="2.7"/></g>`).join('')}`;
 return svg('220 187',`<path d="M18 87H202L${i<2?187:202} 170H${i<2?33:18}Z" fill="${i===0?'#6d4935':'#416d62'}"/>${b}
 <g stroke="${i<2?'#ffeac0':'#866636'}" stroke-linecap="round" stroke-width="1.4" fill="none">
 ${many(9,j=>`<path d="M110 85q${(j-4)*8} 14 ${(j-4)*6} 36t${(j-4)*5} ${25+(j*11)%14}M${110+(j-4)*6} 121l${(j-4)*3} 8"/>`)}</g>${salad(110,88,1.19)}`);
}

function wheat(x,y,s,a){
 return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0Q-2 -60 0 -82" fill="none" stroke="#94621c" stroke-width="2"/>
 <path d="M0 -12Q-14 -60 -34 -48Q-9 -45 0 -12M0 -36Q11 -70 27 -63Q13 -60 0 -36" fill="#cb9033"/>
 ${many(8,j=>[-1,1].map(k=>`<g transform="translate(0 ${-72-5*j}) scale(${k} 1)"><path d="M0 0l11 -24" stroke="#85562b" stroke-width=".8"/><path d="M0 0Q-2 -6 8 -12Q10 -4 0 0Z" fill="${k===1?'#ffe38a':'#f2ae37'}" stroke="#965826" stroke-width=".85"/></g>`).join(''))}</g>`;
}
function house(x,y,s){
 return `<g transform="translate(${x} ${y}) scale(${s})" stroke="#34695e" stroke-linejoin="round" stroke-width="2">
 <path fill="#366b4b" stroke="none" d="M0 5L130 -44H266L137 8Z"/>
 <path d="M0 0v-72l66 -55 68 55V0Z" fill="#d8f0dd"/>
 <path d="M134 0V-72l132 -44v72Z" fill="#84c1bd"/>
 <path d="M0 -72l66 -55 132 -44 -66 55Z" fill="#e4fff0"/>
 <path d="M66 -127l68 55 132 -44 -68 -55Z" fill="#acd8d4"/>
 ${many(5,i=>`<path d="M${134+i*26.4} ${-i*8.8}v-72l-68 -55" fill="none"/>`)}
 <path d="M0 -72h134M33 -99V0M99 -99V0M66 -127v55M0 -36h134l132 -44M100 -98l132 -44" fill="none"/>
 <path d="M47 0v-59h38V0" fill="#54928d"/><path d="M66 -58V0" stroke="#f8edd0"/>
 <g stroke="none" opacity=".87">${many(9,i=>salad(140+i*14,-3-i*4.6,.24))}${salad(23,-3,.31)}${salad(111,-3,.31)}</g></g>`;
}
export function vista(){
 return svg('1080 320',`<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#9cd4d3"/><stop offset=".51" stop-color="#fff2c9"/></linearGradient>
 <linearGradient id="mist"><stop stop-color="#f5f3df"/><stop offset=".3" stop-color="#f5f3df" stop-opacity=".92"/><stop offset=".59" stop-color="#f5f3df" stop-opacity="0"/></linearGradient></defs>
 <path fill="url(#sky)" d="M0 0h1080v320H0Z"/><circle fill="#ffeb9f" cx="824" cy="69" r="43"/>
 <path fill="#fffdf0" d="M559 70q14 -12 32 -9q12 -32 45 -12q24 -2 33 13q22 1 28 8ZM865 42q14 -8 22 -6q10 -17 31 -7q13 -7 25 7l25 6Z"/>
 <path fill="#9bb9a1" d="M0 133Q445 154 586 109Q644 79 707 109T827 104T957 95T1080 72V220H0Z"/>
 <path fill="#629876" d="M0 160L500 138Q646 97 753 136Q828 164 967 105L1080 118V201H0Z"/>
 <path fill="#d4be6b" d="M0 155Q583 127 1080 161V320H0Z"/>
 ${many(35,i=>`<ellipse cx="${461+i*19}" cy="143" rx="${10+i%6}" ry="${15+(7*i)%25}" fill="${i%2?'#39765d':'#518451'}"/>`)}
 <path fill="#79a45b" d="M0 175L1080 148V320H0Z"/><path fill="#5c8248" d="M419 320L828 167L1080 194V320Z"/>
 ${many(10,i=>`<path fill="#a2bc63" d="M${617+i*43} 151L${362+i*98} 320h48Z"/>`)}
 <path fill="#f7d594" d="M977 175Q718 221 756 246Q775 269 637 320H473Q765 260 716 245Q686 218 977 175Z"/>
 ${house(792,214,.92)}
 <path fill="#e3b246" d="M0 320V196Q364 151 692 207L584 320Z"/>
 ${many(36,i=>wheat(244+i*12,250+14*Math.sin(i*.2),.46+(i%4)*.039,i%7*4-5))}
 ${many(15,i=>wheat(289+i*23,327,.84+(i%5)*.097,i%6*5-10))}
 ${many(5,j=>many(7,i=>salad(822+j*53+i*24,248+j*24-i*3,.35+j*.125)))}
 <path d="M0 0H1080V320H0Z" fill="url(#mist)"/>`,'麦田旁是一座玻璃温室，近处种着成行的生菜').replace('<svg ', '<svg preserveAspectRatio="xMaxYMid slice" ');
}
export const grain=()=>svg('155 126',wheat(47,143,1,-12)+wheat(75,137,.89,14)+wheat(104,142,1.02,11));
export const glass=()=>svg('289 198',house(11,181,1));

