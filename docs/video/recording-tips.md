# Recording tips

## Device and frame

- **Record on a real phone** (iPhone or Android), not a desktop emulator. The 3D stadium, the swipe rail and the confetti look smoother on device, and the "works on every device" criterion is 15% of the score.
- Portrait, 1080×2340 or the phone's native size. Export the final video at **1080×1920 (9:16)** for the README/phone viewers, plus a **1920×1080 (16:9)** version with the phone centred on a petrol (#003E51) background for the judges' screen.
- For the 16:9 version, put the phone recording in a simple device frame (a rounded rectangle with a thin #E6E8EB border is enough). No drop shadows, no glow (KFUPM identity rules).
- Laptop shot (S11): Chrome at 1440×900, zoom 100%, bookmarks bar hidden.

## Before you press record

1. **Do Not Disturb on**, battery above 50%, clock showing a neat time. iOS: Control Centre → Screen Recording. Android: Quick Settings → Screen recorder, with "show touches" **on** (Developer options → Show taps). iOS can't show taps, so pause half a second before each one.
2. Turn the **sound on**: the app plays small sounds on completion. Turn the phone's microphone **off** in the recorder (the voiceover is recorded separately).
3. Open `BASE` once and let it load fully, so later loads come from cache.
4. Set **light mode** and normal text size on the phone.
5. **Hide the floating "ملاحظة" (feedback) button.** It sits over the bottom-left of every screen and covers part of **محتاج مساعدة؟**. There is no switch for it yet. Options:
   - in the edit, crop or blur the bottom-left corner (it is the same spot in every shot), or
   - record the phone shots from desktop Chrome DevTools device mode (iPhone 14 Pro preset) and run this once in the console:
     `document.querySelector('[aria-label="أرسل ملاحظة للفريق"]').style.display='none'`
6. Start from a clean profile: menu (☰) → **عدّل بياناتي**.

## Order of takes (fastest path)

Record in this order so each take continues from the last state with no resets:

1. **S2 + S3** onboarding and welcome (one take, do it twice).
2. **S4 + S5** gown pickup, confetti, date picker.
3. **S6a** invitations; keep the ticket on screen.
4. **S6b** on Phone B: scan Phone A's QR. A second person holds Phone A.
5. **S7** buses, parking, traffic sim.
6. **S8** 3D stadium. Do three takes: the pinch/rotate is the hardest to get smooth.
7. **S9** march.
8. **S10** recap.
9. **S11** phone + laptop side by side (film with a second phone or a camera, top-down, on a plain desk).
10. **Voiceover** last, in a quiet room or a car, phone 20 cm from the mouth, one take per section.

Total recording time: about 45 minutes. Editing: about 1 hour in CapCut or iMovie.

## Edit

- Cut to the voice, not the other way round.
- Speed up onboarding (S2) to 1.5x; keep S8 and S9 at 1x.
- Subtitles: English at the bottom, white on a petrol bar, 42–48 px tall at 1080p, in the app's own font.
- Transitions: straight cuts only, or the app's own station transitions. No zooms, no spins, no emojis, no gradient titles.
- Music: optional, calm, royalty-free; duck it under the voice and drop it out for S9–S10.
- Export H.264 MP4, 30 fps, about 10 Mbps. Keep it under 100 MB so it fits in the GitHub repo or a release.

## Where it goes

The brief does **not** ask for a video. The submission is the GitHub repo plus the live link (track guide, page 3, "متطلبات التسليم").
Use the video as:

- the top item in the repo README (upload to a GitHub release or YouTube *unlisted*, and link a GIF or thumbnail),
- a backup if the live demo fails on stage (the guide asks for "no failures during the presentation"),
- something judges can rewatch while they score.
