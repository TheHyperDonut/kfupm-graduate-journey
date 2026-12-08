# Judges' Q&A

Short answers first; the detail line is for a follow-up. Answer in Arabic or English to match the judge. Weights refer to the brief's criteria: UX 30, interface and motion 20, devices 15, creativity 15, system design 10, code and docs 10.

## Product and UX

**1. What problem does this solve?**
Ceremony info used to reach graduates scattered across emails, posters and WhatsApp groups, so they kept asking "when, where, what now?". We give each graduate one page that shows only their station for today, what to do, what to bring and the next deadline.

**2. How does a first-time user know what to do?** *(UX 30%)*
Four questions once (gender, college, degree, name), then the journey opens on **today's** station in Riyadh time. Each station shows: the action, what to bring, and "الموعد الجاي". The progress rail always shows where you are, and you swipe or tap to move. No reading through a long email.

**3. Why show locked stations instead of everything at once?**
Because the old problem was too much information at the wrong time. A locked station still says when it opens and what it's about. The date tool (غيّر التاريخ) and the deep link `?date=` let anyone, including judges, see any moment.

**4. What's new here that the Student Council would actually adopt?** *(creativity 15%)*
Three things:
- **The family message:** a guest writes a line on their ticket page, and it stays hidden until the graduate finishes the last station, then appears in the Wrapped finale.
- **Tickets with the gate built in:** each guest ticket's QR carries the gate, guest section and parking, and a gate scanner checks it.
- **Traffic simulation:** a model of ceremony-night traffic built from the organisers' gate and parking maps. It shows Gate 2 as the arrival bottleneck and how a QR pass shortens the queue.

**5. Is the motion just decoration?** *(interface 20%)*
No. The avatar's robe follows your answers, and the 3D route is your actual path from the bus stop to the gate and seat. The march simulation puts a gold marker on you in your college's place in the line. Big celebrations are kept for completing a station and for ceremony day.

## Tech choices

**6. Why Next.js and three.js?**
The brief suggests Next.js or Django and requires three.js for 3D. We use Next.js 15 (App Router) with React 19 and TypeScript, three.js via react-three-fiber for the stadium and walking avatar, and Tailwind 4 for styling. The site is a **static export**, so pages are plain files on a CDN with no server rendering cost.

**7. Why is there no database?**
The organisers gave us JSON files, and we kept them as the source of truth: stations, graduates, colleges, stadium, transport. Only two things need a server, the family messages and tester feedback, and those are stored in Cloudflare Workers KV behind a small Worker API (`journey/worker/index.ts`).

**8. How hard is it to plug into the real KFUPM site?** *(system design 10%)*
- **Content:** all content is data in `journey/public/data/*.json`. Change a date or a college in `stations.json` and the site follows, no code change. That is the brief's own "high score" test.
- **Ticketing:** screens talk only to a `TicketProvider` interface (`lib/ticketing.ts`). A real Vibook provider replaces the demo one without touching any screen.
- **Graduate data:** swap `mock_graduates.json` for a call to the registrar's API that returns the same fields.

**9. How do you handle Arabic and RTL?**
Arabic RTL is the default, in Saudi dialect ("وين", not "أين"), and wording overrides live in `voice.json`. An English toggle flips the whole layout to LTR, including the direction of swipe and arrow keys. Dates and times are always Riyadh time.
If pushed: a few 3D labels and cards are still Arabic in English mode; it's tracked in issue #40.

## Performance, devices, accessibility

**10. Will it run on a mid-range phone on a slow network?** *(devices 15%)*
- About 340 KB of compressed JS on first load. Each data file is under 5 KB gzipped.
- three.js loads only when a 3D station opens.
- Before turning 3D on we check for WebGL, Data Saver and device memory, and fall back to a 2D SVG stadium. Users can also switch between 2D and 3D themselves.

**11. What did you test on?**
Phones at 375px wide, a tablet and a desktop, all on the live link. Testers used the live site and sent notes through the in-app feedback button. Ideas that replaced something that worked shipped as switchable variants (see `/flags/`), so we could compare versions.

