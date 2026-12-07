"use client";

import { useCallback, useEffect, useState } from "react";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";
import { btnPrimary, btnSecondary, card } from "@/components/ui/styles";
import { load, save } from "@/lib/storage";

interface Item {
  id: string;
  at: string;
  kind: "like" | "bug" | "idea";
  text: string;
  name?: string;
  done?: boolean;
  country?: string;
  context?: Record<string, string>;
}

const KIND: Record<Item["kind"], { label: string; cls: string }> = {
  bug: { label: "مشكلة", cls: "bg-danger text-white" },
  idea: { label: "فكرة", cls: "bg-petrol text-white" },
  like: { label: "عجبه", cls: "bg-green text-white" },
};
type Filter = "open" | "all" | Item["kind"];

const when = (iso: string) =>
  new Date(iso).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Riyadh" });

function device(ua = "") {
  if (/iPhone|iPad/.test(ua)) return "آيفون/آيباد";
  if (/Android/.test(ua)) return "أندرويد";
  if (/Mac OS/.test(ua)) return "ماك";
  if (/Windows/.test(ua)) return "ويندوز";
  return "جهاز آخر";
}

/** Team board: every note testers send from the "ملاحظة" button, newest first. */
export default function FeedbackBoard() {
  const [key, setKey] = useState("");
  const [input, setInput] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");

  const fetchAll = useCallback(async (k: string) => {
    setError(null);
    try {
      const r = await fetch("/api/feedback", { headers: { "x-team-key": k } });
      if (r.status === 401) {
        setKey("");
        save("teamKey", "");
        setError("الرمز غلط.");
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      setItems(((await r.json()) as { items: Item[] }).items);
    } catch {
      setError("ما قدرنا نجيب الملاحظات. الصفحة تشتغل على الموقع المنشور بس.");
    }
  }, []);

  useEffect(() => {
    const k = load("teamKey", "");
    if (k) {
      setKey(k);
      void fetchAll(k);
    }
  }, [fetchAll]);

  const login = () => {
    const k = input.trim();
    if (!k) return;
    save("teamKey", k);
    setKey(k);
    void fetchAll(k);
  };

  const toggle = async (it: Item) => {
    setItems((xs) => xs?.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)) ?? null);
    await fetch(`/api/feedback/${it.id}`, { method: "PATCH", headers: { "x-team-key": key, "content-type": "application/json" }, body: JSON.stringify({ done: !it.done }) });
  };

  const shown = (items ?? []).filter((x) => (filter === "all" ? true : filter === "open" ? !x.done : x.kind === filter));
  const count = (f: Filter) => (items ?? []).filter((x) => (f === "all" ? true : f === "open" ? !x.done : x.kind === f)).length;

  return (
    <main className="min-h-dvh pb-24">
      <AppBar batch={57}>
        {key && (
          <button onClick={() => fetchAll(key)} className="grid h-10 w-10 place-items-center rounded-md hover:bg-white/10" aria-label="تحديث">
            <Icon name="countdown" size={20} />
          </button>
        )}
      </AppBar>

      <div className="mx-auto max-w-2xl px-4 pt-5">
        <h1 className="text-[26px] font-bold text-petrol">ملاحظات المجرّبين</h1>
        <p className="mb-4 text-ink2">كل اللي ينرسل من زر &quot;ملاحظة&quot; في الموقع.</p>

        {!key ? (
          <div className={`${card} space-y-3 p-5`}>
            <label className="block">
              <span className="mb-1 block text-sm text-ink2">رمز الفريق</span>
              <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && login()} className="h-11 w-full rounded-md border border-line2 px-3 outline-none focus:border-green" />
            </label>
            {error && <p className="text-sm font-semibold text-danger">{error}</p>}
            <button className={`${btnPrimary} w-full`} onClick={login}>
              افتح
            </button>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap gap-2">
              {(["open", "bug", "idea", "like", "all"] as Filter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`h-10 rounded-md border px-3 text-sm font-semibold ${filter === f ? "border-petrol bg-petrol text-white" : "border-line2 bg-card text-petrol"}`}
                >
                  {f === "open" ? "مفتوحة" : f === "all" ? "الكل" : KIND[f].label} ({count(f)})
                </button>
              ))}
            </div>
            {error && <p className="mb-3 text-sm font-semibold text-danger">{error}</p>}
            {items === null && !error && <p className="text-ink3">نحمّل...</p>}
            {items && shown.length === 0 && <p className="text-ink3">ما فيه شي هنا.</p>}
            <ul className="space-y-3">
              {shown.map((it) => (
                <li key={it.id} className={`${card} p-4 ${it.done ? "opacity-60" : ""}`}>
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-ink3">
                    <span className={`rounded-sm px-2 py-0.5 text-xs font-semibold ${KIND[it.kind].cls}`}>{KIND[it.kind].label}</span>
                    <span>{it.name || "بدون اسم"}</span>
                    <span>·</span>
                    <span>{when(it.at)}</span>
                    <span>·</span>
                    <span>{device(it.context?.device)}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-ink">{it.text}</p>
                  {(it.context?.station || it.context?.date) && (
                    <p className="mt-2 text-sm text-ink3">
                      {it.context?.station && <>كان في: {it.context.station}</>}
                      {it.context?.date && <> · التاريخ: <span dir="ltr">{it.context.date}</span></>}
                      {it.context?.role && <> · {it.context.role}</>}
                      {it.context?.flags && <> · تجارب: <span dir="ltr">{it.context.flags}</span></>}
                    </p>
                  )}
                  <button onClick={() => toggle(it)} className={`${btnSecondary} mt-3 h-10 text-sm`}>
                    <Icon name={it.done ? "close" : "check"} size={16} />
                    {it.done ? "رجّعها مفتوحة" : "تم الشغل عليها"}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  );
}
