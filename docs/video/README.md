# Demo video

Plan for a 2:30 demo video of رحلة الخريج, ready to record.

| File | What it is |
|---|---|
| [script.md](script.md) | Arabic voiceover (Saudi dialect) with English subtitles, timed per shot, plus a map of beats to judging criteria |
| [shot-list.md](shot-list.md) | Exact URL, deep link and taps for every shot, with reference frames |
| [recording-tips.md](recording-tips.md) | Phone setup, recorder settings, order of takes, edit and export |
| [ref/](ref/) | 23 reference frames taken from the live site at 375×812 on 8 Dec 2026 |

## What the brief says about a video

I read all three organiser files (`دليل_المسار_التقني.pdf`, `ملف المسار - رحلة الخريج الرقمية.pdf`, `مرفقات المسار التقني.zip`).

- **No video is required.** There is no length, format, language or upload place for one.
- **Submission** (guide p.3, "متطلبات التسليم"):
  1. the prototype on GitHub in an organised repo, shared with the judges,
  2. a live link that works on phone, tablet and laptop,
  3. Next.js or Django; Three.js is mandatory for 3D.

  "يُقيَّم المشروع من خلال المستودع والنسخة الحية معًا": judges score the repo and the live site together.
- The only "video" in the attachments is the Batch 55 ceremony clip given as stadium reference.
- The guide stresses **no failures during the presentation** ("لا أعطال أثناء العرض"), so a recorded video is a useful backup for the live demo.

So the video is optional. It is worth making as the top of the README, as a backup for the stage demo, and as something judges can rewatch while scoring.

## Judging criteria (guide p.3, track file p.8)

| Criterion | Weight | Question |
|---|---|---|
| تجربة المستخدم (user experience) | 30% | Does the graduate reach everything they need at every station without asking anyone? |
| الواجهة والحركة (interface and motion) | 20% | Is it beautiful and consistent, and does motion help understanding? |
| التوافق مع الأجهزة والأداء (devices and performance) | 15% | Does it run well on phone, tablet and laptop? |
| الإبداع (creativity) | 15% | Did the team add a new idea of real value to the graduate? |
| تصميم النظام (system design) | 10% | Can it be hooked up to the real site? Is content data, not hard-coded? |
| جودة الكود والتوثيق (code and docs) | 10% | Can a new developer run and understand it in minutes? |

## What a human must record

None of this can be done from the browser here, so it's on the team:

- [ ] **Voiceover**: one Saudi-dialect voice reading [script.md](script.md), about 2:30.
- [ ] **Phone A screen recording**: S2, S3, S4, S5, S6a, S7, S8 (three takes), S9, S10. On a real phone, feedback button hidden or cropped.
- [ ] **Phone B screen recording**: S6b, `/scan/` scanning Phone A's QR. Needs a second person.
- [ ] **Camera shot**: S11, phone and laptop side by side on a desk, same station on both.
- [ ] **Edit**: title card (S1), end card (S12), English subtitles, export 9:16 and 16:9 MP4.
- [ ] **Upload**: GitHub release asset or YouTube unlisted (the repo is private: do not post it anywhere public that links to the repo). Then add the link to the README.

The reference frames in `ref/` are stills, not video. They show what each shot should look like.

## Found while walking the site

- The floating **ملاحظة** button covers part of **محتاج مساعدة؟** at the bottom-left on phones. Hide or crop it for recording (see recording-tips.md). Worth fixing before judging.
- The journey opens on the **first open, not-done** station. With a fresh profile at `?date=2027-04-15T19:30` it opens on parking, not seating. The shot list taps the station rail to get around this.
