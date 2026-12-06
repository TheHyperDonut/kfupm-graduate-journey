// Campus road network, gates and parking lots, traced by hand from the official
// "خطة دخول المركبات" (entry plan) and "خطة خروج المركبات" (exit plan) images.
//
// Coordinates are in the entry plan's "display" pixel frame (image scaled to 1692 px wide).
// The map frame spans x 40..1645, y 165..1910. World scale is an estimate: 1 px ≈ 1.5 m.

export const FRAME = { x0: 40, y0: 165, x1: 1645, y1: 1910 };
export const M_PER_PX = 1.5;

// ---------------------------------------------------------------- nodes
// Names follow the numbered red markers on the plans where possible.
export const NODES = {
  // east access (Dhahran–Khobar side): families (gate 1) and VIP (gate 3)
  EAST_IN: [1645, 1080], A: [1445, 1058], P1a: [1448, 1100], P1b: [1405, 1160],
  B: [1250, 935], M30: [1340, 990], G3: [1165, 905], V1: [1128, 925], V2: [1100, 970], V3: [1070, 1012],
  B1: [1190, 885], G1: [1100, 840], R1: [1000, 826], R2: [880, 822], J14: [778, 822],
  // north branch (families lots 42, 73, 81, 58, 48, 72)
  N1: [786, 765], N42: [784, 722], N73: [779, 640], N2: [795, 595], N81: [840, 525], N3: [878, 455],
  N4: [902, 380], N58: [905, 330], N48: [895, 290], N72: [850, 268],
  // south-west branch (lots 59, 59s)
  S1: [742, 862], S15: [712, 905], S59: [690, 925], S29: [640, 945], S59s: [598, 962],
  // gate 2 (single guests / bachelors) – west ring road
  G2IN: [155, 280], G2: [155, 345], W1: [128, 385], W2: [100, 430], W3: [97, 520], W64: [106, 640],
  W63: [96, 700], W4: [100, 790], W5: [125, 870], W6: [175, 935], W14: [275, 1025], W7: [335, 1092],
  W18: [360, 1130], W19: [372, 1185], W8: [400, 1232], W20: [440, 1246], W9: [500, 1246],
  W11: [560, 1246], W10: [670, 1245], W12: [745, 1220],
  // male graduates' lot P71 + overflow P74 (inner roads near Station 303; location of P71 assumed)
  M1: [215, 445], M2: [330, 470], M3: [430, 478],
  // gate 5 (non-resident female students) – south-east
  G5IN: [1645, 1205], G5: [1548, 1225], F1: [1505, 1320], F2: [1440, 1420], F3: [1330, 1520],
  F25: [1258, 1570], F4: [1200, 1525], FA1: [1040, 1500],
  // Dhahran Valley gate (faculty & staff housing) – red line
  RED_IN: [1645, 1292], Ra: [1565, 1338], Rb: [1452, 1452], Rc: [1300, 1565], RED_OUT: [1290, 1780],
  // optional "south gate" scenario (blue line 26 → 27 → 22 on the entry plan)
  SG_IN: [850, 1560], SG: [856, 1490], S27: [888, 1300], S22: [890, 1212], S23: [865, 1085], S24: [810, 1030],
  // exits
  EAST_OUT: [1645, 1112], G2OUT: [112, 222], G5OUT: [1645, 1240],
  // exit plan, green loop north (families lots in the north leave via gate 2)
  X1: [880, 215], X2: [800, 168], X3: [735, 165], X4: [560, 248], X5: [300, 330], X6: [150, 368],
  // exit plan, green loop for singles lots (west / south)
  Y1: [370, 1272], Y2: [352, 1200], Y3: [328, 1112], Y4: [268, 1040], Y5: [110, 880], Y6: [84, 700], Y7: [80, 470],
  // drop-off (kiss & ride) east of the stadium near buildings 54 / 60
  KR: [1150, 975],
};

