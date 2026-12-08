# Prompt: one 3D campus and stadium map for the whole graduation journey

Copy everything below the line into the coding agent. It assumes the agent can read and edit the repo `TheHyperDonut/kfupm-graduate-journey` (GitHub issue #32).

---

You are working in the repo `TheHyperDonut/kfupm-graduate-journey`, a phone-first Arabic web app for KFUPM's Batch 57 graduation (KFUPM is King Fahd University of Petroleum and Minerals, in Dhahran, Saudi Arabia). It is our entry to a university hackathon that is judged today, and the judges open the live site on their phones. Read `CLAUDE.md` and `TEAM.md` first, then GitHub issue #32.

## Goal

Replace today's separate, uneven maps with **one good-looking 3D map of the campus and the stadium**, used by every station of the journey that involves a place. Each station only moves the camera and changes what is highlighted. The map should feel like a real place the graduate recognises, and the camera moves should tell the story of the day: arrive, park, take the bus, enter the gate, sit, walk in the procession, leave and meet family.

## What exists now (read these before you start)

- App: `journey/` (Next.js 15 static export, React 19, TypeScript, Tailwind 4, three 0.187, @react-three/fiber 9, @react-three/drei 10). Run it with `cd journey && npm install && npm run dev`.
- 3D stadium: `journey/src/components/stadium/` (`Stadium3D.tsx`, `StadiumView.tsx`, `scene.ts`, `theme.ts`, `Label.tsx`, and the 2D fallback `Stadium2D.tsx`). It has modes `arrival`, `seat`, `march`, `exit` and `gateSeat`, a procession simulation (`marchStream` in `lib/stadium.ts`), follow cams, day and night palettes, and instanced seats and marchers.
- Campus 2D maps: `journey/src/components/visuals/CampusMap.tsx` (parking) and `BusRoute.tsx` (buses).
- Station to visual mapping: `journey/src/components/visuals/StationVisual.tsx`.
- Data (everything comes from data, nothing hard-coded):
  - `journey/public/data/stadium.json`: track, field, stands, stage, VIP, seating zones, screens, points, `march_route`, gates, exits, buildings, parking, gathering, `entry_path`.
  - `journey/public/data/transport.json`: lots and bus stops by gender and residency.
  - `journey/public/data/colleges.json`: college colours and march order.
  - `journey/public/data/stations.json` and `mock_graduates.json`: the organisers' files. **Never edit them.** Wording overrides go in `voice.json`.
- Organisers' references in `brief/مرفقات المسار التقني.zip`: seating plan V5, the gate map, a stadium photo, the procession route and line-up images, the vehicle entry and exit plans, and the Batch 56 bus plan. Match the real layout from these.
- WebGL check: `journey/src/lib/webgl.ts` (`canUse3D()`); devices without 3D get a 2D fallback.
- Feature flags: `journey/src/lib/flags.ts` (`useFlag`, `?ff=name` to turn on, `?ff=-name` to turn off, toggles on `/flags/`).

## The ceremony facts (get these right)

- The ceremony is in the university stadium. The stage is at the west end of the field. Graduates sit by college in front of the stage, and guests sit in the stands.
- **It is a procession (مسيرة) only. Nobody goes up on the stage and no certificates are handed out.** Each college walks its route past the front of the stage in its turn, then returns to its seats.
- Men and women graduate in separate ceremonies, so never show both in one scene.
- Graduates park in their assigned lot or take a bus, enter through their gate, gather, sit, march, then leave through their exit and meet family outside.

## What to build

1. **One scene, many shots.** Build a single `CampusScene` covering the stadium and its surroundings: parking lots, bus stops and roads, gates, the gathering area and nearby buildings. Every station renders the same scene with a different **shot**, which sets the camera position, target, highlighted objects, route line and labels. Suggested shots:
   - `parking`: wide top-down view, then ease toward the graduate's lot.
   - `buses`: the route from the lot or stop to the stadium.
   - `gate`: closer view of the graduate's gate and the walking path to the gathering area.
   - `seat`: into the stands, ending on the graduate's college zone and seat.
   - `march`: the procession, a follow cam on the graduate's college walking past the stage, then back to the seats.
   - `exit`: from the seat to the exit and the family meeting point.
2. **Camera choreography.** Smooth, eased moves of 1–2.5 s between shots, with no jumps. The user can orbit, pan and pinch, and a "رجّعني" button returns to the shot. Respect `prefers-reduced-motion` with cuts instead of flights.
3. **The look.**
   - Flat, clean and architectural: sand-coloured buildings, palms, lane markings, the green field, low-poly but tidy.
   - KFUPM palette: green `#008540`, petrol `#003E51`, gold `#DAC961` used sparingly, sand neutrals.
   - The graduate's college colour highlights their lot, route, zone and marchers.
   - No bloom, glows or heavy post-processing. Soft shadows are fine.
   - Arabic labels, 13px minimum, rendered as in `Label.tsx`.
4. **Real geography.**
   - Base the campus layout on OpenStreetMap building footprints and roads around the KFUPM stadium. Bake them into a small static JSON in `journey/public/data/`, and credit "© OpenStreetMap contributors" on the map.
   - Satellite imagery is optional. Only use a source whose licence allows it in a public web app without a paid key. Do not use Google tiles.
   - Do not copy anyone else's 3D campus model.
   - If fetching OSM data needs a download, say exactly what and how big before doing it.
5. **Reuse and keep data-driven.** Keep reading positions from `stadium.json`, `transport.json` and `colleges.json`, extending them when needed. Reuse the procession simulation and instanced seats and marchers from `Stadium3D.tsx`, and don't throw away what works.
6. **Performance.** It must stay smooth on a mid-range Android phone:
   - cap dpr at 1.5
   - instance repeated objects
   - lazy-load the scene only on stations that need it
   - keep the first page load unaffected

   Keep the 2D fallback working when `canUse3D()` is false.
7. **Ship behind a flag.** Use the flag `campus-3d`, registered in `lib/flags.ts` with `issue: 32`. With it on, the parking, buses, gate, seating, procession and exit stations use the new scene. With it off, today's maps stay. Then we compare on the live site.

## Rules

- Branch `thehyperdonut/32-campus-3d`, PR with `Closes #32`. Never push to `main`.
- Before the PR, run `cd journey && npx tsc --noEmit && npx eslint src --max-warnings=0 && npm run build`. Stop the dev server before building.
- No new paid services, API keys or secrets. Hosting is the Cloudflare free plan.
- No emojis. UI copy in Saudi-dialect Arabic, short.
- In the PR description, include screenshots of each shot at 375px wide and on desktop, and say what you could not verify.

## Done when

`/?ff=campus-3d&unlock` shows one consistent 3D campus and stadium across the parking, buses, gate, seating, procession and exit stations. The camera flies smoothly between shots, the graduate's lot, gate, zone and college are highlighted, and the procession passes in front of the stage without going up. `/?ff=-campus-3d` keeps today's maps.
