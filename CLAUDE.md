some hackathon I need to win first place in please

# Project: KFUPM graduation hackathon (Batch 57, 6–8 Dec 2026), technical track "رحلة الخريج الرقمية"

Goal: first place. Deliverable is a **website / web app** (not a native app): GitHub repo + live link + README.

## Layout
- `journey/` main site. Next.js 15 (App Router, static export `out/`), React 19, TypeScript, Tailwind 4, Three.js via @react-three/fiber.
  - Run: `cd journey && npm install && npm run dev` (http://localhost:3000). Build: `npm run build`. Never build while the dev server is running (it clobbers `.next`).
  - All content is data: `journey/public/data/*.json`. `stations.json` and `mock_graduates.json` are the organisers' files; do not edit them. Saudi-dialect wording overrides live in `voice.json`.
  - Live: https://kfupm-grad-journey.kfupmtm.workers.dev (Cloudflare Workers, free plan only; never enable paid products). Deploy: stop dev, then `npm run deploy`. Tester feedback lands in Workers KV; team board at `/feedback/` (code in `wrangler.jsonc`).
  - Deep links: `/?date=2027-04-15T20:30` (Riyadh time) jumps to any moment.
- `simulation/` campus traffic simulation (Vite + Three.js). `simulation/app/dist/index.html` opens directly.
- Organisers' brief: the two PDFs and the zip at the repo root.

## Design rules (keep these)
- KFUPM Identity Guideline v3: green `#008540`, petrol `#003E51`, gold `#DAC961` used sparingly, tinted neutrals. Official college colours in `colleges.json`.
- Octagon-cropped corners (`.chamfer`, `.pennant`) are the only decorative element. The only gradient is the thin `.brand-stripe`.
- No emojis anywhere. Icons: Phosphor fill weight via `components/ui/Icon.tsx`.
- No glassmorphism, glows, gradient text, or shadow-heavy cards. Flat fills, hairline borders.
- Arabic RTL, **Saudi dialect** ("وين" not "أين"). Short copy. Nothing smaller than 13px.

## Open work
- Ticketing: integrate **Vibook** (vibook.app, Saudi uni/club ticketing, already hosts KFUPM events). It has no public API; contact info@vibook.app / sales@vibook.app. Adapter lives in `journey/src/lib/ticketing.ts`.

## Teamwork
Two people work on this repo, each with their own Claude. Read `TEAM.md` and the open GitHub issues (`gh issue list`) before starting. Claim an issue, work on a branch, and open a PR. Never push to `main` directly.
