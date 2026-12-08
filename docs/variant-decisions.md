# Variant decisions (issue #35)

Each variant below ships behind a flag in `journey/src/lib/flags.ts` and keeps the original code path, so the team can compare both on the live site (`/?ff=name`, `/?ff=-name`, or the toggles at `/flags/`). Before judging, pick a winner per flag and delete the other path, so the repo has no unused code.

This doc does not delete anything. It lists what each flag changes, the files involved, what testers said, a recommendation, and the exact steps to remove the losing path.

## What the feedback board says

Board read on 8 Dec 2026: 28 notes, from 7 Dec 16:49 to 8 Dec 12:23 UTC.

**No note was sent with any variant turned on.** The `flags` field is empty on all 28, so the board has no side-by-side verdicts. What it does show is which tester request started each variant, and how testers judged the original that the variant replaces. The verdicts below are built from that and are marked as such.

| Flag | Issue | Tester request that started it | Notes about the original path | Head-to-head notes |
|---|---|---|---|---|
| `merged-stations` | #16 | "Merge the robe appointment and robe pickup into one station" and "merge the gate and the seat, and fix the map" (both 7 Dec) | none beyond the requests | 0 |
| `merged-transport` | #17 | "Make parking and the bus stops one page that shows my lot and my nearest stop; lots depend on gender and on living on campus" (7 Dec), and "the parking map should show where the lot is, the bus map the closest stop" (7 Dec) | 1 note asks for one map from parking to the stop | 0 |
| `calm-intro` | #31 | "Onboarding is just not it ... the walking animation is chopped ... drop it and replace it, hotswap it" (8 Dec) | 3 notes call the 3D walk/tower ugly or wrong (7 and 8 Dec) | 0 |
| `lean` | #10 | Trim to the core journey | 1 note: "too many redundant UI elements ... distracting our users" (7 Dec) | 0 |
| `secure-login` | #12 | "Names should not show up, what is stopping me from larping as another student" (7 Dec) | 2 notes (7 Dec and 8 Dec) call the name dropdown a major problem | 0 |

## Per flag

### `merged-stations` (#16)

**What it changes.** Two pairs of stations from `stations.json` become one station each, without editing the organisers' file: robe appointment + robe pickup become `gown`, and gate + seating become `gate-seat`. The merged station keeps `merged_from`, so progress and "done" still line up when the flag is turned off.

**Files.**
- `journey/src/lib/variants.ts`: the `if (flags["merged-stations"])` block
- `journey/src/lib/mergeStations.ts`: `mergeInto`, `isDone`, `toggleDoneIds` (shared with `merged-transport`)
- `journey/public/data/voice.json`: `variants.gown`, `variants["gate-seat"]` (copy for the merged stations)
- `journey/src/lib/data.ts`, `journey/src/lib/types.ts`: `variantCopy` (loads `voice.json` → `variants`)

**Verdict.** Testers asked for both merges outright. No note argues for separate stations.

**Recommendation: keep the merge (make it the default).** Fewer, fuller stations fit the "short copy" rule, and the brief's seating station gets a single gate-to-seat map.

**Deletion steps (merge wins).**
1. `lib/variants.ts`: remove `if (flags["merged-stations"])` and keep its body unconditionally.
2. `lib/flags.ts`: delete the `"merged-stations"` entry.
3. Check `/?date=` deep links and `?unlock` still open the merged stations.

**Deletion steps (separate stations win).**
1. `lib/variants.ts`: delete the `merged-stations` block and the `copy` helper if `merged-transport` is gone too.
2. `public/data/voice.json`: delete `variants.gown` and `variants["gate-seat"]`. If `variants` is then empty, also drop `variantCopy` from `lib/data.ts` and `lib/types.ts`.
3. `lib/flags.ts`: delete the entry.
4. If both merge flags lose, delete `lib/mergeStations.ts` and `lib/variants.ts`, and in `components/Journey.tsx` replace `useStations` with the plain localized `data.stations.stations` list and `isDone` / `toggleDoneIds` with a plain id check.

### `merged-transport` (#17)