// ---------------------------------------------------------------- campus gates
// lanes / service time are estimates (security check of e-invitations at each gate).
export const GATES = {
  G1: { node: 'G1', name: { ar: 'بوابة 1 · العوائل', en: 'Gate 1 · Families' }, lanes: 3, color: '#38bdf8' },
  G2: { node: 'G2', name: { ar: 'بوابة 2 · الأفراد', en: 'Gate 2 · Singles' }, lanes: 3, color: '#22c55e' },
  G3: { node: 'G3', name: { ar: 'بوابة 3 · كبار الزوار', en: 'Gate 3 · VIP' }, lanes: 2, color: '#6366f1' },
  G5: { node: 'G5', name: { ar: 'بوابة 5 · الطالبات', en: 'Gate 5 · Female students' }, lanes: 1, color: '#a855f7' },
  GR: { node: 'Ra', name: { ar: 'بوابة وادي الظهران', en: 'Dhahran Valley gate' }, lanes: 1, color: '#ef4444' },
  SG: { node: 'SG', name: { ar: 'بوابة جنوبية إضافية', en: 'Extra south gate' }, lanes: 2, color: '#f59e0b', scenario: 'extraGate' },
};
export const EXITS = {
  EAST_OUT: { name: { ar: 'مخرج شرقي (بوابة 1)', en: 'East exit (gate 1)' }, lanes: 2 },
  G2OUT: { name: { ar: 'مخرج بوابة 2', en: 'Gate 2 exit' }, lanes: 2 },
  G5OUT: { name: { ar: 'مخرج بوابة 5', en: 'Gate 5 exit' }, lanes: 1 },
  RED_OUT: { name: { ar: 'مخرج وادي الظهران', en: 'Dhahran Valley exit' }, lanes: 1 },
};

// ---------------------------------------------------------------- parking lots
// cap: capacities. Category totals are REAL (technical guide p.21):
//   VVIP 172 · VIP 827 · P1 (female students) 500 · P71 (male students) 1,170 · P2-1 faculty 100
//   guests 5,274 (split across the guest lots below by estimated area) · P74 overflow 1,150.
// walk: true → people walk to the stadium; otherwise they take the shuttle line `bus`.
export const LOTS = {
  // families (gate 1, blue)
  L59: { label: '59', cat: 'family', cap: 900, access: 'S59', walk: true, poly: [[668, 960], [735, 895], [805, 905], [825, 1030], [720, 1030]] },
  L59s: { label: '59', cat: 'family', cap: 250, access: 'S59s', walk: true, poly: [[490, 875], [575, 935], [555, 965], [470, 905]] },
  L42: { label: '42', cat: 'family', cap: 450, access: 'N42', walk: true, poly: [[815, 690], [910, 700], [915, 745], [820, 760]] },
  L73: { label: '73', cat: 'family', cap: 420, access: 'N73', walk: true, poly: [[725, 550], [795, 560], [770, 665], [705, 650]] },
  L81: { label: '81', cat: 'family', cap: 300, access: 'N81', bus: 'BF', poly: [[905, 480], [985, 480], [975, 550], [900, 545]] },
  L58: { label: '58', cat: 'family', cap: 260, access: 'N58', bus: 'BF', poly: [[830, 295], [890, 300], [885, 360], [830, 350]] },
  L48: { label: '48', cat: 'family', cap: 120, access: 'N48', bus: 'BF', poly: [[915, 270], [962, 270], [962, 302], [915, 302]] },
  L72: { label: '72', cat: 'family', cap: 480, access: 'N72', bus: 'BF', poly: [[665, 240], [715, 225], [765, 320], [715, 340]] },
  // singles (gate 2, green)
  L64: { label: '64', cat: 'single', cap: 300, access: 'W64', bus: 'BS', poly: [[140, 628], [235, 620], [240, 680], [150, 690]] },
  L63: { label: '63', cat: 'single', cap: 150, access: 'W63', bus: 'BS', poly: [[220, 690], [280, 678], [295, 735], [235, 745]] },
  L14: { label: '14', cat: 'single', cap: 180, access: 'W14', bus: 'BS', poly: [[285, 1030], [320, 1025], [350, 1090], [320, 1100]] },
  L18: { label: '18', cat: 'single', cap: 150, access: 'W18', bus: 'BS', poly: [[385, 1090], [430, 1080], [445, 1140], [400, 1150]] },
  L19a: { label: '19', cat: 'single', cap: 220, access: 'W19', bus: 'BS', poly: [[355, 1140], [400, 1140], [435, 1215], [395, 1225]] },
  L19b: { label: '19', cat: 'single', cap: 180, access: 'W9', bus: 'BS', poly: [[455, 1170], [490, 1165], [510, 1235], [475, 1240]] },
  L11: { label: '11', cat: 'single', cap: 200, access: 'W11', bus: 'BS', poly: [[490, 1110], [520, 1100], [545, 1190], [515, 1200]] },
  L20: { label: '20', cat: 'single', cap: 260, access: 'W20', bus: 'BS', poly: [[360, 1225], [400, 1240], [500, 1255], [500, 1272], [380, 1272], [355, 1250]] },
  L23: { label: '23', cat: 'single', cap: 180, access: 'W10', walk: true, poly: [[580, 1075], [640, 1080], [675, 1130], [610, 1130]] },
  L25: { label: '25', cat: 'single', cap: 150, access: 'W10', walk: true, poly: [[600, 1145], [630, 1140], [690, 1195], [655, 1210]] },
  L77: { label: '77', cat: 'single', cap: 124, access: 'W12', walk: true, poly: [[660, 1090], [700, 1085], [790, 1140], [770, 1170]] },
  // other categories
  LVIP: { label: 'VIP · 60', cat: 'vip', cap: 827, access: 'V3', walk: true, poly: [[945, 1110], [980, 1050], [1040, 1035], [1075, 1065], [965, 1200], [945, 1190]] },
  LVVIP: { label: 'VVIP', cat: 'vvip', cap: 172, access: 'G3', walk: true, poly: [[1140, 915], [1160, 903], [1238, 948], [1226, 962]] },
  LSCH: { label: 'P1 · مدارس', cat: 'female', cap: 500, access: 'F4', bus: 'BP', poly: [[960, 1530], [1160, 1490], [1250, 1580], [1220, 1700], [1000, 1720], [955, 1680]] },
  LP71: { label: 'P71', cat: 'male', cap: 1170, access: 'M2', bus: 'BB', assumed: true, poly: [[290, 452], [370, 446], [376, 520], [296, 526]] },
  LFAC: { label: 'P2-1', cat: 'faculty', cap: 100, access: 'FA1', bus: 'BO', poly: [[893, 1503], [937, 1503], [937, 1532], [893, 1532]] },
  LP1: { label: '1', cat: 'family', cap: 600, access: 'P1b', bus: 'BE', overflow: true, poly: [[1380, 1235], [1440, 1195], [1500, 1210], [1475, 1325], [1450, 1335], [1380, 1270]] },
  LP74: { label: 'P74', cat: 'overflow', cap: 1150, access: 'M3', bus: 'BB', overflow: true, poly: [[505, 480], [555, 480], [560, 582], [510, 586]] },
};

