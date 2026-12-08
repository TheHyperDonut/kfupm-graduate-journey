# Graduation Night Traffic Simulation · محاكاة حركة المرور ليلة حفل التخرج

An interactive 3D, agent-based simulation of vehicle, shuttle and pedestrian traffic on the KFUPM campus (Dhahran) on the night of the Batch 57 graduation ceremony (Thursday 15 April 2027, 8:00 PM, University Stadium, Building 36). It covers arrivals from 15:00, the ceremony, and egress until the campus is clear (about 00:30).

It is an add-on to the "رحلة الخريج الرقمية" (the graduate's digital journey) app for station 6 (parking), station 7 (buses) and station 8 (route to the gate): it shows *why* the arrival instructions matter, and it lets organisers test changes before the night.

![Overview](screenshots/01_overview_1730_ar.png)

## Run it

**Zero install (demo):** double-click `app/dist/index.html`. It is one self-contained file (Three.js, map textures, data and the worker are all inlined) and works offline from `file://`.

**Dev server:**

```powershell
cd simulation/app
npm install
npm run dev        # http://localhost:5177
npm run build      # rebuilds dist/index.html
```

Useful URL parameters (for demos and screenshots): `?t=18:30` (jump to a time), `&speed=300`, `&paused=1`, `&lang=en`, `&cam=stadium|g1|g2|top|overview`, `&qr=1&stagger=1&extraGate=1&extraLanes=1&moreBuses=1` (start with scenarios on), `&compare=1` (open the scenario comparison). Space bar toggles play.

## What you see

- **The official plans as the ground.** The entry plan (`خطة دخول المركبات.jpg`) is the base map. After 21:30 it cross-fades to the exit plan (`خطة خروج المركبات.jpg`), which is warped onto the same frame with an affine fit (9 control labels, residual under 2.5 px). The scene shifts from day to dusk to night around the Dhahran sunset (about 18:05 mid-April), and the stadium floodlights switch on.
- **Animated route lines**, traced by hand from the plans: blue for families (gate 1), green for single guests (gate 2), indigo for VIP (gate 3), purple for non-resident female students (gate 5), red for the Dhahran Valley gate. At egress they switch to the exit plan lines (blue east, green north loop via gate 2, teal VIP, purple gate 5).
- **Agents.** Each car is an agent with a category colour. Cars queue at the campus gate checkpoints (including vehicles still outside the campus, drawn as a tail beyond the map edge), drop graduates at a kiss-and-ride curb, and fill lots slot by slot (parked cars appear in the lots). Pedestrian dots walk to the stadium gate for their category (west: families, north: singles, east: graduates, south: accessibility). Shuttles run the six lines of the batch 56 bus plan. Graduates gather at Building 54 (men) and Building 60 (women), then march in through the East gate at 19:30.
- **Live metrics:** vehicles on campus, cars in entry queues, queue per campus gate, per exit and per stadium gate, occupancy of each lot, average entry and exit delay, guests seated by 7 PM, average bus wait, vehicles remaining, and time to clear the campus. A timeline chart shows the night.
- **Controls:** play/pause, speed ×10 to ×900, a time slider (seeking backwards re-runs the deterministic simulation), graduate count (1,000–4,000), five scenario toggles, layers, camera presets, Arabic RTL (default) or English.
- **Follow a family:** picks a graduate's family from the mock data (e.g. "عائلة هيا المطيري · كلية الحوسبة والرياضيات") and follows them from the gate queue to parking, the stadium, meeting the graduate, the shuttle and departure.
- **Compare all scenarios:** runs seven complete nights in a Web Worker (about 2 s each) and shows a table.

| | |
|---|---|
| ![Gate 2 queue](screenshots/02_gate2_queue_1640.png) Gate 2 at 16:40: male graduates and single guests share one gate, and the queue spills back off campus | ![Stadium](screenshots/03_stadium_1910.png) 19:10: stadium gates, gathering points, VIP lot |
| ![Egress](screenshots/04_egress_2235_exit_plan.png) 22:35: exit plan, with the egress queue at the gate 2 exit | ![English](screenshots/05_english_1820.png) English UI, Gate 1 and Gate 3 at dusk |

![Scenario comparison](screenshots/06_scenario_comparison.jpg)

## Scenario results (3,000 graduates, seed 57, from `runHeadless`)

| Scenario | Avg entry delay | Max queue G1 | Max queue G2 | Guests seated by 7 PM | Avg bus wait | Avg exit delay | Campus clear after 22:00 |
|---|---|---|---|---|---|---|---|
| Current plan | 2.4 min | 15 | **198** | 93% | 15.5 min | 15.6 min | 137 min |
| Extra south gate (26→27→22) | 1.4 | 9 | 145 | 95% | 15.7 | 15.6 | 138 |
| +1 lane at every gate | 0.2 | 8 | 30 | 95% | 15.5 | **7.3** | **110** |
| Staggered arrival/departure by college | 2.0 | 97 | 157 | 95% | 13.3 | 15.2 | 137 |
| Double shuttle buses | 2.4 | 11 | 198 | 96% | **5.4** | 18.1 | 137 |
| QR digital pass (4.5 s vs 9 s check) | **0.1** | 5 | **7** | 95% | 15.8 | 15.6 | 138 |
| All improvements | 0.2 | 8 | 4 | 95% | 3.9 | 11.6 | **101** |

What the model says (as a model, not a forecast):
1. **Gate 2 is the arrival bottleneck.** Male graduates driving to P71 (graduates gather by 17:00) overlap with single guests (16:00–19:00) at one gate. A **QR digital pass**, which the digital-journey app can issue, removes that queue almost entirely. This is the strongest link between this simulation and the main app.
2. **Egress is limited by the exits, not the entrances.** About 6,400 vehicles leave in roughly 2¼ hours, and the gate 2 exit (green loop) carries the most. Only extra exit capacity (lanes or traffic police) shortens campus clearance. Staggering and buses barely move it.
3. **More buses cut waits** from about 15 to 5 minutes, but returning guests to their cars sooner adds slightly to exit queues.
4. Staggering helps graduates and Gate 2 but compresses the family window, so Gate 1 gets busier. Time slots have to be designed together with the gate capacity.

## Data: what is real and what is estimated

### Real (from the provided track attachments)
| Item | Source |
|---|---|
| Ceremony date/time 2027-04-15 20:00, Building 36; graduates arrive by 17:00; guests from 16:00, seated by 19:00 | `stations.json`, technical guide p.17 |
| Campus gates and their categories: gate 1 families, gate 2 singles (bachelors), gate 3 VIP, gate 5 non-resident female students, Dhahran Valley gate (faculty/staff housing) | entry plan legend |
| Entry routes and lot assignment per category (lots 72, 58, 48, 81, 73, 42, 59 and Parking 1 for families; 64, 63, 14, 18, 19, 11, 20, 23, 25, 77 for singles; school parking for female students) | entry plan image (traced by hand) |
| Exit routes (blue east, green north loop to gate 2, teal VIP to gate 3, purple to gate 5) | exit plan image (traced by hand) |
| Stadium gates: West (1) families, North (2) singles, East (3) graduates, South (4) accessibility; male/female exits; lots 54/59/60 nearest | stadium gates map, guide p.17–18 |
| Gathering points: men Building 54, women Building 60 | guide p.17 |
| Parking capacities by category: VVIP 172, VIP 827, P1 (female students) 500, P71 (male students) 1,170, P2-1 (faculty) 100, guests 5,274, extra P74 1,150 (8,043 + 1,150) | guide p.21 |
| Six shuttle lines: Station 303 (students), families, students and single visitors, faculty, female students (school parking), Embassy lot (families only) | bus plan batch 56 (PDF), guide p.21 |
| Gender split (78.8% men), guest tickets per graduate (2/3/4 → mean 2.60), colleges and march order, names for "follow a family" | `mock_graduates.json` (151 mock graduates, resampled to the chosen count) |

### Estimated or assumed (all in `app/src/engine.js` → `A`, and in `app/src/network.js`)
| Assumption | Value | Why |
|---|---|---|
| Graduates | 3,000 (slider 1,000–4,000) | brief: "scale to about 3,000" |
| Map scale | 1 px ≈ 1.5 m | from campus width on the plan; not surveyed |
| Male graduates' guests arriving as one family car | 65% (rest are individual guests, 1.4 per car) | female graduates' guests are always treated as families |
| Male graduate modes | 15% campus residents (bus from 303), 50% drive to P71 (75% if guests are singles), rest dropped off by family | gives about 1,270 cars against P71's 1,170 spaces, so overflow to P74 appears |
| Female graduates | 70% drive to school parking (gate 5), 30% dropped off by family | |
| Arrival time distributions | graduates N(16:25, 25 min); guests N(17:45, 40 min) within 16:00–19:30; VIP N(18:50, 25); VVIP N(19:15, 12); faculty N(18:30, 30) | shaped by the official windows |
| VIP / VVIP lot usage | 75% | |
| Gate inspection (e-invitation check) | 9 s per car per lane; QR scenario 4.5 s | |
| Lanes | G1 3, G2 3, G3 2, G5 1, Dhahran Valley 1; exits: east 2, gate 2 2, gate 5 1 | plans do not state lane counts |
| Exit discharge | 2.4 s per car per lane (about 1,500 veh/h/lane) | |
| Lot entry / exit headway | 2.5 s / 3 s per entrance (2 entrances for lots over 400 spaces) | |
| Speeds | cars 30 km/h, inside lots 15 km/h, buses 25 km/h, walking 1.2 m/s | |
| Jam spacing | 7.5 m per lane, 2 lanes on campus roads | |
| Kiss & ride | 40 s stop at a 16-car curb north of the stadium (marker R1) | |
| Shuttles | 45 seats; buses per line 4/4/5/3/3/1 | the bus plan gives lines, not fleet size |
| Stadium screening | 0.2 persons/s/lane; lanes W 6, N 4, E 12, S 2 | |
| Ceremony end / release | 22:00; families released N(+10, 6) min, graduates +5–15 min, VIP +2–10 min; families wait up to 15 min to meet their graduate | |
| Guest lot split (5,274 spaces) | by estimated lot area, e.g. 59 = 900, 72 = 480, 42 = 450 … | the guide gives only the total |
| P71 location | near Station 303 (marked `*` in the app) | P71 is not drawn on the plans |
| Extra south gate | uses the blue 26→27→22 line on the entry plan as a new gate; 40% of families and singles divert | hypothetical scenario |
| Parking 1 ("for families only") | 600 spaces, family overflow with the Embassy shuttle | not in the 8,043 table; capacity estimated |

**Known discrepancy:** the guide's table lists "P1 = female students living off campus (500)", while the entry plan labels "Parking 1" as *families only* and sends female students to the KFUPM school parking. The app follows the map: female students go to school parking (500 spaces, labelled "P1 · مدارس") and Parking 1 is a family overflow lot.

## Model in brief

- A **directed road graph** of about 110 nodes is traced from the plans, with separate edges for entry and exit flows. Vehicles follow a no-overlap car-following rule (jam spacing ÷ lanes).
- **Servers:** campus gates (multi-lane, randomised service time), exits (headway per lane), kiss-and-ride curbs, and lot entry/discharge headways. Queues spill back naturally up to the origin.
- **Lot choice:** security directs each car to the nearest lot in its category with free space (reserved at arrival), then to overflow (P74 / Parking 1).
- **People** move as groups (family, single guests, graduate, VIP, faculty). They walk or wait for and ride the shuttles, queue at stadium gates, are seated, then meet up after the ceremony (graduate joins family) and return to the car, which then joins the lot exit queue.
- **Deterministic:** the run is seeded (seed 57, separate RNG streams for demand, time, scenario and service), so scenarios compare like for like and the time slider can seek by re-simulation. A full night takes about 1.7 s headless.

## Sources and licences

- **KFUPM Student Affairs / SAC technical-track attachments (hackathon data):** entry and exit plans, bus plan batch 56, stadium gates map, technical guide pp.17–21, `stations.json`, `mock_graduates.json`. They are used as the authoritative geometry and copied unmodified to `_source/` (extracted from `brief/مرفقات المسار التقني.zip`). The map images are used as textures for the hackathon only.
- **Three.js r170** (MIT), **Vite** (MIT), **vite-plugin-singlefile** (MIT).
- **Online search for a 3D campus model:** no public KFUPM campus model was found on GitHub or Sketchfab. A [KFUPM publication](https://pure.kfupm.edu.sa/en/publications/uav-photogrammetry-and-lidar-integration-for-high-fidelity-3d-cam/) describes a UAV photogrammetry + LiDAR 3D campus model, but no downloadable files were found. Other results were unrelated commercial Dhahran city models (e.g. [CGTrader](https://www.cgtrader.com/3d-models/exterior/cityscape/dhahran-downtown)) or the [KFUPM CDB architecture feature](https://cdb.kfupm.edu.sa/news/news-detail/celebrating-the-architectural-beauty-of-kfupm).
- **Why not OpenStreetMap?** The official plans contain exactly what the simulation needs (gates, numbered markers, lot numbers, the event routes), and OSM does not. Registering OSM footprints onto the scanned plan would need georeferencing that the plan does not support (it is not to a known scale). OSM building extrusion (© OpenStreetMap contributors, ODbL) is a possible next step. The stadium and five landmark buildings (54, 60, 57, 28, 303) are modelled by hand from the plan.

## Files

```
simulation/
├─ README.md
├─ app/                     Vite + Three.js app
│  ├─ dist/index.html       ← single-file build (double-click to run)
│  ├─ src/engine.js         simulation engine (pure JS, no rendering; also used by the worker)
│  ├─ src/network.js        traced network: nodes, routes, gates, lots, bus lines, stadium
│  ├─ src/main.js           3D scene, UI, metrics, charts
│  ├─ src/worker.js         scenario comparison worker
│  ├─ src/i18n.js           Arabic / English strings
│  └─ src/assets/           map_entry.jpg, map_exit.jpg (generated by tools/make_textures.py)
├─ tools/
│  ├─ make_textures.py      crops the entry plan and warps the exit plan onto the same frame
│  ├─ grid.py               gridded crops used for tracing routes
│  └─ screenshots.sh        headless Chrome screenshots (needs `npx vite preview --port 4317`)
├─ screenshots/
└─ _source/                 extracted track attachments (unmodified)
```

---

### ملخص بالعربية
محاكاة ثلاثية الأبعاد قائمة على الوكلاء لحركة السيارات والحافلات والمشاة في الجامعة ليلة حفل الدفعة 57. مساراتها وبواباتها ومواقفها مأخوذة من خطتي الدخول والخروج الرسميتين، وسعات مواقفها من دليل المسار التقني (8,043 + 1,150 موقفًا). تتيح الواجهة تشغيل الليلة كاملة وتجربة خمسة سيناريوهات: بوابة جنوبية إضافية، ومسار تفتيش إضافي، ووصول متدرج، ومضاعفة الحافلات، وتصريح رقمي QR. وتقارن بينها في مؤشرات الطوابير والتأخير والإشغال وزمن إخلاء الجامعة. أبرز نتيجة: البوابة 2 هي عنق الزجاجة عند الوصول، والتصريح الرقمي QR يكاد يلغي طابورها، والخروج تحدّه سعة المخارج. التشغيل: افتح الملف `app/dist/index.html` مباشرة.
