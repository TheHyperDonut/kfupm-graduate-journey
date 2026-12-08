# Pitch deck outline · رحلة الخريج الرقمية

Deck: [`deck.html`](deck.html). Open it in a browser and press `F` for fullscreen. Arrow keys move between slides. `N` shows the speaker notes. Works offline. It has no external assets.

## What the brief says about the presentation

We read both PDFs and the zip (`دليل_المسار_التقني.pdf`, `ملف المسار - رحلة الخريج الرقمية.pdf`, `مرفقات المسار التقني.zip`).

- **The brief sets no presentation rules.** It gives no pitch length, no required sections, no slide format and no PowerPoint requirement.
- Delivery, from guide p.3: (1) an organised GitHub repo shared with the judges, (2) a live link that works on phone, tablet and desktop, (3) Next.js or Django, plus Three.js for 3D. "يُقيَّم المشروع من خلال المستودع والنسخة الحية معًا". The repo and the live site are what gets judged.
- Language: the site must be Arabic (track file p.7). All the organisers' material is Arabic, so the deck is Arabic, RTL, in Saudi dialect.
- Format decision: **HTML only, no .pptx.** Nothing in the brief asks for PowerPoint. An HTML deck keeps our fonts and RTL layout, and it runs offline on any laptop. If the organisers ask for a file on the day, print the deck to PDF from the browser (Ctrl+P, landscape, no margins, background graphics on).
- Timing: we assume a **5-minute pitch plus Q&A**, the usual hackathon slot. Slide 6 ends with an optional 60-second live demo that the `docs/demo/` session owns. If the slot is 3 minutes, use the cut marked "3-min" below.

### Judging criteria (guide pp.3–6)

| # | Criterion | Weight | Scores high when | Scores low when |
|---|---|---|---|---|
| UX | تجربة المستخدم | 30% | A first-time user knows where they are and what to do within seconds. The journey opens on today's station (Riyadh time). The next step is clear, and moving back and forward is simple. | The graduate has to read everything to find what applies to them. |
| UI | الواجهة والحركة | 20% | It feels like a celebration. The graduate can picture their seat and their walk to the stage. Most stations move, and the motion explains. 3D is preferred. RTL layout is clean. | Static pages with a simple map bolted on at the end. |
| DEV | التوافق مع الأجهزة والأداء | 15% | Nothing breaks during the demo. The phone is as good as desktop. It loads fast on a mid-range phone with a slow connection. There is a lighter fallback when 3D is heavy. | It only works on the team's laptop. |
| CRE | الإبداع | 15% | At least one idea the Student Council wants to add to the real site, such as motion, stadium style, ceremony-day view or family sharing. Judged on execution and usefulness. | The brief done literally, with nothing added. |
| SYS | تصميم النظام | 10% | Changing a date or college in the data file updates the site with no code change. Clear pages, components and data layer. Sensible loading and caching. | Content is hard-coded in pages. |
| CODE | جودة الكود والتوثيق | 10% | A new developer runs and understands it in minutes. A README with step-by-step run instructions. No dead code. | It only runs with the team's help. |

## Slide by slide

Total: 5:00. The times are cumulative targets for the presenter.

| # | Slide | Time | Ends at | Scores on |
|---|---|---|---|---|
| 1 | Title | 0:15 | 0:15 | (opening) |
| 2 | The problem | 0:25 | 0:40 | UX |
| 3 | One page, 11 stations | 0:35 | 1:15 | UX |
| 4 | Only what's yours | 0:30 | 1:45 | UX, CRE |
| 5 | Your seat and your walk (3D) | 0:45 | 2:30 | UI, CRE |
| 6 | Motion that explains (+ optional live demo) | 0:25 | 2:55 | UI |
| 7 | Beyond the brief | 0:45 | 3:40 | CRE |
| 8 | Works on any phone | 0:25 | 4:05 | DEV |
| 9 | Data, not code | 0:25 | 4:30 | SYS |
| 10 | Built with testers | 0:15 | 4:45 | CODE, UX |
| 11 | How we meet the criteria | 0:10 | 4:55 | all six |
| 12 | Try it now (QR) | 0:05 | 5:00 | DEV |

**3-min cut:** keep 1, 2, 3, 5, 7, 11 and 12. Say slides 8 to 10 in one line on slide 11.

### 1. Title: رحلتك حتى المنصة
- On screen: product name, "رحلة الخريج الرقمية · الدفعة 57", the live link.
- Notes: "السلام عليكم. كل خريج يسأل نفس الأسئلة: متى؟ وين؟ وش أسوي الحين؟ بنيّنا صفحة وحدة تجاوبه في وقتها، من حالة التخرج لين ما يطلع من الاستاد."
- Scores on: sets up UX.

