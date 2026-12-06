import { fillText } from "./help";
import type { Me } from "./personalize";
import { formatDate, riyadhDateTime } from "./time";
import type { AppData } from "./types";

/** Everything the "KFUPM Wrapped" story shows, resolved once from the graduate's record. */
export function wrappedFacts(data: AppData, me: Me, doneCount: number) {
  const meta = data.stations.meta;
  const ceremony = riyadhDateTime(meta.ceremony.date, meta.ceremony.start);
  const sum = (c: Record<string, number>) => Object.values(c).reduce((a, b) => a + b, 0);
  const batchTotal = data.colleges.colleges.reduce((a, c) => a + sum(c.counts), 0);
  const collegeTotal = sum(me.college.counts);

  // KFUPM student ids start with the entry year (s2020xxxxx).
  const m = me.graduate?.student_id.match(/^s?(\d{4})/i);
  const ceremonyYear = Number(meta.ceremony.date.slice(0, 4));
  const year = m ? Number(m[1]) : NaN;
  const since = year > 1990 && year < ceremonyYear ? year : undefined;

  const tokens: Record<string, string> = {
    first_name: me.firstName,
    batch: String(meta.batch),
    since: since ? ` سنة ${since}` : "",
    college: me.college.short,
  };

  const seat = [me.row ? `الصف ${me.row}` : "", me.seat ? `المقعد ${me.seat}` : ""].filter(Boolean).join(" · ");

  return {
    title: data.finale.title,
    name: me.graduate?.name ?? me.profile.name,
    female: me.isFemale,
    college: me.college,
    major: me.graduate?.major,
    degree: me.profile.degree,
    batch: meta.batch,
    ceremonyDate: formatDate(ceremony),
    venue: meta.ceremony.venue,
    march: { pos: me.marchPosition, total: me.marchTotal, group: me.graduate?.march_group ?? me.marchGroup?.id ?? "" },
    zone: me.zone,
    seat,
    gate: me.gate,
    done: doneCount,
    stations: data.stations.stations.length,
    batchTotal,
    collegeTotal,
    since,
    years: since ? ceremonyYear - since : undefined,
    rector: { title: data.finale.rector.title, text: fillText(data.finale.rector.text, tokens) },
    closing: data.finale.closing.map((l) => fillText(l, tokens)),
    farewell: data.finale.farewell,
    motto: data.finale.motto,
  };
}

export type WrappedFacts = ReturnType<typeof wrappedFacts>;

const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");
export const num = (n: number) => nf.format(n);

/** Story-format card (1080×1920) the graduate can save or share. */
export async function renderWrappedCard(f: WrappedFacts): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily || "sans-serif";
  await document.fonts?.ready;
  const R = W - 96;
  ctx.direction = "rtl";
  ctx.textAlign = "right";

  const text = (t: string, x: number, y: number, size: number, weight: number, color: string) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillText(t, x, y);
  };
  const wrap = (t: string, x: number, y: number, max: number, size: number, weight: number, color: string, lh = 1.5) => {
    ctx.font = `${weight} ${size}px ${font}`;
    const words = t.split(/\s+/);
    let line = "";
    let yy = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > max && line) {
        text(line, x, yy, size, weight, color);
        line = w;
        yy += size * lh;
      } else line = test;
    }
    if (line) text(line, x, yy, size, weight, color);
    return yy + size * lh;
  };
  const octagon = (x: number, y: number, w: number, h: number, cut: number) => {
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w - cut, y);
    ctx.lineTo(x + w, y + cut);
    ctx.lineTo(x + w, y + h - cut);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x + cut, y + h);
    ctx.lineTo(x, y + h - cut);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
  };

  // petrol page, brand stripe top and bottom (the only gradient allowed)
  ctx.fillStyle = "#003e51";
  ctx.fillRect(0, 0, W, H);
  const stripe = ctx.createLinearGradient(W, 0, 0, 0);
  [["#c6a41a", 0], ["#3f8f48", 0.4], ["#9bc43d", 0.7], ["#d2b83d", 1]].forEach(([col, at]) => stripe.addColorStop(at as number, col as string));
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 0, W, 14);
  ctx.fillRect(0, H - 14, W, 14);

  text("جامعة الملك فهد للبترول والمعادن", R, 130, 34, 400, "rgba(255,255,255,0.7)");
  text(f.title, R, 196, 44, 600, "#dac961");

  let y = wrap(f.name, R, 340, R - 96, 96, 700, "#ffffff", 1.2);

  // college pennant
  ctx.fillStyle = f.college.color;
  const px = R - 26;
  ctx.beginPath();
  ctx.moveTo(px, y - 40);
  ctx.lineTo(px + 26, y - 40);
  ctx.lineTo(px + 26, y + 20);
  ctx.lineTo(px + 18, y + 28);
  ctx.lineTo(px + 8, y + 28);
  ctx.lineTo(px, y + 20);
  ctx.closePath();
  ctx.fill();
  text(f.college.name, R - 52, y + 6, 44, 600, "#ffffff");
  y += 70;
  text([f.major, f.degree].filter(Boolean).join(" · "), R - 52, y, 36, 400, "rgba(255,255,255,0.75)");

  // stat tiles
  const tiles: [string, string][] = [
    ["دورك في المسيرة", `${f.march.pos} من ${f.march.total}`],
    ["منطقة جلوسك", f.zone],
    ["بوابتك", f.gate],
    ["محطات خلّصتها", `${f.done} من ${f.stations}`],
  ];
  const tw = (R - 96 - 32) / 2;
  const th = 190;
  const ty = y + 90;
  tiles.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = R - tw - col * (tw + 32);
    const yy = ty + row * (th + 32);
    ctx.fillStyle = "#0b5266";
    octagon(x, yy, tw, th, 22);
    ctx.fill();
    text(k, x + tw - 36, yy + 64, 30, 400, "rgba(255,255,255,0.7)");
    ctx.save();
    if (k === "منطقة جلوسك") {
      ctx.direction = "ltr";
    }
    wrap(v, x + tw - 36, yy + 128, tw - 72, v.length > 14 ? 38 : 52, 700, "#ffffff", 1.15);
    ctx.restore();
    ctx.direction = "rtl";
    ctx.textAlign = "right";
  });

  y = ty + 2 * (th + 32) + 70;
  text(`واحد من ${num(f.batchTotal)} خريج وخريجة في الدفعة ${f.batch}`, R, y, 40, 600, "#dac961");
  y += 90;
  for (const l of f.closing.slice(0, 2)) y = wrap(l, R, y, R - 96, 40, 400, "#ffffff", 1.55) + 14;
  if (f.farewell) wrap(f.farewell, R, y + 20, R - 96, 48, 700, "#dac961");

  text(`${f.venue} · ${f.ceremonyDate}`, R, H - 140, 30, 400, "rgba(255,255,255,0.7)");
  ctx.textAlign = "left";
  ctx.direction = "ltr";
  text(f.motto, 96, H - 80, 32, 600, "#9bc43d");

  return new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
}