// ---------------------------------------------------------------- vehicle routes (entry)
// Each route: node sequence from origin to the lot's access node. The lot spur is added by the engine.
export const ENTRY_ROUTES = {
  family: ['EAST_IN', 'A', 'M30', 'B', 'B1', 'G1', 'R1', 'R2', 'J14'],
  familyNorth: ['J14', 'N1', 'N42', 'N73', 'N2', 'N81', 'N3', 'N4', 'N58', 'N48', 'N72'],
  familySW: ['J14', 'S1', 'S15', 'S59', 'S29', 'S59s'],
  familyP1: ['EAST_IN', 'A', 'P1a', 'P1b'],
  vip: ['EAST_IN', 'A', 'M30', 'B', 'G3', 'V1', 'V2', 'V3'],
  single: ['G2IN', 'G2', 'W1', 'W2', 'W3', 'W64', 'W63', 'W4', 'W5', 'W6', 'W14', 'W7', 'W18', 'W19', 'W8', 'W20', 'W9', 'W11', 'W10', 'W12'],
  male: ['G2IN', 'G2', 'W1', 'W2', 'M1', 'M2', 'M3'],
  female: ['G5IN', 'G5', 'F1', 'F2', 'F3', 'F25', 'F4'],
  faculty: ['RED_IN', 'Ra', 'Rb', 'Rc', 'F25', 'F4', 'FA1'],
  south: ['SG_IN', 'SG', 'S27', 'S22', 'S23', 'S24', 'S59'],
  southSingle: ['SG_IN', 'SG', 'S27', 'S22', 'W12'],
  dropoff: ['EAST_IN', 'A', 'M30', 'B', 'B1', 'G1', 'KR'],
  dropoffSouth: ['SG_IN', 'SG', 'S27', 'S22', 'KR'],
};
// ---------------------------------------------------------------- vehicle routes (exit plan)
export const EXIT_ROUTES = {
  // blue: lot 59 → ring road → east
  blue: ['S59s', 'S29', 'S59', 'S15', 'S1', 'J14', 'R2', 'R1', 'B1', 'B', 'M30', 'A', 'EAST_OUT'],
  // green (north loop): north families lots → gate 2
  greenN: ['J14', 'N1', 'N42', 'N73', 'N2', 'N81', 'N3', 'N4', 'N58', 'N48', 'N72', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'G2OUT'],
  // green (west loop): singles lots → gate 2
  greenW: ['W12', 'W10', 'W11', 'W9', 'W20', 'Y1', 'Y2', 'Y3', 'Y4', 'W5', 'Y5', 'Y6', 'Y7', 'W1', 'X6', 'G2OUT'],
  // teal: VIP / VVIP → gate 3 → east
  teal: ['V3', 'V2', 'V1', 'B', 'M30', 'A', 'EAST_OUT'],
  purple: ['F4', 'F25', 'F3', 'F2', 'F1', 'G5OUT'],
  faculty: ['FA1', 'F4', 'F25', 'Rc', 'RED_OUT'],
  p1: ['P1b', 'P1a', 'A', 'EAST_OUT'],
  male: ['M3', 'M2', 'M1', 'W2', 'W1', 'X6', 'G2OUT'],
  dropoff: ['KR', 'B', 'M30', 'A', 'EAST_OUT'],
};

