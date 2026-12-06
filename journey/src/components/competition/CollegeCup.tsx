"use client";

import {
  CheckCircle,
  Crown,
  Lightning,
  Medal,
  Question,
  SealCheck,
  Trophy,
  X,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { celebrateStep } from "@/lib/celebrate";
import { loadData } from "@/lib/data";
import { sfx } from "@/lib/sound";
import { load } from "@/lib/storage";
import type { College, Graduate } from "@/lib/types";
import { getCollegeColor, getCollegeShort } from "../avatar/miiData";
import { btnPrimary, card } from "../ui/styles";
import {
  type CollegeStanding,
  computeStandings,
  type CupLedger,
  POINT_VALUES,
  type PointsBreakdown,
  saveLedger,
  syncVerifiedClaims,
  TRIVIA_QUESTIONS,
} from "./cupData";

export interface CollegeCupProps {
  graduate?: Graduate;
  graduates?: Graduate[];
  colleges?: College[];
  completedStationIds?: string[];
}

type SortMode = "points" | "participation";

const EMPTY_BREAKDOWN: PointsBreakdown = {
  stationsCount: 0,
  stationsPts: 0,
  miiPts: 0,
  albumPts: 0,
  triviaPts: 0,
  triviaCorrectCount: 0,
  triviaDone: false,
};

export default function CollegeCup({
  graduate,
  graduates: graduatesProp,
  colleges: collegesProp,
  completedStationIds,
}: CollegeCupProps) {
  const gradId = graduate?.graduate_id ?? "guest";
  const userCollegeCode = graduate?.college_code ?? "CEP";

  const [allGraduates, setAllGraduates] = useState<Graduate[]>(graduatesProp ?? []);
  const [sortMode, setSortMode] = useState<SortMode>("points");
  const [ledger, setLedger] = useState<CupLedger>({
    claimed: {},
    triviaAnswers: {},
    triviaSubmitted: false,
  });
  const [userPoints, setUserPoints] = useState(0);
  const [breakdown, setBreakdown] = useState<PointsBreakdown>(EMPTY_BREAKDOWN);
  const [quizIndex, setQuizIndex] = useState(0);

  const refreshClaims = useCallback(() => {
    const doneIds = completedStationIds ?? load<string[]>("done", []);
    const synced = syncVerifiedClaims(gradId, doneIds);
    setLedger(synced.ledger);
    setUserPoints(synced.totalPoints);
    setBreakdown(synced.breakdown);

    const firstUnanswered = TRIVIA_QUESTIONS.findIndex(
      (q) => synced.ledger.triviaAnswers[q.id] === undefined,
    );
    if (firstUnanswered >= 0) {
      setQuizIndex(firstUnanswered);
    }
  }, [gradId, completedStationIds]);

  // Hydrate claims & subscribe to live updates from MiiStudio / RobeAlbum / stations
  useEffect(() => {
    refreshClaims();
    const onUpdate = () => refreshClaims();
    window.addEventListener("gj57:social-update", onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener("gj57:social-update", onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, [refreshClaims]);

  // Self-load graduates if not passed
  useEffect(() => {
    if (graduatesProp) {
      setAllGraduates(graduatesProp);
      return;
    }
    let active = true;
    loadData()
      .then((d) => {
        if (active) setAllGraduates(d.graduates);
      })
      .catch(() => {
        /* falls back to FALLBACK_COLLEGE_COUNTS */
      });
    return () => {
      active = false;
    };
  }, [graduatesProp]);

  const sortedStandings = useMemo(() => {
    const list = computeStandings(allGraduates, userCollegeCode, userPoints, collegesProp);
    return [...list].sort((a, b) => {
      if (sortMode === "participation") {
        if (b.participationPct !== a.participationPct) {
          return b.participationPct - a.participationPct;
        }
        return b.totalPoints - a.totalPoints;
      }
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      return b.participationPct - a.participationPct;
    });
  }, [allGraduates, userCollegeCode, userPoints, collegesProp, sortMode]);

  const maxMetric = useMemo(() => {
    if (sortMode === "participation") return 100;
    return Math.max(1, ...sortedStandings.map((s) => s.totalPoints));
  }, [sortedStandings, sortMode]);

  const userRank = sortedStandings.findIndex((s) => s.isUserCollege) + 1;
  const userCollegeColor = getCollegeColor(userCollegeCode);
  const userCollegeShort = getCollegeShort(userCollegeCode, graduate?.college);

  const podiumOrder: { standing: CollegeStanding; rank: 1 | 2 | 3 }[] =
    sortedStandings.length >= 3
      ? [
          { standing: sortedStandings[1], rank: 2 },
          { standing: sortedStandings[0], rank: 1 },
          { standing: sortedStandings[2], rank: 3 },
        ]
      : [];

  const currentQuestion = TRIVIA_QUESTIONS[quizIndex];
  const currentAnswer = currentQuestion ? ledger.triviaAnswers[currentQuestion.id] : undefined;

  const handleAnswerTrivia = (optionIdx: number) => {
    if (!currentQuestion || currentAnswer !== undefined) return;
    const isCorrect = optionIdx === currentQuestion.correctIndex;
    const claimKey = `trivia:${currentQuestion.id}`;

    const nextLedger: CupLedger = {
      claimed: {
        ...ledger.claimed,
        [claimKey]:
          ledger.claimed[claimKey] !== undefined
            ? ledger.claimed[claimKey]
            : isCorrect
              ? POINT_VALUES.TRIVIA_CORRECT
              : 0,
      },
      triviaAnswers: {
        ...ledger.triviaAnswers,
        [currentQuestion.id]: optionIdx,
      },
      triviaSubmitted:
        ledger.triviaSubmitted ||
        TRIVIA_QUESTIONS.every(
          (q) =>
            q.id === currentQuestion.id || ledger.triviaAnswers[q.id] !== undefined,
        ),
    };

    saveLedger(gradId, nextLedger);
    if (isCorrect) sfx.check();
    else sfx.tap();
    refreshClaims();

    const allDoneNow = TRIVIA_QUESTIONS.every(
      (q) => nextLedger.triviaAnswers[q.id] !== undefined,
    );
    if (allDoneNow) {
      const anyCorrect = TRIVIA_QUESTIONS.some(
        (q) => nextLedger.triviaAnswers[q.id] === q.correctIndex,
      );
      if (anyCorrect) celebrateStep();
    }
  };

  return (
    <div dir="rtl" className="w-full space-y-4 text-ink" data-no-swipe>
      {/* Header & Graduate Contribution Summary */}
      <div className={`${card} overflow-hidden`}>
        <div className="brand-stripe" />
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-sand text-stone">
                <Trophy size={22} weight="fill" aria-hidden />
              </div>
              <div>
                <h3 className="text-base font-bold text-petrol">سباق الكليات</h3>
                <p className="mt-0.5 text-xs text-ink3">
                  كليتك الحين في المركز{" "}
                  <span className="tnum font-bold text-petrol">{userRank}</span> · كل إنجاز يرفعها
                </p>
              </div>
            </div>
            <div className="rounded-md border border-line bg-sunk px-3 py-1.5 text-center">
              <p className="tnum text-base font-bold leading-tight text-green">{userPoints}</p>
              <p className="text-xs text-ink3">نقطتك</p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-md border border-line bg-sunk px-3 py-2 text-xs">
            <span
              className="pennant h-4 w-2 shrink-0"
              style={{ background: userCollegeColor }}
              aria-hidden
            />
            <span className="font-semibold text-petrol">{userCollegeShort}</span>
            <span className="text-ink3">· رصيد موثق دون تكرار</span>
          </div>

          {/* 4 Verified Point Sources */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <SourcePill
              label="المحطات المنجزة"
              value={
                breakdown.stationsCount > 0
                  ? `${breakdown.stationsCount} (+${breakdown.stationsPts})`
                  : "0 نقطة"
              }
              active={breakdown.stationsPts > 0}
            />
            <SourcePill
              label="شخصية Mii"
              value={breakdown.miiPts > 0 ? `+${breakdown.miiPts} نقطة` : "لم تُحفظ"}
              active={breakdown.miiPts > 0}
            />
            <SourcePill
              label="ألبوم البشت"
              value={breakdown.albumPts > 0 ? `+${breakdown.albumPts} نقطة` : "لم تُنشر"}
              active={breakdown.albumPts > 0}
            />
            <SourcePill
              label="تحدي التقاليد"
              value={
                breakdown.triviaDone
                  ? `${breakdown.triviaCorrectCount}/3 (+${breakdown.triviaPts})`
                  : `+${breakdown.triviaPts}/90`
              }
              active={breakdown.triviaPts > 0}
            />
          </div>
        </div>
      </div>

      {/* Mode Toggle + Top-3 Podium + Full 6-College Table */}
      <div className={`${card} space-y-4 p-4`}>
        <div
          className="grid grid-cols-2 gap-1 rounded-md border border-line bg-sunk p-1"
          role="tablist"
          aria-label="طريقة الترتيب"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sortMode === "points"}
            onClick={() => {
              sfx.tap();
              setSortMode("points");
            }}
            className={`h-10 rounded-md text-xs font-semibold transition-colors ${
              sortMode === "points"
                ? "bg-petrol text-white"
                : "text-ink2 hover:bg-card"
            }`}
          >
            مجموع النقاط
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sortMode === "participation"}
            onClick={() => {
              sfx.tap();
              setSortMode("participation");
            }}
            className={`h-10 rounded-md text-xs font-semibold transition-colors ${
              sortMode === "participation"
                ? "bg-petrol text-white"
                : "text-ink2 hover:bg-card"
            }`}
          >
            نسبة المشاركة %
          </button>
        </div>

        {/* Sleek Top-3 Podium */}
        {podiumOrder.length === 3 && (
          <div className="grid grid-cols-3 items-end gap-2 pt-2">
            {podiumOrder.map(({ standing, rank }) => {
              const isFirst = rank === 1;
              const pedestalH = isFirst ? "min-h-36" : rank === 2 ? "min-h-30" : "min-h-26";
              return (
                <div
                  key={standing.code}
                  className={`flex flex-col justify-between rounded-lg border p-2.5 text-center ${pedestalH} ${
                    standing.isUserCollege
                      ? "border-green bg-mist/60"
                      : isFirst
                        ? "border-stone/40 bg-sand"
                        : "border-line bg-sunk"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    {isFirst ? (
                      <Crown size={20} weight="fill" className="text-stone" aria-hidden />
                    ) : (
                      <Medal
                        size={18}
                        weight="fill"
                        className={rank === 2 ? "text-petrol" : "text-ink3"}
                        aria-hidden
                      />
                    )}
                    <span className="tnum text-xs font-bold text-ink3">#{rank}</span>
                  </div>

                  <div className="my-1.5 flex flex-col items-center gap-1">
                    <span
                      className="pennant h-2 w-8"
                      style={{ background: standing.color }}
                      aria-hidden
                    />
                    <p className="line-clamp-2 text-xs font-bold leading-tight text-petrol">
                      {standing.short}
                    </p>
                  </div>

                  <div>
                    <p className="tnum text-sm font-bold text-ink">
                      {sortMode === "points"
                        ? standing.totalPoints.toLocaleString("en-US")
                        : `${standing.participationPct}%`}
                    </p>
                    <p className="text-xs text-ink3">
                      {standing.isUserCollege ? "كليتك" : standing.code}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Full 6-College Leaderboard */}
        <div className="space-y-2">
          {sortedStandings.map((s, idx) => {
            const rank = idx + 1;
            const value = sortMode === "points" ? s.totalPoints : s.participationPct;
            const barWidth = Math.max(6, Math.round((value / maxMetric) * 100));

            return (
              <div
                key={s.code}
                className={`rounded-lg border p-3 transition-colors ${
                  s.isUserCollege
                    ? "border-green bg-mist/40"
                    : "border-line bg-card"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`tnum grid h-7 w-7 shrink-0 place-items-center rounded-md text-xs font-bold ${
                        rank === 1
                          ? "bg-sand text-stone"
                          : "bg-sunk text-petrol"
                      }`}
                    >
                      {rank}
                    </span>
                    <span
                      className="pennant h-6 w-2 shrink-0"
                      style={{ background: s.color }}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-petrol">{s.short}</p>
                        {s.isUserCollege && (
                          <span className="shrink-0 rounded-sm bg-green px-1.5 py-0.5 text-xs font-semibold text-white">
                            كليتك
                          </span>
                        )}
                      </div>
                      <p className="tnum text-xs text-ink3">
                        شارك {s.activeGraduates} من {s.totalGraduates} خريج
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-end">
                    <p className="tnum text-sm font-bold text-petrol">
                      {sortMode === "points"
                        ? `${s.totalPoints.toLocaleString("en-US")} نقطة`
                        : `${s.participationPct}%`}
                    </p>
                    <p className="tnum text-xs text-ink3">
                      {sortMode === "points"
                        ? `${s.participationPct}% مشاركة`
                        : `${s.totalPoints.toLocaleString("en-US")} نقطة`}
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-sm bg-sunk">
                  <div
                    className="h-full rounded-sm transition-all duration-300"
                    style={{ width: `${barWidth}%`, background: s.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3-Question KFUPM Graduation Traditions Trivia */}
      <div className={`${card} overflow-hidden`}>
        <div className="flex items-center justify-between gap-2 border-b border-line bg-sunk px-4 py-3">
          <div className="flex items-center gap-2">
            <Lightning size={18} weight="fill" className="text-stone" aria-hidden />
            <h4 className="text-sm font-bold text-petrol">تحدي تقاليد التخرج</h4>
          </div>
          <span className="tnum rounded-sm bg-card px-2 py-0.5 text-xs font-semibold text-petrol">
            +{POINT_VALUES.TRIVIA_CORRECT} لكل صح
          </span>
        </div>

        <div className="p-4">
          {breakdown.triviaDone ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-lg border border-green/30 bg-mist p-3.5">
                <SealCheck size={28} weight="fill" className="shrink-0 text-green" aria-hidden />
                <div>
                  <p className="text-sm font-bold text-forest">
                    أنهيت التحدي: {breakdown.triviaCorrectCount} من {TRIVIA_QUESTIONS.length} صح
                  </p>
                  <p className="tnum mt-0.5 text-xs text-ink2">
                    أضفت +{breakdown.triviaPts} نقطة موثقة لرصيد {userCollegeShort}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {TRIVIA_QUESTIONS.map((q, idx) => {
                  const chosen = ledger.triviaAnswers[q.id];
                  const ok = chosen === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className="rounded-md border border-line bg-sunk p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-petrol">
                          {idx + 1}. {q.prompt}
                        </p>
                        {ok ? (
                          <CheckCircle
                            size={18}
                            weight="fill"
                            className="shrink-0 text-green"
                            aria-label="إجابة صحيحة"
                          />
                        ) : (
                          <X
                            size={18}
                            weight="bold"
                            className="shrink-0 text-danger"
                            aria-label="إجابة خاطئة"
                          />
                        )}
                      </div>
                      <p className="mt-1 text-ink2">{q.options[q.correctIndex]}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : currentQuestion ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-ink3">
                <span className="inline-flex items-center gap-1 font-semibold text-petrol">
                  <Question size={16} weight="fill" aria-hidden />
                  سؤال {quizIndex + 1} من {TRIVIA_QUESTIONS.length}
                </span>
                <span className="tnum">نقاطك بالتحدي: +{breakdown.triviaPts}</span>
              </div>

              <p className="text-sm font-bold text-petrol">{currentQuestion.prompt}</p>

              <div className="space-y-2">
                {currentQuestion.options.map((opt, idx) => {
                  const answered = currentAnswer !== undefined;
                  const isChosen = currentAnswer === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;

                  let style = "border-line2 bg-card text-ink hover:bg-sunk";
                  if (answered) {
                    if (isCorrect) style = "border-green bg-mist text-forest";
                    else if (isChosen) style = "border-danger/40 bg-danger-tint text-danger";
                    else style = "border-line bg-sunk text-ink3 opacity-75";
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswerTrivia(idx)}
                      className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-start text-xs font-semibold transition-colors ${style}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && (
                        <CheckCircle size={18} weight="fill" className="shrink-0" aria-hidden />
                      )}
                      {answered && isChosen && !isCorrect && (
                        <X size={18} weight="bold" className="shrink-0" aria-hidden />
                      )}
                    </button>
                  );
                })}
              </div>

              {currentAnswer !== undefined && (
                <div className="space-y-3 rounded-md border border-line bg-sunk p-3">
                  <p className="text-xs leading-relaxed text-ink2">
                    {currentQuestion.explanation}
                  </p>
                  {quizIndex < TRIVIA_QUESTIONS.length - 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        sfx.tap();
                        setQuizIndex((i) => Math.min(TRIVIA_QUESTIONS.length - 1, i + 1));
                      }}
                      className={`${btnPrimary} h-10 w-full text-xs`}
                    >
                      السؤال التالي
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SourcePill({
  label,
  value,
  active,
}: {
  label: string;
  value: string;
  active: boolean;
}) {
  return (
    <div
      className={`rounded-md border px-3 py-2 ${
        active ? "border-green/30 bg-mist/60" : "border-line bg-sunk"
      }`}
    >
      <p className="text-xs text-ink3">{label}</p>
      <p className={`tnum mt-0.5 text-xs font-bold ${active ? "text-forest" : "text-ink2"}`}>
        {value}
      </p>
    </div>
  );
}