**12. Accessibility?**
- Respects `prefers-reduced-motion`: no loader delay, confetti or haptics.
- Nothing smaller than 13px, and contrast follows the KFUPM palette.
- Real buttons and radio groups with ARIA labels; every 3D view has a 2D equivalent.
- Sound can be muted from the header.
Next steps: a full screen-reader pass and a keyboard path through the 3D view.

## Data and privacy

**13. Where is the graduate's data stored?**
In their own browser (localStorage); the onboarding screen says "بياناتك تنحفظ في جهازك بس." The server holds only family messages (graduate ID, guest's first name, up to 280 characters) and anonymous tester feedback. No national IDs, no passwords, no tracking.

**14. Isn't picking your name from a list insecure?**
It's fine for a demo on mock data. We built a variant, `secure-login`, that uses university ID plus a one-time code instead. The real deployment would use KFUPM single sign-on, and the graduate record would come from the registrar.

**15. The admin page has a code. Is it secure?**
No, and the code says so: it's a soft gate on a static site, there to keep casual visitors out of a read-only demo view. The production version would sit behind KFUPM SSO with roles for the deanship.

**16. Could someone forge a guest ticket?**
In the demo, ticket data is encoded into the link, so the scanner can read it offline. In production the QR would carry a signed token, checked against the issuing service, with single use enforced at the gate.

## Cost, scale, adoption

**17. What does it cost to run?**
Nothing today. It runs on Cloudflare Workers' **free plan**: static assets are served from the edge, and the Worker plus KV handle messages and feedback. On the free plan, static asset requests aren't billed, and the Worker allows 100,000 requests a day, far more than about 3,000 graduates and their families need.

**18. What happens on ceremony night when everyone opens it at once?**
Pages are static files cached at Cloudflare's edge, so traffic doesn't hit a server. The only dynamic call is reading the family messages when Wrapped opens, a single KV read per graduate. If the free tier were ever a concern, Workers Paid is $5 a month, but our numbers don't need it.

**19. How would KFUPM actually adopt it?**
The brief says the best ideas go into the real Batch 57 site, and that's how we built it:
1. Plug in the real data (same JSON fields, or an API that returns them).
2. Switch the ticket adapter to real Vibook.
3. Put admin and login behind SSO.
4. Hand over the repo: the README explains running it in two commands.

**20. Who maintains the content each year?**
Whoever edits the JSON files: dates, gates and wording are data, not code. The admin view already shows the station timeline. The next step is an editor so the deanship can change it without touching files.

## Process and next steps

**21. How did you build so much in three days?**
- A shared GitHub workflow: issues, branches and reviewed PRs, never pushing to main.
- AI coding assistants for implementation speed, with every change reviewed by a human.
- Tester notes from the live site went straight to a team board, and replacements shipped behind flags so we could compare old and new.

**22. What would you build next?**
- KFUPM SSO and the registrar API.
- Real Vibook issuing with signed QR codes.
- Push or WhatsApp reminders before each deadline.
- One 3D campus map for parking, buses and gates (issue #32).
- A deanship content editor.
- The visitor journey, one of the three portal parts outside the hackathon scope: the guest ticket and the family message are its first pieces.

**23. What was the hardest part?**
Making the 3D stadium useful on a phone, not just pretty. That meant matching the organisers' seating plan (women's sections in the north, colleges in march order, student entrance in the east) and keeping it smooth on mid-range devices, with a 2D fallback.

**24. What's mocked?**
- The graduate list (organisers' mock data).
- Vibook ticketing: it looks and flows like the real thing, but it's simulated in the browser.
- Dates: from the organisers' sample.

Real: the site, the 3D, the Worker API, the family messages, the gate scanner flow and the deployment.

**25. Anything you'd change after testing?**
Testers asked for fewer, merged stations and a calmer intro. We tried merged stations as a variant and testers preferred them separate, so we kept the 11 stations. The calmer intro ships as variants (`calm-intro`, `intro-a` to `intro-e`), switchable at `/flags/`, so the Council can pick based on feedback.