// ---------------------------------------------------------------- shuttle bus lines (bus plan, batch 56)
// stops: lot ids served; path: node polyline from the first lot to the stadium drop point.
export const BUS_LINES = {
  BF: { name: { ar: 'حافلات مواقف العوائل', en: 'Family lots shuttle' }, color: '#60a5fa', buses: 4,
    path: [[935, 286], [895, 290], [905, 330], [902, 380], [878, 455], [840, 525], [795, 595], [786, 765], [778, 822], [880, 822], [945, 860]], drop: 'W' },
  BS: { name: { ar: 'حافلات الطلاب والزوار الأفراد', en: 'Singles shuttle' }, color: '#4ade80', buses: 4,
    path: [[180, 655], [106, 640], [96, 700], [100, 790], [125, 870], [175, 935], [275, 1025], [335, 1092], [372, 1185], [440, 1246], [560, 1246], [670, 1245], [745, 1220], [810, 1140], [860, 1060], [905, 1000], [935, 950]], drop: 'N' },
  BB: { name: { ar: 'حافلات محطة 303', en: 'Station 303 shuttle' }, color: '#d6a36b', buses: 5,
    path: [[390, 445], [430, 478], [520, 560], [600, 700], [700, 790], [778, 822], [880, 822], [1000, 826], [1100, 840], [1190, 885], [1200, 960]], drop: 'E' },
  BP: { name: { ar: 'حافلات الطالبات (مواقف المدارس)', en: 'Female students shuttle' }, color: '#f472b6', buses: 3,
    path: [[1100, 1520], [1040, 1500], [890, 1490], [888, 1300], [890, 1212], [930, 1100], [1100, 1010]], drop: 'E' },
  BE: { name: { ar: 'حافلات مواقف السفارة (عوائل)', en: 'Embassy lot shuttle (families)' }, color: '#e879f9', buses: 3,
    path: [[1430, 1240], [1405, 1160], [1448, 1100], [1445, 1058], [1340, 990], [1250, 935], [1190, 885], [1080, 860]], drop: 'W' },
  BO: { name: { ar: 'حافلات مواقف الأساتذة', en: 'Faculty shuttle' }, color: '#fb923c', buses: 1,
    path: [[915, 1518], [890, 1490], [888, 1300], [890, 1212], [960, 1080]], drop: 'S' },
};

// ---------------------------------------------------------------- stadium (building 36)
export const STADIUM = {
  center: [1003, 958], rx: 72, ry: 66,
  // stadium gates (stadium gates map + technical guide p.17)
  gates: {
    W: { id: 1, pos: [952, 898], name: { ar: 'البوابة الغربية (1) · العوائل', en: 'West gate (1) · Families' }, lanes: 6 },
    N: { id: 2, pos: [1058, 896], name: { ar: 'البوابة الشمالية (2) · الأفراد', en: 'North gate (2) · Singles' }, lanes: 4 },
    E: { id: 3, pos: [1068, 1012], name: { ar: 'البوابة الشرقية (3) · الخريجون', en: 'East gate (3) · Graduates' }, lanes: 12 },
    S: { id: 4, pos: [996, 1030], name: { ar: 'البوابة الجنوبية (4) · ذوو الإعاقة', en: 'South gate (4) · Accessibility' }, lanes: 2 },
  },
  // graduate gathering points (guide p.17): men at building 54, women at building 60
  gather: { male: [1198, 990], female: [1120, 1000] },
};

// a few landmark buildings to extrude (approximate footprints from the plan)
export const BUILDINGS = [
  { id: '54', poly: [[1170, 965], [1222, 960], [1232, 1005], [1180, 1012]], h: 14 },
  { id: '60', poly: [[1100, 985], [1140, 980], [1146, 1015], [1105, 1020]], h: 12 },
  { id: '303', poly: [[372, 420], [410, 420], [410, 445], [372, 445]], h: 30 },
  { id: '57', poly: [[815, 395], [850, 395], [852, 470], [818, 470]], h: 18 },
  { id: '28', poly: [[790, 1255], [830, 1255], [830, 1280], [790, 1280]], h: 10 },
];
