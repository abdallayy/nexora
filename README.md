# NEXORA AI (المرحلة الأولى)
## التشغيل محليًا
1. `npm install`
2. انسخ `.env.example` إلى `.env`
3. أنشئ `worker/.dev.vars` وفيه `GEMINI_API_KEY=...` و `ALLOWED_ORIGIN=http://localhost:5173`
4. في نافذة: `cd worker && npx wrangler dev` وفي أخرى: `npm run dev`

## النشر
1. `cd worker && npx wrangler login`
2. ضع رابط موقعك (بدون مسار) في `ALLOWED_ORIGIN` داخل `wrangler.toml`
3. `npx wrangler secret put GEMINI_API_KEY` ثم `npx wrangler deploy`
4. ارفع المشروع (مع `package-lock.json`) إلى GitHub
5. Settings → Pages → Source: GitHub Actions
6. Settings → Secrets and variables → Actions → Variables: `VITE_API_URL` = رابط الـWorker بدون `/` في آخره
7. ادفع إلى `main` أو أعد تشغيل الـworkflow

## ملاحظات
- الحصة المجانية محدودة، وقد تُستخدم بيانات الخطة المجانية لتحسين منتجات المزود. لا ترسل معلومات حساسة.
- فحص Origin لا يمنع إساءة الاستخدام من خارج المتصفح. أضف مصادقة أو Rate Limiting قبل مشاركة الرابط.
- Groq و OpenRouter: اكتب اسم النموذج في `wrangler.toml` وأضف المفتاح كـsecret.
