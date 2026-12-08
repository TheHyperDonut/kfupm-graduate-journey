"use client";

import { useEffect, useState } from "react";
import { downloadIcs, personalEvents } from "@/lib/calendar";
import type { Me } from "@/lib/personalize";
import { renderShareCard, shareOrDownload } from "@/lib/shareCard";
import { formatDayTime } from "@/lib/time";
import type { AppData } from "@/lib/types";
import Icon from "./ui/Icon";
import { metaText, t, tr, useLang } from "@/lib/i18n";
import { useFlag } from "@/lib/flags";
import Sheet from "./ui/Sheet";
import { btnPrimary, btnSecondary, sectionTitle } from "./ui/styles";

interface Props {
  open: boolean;
  onClose: () => void;
  data: AppData;
  me: Me;
  onReset: () => void;
  secure?: boolean;
  onOpenTime: () => void;
  onOpenSocial: (which: "studio" | "cup") => void;
  onToggleLang: () => void;
}

export default function MenuSheet({ open, onClose, data, me, onReset, secure, onOpenTime, onOpenSocial, onToggleLang }: Props) {
  const lang = useLang();
  const lean = useFlag("lean"); // variant: no College Cup
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const events = personalEvents(data, me);

  useEffect(() => {
    if (!open) return;
    let url: string | null = null;
    renderShareCard(data, me).then((b) => {
      url = URL.createObjectURL(b);
      setPreview(url);
    });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, data, me]);

  const share = async () => {
    setBusy(true);
    const blob = await renderShareCard(data, me);
    await shareOrDownload(blob, t("menu.shareTitle"), t("menu.shareText", { venue: tr(data.stations.meta.ceremony.venue) }));
    setBusy(false);
  };

  return (
    <Sheet open={open} onClose={onClose} title={t("menu.title")}>
      <section className="mb-6">
        <h3 className={`${sectionTitle} flex items-center gap-2`}>
          <Icon name="family" size={18} className="text-green" />
          مع دفعتك
        </h3>
        <div className={`grid gap-2 ${lean ? "grid-cols-1" : "grid-cols-2"}`}>
          {(
            [
              ["studio", "user", "شخصيتي والزملاء", "صمّم شخصيتك بالبشت أو الروب"],
              ["cup", "trophy", "سباق الكليات", "اجمع نقاط لكليتك"],
            ] as const
          ).filter(([id]) => !(lean && id === "cup")).map(([id, icon, title, hint]) => (
            <button
              key={id}
              onClick={() => onOpenSocial(id)}
              className="flex flex-col items-start gap-2 rounded-md border border-line p-3 text-start transition-colors hover:border-green hover:bg-mist"
            >
              <span className="chamfer chamfer-sm grid h-9 w-9 place-items-center bg-sky text-petrol">
                <Icon name={icon} size={20} />
              </span>
              <span className="font-semibold text-petrol">{title}</span>
              <span className="text-xs text-ink3">{hint}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mb-6">
        <h3 className={`${sectionTitle} flex items-center gap-2`}>
          <Icon name="family" size={18} className="text-green" />
          {t("menu.card")}
        </h3>
        <p className="mb-3 text-sm text-ink3">{t("menu.cardHint")}</p>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={t("menu.cardAlt")} className="mb-3 w-full rounded-md border border-line" />
        )}
        <button disabled={busy} onClick={share} className={`${btnPrimary} w-full`}>
          <Icon name="share" size={18} />
          {busy ? t("common.wait") : t("menu.share")}
        </button>
      </section>

      <section className="mb-6">
        <h3 className={`${sectionTitle} flex items-center gap-2`}>
          <Icon name="calendar" size={18} className="text-green" />
          {t("menu.calendar")}
        </h3>
        <ul className="mb-3 divide-y divide-line rounded-md border border-line text-sm">
          {events.map((e) => (
            <li key={e.uid} className="flex justify-between gap-3 px-3 py-2.5">
              <span>{e.title}</span>
              <span className="shrink-0 text-xs text-ink3">{formatDayTime(e.start)}</span>
            </li>
          ))}
        </ul>
        <button onClick={() => downloadIcs(events)} className={`${btnSecondary} w-full`}>
          <Icon name="calendarCheck" size={18} />
          {t("menu.addCal")}
        </button>
      </section>

      <section className="divide-y divide-line border-y border-line">
        <button onClick={onToggleLang} className="flex w-full items-center gap-3 py-3 text-start text-sm font-medium text-petrol hover:bg-sunk">
          <Icon name="chat" size={18} />
          <span className="flex-1">{t("lang.label")}</span>
          <span className="rounded-md border border-line2 px-2 py-0.5 text-xs font-semibold" lang={lang === "en" ? "ar" : "en"}>
            {t("lang.switch")}
          </span>
        </button>
        <button onClick={onOpenTime} className="flex w-full items-center gap-3 py-3 text-start text-sm font-medium text-petrol hover:bg-sunk">
          <Icon name="clock" size={18} />
          <span className="flex-1">{t("j.changeDate")}</span>
          <Icon name="next" size={16} weight="bold" className="text-ink3" />
        </button>
        <button
          onClick={() => {
            onClose();
            onReset();
          }}
          className="flex w-full items-center gap-3 py-3 text-start text-sm font-medium text-petrol hover:bg-sunk"
        >
          <Icon name={secure ? "exit" : "edit"} size={18} />
          <span className="flex-1">{secure ? "تسجيل الخروج" : t("menu.edit")}</span>
          <Icon name="next" size={16} weight="bold" className="text-ink3" />
        </button>
      </section>
      <p className="mt-4 text-center text-xs text-ink3">{metaText("note", data.stations.meta.note)}</p>
    </Sheet>
  );
}
