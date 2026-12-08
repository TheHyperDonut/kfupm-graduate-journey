"use client";

import { useEffect, useMemo, useState } from "react";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";
import { btnPrimary, btnSecondary, card, sectionTitle } from "@/components/ui/styles";
import { loadArrivals, type Arrival } from "@/lib/arrivals";
import { loadData } from "@/lib/data";
import { issuedInvitations, type IssuedInvite } from "@/lib/ticketing";
import { formatDayTime, formatShort, formatTime, parseRiyadh, stationStatus } from "@/lib/time";
import type { AppData } from "@/lib/types";
import { useNow } from "@/lib/useNow";

/**
 * Read-only organiser view. The team code is a soft gate for the demo: this is a
 * static site, so the code ships in the page and only keeps casual visitors out.
 * Set NEXT_PUBLIC_TEAM_CODE at build time to change it; real access control
 * belongs with the organisers' backend.
 */
const TEAM_CODE = process.env.NEXT_PUBLIC_TEAM_CODE ?? "kfupm57";
const FEEDBACK_URL = process.env.NEXT_PUBLIC_FEEDBACK_URL ?? "https://github.com/TheHyperDonut/kfupm-graduate-journey/issues";
const SESSION_KEY = "gj57:admin";

export default function AdminPage() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => setOk(window.sessionStorage.getItem(SESSION_KEY) === "1"), []);

  if (ok === null) return null;
  if (!ok)
    return (
      <Shell>
        <CodeGate
          onOk={() => {
            window.sessionStorage.setItem(SESSION_KEY, "1");
            setOk(true);
          }}
        />
      </Shell>
    );
  return (
    <Shell
      action={
        <button
          onClick={() => {
            window.sessionStorage.removeItem(SESSION_KEY);
            setOk(false);
          }}
          className="min-h-11 px-2 text-sm font-semibold text-white underline underline-offset-4"
        >
          اقفل
        </button>
      }
    >
      <Dashboard />
    </Shell>
  );
}

function Shell({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <AppBar batch={57}>{action}</AppBar>
      <main className="mx-auto max-w-5xl px-4 pb-48 pt-6 lg:px-8">{children}</main>
    </div>
  );
}

function CodeGate({ onOk }: { onOk: () => void }) {
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <form
      className={`${card} mx-auto mt-10 max-w-sm p-6`}
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim() === TEAM_CODE) onOk();
        else setWrong(true);
      }}
    >
      <span className="chamfer mb-4 grid h-12 w-12 place-items-center bg-petrol text-gold">
        <Icon name="shield" size={26} />
      </span>
      <h1 className="mb-1 text-xl font-bold text-petrol">لوحة الفريق</h1>
      <p className="mb-4 text-sm text-ink3">اكتب رمز الفريق عشان تدخل.</p>
      <input
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setWrong(false);
        }}
        type="password"
        autoComplete="off"
        dir="ltr"
        aria-label="رمز الفريق"
        className="mb-3 h-11 w-full rounded-md border border-line2 bg-card px-3 text-left outline-none focus:border-green"
      />
      {wrong && <p className="mb-3 text-sm text-danger">الرمز غلط.</p>}
      <button disabled={!code.trim()} className={`${btnPrimary} w-full`}>
        ادخل
      </button>
    </form>
  );
}

function Dashboard() {
  const [data, setData] = useState<AppData | null>(null);
  const [failed, setFailed] = useState(false);
  const [invites, setInvites] = useState<IssuedInvite[]>([]);
  const [arrivals, setArrivals] = useState<Record<string, Arrival>>({});
  const now = useNow(30_000);

  useEffect(() => {
    loadData().then(setData, () => setFailed(true));
    setInvites(issuedInvitations());
    setArrivals(loadArrivals());
  }, []);

  if (failed) return <p className="rounded-md bg-danger-tint p-4 text-danger">ما قدرنا نحمّل البيانات.</p>;
  if (!data) return <p className="p-4 text-ink3">لحظة…</p>;

  const arrived = invites.filter((i) => arrivals[i.code]).length;
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-petrol">لوحة الفريق</h1>
          <p className="text-sm text-ink3">للعرض فقط. الأرقام تُقرأ من بيانات الحفل ومن هذا المتصفح.</p>
        </div>
        <a href={FEEDBACK_URL} target="_blank" rel="noreferrer" className={btnSecondary}>
          <Icon name="mail" size={18} />
          لوحة الملاحظات
          <Icon name="external" size={16} />
        </a>
      </div>

      <Totals data={data} invites={invites.length} arrived={arrived} />
      <Colleges data={data} />
      <Timeline data={data} now={now} />
      <Invitations list={invites} arrivals={arrivals} />
    </div>
  );
}