**What it changes.** Parking and buses become one `transport` station. Onboarding gains a "do you live on campus?" step, and the station shows your lot (by gender and residency) and the nearest bus stop to it, from `transport.json`.

**Files.**
- `journey/src/lib/variants.ts`: the `if (flags["merged-transport"] && data.transport)` block
- `journey/src/components/Onboarding.tsx`: `askResidence`, the `residence` step, `ob.lead5`
- `journey/public/data/transport.json`, `journey/src/lib/resident.ts`
- `journey/src/components/visuals/TransportVisual.tsx`, `journey/src/lib/stationDetails.ts`: read `transportGroup` / residency
- `journey/src/components/App.tsx`: `useResident()` override on the profile
- `journey/src/lib/mergeStations.ts` (shared with `merged-stations`)

**Verdict.** Two separate testers asked for exactly this, and one points out that the lots depend on gender and residency, which the original pages ignore.

**Recommendation: keep transport merged.** It is more correct, not only shorter.

**Deletion steps (merge wins).**
1. `lib/variants.ts`: keep the transport block, drop the flag check (keep `&& data.transport`).
2. `components/Onboarding.tsx`: replace `askResidence` with `true`, then simplify: `path` is always the residence path, drop `BASE_PATH` if unused, and always pass `resident`.
3. `lib/flags.ts`: delete the entry.

**Deletion steps (separate pages win).**
1. `lib/variants.ts`: delete the transport block.
2. `components/Onboarding.tsx`: delete `askResidence`, the `residence` step, `resident` state and the `ob.lead5` string in `lib/i18n.ts`.
3. Remove residency from `App.tsx` (`useResident`), `lib/stationDetails.ts`, `components/visuals/TransportVisual.tsx`; then delete `lib/resident.ts`, `public/data/transport.json`, the `transport` loader in `lib/data.ts`, the transport types in `lib/types.ts`, and the `transport` block in `public/data/en.json`.
4. `lib/flags.ts`: delete the entry. See `merged-stations` step 4 if both merges lose.

### `calm-intro` (#31)

**What it changes.** Onboarding, the secure login and the final "مبروك" screen show a still card in the college colour instead of the walking graduate (3D where WebGL works, flat SVG elsewhere).

**Files.**
- `journey/src/components/ui/GradWalk.tsx`: `const calm = useFlag("calm-intro")` and the early return
- `journey/src/components/ui/CalmIntro.tsx` (calm path only)
- `journey/src/components/ui/GradWalk2D.tsx`, `journey/src/components/ui/GradWalk3D.tsx`, `journey/src/lib/webgl.ts` (walk path only)
- Callers, unchanged either way: `Onboarding.tsx`, `SecureLogin.tsx`, `Welcome.tsx`

**Verdict.** The walk is the most criticised thing on the board: three notes call the tower wrong, the character broken and the animation choppy, and one asks to "hotswap it". Nobody praised it.

**Recommendation: calm wins**, unless the 3D campus work being built in parallel replaces the intro with something stronger. Check that first.

**Deletion steps (calm wins).**
1. Replace the body of `GradWalk` with `return <CalmIntro {...props} />`, or point the three callers at `CalmIntro` and delete `GradWalk.tsx` (move the `GradWalkProps` type into `CalmIntro.tsx`).
2. Delete `GradWalk2D.tsx`, `GradWalk3D.tsx` and `lib/webgl.ts` (only `GradWalk.tsx` imports it; the stadium has its own `canUse3D` in `StadiumView.tsx`). Confirm with `git grep -n webgl journey/src`.
3. Run `npx tsc --noEmit`; then `npm run build` to confirm the three.js chunk for the walk is gone.
4. `lib/flags.ts`: delete the entry.

**Deletion steps (walk wins).** Delete the `calm` line and early return in `GradWalk.tsx`, delete `CalmIntro.tsx`, delete the flag entry.

### `lean` (#10)

**What it changes.** Hides the College Cup (the cup sheet in `Journey.tsx` and its tile in the menu) and the robe album under the robe pickup station.