### 2. The problem
- On screen: the three questions متى؟ وين؟ وش أسوي الحين؟ Below them, where the answers live today: emails, announcements, WhatsApp groups.
- Notes: "المعلومة موجودة، بس متفرقة. الخريج يدور بين الإيميلات والإعلانات والقروبات. وهذا بالضبط اللي يقول دليل التحكيم إنه يجيب تقييم منخفض."
- Scores on: UX. It names the judges' own low-score example ("يضطر الخريج إلى قراءة كل شيء") and shows we solve it.

### 3. One page, 11 stations
- On screen: a station screenshot (gown pickup) on a phone, next to a list of the 11 stations in their 3 phases. Today's station is marked "اليوم".
- Notes: "أربع أسئلة بس: خريج ولا خريجة، الكلية، الدرجة، الاسم. بعدها تفتح الرحلة على محطة اليوم بتوقيت الرياض. كل محطة تقول لك وش تسوي الحين، وش تجيب، ومتى الموعد الجاي، مع عد تنازلي. المحطات الجاية مقفلة لين يجي وقتها، والتنقل بالسحب أو بنقرة."
- Scores on: UX 30%, all four "how it's scored" bullets: today's station, clear next step, simple navigation, knowing where you are.

### 4. Only what's yours
- On screen: the welcome screen ("ألف مبروك يا إبراهيم") and a short list of what changes per graduate: pickup room and day, guest tickets, gathering building, gate, zone/row/seat (CCM-MB), place in the march (2 of 6), exit.
- Notes: "ما فيه نص عام. موقع الاستلام يتغير حسب جنسك، ويومك من البيانات، وبوابتك ومقعدك ودور كليتك في المسيرة. حتى النصوص في ملف المنظمين اللي فيها (seat_zone) تتحول لقيمتك أنت. وكل الكلام باللهجة السعودية: «وين أستلم الروب؟»"
- Scores on: UX ("يعرض له ما يخصه فقط"), CRE (dialect voice layer, welcome moment).

### 5. Your seat and your walk (3D)
- On screen: the 3D stadium screenshot at the ceremony (seat marker, college zone CCM-MB, gold "أنت" in the march). Numbers: 2,986 seats, 6 colleges, 4 scenes, built from seating plan V5.
- Notes: "هنا الخريج يشوف الاستاد قبل ما يدخله. المنصة غرب، الخريجات شمال، وكل كلية بصفوفها. فيه 2,986 مقعد بلون الكلية، وزر «وديني لمقعدي». وليلة الحفل يشغّل محاكاة المسيرة بكل الكليات بترتيبها، والعلامة الذهبية هي أنت، ولما توصل المنصة تطلع لحظة احتفال. وعلى الجوال الضعيف يتحول تلقائيًا لنسخة ثنائية الأبعاد بنفس البيانات."
- Scores on: UI 20% ("يستطيع الخريج أن يتخيل مقعده وطريقه إلى المنصة", 3D preferred, college highlighted), CRE ("شكل الاستاد"). It also covers the Three.js requirement.

### 6. Motion that explains
- On screen: four short items, each a motion and what it teaches. The walking student moves one step per answer (progress). Station transitions follow the swipe direction (RTL). The countdown and progress ring show where you are. Confetti and sound mark a completed station, with the biggest on stage. Reduced-motion is respected.
- Notes: "الحركة عندنا لها معنى. الطالب يمشي خطوة مع كل جواب، والانتقال بين المحطات بنفس اتجاه السحب، والاحتفال على قد الإنجاز. ولو الجهاز مفعّل تقليل الحركة، نحترمه." **Optional live demo (60 s):** open `/?date=2027-04-15T20:30` on the phone mirror and play the march. Script and fallback live in `docs/demo/`.
- Scores on: UI 20% ("الحركة تساعد الخريج على فهم الخطوة وال تكون للزينة فقط").

