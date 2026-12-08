# Hackathon requirements checklist

Every requirement, deliverable and judging criterion in the organisers' brief, checked against the repo and the live site on 8 Dec 2026 (last day of the hackathon).

Sources (repo root):
- **Track** = `ملف المسار - رحلة الخريج الرقمية.pdf` (10 pages)
- **Guide** = `دليل_المسار_التقني.pdf` (24 pages; the same file is inside the zip)
- **Zip** = `مرفقات المسار التقني.zip`: the guide, `stations.json`, `mock_graduates.json`, seating plan V5, gate map, stadium photo, Batch 55 video link, procession route and line-up images, vehicle entry and exit plans, Batch 56 bus plan.

What the brief does **not** ask for: a demo video, slides, a pitch or a submission form. It names no deadline time beyond the event dates (6–8 Dec 2026). The project is judged "through the repo and the live link together" (Guide p.4). A video and slides (issue #3) are optional extras for a presentation, if there is one.

Status: **done**, **partial** or **missing**.

## Gaps, ranked by impact on judging

| # | Gap | Criterion at risk | Status after this PR | Tracked in |
|---|---|---|---|---|
| 1 | **Judges can't open the repo.** It is private, and only the three of us are collaborators. The brief says to upload it to GitHub "and share it with the judges". | Submission (all of it), code quality 10% | missing; needs a human | #34 |
| 2 | **Opening the live link today shows only locks.** Every station opens in 2027, so on 8 Dec 2026 each card shows "opens in N days" and hides its content. `?unlock` lets you tick stations but still hides the content. A judge who doesn't read the README sees nothing. | UX 30%, UI 20% | fixed: each locked card has a "وريني إياها يوم تنفتح" button that jumps the date tool to the day it opens | this PR |
| 3 | **No README at the repo root.** It lives in `journey/README.md`, so a judge opening the repo sees the PDFs, `CLAUDE.md` and `TEAM.md` first. | Code quality and docs 10% | fixed: root `README.md` with the live link, a judges' path and run steps | this PR |
| 4 | **Feedback and help buttons overlap on phones.** "ملاحظة" sits 12px above "محتاج مساعدة؟" and covers it. | Devices 15% | fixed: the feedback button stacks above the help button | this PR |
| 5 | **Leftover variant code.** Five flags keep two code paths each (`merged-stations`, `merged-transport`, `calm-intro`, `lean`, `secure-login`). The brief scores "no unused code". The feedback button and `/feedback/` are tester tools. | Code quality 10% | partial | #35 |
| 6 | **Mobile and tablet QA not finished.** The brief asks for phone, tablet and desktop, smooth on a mid-range phone on a slow connection. Issue #4 covers phones only. | Devices 15% | partial | #4 (tablet and slow 3G added) |
| 7 | **Onboarding lists sit under the floating buttons.** On 375px the feedback button covers the last college name. | Devices 15% | partial | #4 |
| 8 | **Repo root clutter.** 23 MB of organiser PDFs and the zip sit at the root next to `CLAUDE.md`, whose first line is an informal note. Tidy before judges look. | Code quality 10% | missing; needs a human decision | #35 |
| 9 | Demo video and slides (not required by the brief) | none directly; helps any presentation | missing | #3 |

## Submission requirements

| Requirement | Where | Status | Evidence | Left to do |
|---|---|---|---|---|
| Upload the prototype to GitHub in an organised repo | Guide p.4 (التسليم 1), p.7 | done | `TheHyperDonut/kfupm-graduate-journey` | tidy the root (gap 8) |
| Share the repo with the judges | Guide p.4 (التسليم 1), p.7 | **missing** | repo is private; collaborators are only TheHyperDonut, Pello399, 3fgwm | get the judges' GitHub usernames and add them as read collaborators, or ask the organisers how they want access (gap 1) |
| Live link that works on phone, tablet and desktop | Guide p.4 (التسليم 2), p.6 | done | https://kfupm-grad-journey.kfupmtm.workers.dev | finish QA (#4) |
| Next.js or Django for the site | Track p.7, Guide p.4 (التسليم 3) | done | `journey/` is Next.js 15 | none |
| Three.js is mandatory for the 3D | Track p.7, Guide p.4 | done | `journey/src/components/stadium/Stadium3D.tsx` (React Three Fiber) | none |
| README that explains how to run it step by step and introduces the main parts | Guide p.7 (الكود والتوثيق) | done | root `README.md` (this PR), `journey/README.md` | none |
| Arabic site | Track p.7 | done | RTL, Saudi dialect, `voice.json`; English toggle as a bonus | none |
| Scope is the graduate experience only (guided journey). Graduate area, visitor journey and deanship admin are out of scope | Track p.2 | done | the journey is the product. `/admin`, `/scan`, `/ticket` are small extras and are labelled as demo tools in the README | none |

## Core functions (Track p.7, "ما نتوقعه من الموقع")

| Requirement | Status | Evidence |
|---|---|---|
| Ask the graduate once for gender, college and degree | done | `components/Onboarding.tsx`; saved in localStorage (`lib/storage.ts`) |
| Show only what applies to them (dates, instructions) | done | `lib/personalize.ts`, `lib/stationDetails.ts`; male/female fields from `stations.json` |
| Open on today's station (Riyadh time), with a tool to change the date | done | `lib/time.ts` `currentStationIndex`; `components/TimeMachine.tsx`; `?date=` deep links |
| Each station says what to do now, what to bring and the next deadline | done | `components/StationCard.tsx` (checklist, bring, next deadline with countdown) |
| Move between stations by swiping or scrolling, and jump to any station with one tap | done | drag in `components/Journey.tsx`; `components/ProgressRail.tsx` |
| Zoom and rotate the stadium map down to the college's seat | done | `components/stadium/StadiumView.tsx`, "خذني إلى مقعدي" |
| Procession simulation that shows where the graduate is | done | procession scene in `Stadium3D.tsx`, gold "أنت" marker |
| Instant response to every tap, no long loading | done | static export; Three.js loads only on the stadium stations (README "تصميم النظام") |
| Animated transitions between stations | done | framer-motion in `Journey.tsx` |
| Clear progress bar and countdown to the ceremony | done | header in `Journey.tsx` |
| Graduate's name and college on every station | done | header in `Journey.tsx` |
| Celebration when a station is completed, biggest on graduation day | done | `lib/celebrate.ts`, `lib/sound.ts` |
| Small surprises such as motion or sound on each achievement | done | synthesized sounds, haptics (`lib/haptics.ts`), mute toggle |

## Seating station (Track p.5) and procession (Guide p.10)

| Requirement | Status | Evidence |
|---|---|---|
| Graduate picks their college; seats are pre-assigned and the college zone in front of the stage is highlighted | done | `lib/stadium.ts` builds zones from `colleges.json` counts; 2,986 instanced seats |
| See the path from the entry gate to the procession start, then to the seat | done | arrival and seat scenes in `Stadium3D.tsx`; data in `public/data/stadium.json` |
| Live the procession: animated route to the stage for the certificate and back | done | procession scene |
| Minimum: a clear 2D plan. Standout: a 3D stadium to walk around | done (both) | `Stadium2D.tsx` (SVG fallback), `Stadium3D.tsx` |
| Procession station shows the college's place in the order, who walks before and after, and the route | done | `lib/stationDetails.ts` (`marchBefore`, `marchAfter`) |
| Stage in front, graduates in the middle by college, guests in the stands | done | `stadium.json`, seating plan V5 |

## Judging criteria (Track p.8, Guide pp.4–7)

| Criterion | Weight | What judges look for | Status | Evidence | Left to do |
|---|---|---|---|---|---|
| User experience | 30% | The graduate finds what they need at each station without asking anyone; opens on today's station (Riyadh time); next step is clear; simple back and forth; always knows where they are | done | everything above; gap 2 fixed in this PR | the judge's first minute: make sure the root README's judges' path works on a phone |
| UI and motion | 20% | Looks good and consistent; motion explains the step, not decoration; most stations animated; 2D or 3D stadium (3D preferred) with the graduate's college clearly highlighted; clean RTL layout; feels like a celebration | done | KFUPM identity v3 palette, octagon motif, per-station visuals (`components/visuals/`), 3D stadium | QA polish (#4) |
| Devices and performance | 15% | Live link on phone, tablet and desktop, not just the team's machine; fast on a mid-range phone with a slow connection; a simpler fallback when 3D is too heavy; nothing breaks, overlaps or gets cut off on small screens | partial | static site on Workers; 2D fallback picked automatically (`lib/webgl.ts`); first load about 300 KB of JS (Three.js loads later); overlap fixed in this PR | #4: tablet pass and a throttled "Slow 4G" run on a real mid-range Android |
| Creativity | 15% | At least one idea the student council would want in the real site; ideas beyond the brief (motion, stadium, ceremony-day view, sharing with family) | done | Vibook guest tickets with QR, family invitation card, `.ics` calendar, ceremony-day mode, traffic simulation (`/traffic/`), help flowchart, "wrapped" recap | name the top 2–3 ideas in the README's judges' path (done in this PR) |
| System design | 10% | Stations, dates, colleges and seats are read from the data files, never hard-coded; clear pages, components and a data layer; sensible loading and caching | done | `public/data/*.json`; `lib/data.ts` (`NEXT_PUBLIC_DATA_URL`); `lib/ticketing.ts` adapter; lazy Three.js | none |
| Code quality and docs | 10% | Repo on GitHub and shared with judges; organised files, clear names, no unused code; a README that explains running it step by step | partial | `tsc` and `eslint` clean; README | gaps 1, 5, 8 |

## Data rules (Guide pp.14, 16)

| Requirement | Status | Evidence |
|---|---|---|
| The site reads graduates from the file; changing a date or college in the file updates the journey with no code change | done | `lib/data.ts`; `mock_graduates.json` untouched |
| Open the journey on the station whose open/close window contains today | done | `lib/time.ts` |
| Link graduate fields to station text (e.g. `seat_zone`, `gathering_point`) | done | `lib/personalize.ts` `fillTokens`; `gathering_point` is missing from the mock file, so it comes from the guide (README "الافتراضات") |
| Links in the file are dummies; send no real data | done | everything stays in the browser; feedback goes only to our own Workers KV |

## Needs a human

1. **Share the repo with the judges** (gap 1). Ask the organisers which GitHub accounts to add, then `Settings > Collaborators > Add people` with Read access. Keep the repo private otherwise.
2. **Decide on the repo root** (gap 8): move the organiser files into `brief/` (or drop them, since judges already have them) and rewrite the first line of `CLAUDE.md`.
3. **Pick winning variants** (gap 5) so the losing paths can be deleted before judging.
4. **Mobile and tablet QA on real devices** (#4).
5. **Demo video and slides** if there is a presentation slot (#3).
