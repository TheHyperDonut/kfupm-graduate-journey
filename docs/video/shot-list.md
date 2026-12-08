# Shot list

Base URL: **https://kfupm-grad-journey.kfupmtm.workers.dev** (written as `BASE` below).
Every shot was walked on the live site on 8 Dec 2026 at 375×812. The reference frame for each shot is in [`ref/`](ref/).

- **Phone A** is the graduate's phone: every shot except S6b.
- **Phone B** is the gate staff or family phone: S6b only.

Times are the slots in [script.md](script.md). Record each shot **longer** than its slot (about 2x) and trim in the edit.

## How the date deep link behaves (read before recording)

- `?date=2027-04-15T20:30` sets the app clock (Riyadh time). It stays set until you load another `?date=`.
- The journey opens on the **first open station that is not marked done**, not on the latest one. For example, at `2027-04-15T19:30` a fresh profile opens on **المواقف** (parking), not seating. To show a later station, tap it on the station rail.
- `?unlock` opens every station regardless of date; `?unlock=0` locks them again.
- The bus loader ("الباص في الطريق") shows for about 1.3 s on each full page load. Cut it, or keep one pass of it in S2 as a transition.
- To start onboarding again: menu (☰) → scroll down → **عدّل بياناتي**.

## Shots

| # | Slot | Phone | Open this URL | Do this | Ref |
|---|---|---|---|---|---|
| S1 | 0:00–0:08 | none | none | Title card in the edit: petrol #003E51 background, three questions in white. Optional: a real phone lock screen with a few group-chat notifications. | none |
| S2 | 0:08–0:20 | A | `BASE/?date=2027-03-22T10:00` after **عدّل بياناتي** | Tap **يلّا نبدأ** → **خريج** → **كلية الهندسة والفيزياء** → **بكالوريوس** → **عبدالله البقمي** (first in list). One tap per beat; the 3D character walks between questions. | [01](ref/01-landing.jpg) [02](ref/02-gender.jpg) [03](ref/03-college.jpg) [04](ref/04-name.jpg) |
| S3 | 0:20–0:32 | A | (continues) | Wait for the character to put on the bisht and the text to type in. Scroll slowly to the countdown and the college / seat / gate card. Do **not** tap **افتح رحلتي** yet. | [05](ref/05-welcome.jpg) [06](ref/06-welcome-card.jpg) |
| S4 | 0:32–0:48 | A | `BASE/?date=2027-04-05T10:00` | Opens on **استلام الزي** (station 3). Swipe the station rail left and back. Scroll the card (location, your day, dress code). Tap **خلّصت هالمحطة** to fire the confetti. | [07](ref/07-gown-pickup.jpg) [08](ref/08-confetti.jpg) |
| S5 | 0:48–0:56 | A | (same page) | Tap **غيّر** on the date strip. Drag the slider from March to April; tap **يوم الحفل · الوصول**. Close the sheet. | [22](ref/22-date-picker.jpg) |
| S6a | 0:56–1:06 | A | `BASE/?date=2027-04-10T18:00` | Opens on **الدعوات**. Guest 1: type `أبوي`, tap **ضيف**, phone `0500000000`, tap **أصدر**. The QR ticket with the Vibook mark appears. Tap **واتساب** for a second to show the share sheet, then cancel. | [09](ref/09-invite-ticket.jpg) |
| S6b | 1:06–1:12 | B | `BASE/scan/` | Tap **افتح الكاميرا** and point it at Phone A's QR. Show the guest appearing under **وصلوا**. (Backup: paste the ticket link into the box and tap **افتح**.) | [23](ref/23-scan.jpg) |
| S7 | 1:12–1:24 | A | `BASE/?date=2027-04-15T13:00` | Opens on **الحافلات** (pickup stop → stadium gate). Tap back one station to **المواقف**: show P71 and the campus map. Tap **شوف زحمة يوم الحفل**; in the sim, show Gate 2 queueing, then turn on the QR pass. Or open `BASE/traffic/?t=17:30&compare=1` directly (parameters from `simulation/README.md`; I confirmed `/traffic/` loads but did not test the parameters). | [10](ref/10-bus.jpg) [11](ref/11-parking.jpg) |
| S8 | 1:24–1:46 | A | `BASE/?date=2027-04-15T19:30` | Opens on parking; tap **الجلوس** on the rail. Scroll so the 3D stadium fills the frame. Pinch to zoom and rotate with two fingers to find the orange CEP-MB block. Tap **وصّلني لمقعدي**: first-person walk from Gate 3 to the seat. Optional: tap **ليل** for night mode. | [12](ref/12-seating-3d.jpg) [13](ref/13-seat-walk.jpg) [14](ref/14-seat-walk-2.jpg) |
| S9 | 1:46–2:04 | A | `BASE/?date=2027-04-15T20:30` | Opens on **المسيرة** (if not, tap it on the rail). Scroll to the march sim and let it play: gold marker walks past the front of the stage (nobody goes up on stage), and the stage screen shows **مبروك عبدالله البقمي** with confetti. Then tap **شوف من فوق** for the overhead view. | [15](ref/15-march-mabrook.jpg) [16](ref/16-march-overhead.jpg) |
| S10 | 2:04–2:18 | A | `BASE/?date=2027-04-15T22:45` | Tap **بعد الحفل** on the rail; show the exit route for a second. Scroll down and tap **شوف ملخصك**. Tap the left side to step through: name → **2,986** graduates → family message **«مبروك يا بطل، فخورين فيك · أمي»** → closing card. | [17](ref/17-after.jpg) [18](ref/18-recap-name.jpg) [19](ref/19-recap-stats.jpg) [20](ref/20-recap-family.jpg) [21](ref/21-recap-end.jpg) |
| S11 | 2:18–2:26 | A + laptop | `BASE/?date=2027-04-15T19:30` on both | Phone and laptop side by side, same seating station. Tap **English** in the menu on one of them so both directions show. Optional 2 s insert: `journey/public/data/stations.json` open in an editor. | none |
| S12 | 2:26–2:30 | none | none | End card in the edit: green stripe, `kfupm-grad-journey.kfupmtm.workers.dev`, "الدفعة 57". | none |

## About the family message (S10)

Family messages are stored on the server per graduate, written by a guest on their ticket page (`/ticket/?t=…`, the link the WhatsApp button shares).
عبدالله البقمي already has one from a tester, **«مبروك يا بطل، فخورين فيك · أمي»**, so S10 works on any phone with no setup.
To film it being written: on Phone B open the ticket link from S6a, type a message, and send. It then appears in Phone A's recap.

## Spare shots (B-roll, if time allows)

- 2D stadium: on S8 tap **2D**.
- Avatar studio: top bar person icon → **شخصيتي والزملاء**.
- Invite card for family: menu (☰) → **بطاقة دعوة لعائلتك** → **شارك البطاقة**.
- Calendar export: menu → **أضفها لتقويمك مع تذكير**.
- Help flowchart: **محتاج مساعدة؟** at the bottom (see the overlap note in recording-tips.md).
