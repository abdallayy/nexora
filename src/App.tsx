import {useState,useEffect} from 'react';import {z} from 'zod';
import {DynamicIcon} from 'lucide-react/dynamic';
import {Design,toIcon,artUrl,randomStyle} from './design';
import {useStore,XP} from './store';import {schedule,toMin,toTime,Task} from './schedule';
const THEMES=[['Quest','from-violet-600/40','swords'],['Mission','from-slate-500/40','radar'],['Focus','from-cyan-600/30','target'],['Boss','from-rose-600/40','flame'],['Study','from-amber-500/30','book-open'],['Habit','from-green-600/30','sprout'],['Creative','from-fuchsia-500/40','palette'],['Minimal','from-white/5','circle']];
const themeFor=(d:string)=>d==='hard'?3:Math.floor(Math.random()*8);
const Reply=z.object({message:z.string(),tasks:z.array(z.object({id:z.string().nullish(),title:z.string(),description:z.string().default(''),minutes:z.number().int().min(5).max(480),priority:z.number().int().min(1).max(3),difficulty:z.enum(['easy','medium','hard']),start:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),fixed:z.boolean(),subtasks:z.array(z.string()).default([])}))});
export default function App(){
  const s=useStore();const[now,setNow]=useState(new Date());
  const[title,setTitle]=useState('');const[mins,setMins]=useState(30);const[diff,setDiff]=useState<Task['difficulty']>('medium');
  const[text,setText]=useState('');const[busy,setBusy]=useState(false);const[note,setNote]=useState('');const[draft,setDraft]=useState<Task[]|null>(null);
  const[sec,setSec]=useState(0);
  useEffect(()=>{if(!busy)return;setSec(0);const i=setInterval(()=>setSec(x=>x+1),1000);return()=>clearInterval(i)},[busy]);
  useEffect(()=>{const i=setInterval(()=>setNow(new Date()),30000);return()=>clearInterval(i)},[]);
  const from=Math.ceil((now.getHours()*60+now.getMinutes())/5)*5,end=toMin(s.end);
  const done=s.tasks.filter(t=>t.done).length,pct=s.tasks.length?Math.round(done/s.tasks.length*100):0;
  const plan=(t:Task[])=>schedule(t,from,end,s.rest);
  async function ask(message:string){
    if(!message.trim())return;setBusy(true);setNote('');setDraft(null);
    try{
      const r=await fetch(`${import.meta.env.VITE_API_URL}/api/plan`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,provider:s.provider,now:toTime(now.getHours()*60+now.getMinutes()),end:s.end,tasks:s.tasks.filter(t=>!t.done)})});
      const data=await r.json();if(!r.ok)throw new Error(data.error);
      const res=Reply.parse(data);const map=new Map(s.tasks.map(t=>[t.id,t]));
      for(const x of res.tasks){const old=x.id?map.get(x.id):undefined;const id=old?.id??crypto.randomUUID();map.set(id,{...x,id,done:old?.done??false,theme:old?.theme??themeFor(x.difficulty)})}
      setDraft(plan([...map.values()]));setNote(res.message);
    }catch(e){setNote('تعذّر تنفيذ الطلب: '+(e instanceof Error?e.message:'خطأ غير معروف'))}finally{setBusy(false)}
  }
  const[painting,setPainting]=useState<string[]>([]);
  async function paint(ids:string[]){
    setPainting(ids);setNote('');
    for(const id of ids){
      const t=useStore.getState().tasks.find(x=>x.id===id);if(!t)continue;
      try{
        const old=Design.safeParse(t.design).data;
        const r=await fetch(`${import.meta.env.VITE_API_URL}/api/plan`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'design',provider:s.provider,task:{title:t.title,description:t.description,difficulty:t.difficulty},style:randomStyle(),avoid:old&&{name:old.name,icon:old.icon,bg:old.bg,accent:old.accent}})});
        const data=await r.json();if(!r.ok)throw new Error(data.error);
        const design=Design.parse(data);
        useStore.getState().save(useStore.getState().tasks.map(x=>x.id===id?{...x,design}:x));
        setPainting(p=>p.filter(x=>x!==id));
      }catch(e){setNote('تعذّر ابتكار التصميم: '+(e instanceof Error&&e.name!=='ZodError'?e.message:'رد النموذج غير صالح، حاول مرة أخرى'));break}
    }
    setPainting([]);
  }
  function add(e:React.FormEvent){e.preventDefault();if(!title.trim()||!(mins>=5))return;s.save([...s.tasks,{id:crypto.randomUUID(),title:title.trim(),description:'',minutes:mins,priority:2,difficulty:diff,start:null,fixed:false,subtasks:[],done:false,theme:themeFor(diff)}]);setTitle('')}
  function exportData(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({tasks:s.tasks,xp:s.xp})]));a.download='nexora-backup.json';a.click()}
  async function importData(f?:File){if(!f)return;try{const d=z.object({xp:z.number(),tasks:z.array(z.object({id:z.string(),title:z.string(),minutes:z.number(),difficulty:z.enum(['easy','medium','hard'])}).passthrough())}).parse(JSON.parse(await f.text()));s.set({xp:d.xp,tasks:d.tasks as unknown as Task[]})}catch{setNote('ملف النسخة الاحتياطية غير صالح')}}
  return <main className="mx-auto max-w-5xl space-y-4 p-4">
    <header className="flex flex-wrap items-end justify-between gap-2"><div><h1 className="text-3xl font-extrabold">NEXORA AI</h1><p className="text-slate-400">{now.toLocaleString('ar-EG',{dateStyle:'full',timeStyle:'short'})}</p></div>
      <p>المستوى {Math.floor(s.xp/100)+1}، {s.xp} XP</p></header>
    <section className="box flex items-center gap-4"><div className="ring-p" style={{background:`conic-gradient(#8B5CF6,#06B6D4 ${pct}%,#ffffff18 ${pct}%)`}}><span>{pct}%</span></div><p className="text-lg">أنجزت {done} من {s.tasks.length} ({pct}%)، والمتبقي حتى نهاية يومك {Math.max(0,end-from)} دقيقة</p>
      </section>
    <section className="box space-y-3"><h2 className="text-xl font-semibold">مساعدك الذكي</h2>
      <textarea aria-label="طلبك" className="field w-full" rows={3} value={text} onChange={e=>setText(e.target.value)} placeholder="عندي مذاكرة كيمياء ساعتين، ومشوار الساعة 5…"/>
      <div className="flex flex-wrap gap-2"><button className="btn" disabled={busy} onClick={()=>ask(text)}>{busy?`جارٍ التحليل… ${sec} ث`:'خطّط يومي'}</button>
        <button className="ghost" disabled={busy} onClick={()=>ask('أعد جدولة المهام المتبقية واقترح ما يمكن تأجيله')}>Smart Reschedule</button>
        <button className="ghost" disabled={busy} onClick={()=>ask('خفف الخطة')}>خففها</button>
        <select aria-label="مزود الذكاء الاصطناعي" className="field" value={s.provider} onChange={e=>s.set({provider:e.target.value})}><option value="gemini">Gemini</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option></select></div>
      {note&&<p role="status">{note}</p>}
      {draft&&<div className="space-y-1 rounded-xl border border-cyan-500/40 p-3">{draft.filter(t=>!t.done).map(t=><p key={t.id}>{t.start??'لا يتسع اليوم'}: {t.title} ({t.minutes} د)</p>)}
        <button className="btn" onClick={()=>{s.save(draft);setDraft(null);paint(draft.filter(t=>!t.done&&!t.design).map(t=>t.id))}}>اعتمد الخطة وصمّم البطاقات</button> <button className="ghost" onClick={()=>setDraft(null)}>تجاهلها</button></div>}</section>
    <form onSubmit={add} className="box flex flex-wrap gap-2"><input aria-label="عنوان المهمة" required className="field flex-1" value={title} onChange={e=>setTitle(e.target.value)} placeholder="مهمة جديدة"/>
      <input aria-label="المدة بالدقائق" type="number" min={5} max={480} className="field w-24" value={mins} onChange={e=>setMins(+e.target.value)}/>
      <select aria-label="الصعوبة" className="field" value={diff} onChange={e=>setDiff(e.target.value as Task['difficulty'])}><option value="easy">سهلة</option><option value="medium">متوسطة</option><option value="hard">صعبة</option></select>
      <button className="btn">أضف</button></form>
    <div className="flex flex-wrap gap-2"><button className="ghost" onClick={()=>s.save(plan(s.tasks))}>رتّب يومي بدون AI</button><button className="ghost" disabled={!!painting.length} onClick={()=>paint(s.tasks.filter(t=>!t.design).map(t=>t.id))}>ابتكر تصاميم للبطاقات</button><label className="ghost">نهاية اليوم <input type="time" value={s.end} onChange={e=>e.target.value&&s.set({end:e.target.value})}/></label><button className="ghost" onClick={exportData}>تصدير</button><label className="ghost">استيراد<input hidden type="file" accept=".json" onChange={e=>importData(e.target.files?.[0])}/></label></div>
    {!s.tasks.length&&<p className="box text-center">لا توجد مهام بعد. أضف مهمة أو اكتب خطتك للمساعد.</p>}
    <ul className="grid gap-3 sm:grid-cols-2">{[...s.tasks].sort((a,b)=>(a.start??'99').localeCompare(b.start??'99')).map(t=>{const d=Design.safeParse(t.design).data;return <li key={t.id} className={`card overflow-hidden ${THEMES[t.theme][1]} ${t.done?'opacity-50':''}`} style={d&&{background:`linear-gradient(150deg,${d.bg},${d.bg2})`,borderColor:d.accent,borderRadius:d.radius}}>
      {d&&<img src={artUrl(d.svg)} alt="" className="-mx-5 -mt-5 mb-3 h-44 w-[calc(100%+2.5rem)] max-w-none object-cover"/>}
      <div className="flex items-center justify-between" style={{color:d?.accent}}><DynamicIcon name={toIcon(d?.icon??THEMES[t.theme][2])} size={40}/><span className="pill">{d?.name??THEMES[t.theme][0]}، {XP[t.difficulty]} XP</span></div><h3 className="mt-3 text-2xl font-extrabold">{t.title}</h3><p className="text-slate-300">{t.description}</p>
      <p className="text-sm">{t.start??'بلا موعد'}، {t.minutes} دقيقة، أولوية {t.priority}</p>
      <ul className="list-disc pr-5 text-sm">{t.subtasks.map((x,i)=><li key={i}>{x}</li>)}</ul>
      <div className="mt-2 flex gap-2"><button className="ghost" onClick={()=>s.toggle(t.id)}>{t.done?'تراجع':'تمت'}</button><button className="ghost" disabled={!!painting.length} onClick={()=>paint([t.id])}>{painting.includes(t.id)?'جارٍ الرسم…':'تصميم جديد'}</button><button className="ghost" onClick={()=>s.save(s.tasks.filter(x=>x.id!==t.id))}>حذف</button></div></li>})}</ul>
  </main>}
