import {create} from 'zustand';import {persist,createJSONStorage} from 'zustand/middleware';import Dexie,{Table} from 'dexie';
import type {Task} from './schedule';
const db=new Dexie('nexora') as Dexie&{kv:Table<{k:string;v:string}>};db.version(1).stores({kv:'k'});
export const XP={easy:10,medium:25,hard:50};
type S={tasks:Task[];xp:number;end:string;rest:number;provider:string;save:(t:Task[])=>void;toggle:(id:string)=>void;set:(p:Partial<S>)=>void};
export const useStore=create<S>()(persist((set)=>({tasks:[],xp:0,end:'23:00',rest:10,provider:'gemini',
  save:tasks=>set({tasks}),set:p=>set(p),
  toggle:id=>set(s=>{const t=s.tasks.find(x=>x.id===id)!;return{xp:s.xp+(t.done?-1:1)*XP[t.difficulty],tasks:s.tasks.map(x=>x.id===id?{...x,done:!x.done}:x)}})
}),{name:'state',storage:createJSONStorage(()=>({getItem:async k=>(await db.kv.get(k))?.v??null,setItem:async(k,v)=>{await db.kv.put({k,v})},removeItem:async k=>{await db.kv.delete(k)}}))}));
