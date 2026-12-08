"use client";

import { useEffect, useState } from "react";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";
import { btnPrimary, btnSecondary, card } from "@/components/ui/styles";
import { BOARD_MAX, compressPhoto, sendFamilyMessage } from "@/lib/familyMessage";
import { load, save } from "@/lib/storage";

interface Invite {
  owner: string;
  name: string;
  female: boolean;
}

/**
 * Memory-board invite page (/board/?o=owner&n=name&f=1). The graduate sends this
 * link to anyone: friends, family, a professor. They write a few lines and can add
 * a photo; it stays sealed until after the ceremony, then shows on the graduate's board.
 */
export default function BoardPage() {
  const [invite, setInvite] = useState<Invite | null | undefined>(undefined);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const owner = q.get("o")?.trim();
    const name = q.get("n")?.trim();
    setInvite(owner && name ? { owner: owner.slice(0, 80), name: name.slice(0, 40), female: q.get("f") === "1" } : null);
  }, []);

  return (
    <div className="min-h-dvh">
      <AppBar batch={57} />
      <main dir="rtl" className="mx-auto max-w-xl px-5 pb-48 pt-6">
        {invite === null && <p className={`${card} p-6 text-center text-ink2`}>الرابط هذا ناقص. اطلب من الخريج يرسله لك من جديد.</p>}
        {invite && <BoardForm invite={invite} />}
      </main>
    </div>
  );
}

function BoardForm({ invite }: { invite: Invite }) {
  const { owner, name, female } = invite;
  const sentKey = `board-sent:${owner}`;
  const [from, setFrom] = useState("");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "photo" | "sending" | "sent">(() => (load<boolean>(sentKey, false) ? "sent" : "idle"));
  const [error, setError] = useState<string | null>(null);
  const him = female ? "ها" : "ه";

  if (state === "sent") {
    return (
      <section className={`${card} p-6 text-center`}>
        <span className="chamfer mx-auto mb-4 grid h-16 w-16 place-items-center bg-green text-white">
          <Icon name="sealCheck" size={30} />
        </span>
        <h1 className="text-2xl font-bold text-petrol">وصلت كلمتك</h1>
        <p className="mt-2 leading-relaxed text-ink2">
          مقفلة لين بعد الحفل، وبعدها تنفتح لـ{name} مع كل اللي كتبوا ل{him}.
        </p>
        <button
          type="button"
          onClick={() => {
            save(sentKey, false);
            setText("");
            setPhoto(null);
            setState("idle");
          }}
          className={`${btnSecondary} mt-5`}
        >
          <Icon name="edit" size={18} />
          اكتب كلمة ثانية
        </button>
      </section>
    );
  }

  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim() || !from.trim()) return;
        setState("sending");
        await sendFamilyMessage(owner, from, text, photo ?? undefined, BOARD_MAX);
        save(sentKey, true);
        setState("sent");
      }}
    >
      <header>
        <span className="pennant mb-4 block h-10 w-3 bg-green" aria-hidden />
        <p className="mb-1 text-sm font-medium text-green">لوحة ذكريات {name} · الدفعة 57</p>
        <h1 className="text-[28px] font-bold leading-tight text-petrol">اكتب لـ{name} كلمة {female ? "تقراها" : "يقراها"} بعد الحفل</h1>
        <p className="mt-2 leading-relaxed text-ink2">
          {name} {female ? "عزمتك" : "عزمك"} تكتب على لوحت{him}. كلمتك وصورتك تنقفل لين بعد حفل التخرج، وبعدها تنفتح ل{him} مع كل اللي كتبوا.
        </p>
      </header>

      <div>
        <label htmlFor="from" className="mb-2 block text-sm font-semibold text-ink2">
          اسمك
        </label>
        <input
          id="from"
          value={from}
          onChange={(e) => setFrom(e.target.value.slice(0, 60))}
          placeholder="مثلًا: أمك، أبو فهد، زميلك في المختبر"
          className="h-12 w-full rounded-md border border-line2 bg-card px-3 outline-none placeholder:text-ink3 focus:border-green"
        />
      </div>

      <div>
        <label htmlFor="text" className="mb-2 block text-sm font-semibold text-ink2">
          كلمتك
        </label>
        <textarea
          id="text"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, BOARD_MAX))}
          rows={6}
          placeholder={`ذكرى، دعوة، أو كلمة ${female ? "تفرحها" : "تفرحه"}…`}
          className="w-full resize-none rounded-md border border-line2 bg-card p-3 leading-relaxed outline-none placeholder:text-ink3 focus:border-green"
        />
        <p className="tnum mt-1 text-end text-xs text-ink3" dir="ltr">
          {text.length} / {BOARD_MAX}
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-ink2">صورة (اختياري)</p>
        {photo ? (
          <div className={`${card} overflow-hidden`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL preview */}
            <img src={photo} alt="الصورة اللي اخترتها" className="max-h-80 w-full object-cover" />
            <button type="button" onClick={() => setPhoto(null)} className="flex h-11 w-full items-center justify-center gap-2 border-t border-line text-sm font-semibold text-danger">
              <Icon name="close" size={16} />
              شيل الصورة
            </button>
          </div>
        ) : (
          <label className={`${card} flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 border-dashed p-4 text-ink3 hover:bg-sunk`}>
            <Icon name="camera" size={26} />
            <span className="text-sm font-semibold">{state === "photo" ? "لحظة…" : "أضف صورة تجمعكم"}</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                setError(null);
                setState("photo");
                try {
                  setPhoto(await compressPhoto(f));
                } catch {
                  setError("ما قدرنا نفتح الصورة، جرّب صورة ثانية.");
                }
                setState("idle");
              }}
            />
          </label>
        )}
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </div>

      <button type="submit" disabled={!text.trim() || !from.trim() || state !== "idle"} className={`${btnPrimary} h-12 w-full text-base`}>
        {state === "sending" ? "نرسل…" : "أرسل كلمتي"}
        <Icon name="next" weight="bold" size={18} />
      </button>
      <p className="text-center text-xs text-ink3">ما يشوفها أحد غير {name}، وبعد الحفل بس.</p>
    </form>
  );
}
