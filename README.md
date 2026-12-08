# رحلة الخريج الرقمية · الدفعة 57

نموذج يعمل لـ**الرحلة الإرشادية** في بوابة حفل تخرج جامعة الملك فهد للبترول والمعادن: صفحة واحدة تقود الخريج محطةً بمحطة عبر إحدى عشرة محطة، من التحقق من حالة تخرجه حتى ما بعد الحفل، مع استاد ثلاثي الأبعاد (Three.js) يشوف فيه مقعده وطريقه للمنصة ومحاكاة حيّة للمسيرة.

> هاكاثون تطوير حفل التخرج · المسار التقني · 6–8 ديسمبر 2026

**الموقع:** https://kfupm-grad-journey.kfupmtm.workers.dev

---

## للمحكّمين: جرّبها في دقيقتين

1. افتح الرابط من الجوال أو اللابتوب، وجاوب الأسئلة الأربعة (الجنس، الكلية، الدرجة، الاسم من القائمة).
2. كل المحطات تنفتح في 2027، فاليوم بتشوفها مقفلة. اضغط **«وريني إياها يوم تنفتح»** في أي محطة، أو **«غيّر التاريخ»** تحت.
3. أو افتح لحظة جاهزة مباشرة:

| الرابط | وش يعرض |
|---|---|
| [`/?date=2027-04-05T10:00`](https://kfupm-grad-journey.kfupmtm.workers.dev/?date=2027-04-05T10:00) | استلام الزي: يومك وموقعك |
| [`/?date=2027-04-14T18:00`](https://kfupm-grad-journey.kfupmtm.workers.dev/?date=2027-04-14T18:00) | البروفة والجلوس: الاستاد ثلاثي الأبعاد ومقعدك |
| [`/?date=2027-04-15T16:00`](https://kfupm-grad-journey.kfupmtm.workers.dev/?date=2027-04-15T16:00) | يوم الحفل: الوصول والتجمع والبوابة |
| [`/?date=2027-04-15T20:30`](https://kfupm-grad-journey.kfupmtm.workers.dev/?date=2027-04-15T20:30) | أثناء الحفل: محاكاة المسيرة وعلامة «أنت» |
| [`/?unlock`](https://kfupm-grad-journey.kfupmtm.workers.dev/?unlock) | يفتح كل المحطات للتنقل بدون ترتيب |

أبرز الأفكار الإضافية: تذاكر ضيوف بالاسم ورمز QR (محاكاة Vibook)، وبطاقة دعوة للعائلة، وإضافة المواعيد للتقويم، ووضع يوم الحفل، ومحاكاة زحمة يوم الحفل على [`/traffic/`](https://kfupm-grad-journey.kfupmtm.workers.dev/traffic/).

---

## التشغيل

المتطلبات: Node.js 20 أو أحدث.

```bash
cd journey
npm install
npm run dev          # http://localhost:3000
```

نسخة النشر (ملفات ثابتة في `journey/out/`):

```bash
cd journey
npm run build
```

التفاصيل الكاملة (الوظائف، تصميم النظام، متغيرات البيئة، الافتراضات): **[journey/README.md](journey/README.md)**.

## محتويات المستودع

| المجلد | ماذا فيه |
|---|---|
| [`journey/`](journey/) | الموقع: Next.js 15 (تصدير ثابت) · React 19 · TypeScript · Tailwind 4 · Three.js |
| [`journey/public/data/`](journey/public/data/) | كل المحتوى: ملفات المنظمين (`stations.json`، `mock_graduates.json`) بدون تعديل، وملفاتنا (الكليات، الاستاد، اللهجة) |
| [`simulation/`](simulation/) | محاكاة حركة السير يوم الحفل (Vite + Three.js) |
| [`docs/hackathon-requirements.md`](docs/hackathon-requirements.md) | كل متطلبات الهاكاثون ومعايير التقييم وحالة كل واحد |
| `TEAM.md` · `CLAUDE.md` | طريقة عمل الفريق وقواعد التصميم |

## التقنيات

Next.js 15 · React 19 · TypeScript · Tailwind CSS 4 · Three.js (React Three Fiber و Drei) · Framer Motion · Cloudflare Workers (خطة مجانية)
