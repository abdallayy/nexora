export type Level='easy'|'medium'|'hard';
export type Task={id:string;title:string;description:string;minutes:number;priority:number;difficulty:Level;start:string|null;fixed:boolean;subtasks:string[];done:boolean;theme:number;design?:unknown};
export const toMin=(s:string)=>{const[h,m]=s.split(':').map(Number);return h*60+m};
export const toTime=(n:number)=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
/** fixed tasks stay; others fill gaps by priority (1 = highest), with breaks. No fit → start null. */
export function schedule(tasks:Task[],from:number,end=23*60,rest=10):Task[]{
  const busy=tasks.filter(t=>t.fixed&&t.start&&!t.done).map(t=>[toMin(t.start!),toMin(t.start!)+t.minutes]);
  const placed=new Map<string,string|null>();
  for(const t of tasks.filter(t=>!t.done&&!(t.fixed&&t.start)).sort((a,b)=>a.priority-b.priority)){
    let s=from;
    for(const[a,b]of[...busy].sort((x,y)=>x[0]-y[0])) if(s<b+rest&&s+t.minutes+rest>a) s=b+rest;
    if(s+t.minutes<=end){busy.push([s,s+t.minutes]);placed.set(t.id,toTime(s))}else placed.set(t.id,null);
  }
  return tasks.map(t=>placed.has(t.id)?{...t,start:placed.get(t.id)!}:t);
}
