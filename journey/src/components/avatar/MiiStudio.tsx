"use client";

import {
  ArrowCounterClockwise,
  Check,
  FloppyDisk,
  GraduationCap,
  Info,
  MagnifyingGlass,
  SealCheck,
  Shuffle,
  Smiley,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { celebrateStep } from "@/lib/celebrate";
import { loadData } from "@/lib/data";
import { useFlag } from "@/lib/flags";
import { sfx } from "@/lib/sound";
import type { College, Graduate } from "@/lib/types";
import Sheet from "../ui/Sheet";
import { btn, btnPrimary, btnSecondary, card } from "../ui/styles";
import MiiAvatar from "./MiiAvatar";
import {
  BEARD_OPTIONS,
  BG_TINTS,
  COLLEGE_META,
  COLLEGE_ORDER,
  DEFAULT_MII_CONFIG,
  deterministicMiiForGraduate,
  EYE_STYLES,
  FACE_SHAPES,
  genderFromProfile,
  getCollegeColor,
  getCollegeShort,
  GLASSES_OPTIONS,
  HAIR_COLORS,
  HEADWEAR_OPTIONS,
  loadSavedMii,
  type MiiConfig,
  normalizeArabic,
  OUTFIT_OPTIONS,
  randomMiiConfig,
  randomSimpleConfig,
  SASH_COLORS,
  saveMii,
  SIMPLE_BEARDS,
  SIMPLE_DRESS_CODE,
  SIMPLE_EYE_STYLES,
  SIMPLE_FACE_SHAPES,
  SIMPLE_FEMALE_OUTFITS,
  SIMPLE_GLASSES,
  SIMPLE_MALE_HEADWEAR,
  SIMPLE_MALE_OUTFITS,
  type SimpleGender,
  SKIN_TONES,
  toSimpleConfig,
} from "./miiData";

export interface MiiStudioProps {
  graduate?: Graduate;
  graduates?: Graduate[];
  colleges?: College[];
  onSave?: (config: MiiConfig) => void;
  initialTab?: "studio" | "classmates";
}

type StudioTab = "studio" | "classmates";
type EditorCategory = "face" | "head" | "features" | "attire" | "backdrop";

const CATEGORIES: { id: EditorCategory; label: string }[] = [
  { id: "face", label: "الوجه" },
  { id: "head", label: "الرأس" },
  { id: "features", label: "الملامح" },
  { id: "attire", label: "الزي والوشاح" },
  { id: "backdrop", label: "الخلفية" },
];

type SimpleCategory = "face" | "attire" | "backdrop";

const SIMPLE_CATEGORIES: { id: SimpleCategory; label: string }[] = [
  { id: "face", label: "الوجه" },
  { id: "attire", label: "لبس الحفل" },
  { id: "backdrop", label: "الخلفية" },
];

const PAGE_SIZE = 24;

export default function MiiStudio({
  graduate,
  graduates: graduatesProp,
  colleges: collegesProp,
  onSave,
  initialTab = "studio",
}: MiiStudioProps) {
  const gradId = graduate?.graduate_id ?? "guest";

  const baseConfig = useMemo<MiiConfig>(
    () =>
      graduate
        ? deterministicMiiForGraduate(graduate)
        : {
            ...DEFAULT_MII_CONFIG,
            sashColor: getCollegeColor(),
          },
    [graduate],
  );

  const simple = useFlag("simple-avatar");
  // Guests pick خريج or خريجة; a signed-in graduate gets the wardrobe for their profile.
  const [guestGender, setGuestGender] = useState<SimpleGender>("m");
  const gender: SimpleGender = graduate ? genderFromProfile(graduate.gender) : guestGender;

  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [category, setCategory] = useState<EditorCategory>("face");
  const [config, setConfig] = useState<MiiConfig>(baseConfig);
  const [hasSaved, setHasSaved] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Classmates data & search state
  const [allGraduates, setAllGraduates] = useState<Graduate[]>(graduatesProp ?? []);
  const [loadingGrads, setLoadingGrads] = useState(!graduatesProp);
  const [query, setQuery] = useState("");
  const [collegeFilter, setCollegeFilter] = useState<string>("ALL");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedMate, setSelectedMate] = useState<Graduate | null>(null);

  // Hydrate saved Mii from localStorage after mount (SSR-safe)
  useEffect(() => {
    const saved = loadSavedMii(gradId);
    if (saved) {
      setConfig(saved);
      setHasSaved(true);
    } else {
      setConfig(baseConfig);
      setHasSaved(false);
    }
  }, [gradId, baseConfig]);

  // Self-load graduates if not provided by parent
  useEffect(() => {
    if (graduatesProp) {
      setAllGraduates(graduatesProp);
      setLoadingGrads(false);
      return;
    }
    let active = true;
    loadData()
      .then((d) => {
        if (active) {
          setAllGraduates(d.graduates);
          setLoadingGrads(false);
        }
      })
      .catch(() => {
        if (active) setLoadingGrads(false);
      });
    return () => {
      active = false;
    };
  }, [graduatesProp]);

  // Reset pagination on filter change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, collegeFilter]);

  const collegeList = useMemo(() => {
    if (collegesProp?.length) {
      return collegesProp.map((c) => ({ code: c.code, short: c.short, color: c.color }));
    }
    return COLLEGE_ORDER.map((code) => ({
      code,
      short: COLLEGE_META[code].short,
      color: COLLEGE_META[code].color,
    }));
  }, [collegesProp]);

  const filteredGraduates = useMemo(() => {
    const nq = normalizeArabic(query);
    return allGraduates.filter((g) => {
      if (collegeFilter !== "ALL" && g.college_code !== collegeFilter) return false;
      if (!nq) return true;
      const haystack = normalizeArabic(
        `${g.name} ${g.college} ${g.college_code} ${g.major} ${g.degree}`,
      );
      return haystack.includes(nq);
    });
  }, [allGraduates, query, collegeFilter]);

  const visibleGraduates = filteredGraduates.slice(0, visibleCount);

  // With simple-avatar on, every config is coerced onto one gender's wardrobe.
  const shown = simple ? toSimpleConfig(config, gender) : config;

  const patch = <K extends keyof MiiConfig>(key: K, value: MiiConfig[K]) => {
    sfx.tap();
    setJustSaved(false);
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleRandomize = () => {
    sfx.tap();
    setJustSaved(false);
    setConfig(
      simple
        ? randomSimpleConfig(gender, graduate?.college_code)
        : randomMiiConfig(graduate?.gender, graduate?.college_code),
    );
  };

  const handleReset = () => {
    sfx.tap();
    setJustSaved(false);
    setConfig(baseConfig);
  };

  const handleSave = () => {
    saveMii(gradId, shown);
    setConfig(shown);
    setHasSaved(true);
    setJustSaved(true);
    onSave?.(shown);
    celebrateStep();
  };

  const previewName = graduate?.name ?? "خريج الدفعة 57";
  const previewCollege = graduate
    ? getCollegeShort(graduate.college_code, graduate.college)
    : "جامعة الملك فهد للبترول والمعادن";

  return (
    <div dir="rtl" className="w-full space-y-4 text-ink" data-no-swipe>
      {/* Top segmented switcher */}
      <div className={`${card} grid grid-cols-2 gap-1 p-1`} role="tablist" aria-label="أدوات الشخصية">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "studio"}
          onClick={() => {
            sfx.tap();
            setTab("studio");
          }}
          className={`${btn} h-11 text-sm ${
            tab === "studio"
              ? "bg-petrol text-white"
              : "bg-transparent text-ink2 hover:bg-sunk"
          }`}
        >
          <Smiley size={18} weight="fill" aria-hidden />
          <span>صمّم شخصيتك</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "classmates"}
          onClick={() => {
            sfx.tap();
            setTab("classmates");
          }}
          className={`${btn} h-11 text-sm ${
            tab === "classmates"
              ? "bg-petrol text-white"
              : "bg-transparent text-ink2 hover:bg-sunk"
          }`}
        >
          <UsersThree size={18} weight="fill" aria-hidden />
          <span>ابحث عن زملاءك</span>
          {allGraduates.length > 0 && (
            <span
              className={`tnum rounded-sm px-1.5 py-0.5 text-xs ${
                tab === "classmates"
                  ? "bg-white/20 text-white"
                  : "bg-sunk text-ink3"
              }`}
            >
              {allGraduates.length}
            </span>
          )}
        </button>
      </div>

      {tab === "studio" ? (
        <div className="space-y-3">
          {/* Live Preview Card */}
          <div className={`${card} overflow-hidden`}>
            <div className="brand-stripe" />
            <div className="flex flex-col items-center gap-3 px-4 py-5 sm:flex-row sm:justify-between sm:px-6">
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
                <div className="chamfer bg-sunk p-1.5">
                  <MiiAvatar config={shown} size={136} title={`شخصية ${previewName}`} />
                </div>
                <div className="text-center sm:text-start">
                  <div className="flex items-center justify-center gap-2 sm:justify-start">
                    <span
                      className="pennant h-5 w-2 shrink-0"
                      style={{ background: shown.sashColor }}
                      aria-hidden
                    />
                    <h3 className="text-base font-bold text-petrol">{previewName}</h3>
                  </div>
                  <p className="mt-1 text-xs text-ink3">{previewCollege}</p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    {justSaved ? (
                      <span className="inline-flex items-center gap-1.5 rounded-sm bg-mist px-2.5 py-1 text-xs font-semibold text-green">
                        <SealCheck size={16} weight="fill" aria-hidden />
                        تم حفظ شخصيتك!
                      </span>
                    ) : hasSaved ? (
                      <span className="inline-flex items-center gap-1.5 rounded-sm bg-sunk px-2.5 py-1 text-xs font-medium text-ink2">
                        <SealCheck size={16} weight="fill" className="text-green" aria-hidden />
                        محفوظة في جهازك
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-sm bg-sand px-2.5 py-1 text-xs font-medium text-ink2">
                        عدّلها على ذوقك واحفظها
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-2 border-t border-line bg-sunk p-3 sm:grid-cols-[1fr_1fr_1.4fr]">
              <button
                type="button"
                onClick={handleRandomize}
                className={`${btnSecondary} h-11 px-3 text-sm`}
              >
                <Shuffle size={18} weight="bold" aria-hidden />
                <span>عشوائي</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className={`${btnSecondary} h-11 px-3 text-sm`}
              >
                <ArrowCounterClockwise size={18} weight="bold" aria-hidden />
                <span>إعادة</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                className={`${btnPrimary} col-span-2 h-11 px-4 text-sm sm:col-span-1`}
              >
                <FloppyDisk size={18} weight="fill" aria-hidden />
                <span>حفظ الشخصية</span>
              </button>
            </div>
          </div>

          {/* Customization Controls */}
          {simple ? (
            <SimpleEditor
              config={shown}
              gender={gender}
              canPickGender={!graduate}
              onGender={(g) => {
                sfx.tap();
                setJustSaved(false);
                setGuestGender(g);
              }}
              patch={patch}
            />
          ) : (
          <div className={`${card} overflow-hidden`}>
            {/* Category chips */}
            <div
              className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-line bg-sunk p-2"
              role="tablist"
              aria-label="أقسام التعديل"
            >
              {CATEGORIES.map((c) => {
                const active = category === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      sfx.tap();
                      setCategory(c.id);
                    }}
                    className={`shrink-0 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-green text-white"
                        : "border border-line bg-card text-ink2 hover:bg-mist/60"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-4 p-4">
              {category === "face" && (
                <>
                  <SwatchRow
                    label="لون البشرة"
                    items={SKIN_TONES}
                    selected={config.skinTone}
                    onSelect={(hex) => patch("skinTone", hex)}
                  />
                  <ChipRow
                    label="شكل الوجه"
                    items={FACE_SHAPES}
                    selected={config.faceShape}
                    onSelect={(id) => patch("faceShape", id)}
                  />
                </>
              )}

              {category === "head" && (
                <>
                  <ChipRow
                    label="التسريحة أو الغطاء"
                    items={HEADWEAR_OPTIONS}
                    selected={config.headwear}
                    onSelect={(id) => patch("headwear", id)}
                  />
                  <SwatchRow
                    label="لون الشعر واللحية"
                    items={HAIR_COLORS}
                    selected={config.hairColor}
                    onSelect={(hex) => patch("hairColor", hex)}
                  />
                </>
              )}

              {category === "features" && (
                <>
                  <ChipRow
                    label="العيون"
                    items={EYE_STYLES}
                    selected={config.eyes}
                    onSelect={(id) => patch("eyes", id)}
                  />
                  <ChipRow
                    label="النظارة"
                    items={GLASSES_OPTIONS}
                    selected={config.glasses}
                    onSelect={(id) => patch("glasses", id)}
                  />
                  <ChipRow
                    label="اللحية"
                    items={BEARD_OPTIONS}
                    selected={config.beard}
                    onSelect={(id) => patch("beard", id)}
                  />
                </>
              )}

              {category === "attire" && (
                <>
                  <ChipRow
                    label="الزي"
                    items={OUTFIT_OPTIONS}
                    selected={config.outfit}
                    onSelect={(id) => patch("outfit", id)}
                  />
                  <div>
                    <p className="mb-2 text-xs font-semibold text-petrol">قبعة التخرج</p>
                    <button
                      type="button"
                      onClick={() => patch("cap", !config.cap)}
                      aria-pressed={config.cap}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition-colors ${
                        config.cap
                          ? "border-green bg-mist text-forest"
                          : "border-line2 bg-card text-ink2 hover:bg-sunk"
                      }`}
                    >
                      <GraduationCap size={18} weight="fill" aria-hidden />
                      <span>{config.cap ? "مع قبعة التخرج" : "بدون قبعة"}</span>
                    </button>
                  </div>
                  <SwatchRow
                    label="وشاح الكلية"
                    items={SASH_COLORS}
                    selected={config.sashColor}
                    onSelect={(hex) => patch("sashColor", hex)}
                  />
                </>
              )}

              {category === "backdrop" && (
                <SwatchRow
                  label="خلفية البطاقة"
                  items={BG_TINTS}
                  selected={config.bgTint}
                  onSelect={(hex) => patch("bgTint", hex)}
                />
              )}
            </div>
          </div>
          )}
        </div>
      ) : (
        /* Classmate Search Tab */
        <div className="space-y-3">
          <div className={`${card} space-y-3 p-3.5`}>
            <div className="relative">
              <MagnifyingGlass
                size={18}
                weight="bold"
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink3"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="دوّر بالاسم أو الكلية أو التخصص..."
                aria-label="ابحث عن زملاءك"
                className="h-11 w-full rounded-md border border-line2 bg-sunk pr-10 pl-10 text-sm text-ink placeholder:text-ink3 focus:border-green focus:bg-card focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="مسح البحث"
                  className="absolute top-1/2 left-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-ink3 hover:bg-line/50"
                >
                  <X size={16} weight="bold" aria-hidden />
                </button>
              )}
            </div>

            {/* College filter pills */}
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => {
                  sfx.tap();
                  setCollegeFilter("ALL");
                }}
                className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  collegeFilter === "ALL"
                    ? "border-petrol bg-petrol text-white"
                    : "border-line bg-sunk text-ink2 hover:bg-card"
                }`}
              >
                الكل
              </button>
              {collegeList.map((c) => {
                const active = collegeFilter === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      sfx.tap();
                      setCollegeFilter(c.code);
                    }}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-petrol bg-petrol text-white"
                        : "border-line bg-sunk text-ink2 hover:bg-card"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: c.color }}
                      aria-hidden
                    />
                    <span>{c.short}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-ink3">
              {loadingGrads
                ? "نحمّل قائمة الدفعة..."
                : `لقينا ${filteredGraduates.length} من ${allGraduates.length} خريج وخريجة`}
            </p>
          </div>

          {!loadingGrads && filteredGraduates.length === 0 && (
            <div className={`${card} p-6 text-center`}>
              <p className="text-sm font-semibold text-petrol">ما لقينا نتيجة مطابقة</p>
              <p className="mt-1 text-xs text-ink3">جرّب اسم ثاني أو غيّر تصفية الكلية</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {visibleGraduates.map((g) => {
              const isSelf = graduate?.graduate_id === g.graduate_id;
              const mateConfig = isSelf ? shown : deterministicMiiForGraduate(g);
              const colColor = getCollegeColor(g.college_code);
              return (
                <button
                  key={g.graduate_id}
                  type="button"
                  onClick={() => {
                    sfx.tap();
                    setSelectedMate(g);
                  }}
                  className={`${card} flex flex-col items-center gap-2 p-3 text-center transition-colors hover:border-line2 hover:bg-sunk`}
                >
                  <MiiAvatar config={mateConfig} size={74} title={g.name} />
                  <div className="w-full min-w-0">
                    <p className="truncate text-sm font-bold text-petrol">{g.name}</p>
                    <p className="truncate text-xs text-ink2">{g.major}</p>
                  </div>
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-sm bg-sunk px-2 py-0.5 text-xs text-ink3">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: colColor }}
                      aria-hidden
                    />
                    <span className="truncate">{getCollegeShort(g.college_code, g.college)}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {visibleCount < filteredGraduates.length && (
            <button
              type="button"
              onClick={() => {
                sfx.tap();
                setVisibleCount((v) => v + PAGE_SIZE);
              }}
              className={`${btnSecondary} w-full text-sm`}
            >
              عرض المزيد ({filteredGraduates.length - visibleCount} متبقية)
            </button>
          )}
        </div>
      )}

      {/* Privacy-safe Classmate Card Sheet */}
      <Sheet
        open={selectedMate !== null}
        onClose={() => setSelectedMate(null)}
        title="بطاقة زميل الدفعة"
      >
        {selectedMate && (
          <div className="space-y-4 pb-2">
            <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-sunk p-4 text-center">
              <MiiAvatar
                config={
                  graduate?.graduate_id === selectedMate.graduate_id
                    ? shown
                    : deterministicMiiForGraduate(selectedMate)
                }
                size={132}
                title={selectedMate.name}
              />
              <div>
                <h3 className="text-lg font-bold text-petrol">{selectedMate.name}</h3>
                <p className="mt-0.5 text-sm text-ink2">
                  {selectedMate.degree} · {selectedMate.major}
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-md border border-line bg-card px-3 py-1.5 text-xs font-semibold text-petrol">
                <span
                  className="pennant h-4 w-2 shrink-0"
                  style={{ background: getCollegeColor(selectedMate.college_code) }}
                  aria-hidden
                />
                <span>{selectedMate.college}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-lg border border-line bg-card p-3.5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-ink3">فوج المسيرة</p>
                <p className="font-semibold text-petrol">{selectedMate.march_group}</p>
              </div>
              <div>
                <p className="text-xs text-ink3">ترتيب الكلية في المسيرة</p>
                <p className="tnum font-semibold text-petrol">
                  المركز {selectedMate.college_order_in_march}
                </p>
              </div>
            </div>

            <p className="text-center text-xs text-ink3">
              بطاقة زميل الدفعة 57 · بيانات عامة فقط حفاظاً على الخصوصية
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}

/** simple-avatar editor: three short sections, and only the wardrobe for one gender. */
function SimpleEditor({
  config,
  gender,
  canPickGender,
  onGender,
  patch,
}: {
  config: MiiConfig;
  gender: SimpleGender;
  canPickGender: boolean;
  onGender: (g: SimpleGender) => void;
  patch: <K extends keyof MiiConfig>(key: K, value: MiiConfig[K]) => void;
}) {
  const [category, setCategory] = useState<SimpleCategory>("face");
  const female = gender === "f";

  return (
    <div className={`${card} overflow-hidden`}>
      <div
        className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-line bg-sunk p-2"
        role="tablist"
        aria-label="أقسام التعديل"
      >
        {SIMPLE_CATEGORIES.map((c) => {
          const active = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                sfx.tap();
                setCategory(c.id);
              }}
              className={`min-h-10 shrink-0 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-green text-white"
                  : "border border-line bg-card text-ink2 hover:bg-mist/60"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-4 p-4">
        {canPickGender && (
          <ChipRow
            label="الشخصية"
            items={[
              { id: "m" as SimpleGender, label: "خريج" },
              { id: "f" as SimpleGender, label: "خريجة" },
            ]}
            selected={gender}
            onSelect={onGender}
          />
        )}

        {category === "face" && (
          <>
            <SwatchRow
              label="لون البشرة"
              items={SKIN_TONES}
              selected={config.skinTone}
              onSelect={(hex) => patch("skinTone", hex)}
            />
            <ChipRow
              label="شكل الوجه"
              items={SIMPLE_FACE_SHAPES}
              selected={config.faceShape}
              onSelect={(id) => patch("faceShape", id)}
            />
            <ChipRow
              label="العيون"
              items={SIMPLE_EYE_STYLES}
              selected={config.eyes}
              onSelect={(id) => patch("eyes", id)}
            />
            <ChipRow
              label="النظارة"
              items={SIMPLE_GLASSES}
              selected={config.glasses}
              onSelect={(id) => patch("glasses", id)}
            />
            {!female && (
              <>
                <ChipRow
                  label="اللحية"
                  items={SIMPLE_BEARDS}
                  selected={config.beard}
                  onSelect={(id) => patch("beard", id)}
                />
                {config.beard !== "none" && (
                  <SwatchRow
                    label="لون اللحية"
                    items={HAIR_COLORS}
                    selected={config.hairColor}
                    onSelect={(hex) => patch("hairColor", hex)}
                  />
                )}
              </>
            )}
          </>
        )}

        {category === "attire" && (
          <>
            {female ? (
              <>
                <ChipRow
                  label="الرداء"
                  items={SIMPLE_FEMALE_OUTFITS}
                  selected={config.outfit}
                  onSelect={(id) => patch("outfit", id)}
                />
                <div>
                  <p className="mb-2 text-xs font-semibold text-petrol">قبعة التخرج</p>
                  <button
                    type="button"
                    onClick={() => patch("cap", !config.cap)}
                    aria-pressed={config.cap}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition-colors ${
                      config.cap
                        ? "border-green bg-mist text-forest"
                        : "border-line2 bg-card text-ink2 hover:bg-sunk"
                    }`}
                  >
                    <GraduationCap size={18} weight="fill" aria-hidden />
                    <span>{config.cap ? "مع القبعة" : "بدون قبعة"}</span>
                  </button>
                </div>
                <SwatchRow
                  label="وشاح الكلية"
                  items={SASH_COLORS}
                  selected={config.sashColor}
                  onSelect={(hex) => patch("sashColor", hex)}
                />
              </>
            ) : (
              <>
                <ChipRow
                  label="غطاء الراس"
                  items={SIMPLE_MALE_HEADWEAR}
                  selected={config.headwear}
                  onSelect={(id) => patch("headwear", id)}
                />
                <ChipRow
                  label="البشت"
                  items={SIMPLE_MALE_OUTFITS}
                  selected={config.outfit}
                  onSelect={(id) => patch("outfit", id)}
                />
              </>
            )}
            <p className="flex items-start gap-2 rounded-md border border-line bg-sunk px-3 py-2.5 text-xs text-ink2">
              <Info size={16} weight="fill" className="mt-px shrink-0 text-petrol" aria-hidden />
              <span>{SIMPLE_DRESS_CODE[gender]}</span>
            </p>
          </>
        )}

        {category === "backdrop" && (
          <>
            <SwatchRow
              label="خلفية البطاقة"
              items={BG_TINTS}
              selected={config.bgTint}
              onSelect={(hex) => patch("bgTint", hex)}
            />
            {!female && (
              <SwatchRow
                label="لون الكلية"
                items={SASH_COLORS}
                selected={config.sashColor}
                onSelect={(hex) => patch("sashColor", hex)}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SwatchRow({
  label,
  items,
  selected,
  onSelect,
}: {
  label: string;
  items: readonly { id: string; label: string; hex: string }[];
  selected: string;
  onSelect: (hex: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-petrol">{label}</p>
      <div className="flex flex-wrap gap-2.5">
        {items.map((item) => {
          const active = selected.toLowerCase() === item.hex.toLowerCase();
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.hex)}
              title={item.label}
              aria-label={item.label}
              aria-pressed={active}
              className={`grid h-11 w-11 place-items-center rounded-full border-2 transition-transform ${
                active ? "scale-105 border-petrol" : "border-line2 hover:scale-105"
              }`}
              style={{ background: item.hex }}
            >
              {active && (
                <Check
                  size={18}
                  weight="bold"
                  className={isLightHex(item.hex) ? "text-petrol" : "text-white"}
                  aria-hidden
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ChipRow<T extends string>({
  label,
  items,
  selected,
  onSelect,
}: {
  label: string;
  items: readonly { id: T; label: string }[];
  selected: T;
  onSelect: (id: T) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-petrol">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => {
          const active = selected === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-pressed={active}
              className={`min-h-10 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "border-green bg-mist text-forest"
                  : "border-line bg-sunk text-ink2 hover:border-line2 hover:bg-card"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}
