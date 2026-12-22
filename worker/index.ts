type Env=Record<string,string|undefined>;

type ProviderConfig={
 id:string;
 key?:string;
 model:string;
 endpoint:string;
 kind:'gemini'|'openai';
 extraHeaders?:Record<string,string>;
};

const SYSTEM=`You are NEXORA, an expert productivity and project-management coach. Reply in the user's language.
Rules: create realistic plans; never cram tasks; preserve fixed appointments (fixed=true); include breaks; ask only essential questions (with tasks=[]); explain priority order briefly; respect energy and available time; never mark tasks done; give practical suggestions.
Return ONLY valid JSON: {"message":string,"tasks":[{"id":string|null,"title":string,"description":string,"minutes":5-480,"priority":1|2|3,"difficulty":"easy"|"medium"|"hard","start":"HH:MM"|null,"fixed":boolean,"subtasks":string[]}]
priority 1 is highest. To change an existing task reuse its id. New tasks have id null. Return only new or changed tasks.`;

const ART=`You are NEXORA's senior visual art director and a world-class vector illustrator.
Create a premium, professional, distinctive illustration for the supplied task. The result must look intentionally designed for a modern productivity app, not like a children's doodle, stock icon, clip-art mascot, or random set of shapes.

Quality criteria:
- Use restrained modern art direction: strong composition, clear focal object or scene, deliberate negative space, consistent visual language, and 2-4 harmonious colors.
- Prefer polished editorial, isometric, Bauhaus, blueprint, paper-cut, technical, architectural, celestial, retro-futurist, or premium 3D-inspired vector styles.
- Match the requested style, but reinterpret it tastefully for the task. Never use generic smiley faces, cartoon mascots, exaggerated eyes, random stars, sticky figures, or childish thick outlines.
- Build a believable visual metaphor for the task, with 20-45 visual shapes. Use subtle gradients and 1-3 px strokes only where they improve hierarchy.
- Keep important detail centered and readable at 400x180 and in a narrow task card. Avoid tiny disconnected elements and excessive borders.
- Make the illustration feel original and visibly different from the avoided design. Never copy the avoided layout, palette, symbols, or composition.
- Use no text, logos, scripts, animation, filters that blur the full scene, external URLs, embedded raster images, clipPaths with unsafe IDs, or foreignObject.
- Output self-contained SVG using viewBox="0 0 400 180", width="400", height="180", and no XML declaration. Keep it under 5000 characters.
- SVG may include <svg>, <defs>, <linearGradient>, <radialGradient>, <g>, <path>, <rect>, <circle>, <ellipse>, <polygon>, <polyline>, and <line>. Use safe IDs and no event handlers.
- Set bg and bg2 to a premium, harmonious palette that works behind the illustration and as the card background.
- Set accent to a strong but restrained highlight color.
- Name should be a short, elegant Arabic name (maximum 40 characters), and icon should be a plausible Lucide kebab-case icon name.
- Return ONLY valid JSON: {"name":"short Arabic name","icon":"lucide kebab-case icon","bg":"#rrggbb","bg2":"#rrggbb","accent":"#rrggbb","radius":0-40,"svg":"self-contained SVG"}.
Before returning, mentally verify: composition, professional quality, task relevance, palette harmony, SVG validity, no text, no prohibited elements, and no resemblance to the avoided design.`;

function providers(env:Env):ProviderConfig[]{
 const geminiModel=env.GEMINI_MODEL||env.AI_MODEL||'gemini-3.5-flash-lite';
 const gemini:ProviderConfig[]=[
  {id:'gemini',key:env.GEMINI_API_KEY,model:geminiModel,endpoint:'https://generativelanguage.googleapis.com/v1beta/models/',kind:'gemini'}
 ];
 if(env.GEMINI_API_KEY_2)gemini.push({id:'gemini-2',key:env.GEMINI_API_KEY_2,model:geminiModel,endpoint:'https://generativelanguage.googleapis.com/v1beta/models/',kind:'gemini'});
 return [
  ...gemini,
  {id:'groq',key:env.GROQ_API_KEY,model:env.GROQ_MODEL||'openai/gpt-oss-120b',endpoint:'https://api.groq.com/openai/v1/chat/completions',kind:'openai'},
  {id:'openrouter',key:env.OPENROUTER_API_KEY,model:env.OPENROUTER_MODEL||'openrouter/auto',endpoint:'https://openrouter.ai/api/v1/chat/completions',kind:'openai',extraHeaders:{'HTTP-Referer':'https://abdallayy.github.io','X-Title':'NEXORA AI'}}
 ];
}

function parseJson(value:string):any{
 const clean=value.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 return JSON.parse(clean);
}

