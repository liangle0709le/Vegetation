// Count weather observations only. No inference about meristem temperature,
// developmental competence, or completion of vernalization.
export const winterSource='https://doi.org/10.7668/hbnxb.20195114';
export const inWinterWindow=t=>Number.isFinite(t)&&t>=0&&t<=5;
export function windowDays(readDay,sow,at){
 if(at<sow)return null;
 let days=0;
 for(let i=sow;i<=at;i++)if(inWinterWindow(readDay(sow,false,i)?.mean))days++;
 return days;
}
