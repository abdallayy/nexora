# NEXORA AI — upgraded project

## ما الذي تغير؟
- إعادة تصميم الواجهة إلى لوحة SaaS عربية RTL مع قائمة جانبية، Dashboard، AI Copilot، Task Studio، Timeline، Goals، Analytics، Settings.
- الحفاظ على React + TypeScript + Vite + Zustand + Dexie + Cloudflare Worker.
- تحسين رسائل أخطاء الاتصال والمهلة الزمنية.
- إضافة `/health` لفحص Worker.
- توحيد اسم Worker إلى `nexora-ai-api`.
- دعم `GEMINI_MODEL` و`AI_MODEL` حتى تتوافق الإعدادات مع إعداد Cloudflare الحالي.
- السماح بأكثر من Origin (محليًا وGitHub Pages).
- إضافة حفظ الأهداف محليًا وترحيل تلقائي لحالة Zustand القديمة.
- إزالة ملفات الأسرار وبيانات Wrangler المحلية من الأرشيف.

## المتطلبات
Node.js LTS حديث وnpm.

## تشغيل الواجهة محليًا
1. `npm install`
2. انسخ `.env.example` إلى `.env.local`
3. افتح `.env.local` وتأكد من:
   `VITE_API_URL=http://127.0.0.1:8787`
4. أنشئ `worker/.dev.vars` من `worker/.dev.vars.example` وضع مفتاح Gemini الحقيقي فيه.
5. افتح Terminal أول:
   `cd worker`
   `npx wrangler dev --port 8787`
6. افتح Terminal ثاني من جذر المشروع:
   `npm run dev`

## نشر Worker على Cloudflare
من مجلد `worker`:
1. `npx wrangler login`
2. `npx wrangler secret put GEMINI_API_KEY`
3. `npx wrangler deploy`

يستخدم ملف `wrangler.toml` اسم Worker `nexora-ai-api`. لو Worker موجود بالفعل بنفس الاسم فسيتم تحديثه. تأكد أن اسم الموديل مضبوط ومتاح في مشروع AI Studio الخاص بك؛ قيمة `gemini-3.8-flash` هنا إعداد مبدئي وليست ضمانًا للتوفر أو الحصة.
بعد النشر افتح `https://YOUR-WORKER.workers.dev/health` وتأكد من ظهور `{"ok":true,...}`.

## ربط الواجهة بعنوان Worker
أنشئ `.env.local` في جذر المشروع:
`VITE_API_URL=https://nexora-ai-api.YOUR-SUBDOMAIN.workers.dev`
استبدل الجزء `YOUR-SUBDOMAIN` بعنوان workers.dev الفعلي من لوحة Cloudflare، ثم أعد تشغيل `npm run dev`.

## CORS
قيمة `ALLOWED_ORIGIN` في `worker/wrangler.toml` تسمح حاليًا بـ:
- `http://localhost:5173`
- `https://abdallayy.github.io`

غيّر `https://abdallayy.github.io` إلى أصل GitHub Pages الصحيح لمستودعك/حسابك قبل النشر العام. لا تستخدم `*` في الإنتاج.

## GitHub Pages
- Vite مضبوط على `base: './'` لاستخدام مسارات نسبية.
- أنشئ GitHub Actions workflow أو استخدم إعداد Pages الحالي لبناء `npm ci && npm run build` ونشر `dist`.
- أضف `VITE_API_URL` كـRepository Variable إذا أردت بناء الإنتاج برابط Worker مختلف؛ لا تضع مفاتيح AI في GitHub.
- لا تنشر `worker/.dev.vars` أو `.env.local`.

## ملاحظات صريحة
- المهام والأهداف تحفظ محليًا في IndexedDB وتعمل دون AI.
- الجدول الحالي Timeline يومي مع ترتيب تلقائي، وليس تقويمًا شهريًا أو Drag & Drop.
- التحليلات تعتمد على الحالة الحالية؛ سجل الأداء الأسبوعي/الشهري يحتاج إضافة event history.
- مزودات Groq وOpenRouter تحتاج إضافة Secrets وأسماء نماذج صالحة في إعدادات Worker.