function Totals({ data, invites, arrived }: { data: AppData; invites: number; arrived: number }) {
  const cs = data.colleges.colleges;
  const sum = (k: "MB" | "MG" | "FB" | "FG") => cs.reduce((a, c) => a + c.counts[k], 0);
  const male = sum("MB") + sum("MG");
  const female = sum("FB") + sum("FG");
  const items = [
    { k: "خريجون", v: male },
    { k: "خريجات", v: female },
    { k: "دعوات صدرت", v: invites },
    { k: "وصلوا البوابة", v: arrived },
  ];
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((i) => (
        <div key={i.k} className={`${card} p-4`}>
          <p className="text-xs text-ink3">{i.k}</p>
          <p className="tnum text-2xl font-bold text-petrol">{i.v.toLocaleString("en-US")}</p>
        </div>
      ))}
    </section>
  );
}

function Colleges({ data }: { data: AppData }) {
  const rows = useMemo(() => {
    const mock = new Map<string, number>();
    data.graduates.forEach((g) => mock.set(g.college_code, (mock.get(g.college_code) ?? 0) + 1));
    return data.colleges.colleges.map((c) => ({
      c,
      male: c.counts.MB + c.counts.MG,
      female: c.counts.FB + c.counts.FG,
      mock: mock.get(c.code) ?? 0,
    }));
  }, [data]);
  const max = Math.max(...rows.map((r) => r.male + r.female), 1);
  return (
    <section>
      <h2 className={sectionTitle}>الخريجون حسب الكلية والجنس</h2>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[34rem] text-sm">
          <thead className="border-b border-line text-start text-xs text-ink3">
            <tr>
              <th className="px-4 py-2.5 text-start font-medium">الكلية</th>
              <th className="px-3 py-2.5 text-start font-medium">خريجون</th>
              <th className="px-3 py-2.5 text-start font-medium">خريجات</th>
              <th className="px-3 py-2.5 text-start font-medium">المجموع</th>
              <th className="px-3 py-2.5 text-start font-medium">سجلات تجريبية</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ c, male, female, mock }) => (
              <tr key={c.code}>
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-2">
                    <span className="pennant h-5 w-2 shrink-0" style={{ background: c.color }} aria-hidden />
                    <span className="font-semibold">{c.short}</span>
                  </span>
                </td>
                <td className="tnum px-3 py-2.5">{male.toLocaleString("en-US")}</td>
                <td className="tnum px-3 py-2.5">{female.toLocaleString("en-US")}</td>
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-2">
                    <span className="tnum w-12 font-semibold">{(male + female).toLocaleString("en-US")}</span>
                    <span className="h-1.5 w-24 overflow-hidden rounded-sm bg-line">
                      <span className="block h-full" style={{ width: `${((male + female) / max) * 100}%`, background: c.color }} />
                    </span>
                  </span>
                </td>
                <td className="tnum px-3 py-2.5 text-ink3">{mock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const STATUS = { upcoming: "تفتح لاحقًا", open: "مفتوحة", closed: "انتهت" } as const;

function Timeline({ data, now }: { data: AppData; now: Date }) {
  const stations = data.stations.stations;
  const span = useMemo(() => {
    const a = Math.min(...stations.map((s) => +parseRiyadh(s.opens_at)));
    const b = Math.max(...stations.map((s) => +parseRiyadh(s.closes_at)));
    return { a, b, len: b - a };
  }, [stations]);
  const pct = (t: number) => Math.max(0, Math.min(100, ((t - span.a) / span.len) * 100));
  const nowPct = pct(+now);
  return (
    <section>
      <h2 className={sectionTitle}>جدول المحطات</h2>
      <div className={`${card} p-4`}>
        <div className="mb-2 flex justify-between text-xs text-ink3">
          <span>{formatShort(new Date(span.a))}</span>
          <span>{formatShort(new Date(span.b))}</span>
        </div>
        <ol className="space-y-2">
          {stations.map((s) => {
            const st = stationStatus(s, now);
            const from = pct(+parseRiyadh(s.opens_at));
            const to = pct(+parseRiyadh(s.closes_at));
            return (
              <li key={s.id} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 sm:grid-cols-[11rem_1fr_6rem]">
                <span className="truncate text-sm font-medium">
                  <span className="tnum text-ink3">{s.order}</span> {s.title}
                </span>
                <span className="relative h-5 rounded-sm bg-sunk" title={`${formatDayTime(parseRiyadh(s.opens_at))} ← ${formatDayTime(parseRiyadh(s.closes_at))}`}>
                  <span
                    className={`absolute inset-y-0 rounded-sm ${st === "open" ? "bg-green" : st === "closed" ? "bg-line2" : "bg-petrol/40"}`}
                    style={{ insetInlineStart: `${from}%`, width: `${Math.max(to - from, 0.8)}%` }}
                  />
                  <span className="absolute -inset-y-1 w-0.5 bg-stone" style={{ insetInlineStart: `${nowPct}%` }} aria-hidden />
                </span>
                <span className={`hidden text-xs sm:block ${st === "open" ? "font-semibold text-forest" : "text-ink3"}`}>{STATUS[st]}</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 flex items-center gap-2 text-xs text-ink3">
          <span className="h-3 w-0.5 bg-stone" aria-hidden />
          الآن: {formatDayTime(now)}
        </p>
      </div>
    </section>
  );
}

function Invitations({ list, arrivals }: { list: IssuedInvite[]; arrivals: Record<string, Arrival> }) {
  return (
    <section>
      <h2 className={sectionTitle}>
        الدعوات الصادرة <span className="tnum text-ink3">({list.length})</span>
      </h2>
      {list.length === 0 ? (
        <p className="rounded-md bg-sunk px-4 py-3 text-sm text-ink3">ما صدرت دعوات من هذا المتصفح للحين.</p>
      ) : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[34rem] text-sm">
            <thead className="border-b border-line text-xs text-ink3">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">رقم الدعوة</th>
                <th className="px-3 py-2.5 text-start font-medium">الضيف</th>
                <th className="px-3 py-2.5 text-start font-medium">بدعوة من</th>
                <th className="px-3 py-2.5 text-start font-medium">صدرت</th>
                <th className="px-3 py-2.5 text-start font-medium">البوابة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((i) => {
                const a = arrivals[i.code];
                return (
                  <tr key={i.code}>
                    <td className="tnum px-4 py-2.5 font-semibold" dir="ltr" style={{ textAlign: "right" }}>
                      {i.code}
                    </td>
                    <td className="px-3 py-2.5">
                      {i.guestName}
                      {i.guestGender === "أنثى" && <span className="ms-2 text-xs text-ink3">ضيفة</span>}
                    </td>
                    <td className="px-3 py-2.5">{i.graduateName}</td>
                    <td className="tnum px-3 py-2.5 text-ink3">{i.issuedAt ? formatDayTime(new Date(i.issuedAt)) : "-"}</td>
                    <td className="px-3 py-2.5">
                      {a ? (
                        <span className="flex items-center gap-1.5 font-semibold text-forest">
                          <Icon name="checkCircle" size={16} />
                          دخل {formatTime(new Date(a.at))}
                        </span>
                      ) : (
                        <span className="text-ink3">ما وصل</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
