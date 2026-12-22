import {Routes,Route,NavLink,Link,useNavigate} from 'react-router';
import {useEffect,useState} from 'react';
import type {FormEvent} from 'react';
import {z} from 'zod';
import {
  LayoutDashboard,Sparkles,ListTodo,Settings,CalendarDays,Target,ChartNoAxesCombined,
  Plus,Clock3,Flame,ArrowUpRight,Check,ChevronLeft,ChevronRight,RefreshCw,
  WandSparkles,BrainCircuit,Timer,TrendingUp,Sun, Moon,Download,Upload,
  CircleCheck,AlertCircle,Send,Trash2,Palette,Zap,BookOpen,Search,Filter,
  MoreHorizontal,Lightbulb,ShieldCheck,Command,Stars,Flag,CalendarCheck2
} from 'lucide-react';
import {DynamicIcon} from 'lucide-react/dynamic';
import {Design,toIcon,artUrl,randomStyle} from './design';
import {useStore,XP} from './store';
import {schedule,toMin,toTime,Task} from './schedule';

const THEMES=[
 ['Quest','from-violet-600/40','swords'],['Mission','from-slate-500/40','radar'],
 ['Focus','from-cyan-600/30','target'],['Boss','from-rose-600/40','flame'],
 ['Study','from-amber-500/30','book-open'],['Habit','from-green-600/30','sprout'],
 ['Creative','from-fuchsia-500/40','palette'],['Minimal','from-white/5','circle']
] as const;
const themeFor=(d:string)=>d==='hard'?3:Math.floor(Math.random()*8);
const Reply=z.object({message:z.string(),tasks:z.array(z.object({
 id:z.string().nullish(),title:z.string(),description:z.string().default(''),
 minutes:z.number().int().min(5).max(480),priority:z.number().int().min(1).max(3),
 difficulty:z.enum(['easy','medium','hard']),start:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
 fixed:z.boolean(),subtasks:z.array(z.string()).default([])
}))});
const apiBase=(import.meta.env.VITE_API_URL||'').replace(/\/+$/,'').replace(/\/api\/plan$/,'');
const planUrl=`${apiBase}/api/plan`;
const todayLabel=()=>new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
const timeLabel=(s:string|null)=>s||'بدون موعد';
function App(){
 const s=useStore(),go=useNavigate();
 const [now,setNow]=useState(new Date()),[title,setTitle]=useState(''),[mins,setMins]=useState(30),[diff,setDiff]=useState<Task['difficulty']>('medium');
 const [text,setText]=useState(''),[busy,setBusy]=useState(false),[note,setNote]=useState(''),[draft,setDraft]=useState<Task[]|null>(null);
 const [painting,setPainting]=useState<string[]>([]),[query,setQuery]=useState(''),[sure,setSure]=useState(false);
 const [goalTitle,setGoalTitle]=useState('');
 useEffect(()=>{document.documentElement.classList.toggle('light',s.light)},[s.light]);
 useEffect(()=>{const i=setInterval(()=>setNow(new Date()),30000);return()=>clearInterval(i)},[]);
 const from=Math.ceil((now.getHours()*60+now.getMinutes())/5)*5,end=toMin(s.end);
 const done=s.tasks.filter(t=>t.done).length,open=s.tasks.filter(t=>!t.done);
 const pct=s.tasks.length?Math.round(done/s.tasks.length*100):0;
 const todayMinutes=s.tasks.filter(t=>t.done).reduce((a,t)=>a+t.minutes,0);
 const plan=(t:Task[])=>schedule(t,from,end,s.rest);
 const upcoming=[...open].sort((a,b)=>(a.start??'99').localeCompare(b.start??'99')).slice(0,5);
 const goals=s.goals||[];
 const apiReady=!!apiBase;
 async function ask(message:string){
  if(!message.trim())return;
  if(!apiReady){setNote('رابط خادم الذكاء الاصطناعي غير مضبوط. أضف VITE_API_URL في ملف .env.local ثم أعد تشغيل Vite.');return}
  setBusy(true);setNote('');setDraft(null);
  try{
   const r=await fetch(planUrl,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(55000),
    body:JSON.stringify({message,provider:s.provider,now:toTime(now.getHours()*60+now.getMinutes()),end:s.end,tasks:open})});
   const data=await r.json().catch(()=>({error:`استجابة غير مفهومة من الخادم (${r.status})`}));
   if(!r.ok)throw new Error(data.error||`خطأ من الخادم: ${r.status}`);
   const res=Reply.parse(data),map=new Map(s.tasks.map(t=>[t.id,t]));
   for(const x of res.tasks){const old=x.id?map.get(x.id):undefined,id=old?.id??crypto.randomUUID();
    map.set(id,{...x,id,done:old?.done??false,theme:old?.theme??themeFor(x.difficulty),design:old?.design});
   }
   setDraft(plan([...map.values()]));setNote(res.message);
  }catch(e){setNote('تعذّر الاتصال بالمساعد: '+(e instanceof Error?e.message:'خطأ غير معروف'))}
  finally{setBusy(false)}
 }
 async function paint(ids:string[]){
  if(!apiReady){setNote('رابط خادم الذكاء الاصطناعي غير مضبوط.');return}
  setPainting(ids);setNote('');
  for(const id of ids){
   const t=useStore.getState().tasks.find(x=>x.id===id);if(!t)continue;
   try{
    const old=Design.safeParse(t.design).data;
    const r=await fetch(planUrl,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(55000),
     body:JSON.stringify({mode:'design',provider:s.provider,task:{title:t.title,description:t.description,difficulty:t.difficulty},style:randomStyle(),avoid:old&&{name:old.name,icon:old.icon,bg:old.bg,accent:old.accent}})});
    const data=await r.json().catch(()=>({error:`استجابة غير مفهومة (${r.status})`}));
    if(!r.ok)throw new Error(data.error||`HTTP ${r.status}`);
    const design=Design.parse(data);
    useStore.getState().save(useStore.getState().tasks.map(x=>x.id===id?{...x,design}:x));
   }catch(e){setNote('تعذّر ابتكار التصميم: '+(e instanceof Error?e.message:'خطأ غير معروف'));break}
  }
  setPainting([]);
 }
 function add(e:FormEvent){e.preventDefault();if(!title.trim()||mins<5)return;
  s.save([...s.tasks,{id:crypto.randomUUID(),title:title.trim(),description:'',minutes:mins,priority:2,difficulty:diff,start:null,fixed:false,subtasks:[],done:false,theme:themeFor(diff)}]);setTitle('');
 }
 function exportData(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({tasks:s.tasks,xp:s.xp,goals},null,2)],{type:'application/json'}));a.download='nexora-backup.json';a.click();URL.revokeObjectURL(a.href)}
 async function importData(f?:File){if(!f)return;try{const d=z.object({xp:z.number(),tasks:z.array(z.object({id:z.string(),title:z.string(),minutes:z.number(),difficulty:z.enum(['easy','medium','hard'])}).passthrough()),goals:z.array(z.any()).optional()}).parse(JSON.parse(await f.text()));s.set({xp:d.xp,tasks:d.tasks as unknown as Task[],goals:d.goals||[]});setNote('تم استيراد النسخة الاحتياطية بنجاح')}catch{setNote('ملف النسخة الاحتياطية غير صالح')}}
 function addGoal(e:FormEvent){e.preventDefault();if(!goalTitle.trim())return;s.set({goals:[...goals,{id:crypto.randomUUID(),title:goalTitle.trim(),progress:0,createdAt:new Date().toISOString()}]});setGoalTitle('')}
 const nav=[
  ['/', 'الرئيسية',LayoutDashboard],['/assistant','مركز AI',Sparkles],['/tasks','المهام',ListTodo],
  ['/calendar','الجدول',CalendarDays],['/goals','الأهداف',Target],['/analytics','التحليلات',ChartNoAxesCombined],['/settings','الإعدادات',Settings]
 ] as const;
 const Stat=({label,value,sub,icon:Icon,tone='violet'}:{label:string;value:string|number;sub:string;icon:any;tone?:string})=><div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="min-w-0"><p className="muted text-xs">{label}</p><p className="stat-value">{value}</p><p className="muted text-xs">{sub}</p></div></div>;
 const TaskCard=({t}:{t:Task})=>{const d=Design.safeParse(t.design).data;return <article className={`task-card ${t.done?'task-done':''}`} style={d?{background:`linear-gradient(145deg,${d.bg},${d.bg2})`,borderColor:d.accent,borderRadius:d.radius}:undefined}>
  {d&&<img src={artUrl(d.svg)} alt="" className="task-art"/>}
  <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><span className="task-icon" style={{color:d?.accent}}><DynamicIcon name={toIcon(d?.icon??THEMES[t.theme]?.[2]??'sparkles')} size={22}/></span><span className="tag">{d?.name??THEMES[t.theme]?.[0]??'Quest'}</span></div><span className="tag">{XP[t.difficulty]} XP</span></div>
  <h3 className="mt-3 text-lg font-extrabold">{t.title}</h3>{t.description&&<p className="muted mt-1 text-sm">{t.description}</p>}
  <div className="task-meta"><span><Clock3 size={13}/>{t.minutes} دقيقة</span><span><Flag size={13}/>أولوية {t.priority}</span><span>{timeLabel(t.start)}</span></div>
  {!!t.subtasks.length&&<ul className="subtasks">{t.subtasks.map((x,i)=><li key={i}>{x}</li>)}</ul>}
  <div className="task-actions"><button className="small-btn primary" onClick={()=>s.toggle(t.id)}><Check size={14}/>{t.done?'إلغاء الإنجاز':'تم الإنجاز'}</button><button className="small-btn" disabled={painting.includes(t.id)||!!painting.length} onClick={()=>paint([t.id])}><WandSparkles size={14}/>{painting.includes(t.id)?'يصمم...':'إعادة التصميم'}</button><button className="icon-btn" aria-label="حذف المهمة" onClick={()=>s.save(s.tasks.filter(x=>x.id!==t.id))}><Trash2 size={15}/></button></div>
 </article>};
 return <div className="app-shell">
  <aside className="sidebar">
   <Link to="/" className="brand"><span className="brand-mark"><Stars size={22}/></span><span><b>NEXORA</b><small>AI LIFE OS</small></span></Link>
   <div className="side-label">WORKSPACE</div>
   <nav className="side-nav">{nav.map(([to,label,Icon])=><NavLink key={to} to={to} end={to==='/'} className={({isActive})=>`side-link ${isActive?'active':''}`}><Icon size={18}/><span>{label}</span>{to==='/assistant'&&<i className="new-dot"/>}</NavLink>)}</nav>
   <div className="sidebar-bottom"><div className="ai-status"><span className="pulse-dot"/><div><b>مساعد NEXORA</b><small>{apiReady?'جاهز للاتصال':'يحتاج إعداد رابط API'}</small></div><Sparkles size={18}/></div><button className="theme-toggle" onClick={()=>s.set({light:!s.light})}>{s.light?<Moon size={17}/>:<Sun size={17}/>}<span>{s.light?'الوضع الداكن':'الوضع الفاتح'}</span></button></div>
  </aside>
  <main className="main-area">
   <header className="topbar"><div><p className="eyebrow">YOUR PERSONAL LIFE OS</p><h1>{todayLabel()}</h1></div><div className="top-actions"><span className="level-chip"><Zap size={15}/>{s.xp} XP <b>LV.{Math.floor(s.xp/100)+1}</b></span><span className="avatar">N</span></div></header>
   <Routes>
    <Route path="/" element={<div className="page-stack">
     <section className="hero-panel"><div className="hero-glow"/><div className="hero-content"><span className="hero-kicker"><Sparkles size={14}/> YOUR DAY, REIMAGINED</span><h2>خلّي يومك <em>أذكى.</em><br/>وإنجازك أكبر.</h2><p>كل أفكارك ومهامك في مكان واحد. اكتب اللي في دماغك وسيب NEXORA يرتّب الباقي.</p><div className="hero-actions"><Link to="/assistant" className="cta-btn"><WandSparkles size={17}/> خطّط يومي بالذكاء الاصطناعي <ArrowUpRight size={16}/></Link><Link to="/tasks" className="subtle-link">إدارة المهام <ChevronLeft size={15}/></Link></div></div><div className="hero-orb"><div className="orb-core"><BrainCircuit size={44}/></div><span className="orb-ring ring-one"/><span className="orb-ring ring-two"/><span className="orb-spark s1">✦</span><span className="orb-spark s2">✧</span></div></section>
     <section className="stats-grid"><Stat label="إنجاز المهام" value={`${pct}%`} sub={`${done} من ${s.tasks.length} مهمة`} icon={CircleCheck} tone="green"/><Stat label="المهام المتبقية" value={open.length} sub="جاهزة للإنجاز" icon={ListTodo} tone="violet"/><Stat label="وقت التركيز" value={`${Math.floor(todayMinutes/60)}س ${todayMinutes%60}د`} sub="وقت المهام المكتملة" icon={Timer} tone="cyan"/><Stat label="أهدافك النشطة" value={goals.length} sub="خطط طويلة المدى" icon={Target} tone="orange"/></section>
     <div className="content-grid"><section className="panel"><div className="section-head"><div><span className="eyebrow">FOCUS LIST</span><h3>المهام القادمة</h3></div><Link to="/tasks" className="text-link">كل المهام <ArrowUpRight size={14}/></Link></div>
      {upcoming.length?<div className="upcoming-list">{upcoming.map(t=><div className="upcoming-row" key={t.id}><span className={`priority-dot p${t.priority}`}/><div className="min-w-0 flex-1"><b>{t.title}</b><small>{t.minutes} دقيقة · {t.difficulty==='hard'?'صعبة':t.difficulty==='medium'?'متوسطة':'سهلة'}</small></div><time>{timeLabel(t.start)}</time><button className="check-mini" onClick={()=>s.toggle(t.id)} aria-label="إنجاز المهمة"><Check size={15}/></button></div>)}</div>:<div className="empty-state"><ListTodo size={28}/><b>يومك لسه صفحة بيضا</b><span>أضف أول مهمة أو اطلب من AI يخطط يومك.</span><Link to="/assistant" className="text-link">ابدأ التخطيط <ArrowUpRight size={14}/></Link></div>}
     </section><section className="panel progress-panel"><div className="section-head"><div><span className="eyebrow">YOUR MOMENTUM</span><h3>تقدم اليوم</h3></div><TrendingUp size={19}/></div><div className="progress-ring" style={{'--progress':`${pct*3.6}deg`} as any}><div><b>{pct}%</b><small>مكتمل</small></div></div><p className="progress-copy">{pct===100&&s.tasks.length?'يا بطل! خلصت كل مهامك 🎉':pct>=50?'أنت في النص التاني.. كمّل بنفس القوة!':'كل خطوة صغيرة بتقربك من هدفك.'}</p><div className="mini-bar"><span style={{width:`${pct}%`}}/></div><div className="progress-foot"><span>بداية اليوم</span><span>الهدف اليومي</span></div></section></div>
     <section className="insight-panel"><div className="insight-icon"><Lightbulb size={20}/></div><div><span className="eyebrow">NEXORA INSIGHT</span><h3>التقدم أهم من الكمال</h3><p>{open.length?`قدامك ${open.length} مهام. اختار مهمة واحدة وابدأ فيها لمدة ${Math.min(25,open[0]?.minutes||25)} دقيقة من غير تشتيت.`:'أضف مهامك وخلي NEXORA يساعدك ترتب أولوياتك.'}</p></div><Link to="/assistant" className="insight-link">اسأل المساعد <ChevronLeft size={15}/></Link></section>
    </div>}/>
    <Route path="/assistant" element={<div className="page-stack"><section className="assistant-hero"><div><span className="hero-kicker"><Sparkles size={14}/> NEXORA COPILOT</span><h2>قولّي اللي في دماغك.<br/><em>وأنا أرتّبهولك.</em></h2><p>اكتب بحرية، حتى لو أفكارك ملخبطة. هحوّلها لخطة عملية تقدر تنفذها.</p></div><div className="assistant-symbol"><BrainCircuit size={42}/><span/></div></section>
     <section className="panel chat-panel"><div className="chat-top"><div className="bot-avatar"><Sparkles size={19}/></div><div><b>NEXORA Copilot</b><small><span className="pulse-dot"/> مساعدك الشخصي الذكي</small></div><span className="secure-label"><ShieldCheck size={14}/> مساحة خاصة</span></div>
      <div className="chat-welcome"><div className="bot-avatar small"><Sparkles size={16}/></div><div><b>أهلاً بيك! 👋</b><p>احكيلي عن يومك، أهدافك، أو أي أفكار غير مرتبة. هساعدك تحولها لخطة واضحة مع وقت للراحة.</p></div></div>
      <div className="prompt-chips">{['خطّط يومي','نظّم مهامي حسب الأولوية','خفّف جدول اليوم','أعد جدولة المهام المتبقية','قسّم هدف كبير لمهام صغيرة'].map((x,i)=><button key={x} onClick={()=>{setText(x);}}>{['✦','☷','☼','↻','◎'][i]} {x}</button>)}</div>
      <div className="composer"><textarea value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask(text)}}} placeholder="مثلاً: عندي مذاكرة ساعتين، تمرين، ومشوار الساعة ٥..." rows={3}/><button className="send-btn" disabled={busy||!text.trim()} onClick={()=>ask(text)}>{busy?<RefreshCw className="spin" size={19}/>:<Send size={19}/>}</button></div>
      <p className="composer-hint">Enter للإرسال · Shift + Enter لسطر جديد · راجع الخطة قبل اعتمادها</p>
      {busy&&<div className="thinking"><span className="thinking-dots"><i/><i/><i/></span> NEXORA بيحلل طلبك ويبني خطة واقعية...</div>}
      {note&&<div className="notice" role="status"><AlertCircle size={17}/><span>{note}</span></div>}
      {draft&&<div className="draft-box"><div className="section-head"><div><span className="eyebrow">AI GENERATED PLAN</span><h3>مقترح خطتك</h3></div><span className="tag">{draft.filter(t=>!t.done).length} مهام</span></div><p className="muted text-sm mb-3">راجع التوقيتات قبل اعتماد الخطة. لم يتم حفظ أي تغيير بعد.</p>{draft.filter(t=>!t.done).map(t=><div className="draft-row" key={t.id}><time>{timeLabel(t.start)}</time><b>{t.title}</b><span>{t.minutes} د</span></div>)}<div className="flex flex-wrap gap-2 mt-4"><button className="cta-btn" onClick={()=>{const fresh=draft.filter(t=>!t.done&&!t.design).map(t=>t.id);s.save(draft);setDraft(null);go('/tasks');if(fresh.length)paint(fresh)}}><Check size={16}/> اعتماد الخطة وحفظها</button><button className="small-btn" onClick={()=>setDraft(null)}>تجاهل المقترح</button></div></div>}
     </section><div className="feature-strip"><div><Command size={18}/><b>Plan My Day</b><small>خطة يوم كاملة</small></div><div><RefreshCw size={18}/><b>Smart Reschedule</b><small>إعادة ترتيب ذكية</small></div><div><Zap size={18}/><b>Make It Easier</b><small>خطة أخف وأسهل</small></div><div><Stars size={18}/><b>Task Design</b><small>تصميم فريد للمهام</small></div></div>
    </div>}/>
    <Route path="/tasks" element={<div className="page-stack"><div className="page-title"><div><span className="eyebrow">TASK MANAGEMENT</span><h2>استوديو المهام</h2><p>حوّل كل مهمة لتحدي بصري يشجعك تكمله.</p></div><span className="level-chip"><Zap size={15}/>{s.xp} XP</span></div>
     <form onSubmit={add} className="add-task-panel"><div className="add-icon"><Plus size={20}/></div><input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="إيه المهمة اللي عايز تنجزها؟"/><input aria-label="المدة بالدقائق" type="number" min={5} max={480} value={mins} onChange={e=>setMins(+e.target.value)}/><select aria-label="الصعوبة" value={diff} onChange={e=>setDiff(e.target.value as Task['difficulty'])}><option value="easy">سهلة</option><option value="medium">متوسطة</option><option value="hard">صعبة</option></select><button className="cta-btn"><Plus size={16}/> إضافة</button></form>
     <div className="task-toolbar"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث عن مهمة..."/></div><span className="muted text-sm">{s.tasks.length} مهمة · {done} مكتملة</span><button className="small-btn" onClick={()=>s.save(plan(s.tasks))}><WandSparkles size={15}/> ترتيب تلقائي</button><button className="small-btn" disabled={!!painting.length} onClick={()=>paint(s.tasks.filter(t=>!t.design).map(t=>t.id))}><Palette size={15}/> صمّم الكل</button></div>
     {note&&<div className="notice"><AlertCircle size={16}/>{note}</div>}
     {s.tasks.filter(t=>t.title.toLowerCase().includes(query.toLowerCase())).length?<div className="task-grid">{s.tasks.filter(t=>t.title.toLowerCase().includes(query.toLowerCase())).map(t=><TaskCard key={t.id} t={t}/>)}</div>:<div className="empty-state large"><ListTodo size={34}/><b>{query?'مفيش نتائج للبحث':'لسه مفيش مهام'}</b><span>{query?'جرّب كلمة بحث مختلفة.':'أضف أول مهمة أو خلّي المساعد الذكي يبني خطتك.'}</span><Link to="/assistant" className="text-link">افتح مساعد NEXORA <ArrowUpRight size={15}/></Link></div>}
    </div>}/>
    <Route path="/calendar" element={<div className="page-stack"><div className="page-title"><div><span className="eyebrow">TIME BLOCKING</span><h2>جدول يومك</h2><p>عرض زمني للمهام حسب مواعيدها الحالية.</p></div><button className="small-btn" onClick={()=>s.save(plan(s.tasks))}><RefreshCw size={15}/> إعادة ترتيب</button></div><section className="panel"><div className="section-head"><div><span className="eyebrow">TODAY TIMELINE</span><h3>{todayLabel()}</h3></div><CalendarCheck2 size={20}/></div><div className="timeline">{[...s.tasks].filter(t=>!t.done).sort((a,b)=>(a.start??'99').localeCompare(b.start??'99')).map(t=><div className="timeline-item" key={t.id}><time>{timeLabel(t.start)}</time><div className={`timeline-line p${t.priority}`}/><div className="timeline-card"><b>{t.title}</b><span>{t.minutes} دقيقة · {t.difficulty==='hard'?'تحدي صعب':t.difficulty==='medium'?'متوسط':'سهل'}</span></div></div>)}{!open.length&&<div className="empty-state"><CalendarDays size={28}/><b>مفيش مهام مجدولة</b><span>أضف مهام أو اطلب خطة من المساعد.</span></div>}</div></section><p className="muted text-xs">ملاحظة: هذا عرض يومي زمني؛ السحب والإفلات والتقويم الشهري غير مفعّلين في هذه النسخة.</p></div>}/>
    <Route path="/goals" element={<div className="page-stack"><div className="page-title"><div><span className="eyebrow">LONG-TERM GROWTH</span><h2>أهدافك الكبيرة</h2><p>حوّل طموحاتك لخطوات صغيرة قابلة للتنفيذ.</p></div><Target size={25}/></div><form className="add-task-panel" onSubmit={addGoal}><div className="add-icon"><Target size={20}/></div><input value={goalTitle} onChange={e=>setGoalTitle(e.target.value)} placeholder="مثلاً: اتعلم البرمجة أو أخلص المنهج..." required/><button className="cta-btn"><Plus size={16}/> هدف جديد</button></form>{goals.length?<div className="goal-grid">{goals.map((g:any)=><article className="goal-card" key={g.id}><div className="goal-symbol"><Target size={22}/></div><span className="tag">هدف شخصي</span><h3>{g.title}</h3><p className="muted text-sm">اربط مهامك اليومية بالهدف ده وراقب تقدمك.</p><div className="mini-bar"><span style={{width:`${Math.max(0,Math.min(100,g.progress||0))}%`}}/></div><div className="goal-foot"><span>{g.progress||0}% مكتمل</span><button className="icon-btn" onClick={()=>s.set({goals:goals.filter((x:any)=>x.id!==g.id)})}><Trash2 size={15}/></button></div><div className="flex flex-wrap gap-2"><button className="small-btn" onClick={()=>s.set({goals:goals.map((x:any)=>x.id===g.id?{...x,progress:Math.min(100,(x.progress||0)+10)}:x)})}><Check size={14}/> تقدّم +10%</button><button className="small-btn" onClick={()=>{setText(`ساعدني أعمل خطة لتحقيق الهدف: ${g.title}`);go('/assistant')}}><Sparkles size={14}/> خطّط بالذكاء الاصطناعي</button></div></article>)}</div>:<div className="empty-state large"><Target size={34}/><b>كل إنجاز كبير بيبدأ بهدف</b><span>أضف هدفك الأول وخلّي AI يساعدك تقسمه لمراحل.</span></div>}</div>}/>
    <Route path="/analytics" element={<div className="page-stack"><div className="page-title"><div><span className="eyebrow">PERFORMANCE OVERVIEW</span><h2>تحليلاتك</h2><p>نظرة واضحة على تقدمك من بياناتك المحلية.</p></div><ChartNoAxesCombined size={25}/></div><section className="stats-grid"><Stat label="إجمالي المهام" value={s.tasks.length} sub="كل المهام المسجلة" icon={ListTodo}/><Stat label="مكتملة" value={done} sub="إنجازاتك" icon={CircleCheck} tone="green"/><Stat label="قيد التنفيذ" value={open.length} sub="المتبقي" icon={Clock3} tone="cyan"/><Stat label="النقاط" value={s.xp} sub={`المستوى ${Math.floor(s.xp/100)+1}`} icon={Zap} tone="orange"/></section><section className="panel"><div className="section-head"><div><span className="eyebrow">TASK BREAKDOWN</span><h3>توزيع المهام</h3></div><TrendingUp size={19}/></div><div className="analytics-bars">{[{label:'مكتملة',n:done,c:'var(--green)'},{label:'متبقية',n:open.length,c:'var(--violet)'},{label:'صعبة',n:s.tasks.filter(t=>t.difficulty==='hard').length,c:'var(--rose)'},{label:'متوسطة',n:s.tasks.filter(t=>t.difficulty==='medium').length,c:'var(--cyan)'}].map(x=><div className="analytics-row" key={x.label}><span>{x.label}</span><div className="mini-bar"><span style={{width:`${s.tasks.length?x.n/s.tasks.length*100:0}%`,background:x.c}}/></div><b>{x.n}</b></div>)}</div></section><p className="muted text-xs">التحليلات الحالية مبنية على البيانات المحفوظة على جهازك؛ التقارير الأسبوعية والشهرية تحتاج سجل إنجازات مؤرخ.</p></div>}/>
    <Route path="/settings" element={<div className="page-stack"><div className="page-title"><div><span className="eyebrow">PREFERENCES</span><h2>الإعدادات</h2><p>خصص NEXORA على طريقتك.</p></div><Settings size={25}/></div><section className="panel settings-panel"><h3>الذكاء الاصطناعي</h3><label>مزود الذكاء الاصطناعي<select className="setting-input" value={s.provider} onChange={e=>s.set({provider:e.target.value})}><option value="gemini">Google Gemini</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option></select></label><div className="api-status"><span className={apiReady?'pulse-dot':'status-off'}/><span>{apiReady?'عنوان API مضبوط':'لم يتم ضبط VITE_API_URL'}</span><small>مفتاح API محفوظ على الخادم فقط</small></div><h3>تنظيم الوقت</h3><label>نهاية اليوم<input className="setting-input" type="time" value={s.end} onChange={e=>e.target.value&&s.set({end:e.target.value})}/></label><label>مدة الراحة بين المهام بالدقائق<input className="setting-input" type="number" min={0} max={60} value={s.rest} onChange={e=>s.set({rest:Math.min(60,Math.max(0,+e.target.value))})}/></label><h3>المظهر والبيانات</h3><button className="small-btn" onClick={()=>s.set({light:!s.light})}>{s.light?<Moon size={16}/>:<Sun size={16}/>} {s.light?'تفعيل الوضع الداكن':'تفعيل الوضع الفاتح'}</button><div className="flex flex-wrap gap-2"><button className="small-btn" onClick={exportData}><Download size={15}/> تصدير نسخة احتياطية</button><label className="small-btn cursor-pointer"><Upload size={15}/> استيراد نسخة<input hidden type="file" accept=".json" onChange={e=>importData(e.target.files?.[0])}/></label></div><button className="danger-btn" onClick={()=>{if(sure){s.set({tasks:[],xp:0,goals:[]});setSure(false)}else setSure(true)}}><Trash2 size={15}/>{sure?'اضغط مرة أخرى لتأكيد حذف كل البيانات':'مسح جميع البيانات'}</button>{note&&<p role="status" className="muted text-sm">{note}</p>}</section></div>}/>
   </Routes>
   <footer className="footer"><span>NEXORA AI <b>•</b> YOUR PERSONAL LIFE OS</span><span>صُمم عشان يساعدك تتقدم، مش يضغط عليك.</span></footer>
  </main>
 </div>
}
export default App;
