"use client";

import { setResident, transportGroup, useResident } from "@/lib/resident";
import { sfx } from "@/lib/sound";
import Icon from "../ui/Icon";
import BusRoute from "./BusRoute";
import CampusMap from "./CampusMap";
import type { VisualProps } from "./StationVisual";
import { t, tr } from "@/lib/i18n";

/**
 * merged-transport variant (#17): parking and buses on one page. The lots a
 * graduate may use depend on gender and campus residency (transport.json);
 * the page shows those lots and the nearest bus stop from them.
 */
export default function TransportVisual(props: VisualProps) {
  const { data, me } = props;
  const resident = useResident() ?? me.profile.resident;
  const tp = data.transport;
  if (!tp) return null;

  if (resident === undefined) return <AskResidence female={me.isFemale} />;

  const group = tp.groups[transportGroup(me.isFemale, resident)];
  const [main] = group.lots;

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-line bg-card p-3">
        <div className="mb-2 flex items-center gap-2">
          <p className="flex-1 text-xs text-ink3">{tr(group.label)}</p>
          <button
            onClick={() => {
              setResident(!resident);
              sfx.tap();
            }}
            className="text-xs font-semibold text-green underline underline-offset-4"
          >
            {t(resident ? (me.isFemale ? "v.tr.notRes.f" : "v.tr.notRes.m") : me.isFemale ? "v.tr.isRes.f" : "v.tr.isRes.m")}
          </button>
        </div>
        <p className="mb-2 text-[13px] font-semibold text-petrol">{t("v.tr.allowed")}</p>
        <ul className="flex flex-wrap gap-2">
          {group.lots.map((l, i) => (
            <li key={l.id} className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 ${i === 0 ? "border-petrol bg-sky" : "border-line"}`}>
              <span className="font-bold text-petrol" dir="ltr">
                {l.id}
              </span>
              <span className="text-sm text-ink2">{tr(l.label)}</span>
            </li>
          ))}
        </ul>
      </div>

      <CampusMap {...props} mode="parking" parking={`${main.id} ${main.label}`} />

      <div>
        <p className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-petrol">
          <Icon name="bus" size={18} className="text-green" />
          {t("v.tr.stop", { line: tr(group.stop.line) })}
        </p>
        <BusRoute {...props} pickup={group.stop.name} from={group.stop.from} />
      </div>
    </div>
  );
}

function AskResidence({ female }: { female: boolean }) {
  const options: [boolean, string][] = [
    [true, t(female ? "ob.res.yes.f" : "ob.res.yes.m")],
    [false, t("ob.res.no")],
  ];
  return (
    <div className="rounded-md border border-line bg-card p-4">
      <p className="mb-1 text-lg font-bold text-petrol">{t(female ? "ob.res.q.f" : "ob.res.q.m")}</p>
      <p className="mb-3 text-sm text-ink3">{t("v.tr.differs")}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map(([v, label]) => (
          <button
            key={label}
            onClick={() => {
              setResident(v);
              sfx.tap();
            }}
            className="min-h-12 rounded-md border border-line2 px-3 font-semibold text-petrol hover:bg-mist"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
