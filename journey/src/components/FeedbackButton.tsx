"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { load, save } from "@/lib/storage";
import Icon from "./ui/Icon";
import Sheet from "./ui/Sheet";
import { btnPrimary } from "./ui/styles";

type Kind = "like" | "bug" | "idea";
const KINDS: { id: Kind; label: string }[] = [
  { id: "bug", label: "فيه مشكلة" },
  { id: "idea", label: "عندي فكرة" },
  { id: "like", label: "عجبني" },
];

/** What the tester was looking at, so a note like "this is broken" still makes sense later. */
function context(): Record<string, string> {
  const q = new URLSearchParams(location.search);
  const profile = load<{ gender?: string; college?: string } | null>("profile", null);
  const guest = load<{ type?: string } | null>("guest", null);
  return {
    page: location.pathname,
    station: document.querySelector("article h2")?.textContent?.trim() ?? document.querySelector("main h1, main h2")?.textContent?.trim() ?? "",
    date: q.get("date") ?? "",
    role: profile ? `graduate ${profile.gender ?? ""}` : guest ? `guest ${guest.type ?? ""}` : "new",
    screen: `${innerWidth}x${innerHeight}`,
    device: navigator.userAgent,
  };
}

/** Floating "ملاحظة" button on every screen: testers send a note straight to the team board. */
export default function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("bug");
  const [text, setText] = useState("");
  const [name, setName] = useState(() => (typeof window === "undefined" ? "" : load("fbName", "")));
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const send = async () => {
    if (!text.trim()) return;
    setState("sending");
    save("fbName", name);
    try {
      const r = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, text, name, context: context() }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setState("sent");
      setText("");
    } catch {
      setState("failed");
    }
  };

  const path = usePathname() ?? "";
  // the team board and the Vibook-styled guest ticket stay clean
  if (path.startsWith("/feedback") || path.startsWith("/ticket")) return null;

  const close = () => {
    setOpen(false);
    if (state !== "sending") setState("idle");
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="chamfer chamfer-sm fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-3 z-40 flex h-11 items-center gap-1.5 bg-petrol px-3 text-sm font-semibold text-white hover:bg-[#0b5266]"
        aria-label="أرسل ملاحظة للفريق"
      >
        <Icon name="chat" size={18} />
        ملاحظة
      </button>

      <Sheet open={open} onClose={close} title="ملاحظتك تفرق">
        {state === "sent" ? (
          <div className="pb-4 text-center">
            <span className="chamfer mx-auto mb-3 grid h-14 w-14 place-items-center bg-green text-white">
              <Icon name="check" size={26} weight="bold" />
            </span>
            <p className="text-lg font-bold text-petrol">وصلت، شكرًا لك</p>
            <p className="mt-1 text-sm text-ink2">الفريق يشوفها ويشتغل عليها.</p>
            <button className={`${btnPrimary} mt-4 w-full`} onClick={() => setState("idle")}>
              أرسل ملاحظة ثانية
            </button>
          </div>
        ) : (
          <div className="space-y-4 pb-2">
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="نوع الملاحظة">
              {KINDS.map((k) => (
                <button
                  key={k.id}
                  role="radio"
                  aria-checked={kind === k.id}
                  onClick={() => setKind(k.id)}
                  className={`h-11 rounded-md border text-sm font-semibold transition-colors ${kind === k.id ? "border-green bg-green text-white" : "border-line2 bg-card text-petrol hover:bg-sunk"}`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="mb-1 block text-sm text-ink2">وش لاحظت؟</span>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder={kind === "bug" ? "مثلًا: زر التذاكر ما يفتح على الآيفون" : kind === "idea" ? "مثلًا: ودي أشوف وين أصلي" : "وش أكثر شي عجبك؟"}
                className="w-full rounded-md border border-line2 bg-card p-3 outline-none focus:border-green"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-ink2">اسمك (اختياري)</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="h-11 w-full rounded-md border border-line2 bg-card px-3 outline-none focus:border-green" />
            </label>
            <p className="text-xs text-ink3">نرسل معها الصفحة اللي أنت فيها ونوع جهازك، عشان نعرف وين المشكلة.</p>
            {state === "failed" && <p className="text-sm font-semibold text-danger">ما وصلت. تأكد من النت وجرّب مرة ثانية.</p>}
            <button className={`${btnPrimary} w-full`} disabled={!text.trim() || state === "sending"} onClick={send}>
              {state === "sending" ? "نرسل..." : "أرسل"}
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}
