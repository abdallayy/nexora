type Env={ALLOWED_ORIGIN:string;[k:string]:string};
const P:Record<string,[string,string,string]>={ // url, key secret, model var
  gemini:['https://generativelanguage.googleapis.com/v1beta/openai/chat/completions','GEMINI_API_KEY','GEMINI_MODEL'],
  groq:['https://api.groq.com/openai/v1/chat/completions','GROQ_API_KEY','GROQ_MODEL'],
  openrouter:['https://openrouter.ai/api/v1/chat/completions','OPENROUTER_API_KEY','OPENROUTER_MODEL']};
const SYSTEM=`You are NEXORA, an expert productivity and project-management coach. Reply in the user's language.
Rules: realistic plans only; never cram; keep user's fixed appointments (fixed=true); leave breaks; ask only essential questions (in message, with tasks=[]); explain priority order briefly; respect energy level; never mark tasks done; give practical fixes.
Return ONLY JSON: {"message":string,"tasks":[{"id":string|null,"title":string,"description":string,"minutes":5-480,"priority":1|2|3,"difficulty":"easy"|"medium"|"hard","start":"HH:MM"|null,"fixed":boolean,"subtasks":string[]}]}
priority 1 is highest. To change an existing task reuse its id; new tasks have id null. Return only new or changed tasks.`;
const ART=`You are a bold art director. Invent an original task card design that illustrates this specific task in the requested style.
Return ONLY JSON: {"name":short design name in Arabic,"icon":a lucide icon name in kebab-case,"bg":"#rrggbb" dark,"bg2":"#rrggbb" dark,"accent":"#rrggbb" vivid,"radius":0-40,"svg":string}
svg: self-contained <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 180">, a rich layered illustration of the task subject (15-40 shapes, gradients allowed), no text, no scripts, no external links, under 5000 characters. Differ clearly from "avoid".`;
export default{async fetch(req:Request,env:Env):Promise<Response>{
  const h={'Access-Control-Allow-Origin':env.ALLOWED_ORIGIN,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST,OPTIONS'};
  const out=(b:unknown,status=200)=>Response.json(b,{status,headers:h});
  if(req.method==='OPTIONS')return new Response(null,{headers:h});
  if(req.method!=='POST'||new URL(req.url).pathname!=='/api/plan')return out({error:'Not found'},404);
  if(req.headers.get('Origin')!==env.ALLOWED_ORIGIN)return out({error:'Forbidden'},403);
  const raw=await req.text();if(raw.length>20000)return out({error:'الطلب طويل جدًا'},413);
  let body;try{body=JSON.parse(raw)}catch{return out({error:'طلب غير صالح'},400)}
  const art=body.mode==='design';const p=P[body.provider];if(!p||(!art&&typeof body.message!=='string'))return out({error:'طلب غير صالح'},400);
  const[url,key,model]=p;if(!env[key]||!env[model])return out({error:'هذا المزود غير مُعدّ على الخادم'},501);
  for(let i=0;i<2;i++){
    const t0=Date.now();
    const r=await fetch(url,{method:'POST',signal:AbortSignal.timeout(45000),headers:{Authorization:`Bearer ${env[key]}`,'Content-Type':'application/json'},body:JSON.stringify({model:env[model],...(body.provider==='gemini'?{reasoning_effort:'low'}:{}),response_format:{type:'json_object'},messages:[{role:'system',content:art?ART:SYSTEM},{role:'user',content:JSON.stringify(art?{task:body.task,style:body.style,avoid:body.avoid}:{now:body.now,dayEnds:body.end,existingTasks:body.tasks,request:body.message})}]})}).catch(()=>null);
    console.log(`attempt ${i+1}: ${r?.status??'timeout/network'} in ${Date.now()-t0}ms`);
    if(r?.status===429)return out({error:'وصلت إلى حد الاستخدام أو انتهت الحصة المجانية. حاول لاحقًا أو غيّر المزود.'},429);
    if(r?.ok){try{const d:any=await r.json();return out(JSON.parse(d.choices[0].message.content))}catch{}}
    else if(r&&r.status<500)return out({error:`رفض المزود الطلب (${r.status}). راجع المفتاح واسم النموذج.`},502);
    await new Promise(f=>setTimeout(f,700*2**i));
  }
  return out({error:'الخدمة غير متاحة مؤقتًا، حاول مرة أخرى.'},503);
}};
