# Spec: onboarding and welcome animation (several designs to choose from)

**Short version:** design and build **at least 4 different animations** (more is welcome) for the banner at the top of two screens in a graduation web app. Each design is one self-contained React component with the same props. We will put them all live behind switches, try them on real phones, and pick one. Go wide: different concepts, styles and techniques, not colour swaps of one idea.

The rest of this file gives you everything you need to know to do that well.

---

## 1. The product

**What it is.** "رحلة الخريج الرقمية" (The graduate's digital journey) is a phone-first web app for the graduating class (Batch 57) of **KFUPM**, King Fahd University of Petroleum and Minerals in Dhahran, Saudi Arabia. It walks each graduate through everything between now and the ceremony on 15 April 2027, one "station" at a time: gown pickup, rehearsal, invitations for family, parking and buses, the gate, their seat, the march across the stage, and a "Wrapped" style recap at the end.

**Why it exists.** It is our entry to the university's graduation hackathon; we are going for first place. The judges are university staff. They open the live link on their own phones and judge polish, clarity, and how much it feels made for KFUPM graduates. The first thing they see is onboarding, so this animation is literally the first impression.

**Who uses it.** Saudi university graduates (around 22 to 25 years old, men and women, separate ceremonies), and sometimes their parents. Arabic first, right-to-left; there is an English toggle. Most open it on a phone, often a mid-range Android.

**Tone.** Warm, proud, calm, a bit playful, never childish. Saudi dialect in copy (e.g. "يلّا نبدأ", "وين"). Think of the feeling of "I made it, my family is proud", not a party flyer.

---

## 2. Where the animation lives

It is a banner inside a white card at the top of two screens. The page column is at most 576 px wide (`max-w-xl`) with 20 px side padding, so the banner is **about 335 px wide on a 375 px phone and at most 536 px wide on desktop**, always at a **9:5 aspect ratio** (about 335 x 186 px on a phone). The card has a 1 px border (`#DDE1E6`) and 8 px rounded corners and clips its content.

### Screen 1: onboarding (stage `arrive`)

```
┌───────────────────────────────┐
│ AppBar: KFUPM logo · Batch 57 │
├───────────────────────────────┤
│ [<]  ▬▬▬  ▬▬▬  ▬▬▬  ▬▬▬         │  progress bar (hidden on the intro)
│      الجنس الكلية الدرجة الاسم     │
│ ┌───────────────────────────┐ │
│ │                           │ │
│ │     YOUR ANIMATION        │ │  9:5 banner
│ │                           │ │
│ └───────────────────────────┘ │
│ حفل تخرج الدفعة 57 · 15 أبريل   │
│ رحلتك حتى المنصة               │  big title (intro only)
│ كل اللي يخصك، في وقته.          │
│ أربعة أسئلة بس.                │
│ [        يلّا نبدأ        ]     │
└───────────────────────────────┘
```

The questions (one per screen, each answered with a tap on a big option card):

| `step` | Screen | What the user just told us |
|---|---|---|
| 0 | Intro: title, one line, "يلّا نبدأ" button | nothing yet |
| 1 | Q1: الجنس (man or woman) | nothing yet |
| 2 | Q2: الكلية (college, 6 options with colour pennants) | gender, so `female` is now real |
| 3 | Q3: الدرجة (bachelor, master, PhD) | college, so `color` is now real |
| 4 | Q4: الاسم (pick your name from a list) | degree |

After the name is picked, onboarding ends and the welcome screen opens (that is the "graduate" moment). So in `arrive`, the banner should read as "almost there, one more answer each time" and peak at step 4, leaving the big payoff for the welcome screen.

Important behaviour:
- **`step` can go down.** There is a back button, so 3 → 2 must animate sensibly too.
- **`female` and `color` change mid-flow.** Before Q1 is answered, `female` is `false` as a default, not a real answer; before Q2 is answered, `color` is `undefined`. Design so the "unknown" state looks intentional (neutral or brand green), and the moment the real value arrives can be a small, nice beat. Example: the sash takes on the college colour right after they pick their college.
- **Taps are quick.** A tap selects an option and the screen advances 140 ms later. The whole onboarding can take under 15 seconds, so a step animation must read in well under a second and must not queue up or lag behind.
- A test variant (`merged-transport`) adds a fifth question (residence), so **`step` can reach 5**. Clamp at 4, or handle 5 gracefully.

### Screen 2: welcome (stage `graduate`)

```
┌───────────────────────────────┐
│ ┌───────────────────────────┐ │
│ │     YOUR ANIMATION        │ │  plays once on mount
│ └───────────────────────────┘ │
│ ✓ حيّ الله خريجنا               │  appears at about 3 s
│ ألف مبروك يا محمد              │  big heading, pops in at 3 s
│ │ من أول يوم دخلت فيه البوابة…   │  three warm lines, from 3.3 s
│ │ سهر ومشاريع واختبارات…        │
│ │ أهلك بيفتخرون فيك…            │
│ [ countdown to the ceremony ] │  from 4 s
│ [ college · zone · gate … ]   │
│ [      افتح رحلتي      ]        │
└───────────────────────────────┘
```

The page text is timed around the animation: **your climax should land at about 3 s**. At that moment call `onDone()`. The page then fires a brand-coloured confetti burst from both screen edges and plays a sound, so **you do not need big confetti of your own** (a small in-banner flourish is fine). If `onDone` never comes, the page fires confetti at 7 s anyway as a backstop. After the climax the banner should settle into a calm final state that can sit on screen for a long time.

The same `arrive` banner at `step` 0 is also used on a sign-in screen for one test variant, so step 0 must look good as a standalone idle state.

---

## 3. What exists today, and why we want alternatives

1. **3D walk (current default):** a small 3D student walks toward the KFUPM water tower, one stride per answer; in `graduate` they walk behind the tower casual and come out in the bisht or gown, then cheer with confetti. Built with three.js. Feedback: some like it; on weaker phones it can stutter, and it takes a moment to load.
2. **2D SVG version (fallback when WebGL is missing):** the same idea, flat. Feedback: the team found it ugly.
3. **"Calm intro" card (test variant):** a dark petrol card with four octagon icons that fill in green as you answer. Feedback: clean, but static and a bit plain.

So we are open to anything that looks better, loads instantly, and runs smoothly on a mid-range phone. Not required: the campus, the tower, a walking person, or any specific scene.

---

## 4. Directions to spread your designs across

Pick any, mix, or invent your own. Make each design clearly different from the others.

- **Illustrated character:** a student going from casual to graduate, flat 2D (SVG and framer-motion) or simple 3D.
- **Abstract or geometric:** shapes, lines or a pattern that builds as the questions get answered; graduation told through form and colour, no people. The octagon (KFUPM's brand shape) is a natural motif.
- **Typographic:** Arabic words or numbers as the main visual, big and bold and animated, e.g. "57", "2027", "خريج", "خريجة", "المنصة".
- **Object-led:** one hero object, e.g. a cap and tassel (the tassel moving across on graduation), a certificate scroll unrolling, bisht fabric with gold trim, an invitation ticket, a medal.
- **Path or map:** a route from the gate to the stage that draws itself as you progress, ending on the stage.
- **Something we have not thought of.**

Ideas that tend to work here: one clear focal point (the banner is small), big simple shapes, motion with spring physics, and a visible link between "answered a question" and "something moved forward".

---

## 5. Cultural details (get these right)

If a design shows people:
- **Men:** white thobe; black bisht (a loose, open cloak) with a trim in the college colour and a thin gold edge; **white** shmagh or ghutra (head cloth) held by a black agal (cord ring). **No red shmagh**: the ceremony dress code forbids it.
- **Women:** black gown; college-colour sash; black hijab covering all hair; black graduation cap with a gold tassel.
- Men and women graduate in separate ceremonies, so never show them together in one scene.
- Keep people respectful and natural: simple friendly faces (two eyes is fine), no caricature, no exaggerated features.

If a design draws the KFUPM water tower (the campus icon): sand-coloured concrete; a fluted shaft of constant width for about two thirds of its height, then flaring concavely into a wider top with a notched, crenellated crown. Not a generic castle or lighthouse. Campus buildings are sand-coloured arcades with tall pointed arches; date palms fit.

---

## 6. College colours (`color` prop)

| College | Colour |
|---|---|
| Engineering and Physics | `#FC4D0F` (orange) |
| Computing and Mathematics | `#97A5B9` (grey-blue) |
| Business | `#00497A` (navy) |
| Design and Built Environment | `#674838` (brown) |
| Chemicals and Materials | `#FFB92A` (amber) |
| Petroleum and Geosciences | `#981B32` (maroon) |
| Not chosen yet (default) | `#008540` (KFUPM green) |

Every one of these must read well in your design, including the light grey-blue, the amber, and the dark navy and brown on dark backgrounds.

---

## 7. Design rules (strict; the judges know the KFUPM brand)

- **Palette (KFUPM Identity Guideline v3):** green `#008540`, forest `#00573F`, petrol `#003E51`, gold `#DAC961` (sparingly, as an accent), plus tinted neutrals: page `#F2F4F8`, sky `#E5EDF0`, mist `#E6F3EC`, sand `#F6F2E9`, line `#DDE1E6`, ink `#21272A`, ink-2 `#3F4A50`, ink-3 `#66727A`. Never pure black on pure white.
- **Flat.** Flat fills, at most hairline outlines. **No gradients, no glows, no glassmorphism, no heavy shadows, no gradient text.** (Soft lighting inside a 3D scene is fine; no bloom.)
- **One decorative shape:** the octagon, or a rectangle with its corners cropped at 45°. In the app these are CSS classes you may use: `.chamfer` (8 px cropped corners; `.chamfer-sm` 5 px, `.chamfer-lg` 14 px) and `.pennant` (only the bottom corners cropped). The only gradient in the whole app is `.brand-stripe`, a 4 px stripe (gold, green, lime, gold) you may put at the bottom edge.
- **No emojis.** If you need icons, draw them or use simple shapes.
- **Text, if any:** Arabic, Saudi dialect, very short, **13 px or larger**. The app font is IBM Plex Sans Arabic, already loaded; use the Tailwind `font-sans` class or `font-family: var(--font-plex)`. Prefer little or no text, since the page around the banner already has text.
- Tailwind 4 colour classes exist for all palette names: `bg-green`, `bg-petrol`, `bg-gold`, `bg-forest`, `bg-sky`, `bg-mist`, `bg-sand`, `text-ink`, `border-line`, and so on.

---

## 8. Contract (every design must match)

```tsx
"use client";
export interface GradWalkProps {
  stage: "arrive" | "graduate";
  step?: number;       // arrive only: 0 = intro, 1..4 = question currently shown (may be 5; may go down)
  female?: boolean;    // default false; only real from step 2 on
  color?: string;      // college colour, hex; undefined until chosen -> use "#008540"
  onDone?: () => void; // graduate only: call once when the climax lands (~3 s)
}
export default function IntroX(props: GradWalkProps): JSX.Element;
```

- **Size:** fill the parent's width at a 9:5 aspect ratio (`className="aspect-[9/5] w-full overflow-hidden"` on the root). No fixed pixel widths; scale contents with the box (SVG `viewBox`, or percentages).
- **Accessibility:** purely decorative, so put `aria-hidden="true"` on the root.
- **Reduced motion:** if `prefers-reduced-motion` is set (framer-motion's `useReducedMotion()`), show the final state with no movement, and in `graduate` call `onDone()` right away.
- **`onDone` exactly once,** even if the parent re-renders or passes a new function each render. Keep it in a ref, fire it from a timer or animation end, and clear the timer on unmount. React Strict Mode mounts twice in development, so guard against double calls.
- **No flash on mount:** the first frame should already look composed (no blank box or layout jump). The `graduate` stage may start from a deliberate "before" state.
- **Client only:** the app is a Next.js 15 static export. Don't touch `window` or `document` during render; do it in `useEffect`.
- **Clean up** every timer, animation frame, listener and WebGL context on unmount. The banner unmounts and remounts often.

---

## 9. Technical limits

- **Already installed, use freely:** `react` 19, `framer-motion` 15, `three` 0.187, `@react-three/fiber` 9, `@react-three/drei` 10, Tailwind CSS 4.
- **No new packages.** No external files: no images, fonts, videos, Lottie JSON, audio, or network calls. Inline SVG, CSS, or code-generated geometry only.
- **Performance target:** smooth 60 fps on a mid-range Android phone (about 4 GB RAM); nothing heavy on the main thread; visible within the first frame. Prefer SVG, CSS and framer-motion. Use WebGL only if the idea really needs it, and then:
  - Keep the scene small (about 30 meshes or instanced groups), cap pixel ratio at 1.5, and don't enable post-processing.
  - Wait 2 or 3 frames before starting time-based motion (the first frames after shader compile are slow).
  - Clamp frame delta (e.g. `Math.min(dt, 0.1)`) so a slow frame doesn't teleport things.
  - Assume WebGL may be unavailable: we only mount a 3D design where our `canUse3D()` check passes, and fall back to another design otherwise. So a 3D design should not be your only strong one.
- **RTL:** the page is `dir="rtl"`. If your layout has a direction (progress left to right, someone walking), decide on purpose; progress flowing right to left usually reads as "forward" for Arabic readers.

---

## 10. Deliver

1. One file per design: `IntroA.tsx`, `IntroB.tsx`, `IntroC.tsx`, ... each with the default export above. **No imports between them**; copy any shared helper into each file.
2. For each design: a short name (two or three words) and one or two sentences on the idea, and whether it uses WebGL.
3. Optional: if you see a better concept that breaks a rule above, include it as an extra and say which rule it breaks and why.

## 11. Acceptance (each design)

- `arrive`: steps 0 to 4 each give one clear, visible advance; going back works; changing `step` mid-motion continues smoothly; the unknown-to-real changes of `female` and `color` look intentional.
- `graduate`: plays once, peaks at about 3 s, calls `onDone()` exactly once, then rests in a calm final state.
- Uses `color` meaningfully; respects `female` wherever people are shown; dress code correct.
- Looks right at 335 px and at 536 px wide; no layout shift; works inside an RTL page.
- Reduced motion shows the final state.
- Follows the design rules: flat, KFUPM palette, no emojis, nothing under 13 px.
- Smooth on a mid-range phone.

## 12. How to preview it yourself (optional)

A minimal harness, dropped into any React + Tailwind page:

```tsx
const [step, setStep] = useState(0);
const [female, setFemale] = useState(false);
const [color, setColor] = useState<string | undefined>();
const [run, setRun] = useState(0);
return (
  <div dir="rtl" className="mx-auto max-w-xl p-5 space-y-4">
    <div className="rounded-lg border border-[#DDE1E6] bg-white overflow-hidden">
      <IntroA stage="arrive" step={step} female={female} color={color} />
    </div>
    <button onClick={() => setStep((s) => Math.max(0, s - 1))}>back</button>
    <button onClick={() => setStep((s) => Math.min(4, s + 1))}>next</button>
    <button onClick={() => setFemale((f) => !f)}>toggle female</button>
    <button onClick={() => setColor("#981B32")}>pick college</button>
    <div key={run} className="rounded-lg border border-[#DDE1E6] bg-white overflow-hidden">
      <IntroA stage="graduate" female={female} color={color ?? "#008540"} onDone={() => console.log("done")} />
    </div>
    <button onClick={() => setRun((r) => r + 1)}>replay graduate</button>
  </div>
);
```

---

## Appendix: links on the live site (team reference)

Live: https://kfupm-grad-journey.kfupmtm.workers.dev

| Link | What it does |
|---|---|
| `/` | The journey as of today |
| `/?unlock` | Opens every station without finishing the ones before it. `/?unlock=0` locks again |
| `/?date=2027-04-05T10:00` | Jump to a moment (Riyadh time): robe pickup |
| `/?date=2027-04-14T18:00` | Rehearsal day |
| `/?date=2027-04-15T16:00` | Ceremony day: arrival and gathering |
| `/?date=2027-04-15T20:30` | During the ceremony: the march |
| `/?ff=calm-intro` | Still card instead of the 3D walk (onboarding and welcome) |
| `/?ff=lean` | Hides the College Cup and its trivia, and the robe album |
| `/?ff=secure-login` | Student ID plus one-time code instead of the names list |
| `/?ff=merged-stations` | Robe in one station; gate and seat on one map |
| `/?ff=merged-transport` | Parking and buses on one page, by gender and residency (adds a fifth onboarding question) |
| `/?ff=a,b` | Several flags at once. `/?ff=-name` turns one off. Choices are remembered on that phone |
| `/flags/` | Toggle switches for every flag, plus a share link |
| `/feedback/` | Team board of tester notes (team code `kfupm57`) |
| `/admin/` | Read-only organiser dashboard (team code `kfupm57`) |
| `/scan/` | Gate scanner: camera reads a guest QR and marks them arrived |
| `/ticket/?t=...` | A guest's invitation page (opened from the WhatsApp link) |

Combine freely, e.g. `/?unlock&date=2027-04-15T20:30&ff=lean`. To see onboarding again, use "عدّل بياناتي" in the menu (or clear the site's storage). Language: the English button in the top bar.
