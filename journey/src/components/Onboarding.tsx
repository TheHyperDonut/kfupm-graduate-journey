"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { useFlag } from "@/lib/flags";
import { candidates } from "@/lib/personalize";
import { sfx } from "@/lib/sound";
import { formatDate, riyadhDateTime } from "@/lib/time";
import type { AppData, Gender, Profile } from "@/lib/types";
import AppBar from "./ui/AppBar";
import GradWalk from "./ui/GradWalk";
import Icon from "./ui/Icon";
import { btnPrimary, btnSecondary, card, iconBtn } from "./ui/styles";

interface Props {
  data: AppData;
  onDone: (p: Profile) => void;
}

type StepId = "intro" | "gender" | "residence" | "college" | "degree" | "name";
const BASE_PATH: StepId[] = ["intro", "gender", "college", "degree", "name"];
const LABEL: Record<StepId, string> = {
  intro: "",
  gender: "الجنس",
  residence: "السكن",
  college: "الكلية",
  degree: "الدرجة",
  name: "الاسم",
};

export default function Onboarding({ data, onDone }: Props) {
  // merged-transport variant: one more question, because lots depend on campus residency
  const askResidence = useFlag("merged-transport");
  const path: StepId[] = askResidence ? ["intro", "gender", "residence", "college", "degree", "name"] : BASE_PATH;
  const after = (id: StepId) => path.indexOf(id) + 1;
  const [step, setStep] = useState(0);
  const at = path[step];
  const [gender, setGender] = useState<Gender | null>(null);
  const [resident, setResident] = useState<boolean | null>(null);
  const [college, setCollege] = useState<string | null>(null);
  const [degree, setDegree] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [query, setQuery] = useState("");

  const go = (n: number) => {
    setStep(n);
    sfx.tap();
    window.scrollTo({ top: 0 });
  };

  const matches = useMemo(
    () => (gender && college && degree ? candidates(data, { gender, college_code: college, degree }) : []),
    [data, gender, college, degree],
  );
  const filtered = matches.filter((g) => !query || g.name.includes(query) || g.student_id.includes(query));

  const finish = (name: string, graduate_id?: string) => {
    if (!gender || !college || !degree) return;
    sfx.complete();
    onDone({ gender, college_code: college, degree, name, graduate_id, ...(askResidence && resident !== null ? { resident } : {}) });
  };

  const meta = data.stations.meta;
  const pick = <T,>(set: (v: T) => void, v: T, next: number) => {
    set(v);
    setTimeout(() => go(next), 140);
  };

  return (
    <div className="min-h-dvh">
      <AppBar batch={meta.batch} />
      <div className="mx-auto max-w-xl px-5 pb-10 pt-6">
        {step > 0 && (
          <div className="mb-6 flex items-center gap-3">
            <button onClick={() => go(step - 1)} className={`${iconBtn} border border-line bg-card text-petrol hover:bg-sunk`} aria-label="رجوع">
              <Icon name="prev" weight="bold" />
            </button>
            <ol className="flex flex-1 items-center gap-1 text-xs" aria-label={`الخطوة ${step} من ${path.length - 1}`}>
              {path.slice(1).map((id, i) => (
                <li key={id} className="flex-1">
                  <div className={`mb-1 h-1 rounded-sm ${i < step ? "bg-green" : "bg-line"}`} />
                  <span className={i + 1 === step ? "font-semibold text-petrol" : "text-ink3"}>{LABEL[id]}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className={`${card} mb-6 overflow-hidden`}>
          <GradWalk stage="arrive" step={step} female={gender === "أنثى"} color={data.colleges.colleges.find((c) => c.code === college)?.color} />
        </div>

        <AnimatePresence mode="wait">
          <motion.section
            key={step}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {at === "intro" && (
              <div>
                <p className="mb-2 text-sm font-medium text-green">
                  حفل تخرج الدفعة {meta.batch} · {formatDate(riyadhDateTime(meta.ceremony.date, meta.ceremony.start))}
                </p>
                <h1 className="mb-2 text-[32px] font-bold leading-tight text-petrol">رحلتك حتى المنصة</h1>
                <p className="mb-6 leading-relaxed text-ink2">
                  كل اللي يخصك، في وقته. {askResidence ? "خمسة" : "أربعة"} أسئلة بس.
                </p>

                <button onClick={() => go(1)} className={`${btnPrimary} h-12 w-full text-base`}>
                  يلّا نبدأ
                  <Icon name="next" weight="bold" size={18} />
                </button>
                <p className="mt-3 text-center text-xs text-ink3">بياناتك تنحفظ في جهازك بس.</p>
              </div>
            )}

            {at === "gender" && (
              <Question title="خريج ولا خريجة؟" hint="عشان نوريك أماكنك أنت.">
                <Options>
                  {(
                    [
                      ["ذكر", "خريج"],
                      ["أنثى", "خريجة"],
                    ] as const
                  ).map(([g, label]) => (
                    <Option key={g} selected={gender === g} onClick={() => pick(setGender, g as Gender, after("gender"))}>
                      <span className="text-lg font-semibold">{label}</span>
                    </Option>
                  ))}
                </Options>
              </Question>
            )}

            {at === "residence" && (
              <Question title={gender === "أنثى" ? "ساكنة في السكن؟" : "ساكن في السكن؟"} hint="مواقفك تختلف لو أنت ساكن بالجامعة.">
                <Options>
                  {(
                    [
                      [true, gender === "أنثى" ? "إيه، ساكنة بالجامعة" : "إيه، ساكن بالجامعة"],
                      [false, "لا، أجي من برّا"],
                    ] as const
                  ).map(([v, label]) => (
                    <Option key={String(v)} selected={resident === v} onClick={() => pick(setResident, v as boolean, after("residence"))}>
                      <span className="text-lg font-semibold">{label}</span>
                    </Option>
                  ))}
                </Options>
              </Question>
            )}

            {at === "college" && (
              <Question title="وش كليتك؟" hint="كل كلية لها مكانها ودورها.">
                <Options>
                  {data.colleges.colleges.map((c) => (
                    <Option key={c.code} selected={college === c.code} onClick={() => pick(setCollege, c.code, after("college"))}>
                      <span className="pennant h-8 w-2.5 shrink-0" style={{ background: c.color }} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{c.name}</span>
                        <span className="block text-xs text-ink3" dir="ltr" style={{ textAlign: "right" }}>
                          {c.en}
                        </span>
                      </span>
                    </Option>
                  ))}
                </Options>
              </Question>
            )}

            {at === "degree" && (
              <Question title="وش درجتك؟" hint="تفرق في مكان جلوسك ومسيرتك.">
                <Options>
                  {data.colleges.degrees.map((d) => (
                    <Option key={d.id} selected={degree === d.id} onClick={() => pick(setDegree, d.id, after("degree"))}>
                      <span className="flex-1 text-lg font-semibold">{d.id}</span>
                      <span className="text-sm text-ink3">{d.level === "B" ? "البكالوريوس" : "الدراسات العليا"}</span>
                    </Option>
                  ))}
                </Options>
              </Question>
            )}

            {at === "name" && (
              <Question title="اختر اسمك" hint="عشان نعرف مقعدك ويوم روبك.">
                {matches.length > 6 && (
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="دوّر باسمك أو رقمك الجامعي"
                    className="mb-3 h-11 w-full rounded-md border border-line2 bg-card px-3 outline-none placeholder:text-ink3 focus:border-green"
                  />
                )}
                {matches.length > 0 ? (
                  <div className={`${card} max-h-[46dvh] divide-y divide-line overflow-y-auto`}>
                    {filtered.map((g) => (
                      <button
                        key={g.graduate_id}
                        onClick={() => finish(g.name, g.graduate_id)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-start transition-colors hover:bg-mist"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{g.name}</span>
                          <span className="text-xs text-ink3">{g.major}</span>
                        </span>
                        <span className="tnum text-xs text-ink3" dir="ltr">
                          {g.student_id}
                        </span>
                        <Icon name="next" size={16} className="text-ink3" weight="bold" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-md bg-sand px-4 py-3 text-sm text-ink2">ما لقينا أسماء هنا. اكتب اسمك وكمّل.</p>
                )}
                <div className="mt-6">
                  <label htmlFor="typed" className="mb-2 block text-sm font-medium text-ink2">
                    اسمي مو موجود
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="typed"
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      placeholder="اكتب اسمك"
                      className="h-11 min-w-0 flex-1 rounded-md border border-line2 bg-card px-3 outline-none placeholder:text-ink3 focus:border-green"
                    />
                    <button disabled={!typed.trim()} onClick={() => finish(typed.trim())} className={btnSecondary}>
                      كمّل
                    </button>
                  </div>
                </div>
              </Question>
            )}
          </motion.section>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Question({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-1 text-2xl font-bold text-petrol">{title}</h2>
      <p className="mb-5 text-sm text-ink3">{hint}</p>
      {children}
    </div>
  );
}

function Options({ children }: { children: React.ReactNode }) {
  return (
    <div role="radiogroup" className={`${card} divide-y divide-line overflow-hidden`}>
      {children}
    </div>
  );
}

function Option({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`flex min-h-14 w-full items-center gap-3 px-4 py-3 text-start transition-colors ${selected ? "bg-mist" : "hover:bg-sunk"}`}
    >
      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${selected ? "border-green" : "border-line2"}`}>
        {selected && <span className="h-2.5 w-2.5 rounded-full bg-green" />}
      </span>
      {children}
    </button>
  );
}
