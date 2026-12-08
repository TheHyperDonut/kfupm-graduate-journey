# Live demo run sheet

Live site: https://kfupm-grad-journey.kfupmtm.workers.dev
Walked end to end on the live site at 375x812 on 8 Dec 2026. Bugs found are filed as issues #40–#44 (label `qa`).

## What the organisers ask for

- **Format and time limit:** the brief (`دليل_المسار_التقني.pdf`, `ملف المسار - رحلة الخريج الرقمية.pdf`) gives **no presentation format or time limit**. It says judging uses **the repo and the live link together**. Ask the organisers for the slot length on arrival. Until then, rehearse the 3-minute core below, plus the 60-second and 5-minute versions.
- **Deliverables:** an organised GitHub repo shared with the judges, a live link that works on phone, tablet and desktop, Next.js or Django, Three.js for 3D, and a step-by-step README.
- **Criteria (weights):**

| Criterion | Weight | Judge's question | Where the demo answers it |
|---|---|---|---|
| User experience | 30% | Can the graduate reach every station without asking anyone? | Four questions once, opens on today's station, "الموعد الجاي", next/back |
| Interface and motion | 20% | Is it beautiful, and does the motion help understanding? | Walking avatar, station transitions, 3D seat and march |
| Devices and performance | 15% | Phone, tablet and desktop with no faults; fast on a mid-range phone and slow network; a lighter fallback for 3D | Demo on a real phone; 2D toggle; about 340 KB of compressed JS on first load |
| Creativity | 15% | At least one idea the Student Council would want on the real site | Guest message that unlocks in Wrapped, Vibook tickets plus gate scanner, traffic simulation |
| System design | 10% | Change a date or college in the data and the site updates with no code change | `public/data/*.json`, Workers KV, adapter in `lib/ticketing.ts` |
| Code and docs | 10% | Can a new developer run it in minutes? | README, `npm install && npm run dev` |

The brief's "high score" lines, worth quoting on stage: *"a first-time user knows where they are and what to do within seconds"* (UX) and *"the journey feels like a celebration, and the graduate can picture their seat and their walk to the stage"* (interface).

## Setup (15 minutes before)

1. **Device:** a real phone (Android Chrome or iPhone Safari), mirrored to the projector over cable or AirPlay/Cast. Backup: a laptop in Chrome with DevTools device mode at 390x844.
   - Brightness at maximum, Do Not Disturb on, auto-lock off, battery above 50%.
   - Sound on, at medium volume. Each completed station plays a small sound.
