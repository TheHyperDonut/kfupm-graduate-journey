# Submission checklist · قائمة التسليم

Checked on 8 Dec 2026 (last day) against the organisers' brief at the repo root.

## What the brief requires

The brief has **one** explicit list of deliverables: «متطلبات التسليم» in `دليل_المسار_التقني.pdf`, page 4.

1. «رفع النموذج على GitHub في مستودع منظم، ومشاركته مع المحكمين»: upload the prototype to an organised GitHub repo **and share it with the judges**.
2. «رابط نسخة حية من النموذج تعمل على كل الأجهزة: الجوال والجهاز اللوحي والحاسوب»: a live link that works on phone, tablet and desktop.
3. Suggested tech: Next.js or Django. Three.js is **required** for 3D.
4. «يُقيَّم المشروع من خلال المستودع والنسخة الحية معًا»: the repo and the live site are judged together.

Related requirements in the same documents:
- Criterion 6, «جودة الكود والتوثيق» (10%): can another developer run, understand and change the project? This is where the README counts.
- Guide p.14: changing a date or college in the data must update the journey **with no code change**.
- Track deck p.7: the scope is the graduate journey only ("الرحلة الإرشادية"). The 2D map is the minimum and 3D is a plus. The site must be Arabic and work on every device.

**What the brief does not specify:** no submission form, no deadline time, no repo naming rule, no required README sections, no team-info format and no video. None of the three files (two PDFs and the attachments zip) mentions these. Ask the organisers on the day (see "Human-only" below).

## Status

| # | Item | Status | Where |
|---|---|---|---|
| 1 | GitHub repo, organised | Done | https://github.com/TheHyperDonut/kfupm-graduate-journey |
| 1b | Repo shared with judges | **Human** | See below and issue #34 |
| 2 | Live link, phone, tablet and desktop | Done | https://kfupm-grad-journey.kfupmtm.workers.dev (screenshots: phone 390px and desktop 1440px in `docs/submission/img/`) |
| 3 | Next.js + Three.js | Done | Next.js 15, Three.js via React Three Fiber |
| 4 | README: problem, solution, feature tour, architecture, stack, run/deploy, deep links, data/privacy, team | Done | `README.md` (Arabic first, English after) |
| 5 | Data-driven, no code change for new dates or colleges | Done | `journey/public/data/*.json`, explained in README "تصميم النظام" |
| 6 | Requirement-by-requirement mapping | Done | README table «ما يطلبه الدليل وأين تجده» |
| 7 | Team names and roles in README | **Human** | Two names and one role are placeholders (`_الاسم_`, `_الدور_`) |
| 8 | Slides, demo video, live-demo script | Parallel sessions | `docs/pitch/`, `docs/video/`, `docs/demo/` (separate PRs) |

## Paste-ready text for the submission form or message

**Project name**
> رحلة الخريج الرقمية · الدفعة 57

**Live link**
> https://kfupm-grad-journey.kfupmtm.workers.dev

**Repository**
> https://github.com/TheHyperDonut/kfupm-graduate-journey

**One-line description (Arabic)**
> موقع جوال يمشي مع الخريج محطةً بمحطة عبر إحدى عشرة محطة، من التحقق من تخرجه حتى المسيرة على المنصة، ويعرض له ما يخصه فقط، مع استاد ثلاثي الأبعاد يوريه مقعده ومحاكاة حية للمسيرة.

**One-line description (English)**
> A phone-first web app that walks each graduate through 11 stations, from graduation status to the march on stage. It shows only what applies to them, plus a 3D stadium with their seat and a live procession simulation.

**Short paragraph (Arabic)**
> يسأل الموقع الخريج أربعة أسئلة مرة وحدة، ثم يفتح على محطة اليوم بتوقيت الرياض ويعرض له وش يسوي الحين، ووش يجيب معه، ومتى موعده الجاي، من مبنى استلام الروب حتى مقعده في الاستاد. وفيه استاد ثلاثي الأبعاد (Three.js) يوضح مقعده وطريقه إلى المنصة، ومحاكاة للمسيرة بكل الكليات، وتذاكر ضيوف بـQR، وماسح للبوابة. كل المحتوى في ملفات JSON، فتغيير أي موعد ما يحتاج تعديل الكود، والربط بالموقع الفعلي يكون بضبط متغير واحد.

**Links for judges to try**
> - ليلة الحفل والمسيرة: https://kfupm-grad-journey.kfupmtm.workers.dev/?date=2027-04-15T20:30
> - فتح كل المحطات: https://kfupm-grad-journey.kfupmtm.workers.dev/?unlock
> - لوحة الفريق: https://kfupm-grad-journey.kfupmtm.workers.dev/admin/ (الرمز kfupm57)
> - ماسح البوابة: https://kfupm-grad-journey.kfupmtm.workers.dev/scan/

**Tech stack**
> Next.js 15 · React 19 · TypeScript · Tailwind CSS 4 · Three.js (React Three Fiber) · Framer Motion · Cloudflare Workers + KV

**Team**
> TheHyperDonut (مازن) · Pello399 · 3fgwm. Add full names here before sending.

## Human-only (cannot be done from the repo)

1. **Check the repo's visibility first.** On 8 Dec, `gh repo view` reported the repo as **PUBLIC**, but the team plan and issue #34 say it is private and should stay private. Decide which you want (Settings > General > Danger Zone). If it stays private, judges need access (step 2). If it is public, judges can already read it.
2. **Share the repo with the judges** (issue #34). Ask the organisers how they want access (GitHub usernames or an org). Then go to Settings > Collaborators > Add people, with the **Read** role.
3. **Ask the organisers** for the submission channel (form, email or WhatsApp), the deadline time, and any naming or team-info format. The brief does not say.
4. **Fill in the team table** in `README.md` («الفريق»): full names for Pello399 and 3fgwm, and the role for 3fgwm. Do not add emails or phone numbers.
5. **Submit** using the paste-ready text above.
6. **Before judges look:** merge this PR and the slides, video and demo PRs, deploy (`cd journey && npm run deploy`), then open the live link on a real phone once.
7. Optional, issue #35: tidy the repo root (move the organisers' PDFs and the 13 MB zip into `brief/`) and rewrite the first line of `CLAUDE.md`, which judges will see.