### 7. Beyond the brief
- On screen: the ticket screenshot (QR, VB- code, WhatsApp button) and the traffic simulation screenshot. Five cards: guest tickets with QR (Vibook flow, simulated), a gate scanner at `/scan`, a family invitation card, add to calendar (.ics), and a ceremony-night traffic simulation.
- Notes: "فوق المطلوب: الخريج يوزّع تذاكر ضيوفه بالاسم، كل ضيف له QR يوصله واتساب، والبوابة تمسحه من `/scan`. وسوّينا محاكاة لزحمة ليلة الحفل من خطط المنظمين نفسها: البوابة 2 هي عنق الزجاجة، وطابورها يوصل حوالي 198 سيارة، والتصريح الرقمي من نفس التذكرة ينزله لحوالي 7."
- Scores on: CRE 15%. These are the "idea the Student Council wants" candidates: family sharing, ceremony-day view, a QR pass that cuts the gate queue. Say plainly that Vibook is simulated in the browser for the demo, behind one adapter (`lib/ticketing.ts`).

### 8. Works on any phone
- On screen: about 186 KB first load. Three.js loads only on the stadium stations. Seats and marchers are drawn with InstancedMesh (one draw for thousands). Automatic 2D fallback when there's no WebGL, a weak device or data-saver. Live on Cloudflare, static files only.
- Notes: "صممناه للجوال أول. التحميل الأول تقريبًا 186 كيلوبايت، والثري دي ما ينزل إلا لما تفتح محطة الاستاد. ولو الجهاز ضعيف أو مفعّل توفير البيانات، يطلع البديل الثنائي تلقائيًا. والرابط شغال الحين، جربوه."
- Scores on: DEV 15% ("يحمّل بسرعة على جوال متوسط", "بديل أبسط حين تكون الأبعاد الثالثة ثقيلة").

### 9. Data, not code
- On screen: a three-layer diagram: `public/data/*.json` → `src/lib` (data, personalize, time, stadium) → `src/components`. Below it: "غيّر موعد في stations.json ← تتغير الرحلة. بدون سطر كود." Plus `NEXT_PUBLIC_DATA_URL` for a real API, and `ticketing.ts` as the provider adapter.
- Notes: "كل المحتوى في ملفات JSON، وملفات المنظمين ما عدّلناها، صياغة اللهجة طبقة فوقها في voice.json. حتى أحجام مناطق الجلوس تنحسب من أعداد الكليات. وللربط بالموقع الفعلي: متغير واحد يوجّه البيانات لواجهة برمجية بنفس الصيغة."
- Scores on: SYS 10%. It uses the judges' own high-score example word for word: "تغيير موعد أو كلية في ملف البيانات يحدّث الموقع دون أي تعديل في الكود".

### 10. Built with testers
- On screen: 28 tester notes, 17 issues, 5 A/B variants on `/flags/`. Also: README runs in one minute, TypeScript, ESLint with zero warnings, PR-only workflow.
- Notes: "ما بنيناه لحالنا. فيه زر «ملاحظة» في كل صفحة، وكل ملاحظة صارت issue، والتغييرات الكبيرة نزلت كنسختين نقارن بينهم على `/flags/`. ومطور جديد يشغّله بأمرين من الـREADME."
- Scores on: CODE 10% ("يشغّل مطور جديد المشروع ويفهم أجزاءه خلال دقائق"), UX (evidence from real users).

### 11. How we meet the criteria
- On screen: the six criteria with their weights. Each has a one-line proof and the slide it was on.
- Notes: "باختصار، هذي المعايير الست وكيف غطيناها." Pause, then move on.
- Scores on: all six. It makes the judges' scoring sheet easy to fill in.

### 12. Try it now
- On screen: a QR code to the live site, the URL, and the deep link for ceremony night.
- Notes: "امسحوا الرمز وجربوها على جوالاتكم الحين. ولو تبون تشوفون ليلة الحفل، الرابط الثاني يوديكم لها مباشرة. شكرًا لكم."
- Scores on: DEV. Judges test it on their own phones in front of us.

## Q&A prep (short; the full bank is in `docs/demo/`)
- "Is Vibook real?" No. The ticket flow is simulated in the browser for the demo, behind `lib/ticketing.ts`. A real provider replaces it without touching any screen.
- "What if WebGL fails on stage?" The 2D toggle is on the stadium card, and weak devices get it automatically.
- "Is the stadium to scale?" It's a simplified layout built from seating plan V5, the march image and the gate map. The assumptions are listed in the README.
- "How does this connect to the real portal?" Set `NEXT_PUBLIC_DATA_URL` to an API that returns the same JSON shapes.

## Rebuilding the deck
`deck.html` is generated so screenshots and fonts can be inlined:

```powershell
node docs/pitch/build.mjs
```

The source is `docs/pitch/src/slides.html`. Images are in `docs/pitch/src/img/`. Fonts are in `docs/pitch/src/fonts/` (IBM Plex Sans Arabic, SIL OFL).
