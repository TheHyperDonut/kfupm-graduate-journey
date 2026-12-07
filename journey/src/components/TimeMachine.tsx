"use client";

import { useMemo } from "react";
import { sfx } from "@/lib/sound";
import { formatDay, formatDayTime, parseRiyadh, riyadhDateTime } from "@/lib/time";
import type { AppData } from "@/lib/types";
import { isSimulated, setSimulatedTime } from "@/lib/useNow";
import Icon from "./ui/Icon";
import Sheet from "./ui/Sheet";
import { t } from "@/lib/i18n";
import { btnPrimary } from "./ui/styles";

const HOUR = 3_600_000;

/**
 * Date tool required by the brief: preview the journey on any day. The range
 * and the presets come from stations.json, so they follow the data.
 */
interface Props {
  open: boolean;
  onClose: () => void;
  data: AppData;
  now: Date;
  /** "Open every station" switch, so judges and reviewers are never blocked by locks. */
  previewAll: boolean;
  onPreviewAll: (on: boolean) => void;
}

export default function TimeMachine({ open, onClose, data, now, previewAll, onPreviewAll }: Props) {
  const stations = data.stations.stations;
  const meta = data.stations.meta;

  const [min, max] = useMemo(() => {
    const opens = stations.map((s) => +parseRiyadh(s.opens_at));
    const closes = stations.map((s) => +parseRiyadh(s.closes_at));
    return [Math.min(...opens) - 3 * 24 * HOUR, Math.max(...closes)];
  }, [stations]);

  const presets = useMemo(() => {
    const ceremonyDay = meta.ceremony.date;
    return [
      { label: t("tm.p.verify"), at: parseRiyadh(stations[0].opens_at) },
      { label: t("tm.p.gown"), at: parseRiyadh(stations.find((s) => s.id === "gown-pickup")?.opens_at ?? stations[0].opens_at) },
      { label: t("tm.p.rehearsal"), at: riyadhDateTime(meta.rehearsal.date, "18:00") },
      { label: t("tm.p.arrival"), at: riyadhDateTime(ceremonyDay, "15:30") },
      { label: t("tm.p.during"), at: riyadhDateTime(ceremonyDay, "20:30") },
      { label: t("tm.p.after"), at: riyadhDateTime(ceremonyDay, "22:15") },
    ];
  }, [stations, meta]);

  const value = Math.min(max, Math.max(min, +now));
  const pct = ((value - min) / (max - min)) * 100;

  return (
    <Sheet open={open} onClose={onClose} title={t("j.changeDate")}>
      <p className="mb-4 text-sm text-ink3">{t("tm.hint")}</p>

      <div className="mb-5 border-s-0 border-t-2 border-petrol bg-sunk px-4 py-3">
        <p className="text-xs text-ink3">{isSimulated() ? t("tm.viewing") : t("tm.now")}</p>
        <p className="text-lg font-bold text-petrol">{formatDayTime(now)}</p>
      </div>

      <div data-no-swipe className="mb-6 px-1">
        <input
          type="range"
          className="timeline w-full"
          min={min}
          max={max}
          step={HOUR}
          value={value}
          style={{ ["--p" as string]: `${pct}%` }}
          onChange={(e) => setSimulatedTime(new Date(Number(e.target.value)))}
          aria-label={t("tm.pick")}
          dir="rtl"
        />
        <div className="mt-2 flex text-ink3 justify-between text-xs">
          <span>{formatDay(new Date(min))}</span>
          <span>{formatDay(new Date(max))}</span>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-2">
        {presets.map((p) => (
          <button
            key={p.label}
            onClick={() => {
              setSimulatedTime(p.at);
              sfx.tap();
            }}
            className="h-11 rounded-md border border-line px-3 text-sm font-medium text-petrol transition-colors hover:border-green hover:bg-mist"
          >
            {p.label}
          </button>
        ))}
      </div>

      <button
        onClick={() => {
          setSimulatedTime(null);
          onClose();
        }}
        className={`${btnPrimary} w-full`}
      >
        {t("tm.reset")}
      </button>

      <label className="mt-5 flex cursor-pointer items-center gap-3 border-t border-line pt-4">
        <Icon name="unlock" size={18} className={previewAll ? "text-green" : "text-ink3"} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-ink2">فتح كل المحطات للمعاينة</span>
          <span className="block text-xs text-ink3">تنقّل بين المحطات بدون قفل. تغيير التاريخ يفتحها بعد.</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={previewAll}
          onChange={(e) => {
            onPreviewAll(e.target.checked);
            sfx.tap();
          }}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={`relative h-6 w-10 shrink-0 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-green ${previewAll ? "bg-green" : "bg-line2"}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-card transition-all ${previewAll ? "start-[18px]" : "start-0.5"}`} />
        </span>
      </label>
    </Sheet>
  );
}
