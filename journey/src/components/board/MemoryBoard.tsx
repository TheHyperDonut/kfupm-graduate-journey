"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { boardLink, familyMessages, type FamilyMessage } from "@/lib/familyMessage";
import { useLang } from "@/lib/i18n";
import type { Me } from "@/lib/personalize";
import { ownerKey } from "@/lib/ticketing";
import Icon from "../ui/Icon";
import { btnPrimary, btnSecondary } from "../ui/styles";

/**
 * The graduate's memory board. Before the ceremony: a link to send to anyone
 * (friends, family, professors) and a sealed count. After it (or in the judges'
 * preview): every note and photo people left, including guests' ticket messages.
 */
export default function MemoryBoard({ me, open }: { me: Me; open: boolean }) {
  const en = useLang() === "en";
  const owner = ownerKey(me);
  const [items, setItems] = useState<FamilyMessage[] | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    familyMessages(owner).then((m) => live && setItems(m));
    return () => {
      live = false;
    };
  }, [owner]);

  const share = async () => {
    const url = boardLink(owner, me.firstName, me.isFemale);
    const text = en
      ? `Write me a few words and add a photo; I'll read them after graduation.`
      : `اكتب لي كلمة وحط صورة تجمعنا، أقراها بعد حفل التخرج.`;
    if (navigator.share) {
      try {
        await navigator.share({ title: en ? "My memory board" : "لوحة ذكرياتي", text, url });
        return;
      } catch {
        /* closed the share sheet: fall back to copying */
      }
    }
    await navigator.clipboard?.writeText(`${text}\n${url}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const count = items?.length ?? 0;

  return (
    <section className="border-t border-line px-5 py-5 sm:px-7">
      <div className="mb-4 flex items-start gap-3">
        <span className="chamfer chamfer-sm grid h-10 w-10 shrink-0 place-items-center bg-petrol text-gold">
          <Icon name={open ? "heart" : "lock"} size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-petrol">{en ? "Your memory board" : "لوحة ذكرياتك"}</h3>
          <p className="text-sm leading-relaxed text-ink3">
            {open
              ? en
                ? "Everything people wrote for you, with their photos."
                : "كل اللي كتبوه لك، مع صورهم."
              : en
                ? "Send the link to anyone: friends, family, professors. They write and add a photo, and it opens after the ceremony."
                : "أرسل الرابط لأي أحد: أصحابك، أهلك، دكاترتك. يكتبون لك ويحطون صورة، وتنفتح اللوحة بعد الحفل."}
          </p>
        </div>
      </div>

      {!open && (
        <div className="space-y-3">
          <div className="chamfer flex items-center gap-3 bg-sky px-4 py-3">
            <Icon name="lock" size={18} className="text-petrol" />
            <p className="text-sm font-semibold text-petrol">
              {items === null
                ? "…"
                : count === 0
                  ? en
                    ? "No notes yet. Send the link."
                    : "ما وصلك شي للحين. أرسل الرابط."
                  : en
                    ? `${count} sealed until after the ceremony`
                    : `${count === 1 ? "كلمة وحدة" : count === 2 ? "كلمتين" : `${count} كلمات`} مقفلة لين بعد الحفل`}
            </p>
          </div>
          <button type="button" onClick={share} className={`${btnPrimary} w-full`}>
            <Icon name={copied ? "check" : "share"} size={18} />
            {copied ? (en ? "Link copied" : "انتسخ الرابط") : en ? "Send my board link" : "أرسل رابط لوحتي"}
          </button>
        </div>
      )}

      {open && (
        <>
          {items === null && <p className="text-sm text-ink3">…</p>}
          {items && items.length === 0 && (
            <p className="chamfer bg-sand px-4 py-3 text-sm text-ink2">{en ? "Nobody has written yet." : "ما أحد كتب للحين."}</p>
          )}
          {items && items.length > 0 && (
            <ul className="columns-1 gap-3 sm:columns-2">
              {items.map((m, i) => (
                <motion.li
                  key={m.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i, 8) * 0.08, duration: 0.3 }}
                  className="chamfer mb-3 break-inside-avoid overflow-hidden border border-line bg-card"
                >
                  {m.photo && (
                    // eslint-disable-next-line @next/next/no-img-element -- photos come from our worker or this device
                    <img src={m.photo} alt={en ? `Photo from ${m.from}` : `صورة من ${m.from}`} loading="lazy" className="w-full object-cover" />
                  )}
                  <div className="p-4">
                    <p className="whitespace-pre-line leading-relaxed text-ink">{m.text}</p>
                    <p className="mt-2 text-sm font-semibold text-forest">{m.from}</p>
                  </div>
                </motion.li>
              ))}
            </ul>
          )}
          <button type="button" onClick={share} className={`${btnSecondary} mt-2 w-full`}>
            <Icon name={copied ? "check" : "share"} size={18} />
            {copied ? (en ? "Link copied" : "انتسخ الرابط") : en ? "Share my board link" : "شارك رابط لوحتي"}
          </button>
        </>
      )}
    </section>
  );
}