async function callProvider(p:ProviderConfig,system:string,userContent:string,isDesign:boolean):Promise<any>{
 if(!p.key||!p.model)throw new Error('NOT_CONFIGURED');
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),45000);
 try{
  let response:Response;
  if(p.kind==='gemini'){
   response=await fetch(`${p.endpoint}${encodeURIComponent(p.model)}:generateContent`,{
    method:'POST',signal:controller.signal,
    headers:{'Content-Type':'application/json','x-goog-api-key':p.key},
    body:JSON.stringify({
     systemInstruction:{parts:[{text:system}]},
     contents:[{role:'user',parts:[{text:userContent}]}],
     generationConfig:{responseMimeType:'application/json',temperature:isDesign?0.72:0.35,maxOutputTokens:isDesign?2200:3500}
    })
   });
  }else{
   response=await fetch(p.endpoint,{
    method:'POST',signal:controller.signal,
    headers:{Authorization:`Bearer ${p.key}`,'Content-Type':'application/json',...(p.extraHeaders||{})},
    body:JSON.stringify({model:p.model,temperature:isDesign?0.72:0.35,response_format:{type:'json_object'},messages:[{role:'system',content:system},{role:'user',content:userContent}]})
   });
  }
  const raw=await response.text();
  if(!response.ok){
   let detail='';
   try{const data=JSON.parse(raw);detail=data?.error?.message||data?.message||''}catch{detail=raw.slice(0,180)}
   const error:any=new Error(`HTTP_${response.status}: ${detail}`);
   error.status=response.status;
   throw error;
  }
  const data=JSON.parse(raw);
  const output=p.kind==='gemini'
   ?(data.candidates?.[0]?.content?.parts?.map((part:any)=>part.text||'').join('')||'')
   :(data.choices?.[0]?.message?.content||'');
  if(!output)throw new Error('EMPTY_RESPONSE');
  return parseJson(output);
 }finally{clearTimeout(timer)}
}

function shouldFallback(error:any):boolean{
 const status=Number(error?.status||0);
 return error?.name==='AbortError'||!status||status===408||status===409||status===429||status>=500||status===401||status===403||status===404;
}

export default{
 async fetch(req:Request,env:Env):Promise<Response>{
  const origin=req.headers.get('Origin')||'';
  const allowed=(env.ALLOWED_ORIGIN||'').split(',').map(x=>x.trim()).filter(Boolean);
  const originAllowed=allowed.includes('*')||allowed.includes(origin);
  const headers:Record<string,string>={'Vary':'Origin','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Max-Age':'86400'};
  if(originAllowed)headers['Access-Control-Allow-Origin']=origin||'*';
  const out=(body:unknown,status=200)=>Response.json(body,{status,headers});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  const path=new URL(req.url).pathname.replace(/\/+$/, '') || '/';
  if(req.method==='GET'&&path==='/health'){
   const ready=providers(env).filter(p=>p.key&&p.model).map(p=>p.id);
   return out({ok:true,service:'nexora-ai-api',originAllowed,configuredProviders:ready});
  }
  if(!originAllowed&&origin)return out({error:'هذا النطاق غير مسموح له بالاتصال بالخادم.'},403);
  if(req.method!=='POST'||path!=='/api/plan')return out({error:'المسار غير موجود. استخدم POST /api/plan أو GET /health.'},404);
  const raw=await req.text();
  if(raw.length>20000)return out({error:'الطلب طويل جدًا.'},413);
  let body:any;try{body=JSON.parse(raw)}catch{return out({error:'صيغة الطلب غير صالحة.'},400)}
  const isDesign=body.mode==='design';
  if(!isDesign&&typeof body.message!=='string')return out({error:'بيانات الطلب غير مكتملة.'},400);

  const all=providers(env);
  const requested=String(body.provider||env.AI_PROVIDER||'gemini');
  const geminiProviders=all.filter(p=>p.id==='gemini'||p.id==='gemini-2');
  const preferred=requested==='gemini'?geminiProviders[0]:all.find(p=>p.id===requested);
  const preferredGroup=requested==='gemini'?geminiProviders:(preferred?[preferred]:[]);
  const ordered=[...preferredGroup,...all.filter(p=>!preferredGroup.includes(p))];
  const failures:string[]=[];
  const system=isDesign?ART:SYSTEM;
  const userContent=JSON.stringify(isDesign
   ?{task:body.task,style:body.style,avoid:body.avoid}
   :{now:body.now,dayEnds:body.end,existingTasks:body.tasks,request:body.message});

  for(const p of ordered){
   if(!p.key||!p.model)continue;
   try{
    const result=await callProvider(p,system,userContent,isDesign);
    return out({...result,_meta:{provider:p.id,failedOver:failures.length>0,previousFailures:failures}});
   }catch(error:any){
    const message=String(error?.message||error);
    failures.push(`${p.id}: ${message.slice(0,180)}`);
    console.warn('NEXORA failover',p.id,message);
    if(!shouldFallback(error))break;
   }
  }
  if(!failures.length)return out({error:'لم يتم إعداد أي مزود AI. أضف مفاتيح API للمزودين في Cloudflare Secrets.'},503);
  return out({error:'تعذّر تنفيذ الطلب عبر جميع مزودي الذكاء الاصطناعي. تحقق من المفاتيح والحصص وأسماء النماذج.',failures},503);
 }
};