2. **Clean state:** open a **private / incognito** tab, which starts with empty storage. On a normal tab, clear the site's data. Don't use the built-in preview browser for the real demo: other tools may share its storage.
3. **Flags:** use the defaults. Don't add `?ff=secure-login`, because it replaces the name list with an ID and one-time-code login, which is slower on stage. If a tester left flags on, open `/flags/` and switch everything off.
4. **Bookmarks** (put them on the phone's home screen or in a bookmarks folder named "Demo"):

| Name | URL | Use |
|---|---|---|
| Start | `https://kfupm-grad-journey.kfupmtm.workers.dev/` | Clean onboarding |
| Arrival | `/?date=2027-04-15T15:30` | Ceremony day: buses, gate |
| Ceremony | `/?date=2027-04-15T20:30` | Seat and march, "حان الموعد" |
| After | `/?date=2027-04-15T22:15` | Every station open, Wrapped ready |
| Rehearsal | `/?date=2027-04-14T18:00` | Rehearsal station |
| Scanner | `/scan/` | Gate scanner |
| Admin | `/admin/` | Organiser view (team code, typed by a human) |
| Simulation | `simulation/app/dist/index.html` (local file, offline) | Traffic simulation: Gate 2 queue, QR effect |

   **Don't** rely on `?unlock` for showing content. It opens navigation, but a station whose date hasn't come still shows a lock card (issue #41). `?date=` is what opens content.
5. **Warm-up:** load the site once on the venue Wi-Fi and on mobile data, so the JS and the 3D chunk are cached. Open station 9 once so three.js is warm, then close the tab and open a fresh private tab.
6. **Persona:** **عبدالله البقمي**: خريج, كلية الهندسة والفيزياء, بكالوريوس. A guest message ("مبروك يا بطل، فخورين فيك" from أمي) is already stored for him, so the Wrapped finale shows **"رسالة لك من أهلك"** even if the live guest step is skipped.
7. **Known on-screen issue:** the floating "ملاحظة" button covers some list rows and buttons at phone width (issue #43). Tap around it. If #43 has shipped `?demo`, open Start as `/?demo` once to hide it.

## Click path: the 3-minute core

Timings are cumulative. **Bold** = tap. "Say" lines are suggestions; keep each to one sentence.

| Time | Action | What the judges see | Say |
|---|---|---|---|
| 0:00 | Open **Start** | Bus loader with flags, then the campus tower scene | "Every year the ceremony info is scattered across email and WhatsApp groups. This is one page that walks each graduate to the stage." |
| 0:10 | **يلّا نبدأ** → **خريج** → **كلية الهندسة والفيزياء** → **بكالوريوس** | Avatar walks and changes with each answer; four-step progress | "Four questions, once. Exactly what the brief asks." |
| 0:30 | Type **البقمي** in the search → tap **عبدالله البقمي** | Avatar in robe, "ألف مبروك يا عبدالله", live countdown, seat area, gate | "From here on, he only sees what applies to him: his seat area, his gate, his robe day." |
| 0:45 | **افتح رحلتي** | Journey opens on **today's** station, locked until 21 March | "It opens on the station that matches today, in Riyadh time." |
| 0:55 | **غيّر التاريخ** → preset **يوم الحفل · الوصول** | Jumps to ceremony day, 3:30 pm, and opens on that moment's station (buses or gate) | "There's a date tool so you can see any day of the journey." |
| 1:05 | Go to station 8 (tap it in the rail if needed) | Route from the bus stop to the east gate, in 3D | "Motion here means something: it's his actual path." |
| 1:20 | **التالية** to station 9. Drag to rotate, pinch to zoom, then **وصّلني لمقعدي** | 3D stadium: stage in the west, his college highlighted, camera flies to his seat | "Three.js. Stage in front, graduates by college, guests in the stands. His seat glows." |
| 1:45 | Tap **2D** then **3D** | Light SVG plan, then back | "Older phones get the 2D plan automatically." |
| 1:55 | **التالية** to station 10, let the march play | Gold marker (him) in the march line to the stage and back | "He rehearses his walk before the night." |
| 2:15 | **غيّر التاريخ** → **بعد الحفل** → station 11 → **شوف ملخصك** | Wrapped: his name, "2,986 graduates and you're one of them", then **"رسالة لك من أهلك"** | "And the surprise: his family wrote this on their Vibook ticket. It stayed hidden until tonight." |
| 2:45 | Tap through to the last slide, close | Closing line with confetti | "Built on the organisers' JSON files, deployed free on Cloudflare. Change a date in the file and the site follows." |
| 3:00 | End | | |

## Extensions (for a 5-minute slot or Q&A)

| Time | Action | Point |
|---|---|---|
| +0:40 | Station 4 (الدعوات): fill **ضيف 2** with name **أمي**, choose **ضيفة**, any 05… number → **أصدر**. Tap the ticket code. | A Vibook-style ticket with a QR code opens. Scroll down to **"اكتب كلمة لعبدالله"**, type a line, **أرسل الرسالة**. This is the message that appears in Wrapped. |
| +0:30 | Copy the ticket link and open **Scanner** (`/scan/`). Paste it in **الصق رابط التذكرة** → **افتح** → **سجّل وصوله** | "تذكرة سليمة" with the guest's gate, guest section and parking; arrivals counter goes to 1. Use the same device as the ticket. |
| +0:20 | **Admin** (`/admin/`), presenter types the team code | Totals by college and gender, a station timeline, the invite just issued and its arrival. This view reads the same browser's data, so use the same device. |
| +0:20 | Menu → **اللغة English**, show station 2 or 7, switch back | Full LTR flip. Keep to stations 2 and 7: other stations still have Arabic labels (issue #40). |
| +0:30 | Open the simulation file | "Gate 2 is the arrival bottleneck, about 198 cars queued at peak. The QR digital pass from the journey app cuts it to about 7." |

## 60-second version

Start → four answers → welcome → **افتح رحلتي** → **غيّر التاريخ** / **أثناء الحفل** → station 9: **وصّلني لمقعدي** → **بعد الحفل** → **شوف ملخصك**, stop on "رسالة لك من أهلك".

## Fallbacks

| Problem | Do this |
|---|---|
| **Venue Wi-Fi slow or down** | Switch the phone to mobile data or a hotspot; the site is about 340 KB of JS plus small JSON files. If the tab was opened before the drop, keep using it: everything except the guest message, feedback and Vibook link runs in the browser. |
| **No network at all** | Run it locally: `cd journey && npm install && npm run dev`, open http://localhost:3000 (install beforehand; the laptop needs `node_modules`). Guest messages and feedback need the Worker, so skip the Wrapped message step and say so. Last resort: play the demo video (`docs/video/`). |
| **WebGL fails or 3D is slow** (black box, stutter) | Tap **2D** on the stadium; the choice is remembered. The app already falls back to 2D when WebGL is missing, Data Saver is on or the device has under 3 GB RAM. Say: "Here's the lighter fallback the brief asks for." |
| **Page stuck on the bus loader** | Pull to refresh. If it's still stuck, open a new private tab with **After** and go straight to station 9. |
| **Wrong graduate or stale state** | Menu → **عدّل بياناتي** to re-onboard, or open a fresh private tab. |
| **Projector mirroring fails** | Laptop: Chrome DevTools device mode at 390x844 with the same bookmarks. |
| **Wrapped message missing** | Do the guest step live (Extensions, row 1). The message is read from Workers KV for the graduate you pick. |
| **Scroll is stuck over the 3D view** | Expected: the canvas owns the drag. Scroll on the text above or below it. |

## Checklist on stage

- [ ] Private tab, sound on, Do Not Disturb on
- [ ] Bookmarks open, warm-up done on venue network
- [ ] Hotspot ready as backup
- [ ] Laptop with `npm run dev` working, as backup
- [ ] Demo video file on the laptop desktop
- [ ] Team code ready to type for `/admin/`, but not shown on the projector