**Files.**
- `journey/src/components/Journey.tsx`: `lean`, the `CollegeCup` sheet and import
- `journey/src/components/MenuSheet.tsx`: `lean`, the `cup` tile and the 1/2-column switch
- `journey/src/components/StationCard.tsx`: `lean`, `showAlbum`, the album block and the `RobeAlbum` import
- Lean-off path only: `components/competition/CollegeCup.tsx`, `components/competition/cupData.ts`, `components/album/RobeAlbum.tsx`, `components/album/albumData.ts`

**Verdict.** One tester calls the screens crowded with redundant UI. No note asks for the cup or the album, and none mentions either positively.

**Recommendation: lean wins.** The judging criteria reward a clear journey; the cup and album are extras that dilute it and add code judges will read.

**Deletion steps (lean wins).**
1. `Journey.tsx`: delete the `CollegeCup` import, the `lean` line, the cup `<Sheet>`, and `"cup"` from the `social` state type.
2. `MenuSheet.tsx`: delete the `lean` line and the `cup` tile, make the grid `grid-cols-1`, and narrow `onOpenSocial` to `"studio"`.
3. `StationCard.tsx`: delete the `RobeAlbum` import, `albumOpen`, `lean`, `showAlbum`, `albumIsOpen` and the `{showAlbum && ...}` block.
4. Delete `components/competition/` and `components/album/` (cupData imports albumData, so they go together).
5. `git grep -n -i "cup\|album" journey/src journey/public/data` for leftover strings in `i18n.ts`, `en.json` and `voice.json`.
6. `lib/flags.ts`: delete the entry.

**Deletion steps (full version wins).** Delete the three `lean` lines and their conditions, and the flag entry.

### `secure-login` (#12)

**What it changes.** Replaces "pick your name from the list" with student ID plus a one-time code (simulated, shown on screen). Profiles saved without the login do not count while the flag is on.

**Files.**
- `journey/src/components/App.tsx`: `isSecure`, `secure` state, the `verified` check, `<SecureLogin>`
- `journey/src/components/SecureLogin.tsx`, `journey/src/lib/auth.ts` (secure path only)
- `journey/src/components/Journey.tsx`, `journey/src/components/MenuSheet.tsx`: `secure` prop (menu shows "log out" instead of "edit my data")
- `journey/src/components/Onboarding.tsx`: the name list (original path)

**Verdict.** Two testers flagged the name dropdown as a real problem (anyone can pose as anyone). This is the strongest signal on the board.

**Recommendation: secure wins and becomes the default**, or, as #35 suggests, stays a flag that is on by default (`defaultOn: true`, the same mechanism as `feedback-button`) so the demo can still show the quick name picker. If it stays a flag, say so in the README: the real site would sign in through KFUPM SSO, and the OTP screen shows that flow.

**Deletion steps (secure wins outright).**
1. `App.tsx`: drop `isSecure`/`secure` state, always render `<SecureLogin>`, and keep the `stored.verified` check unconditionally.
2. `Onboarding.tsx`: remove the name-list step (`name` in the path) if `SecureLogin` already fills the name; check `SecureLogin` hands over the same `Profile` shape.
3. `Journey.tsx`, `MenuSheet.tsx`: remove the `secure` prop; the menu always shows "تسجيل الخروج" instead of "edit my data".
4. `lib/flags.ts`: delete the entry.

**Deletion steps (name list wins).** Delete `SecureLogin.tsx`, `lib/auth.ts`, the `secure` state and prop, and the flag entry.

## Not a variant: `feedback-button`

`feedback-button` (#35) hides the floating "ملاحظة" button. It is on by default so testers keep it. For judging, set `defaultOn: false` in `lib/flags.ts` (one line). Phones that never touched the toggle follow the default; `/feedback/` keeps working either way. After judging, delete the flag or keep it as a tester tool.

## Order of work

1. Decide each flag with the team (the table above).
2. One PR per flag, so each removal is easy to review and revert.
3. After each PR: `cd journey && npx tsc --noEmit -p . && npx eslint src --max-warnings=0 && npm run build`, then click through `/?unlock` and `/?date=2027-04-15T20:30`.
4. Remove the flag's row from `/flags/` by deleting the entry; the page lists whatever is in `FLAGS`.
