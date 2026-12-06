import type { AppData } from "./types";
import type { Me } from "./personalize";
import { formatDate, formatTime, riyadhDateTime } from "./time";

/**
 * Renders a shareable invitation card for the graduate's family (PNG). It
 * carries what guests actually need: date, time, venue, their gate and rules.
 */
export async function renderShareCard(data: AppData, me: Me): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily || "sans-serif";
  await document.fonts?.ready;

  const meta = data.stations.meta;
  const ceremony = riyadhDateTime(meta.ceremony.date, meta.ceremony.start);
  const R = W - 96; // right edge for RTL text
  ctx.direction = "rtl";
  ctx.textAlign = "right";

  // page + petrol band + brand stripe (the guideline's only gradient)
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#003e51";
  ctx.fillRect(0, 0, W, 210);
  const stripe = ctx.createLinearGradient(W, 0, 0, 0);
  [["#c6a41a", 0], ["#3f8f48", 0.4], ["#9bc43d", 0.7], ["#d2b83d", 1]].forEach(([col, at]) => stripe.addColorStop(at as number, col as string));
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 210, W, 12);
  ctx.fillRect(0, H - 12, W, 12);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = `400 34px ${font}`;
  ctx.fillText("جامعة الملك فهد للبترول والمعادن", R, 92);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 52px ${font}`;
  ctx.fillText(`حفل تخرج الدفعة ${meta.batch}`, R, 160);

  // invitation
  ctx.fillStyle = "#66727a";
  ctx.font = `500 40px ${font}`;
  ctx.fillText("يسعدني تشرفوني في حفل تخرجي", R, 340);
  ctx.fillStyle = "#003e51";
  ctx.font = `700 76px ${font}`;
  ctx.fillText(me.graduate?.name ?? me.profile.name, R, 440);

  // college pennant + name
  ctx.fillStyle = me.college.color;
  const px = R - 22, py = 482;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + 22, py);
  ctx.lineTo(px + 22, py + 50);
  ctx.lineTo(px + 15, py + 58);
  ctx.lineTo(px + 7, py + 58);
  ctx.lineTo(px, py + 50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3f4a50";
  ctx.font = `500 38px ${font}`;
  ctx.fillText(`${me.college.name} · ${me.profile.degree}`, R - 44, 524);

  // details as table rows
  const gates = (data.stations.stations.find((s) => s.id === "gate")?.guests?.stadium_gates ?? {}) as Record<string, string>;
  const rows: [string, string][] = [
    ["التاريخ", formatDate(ceremony)],
    ["الوقت", `يبدأ ${formatTime(ceremony)} · الاستقبال من 5:00 م`],
    ["المكان", meta.ceremony.venue],
  ];
  if (gates["الضيوف العوائل"]) rows.push(["بوابة العوائل", gates["الضيوف العوائل"]]);
  let y = 640;
  ctx.strokeStyle = "#dde1e6";
  ctx.lineWidth = 2;
  rows.forEach(([k, v]) => {
    ctx.beginPath();
    ctx.moveTo(96, y);
    ctx.lineTo(R, y);
    ctx.stroke();
    ctx.fillStyle = "#66727a";
    ctx.font = `400 32px ${font}`;
    ctx.fillText(k, R, y + 62);
    ctx.fillStyle = "#21272a";
    ctx.font = `600 38px ${font}`;
    ctx.fillText(v, R - 250, y + 62);
    y += 100;
  });
  ctx.beginPath();
  ctx.moveTo(96, y);
  ctx.lineTo(R, y);
  ctx.stroke();

  // rules
  const rules = data.stations.stations.find((s) => s.id === "invitations")?.rules ?? [];
  ctx.fillStyle = "#f6f2e9";
  ctx.fillRect(96, y + 50, R - 96, 70 + Math.min(2, rules.length) * 52);
  ctx.fillStyle = "#3f4a50";
  ctx.font = `400 31px ${font}`;
  rules.slice(0, 2).forEach((r, i) => ctx.fillText(r, R - 32, y + 110 + i * 52));

  ctx.fillStyle = "#008540";
  ctx.font = `600 30px ${font}`;
  ctx.fillText("Dream Big and Accomplish", R, H - 60);

  return new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
}

export async function shareOrDownload(blob: Blob, title: string, text: string, filename = "graduation-invite.png") {
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title, text });
      return "shared";
    } catch {
      /* user cancelled: fall through to nothing */
      return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}
