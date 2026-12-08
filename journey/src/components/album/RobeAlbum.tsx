"use client";

import {
  Camera,
  CheckCircle,
  CoatHanger,
  HandsClapping,
  Heart,
  Images,
  Sparkle,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { celebrateStep } from "@/lib/celebrate";
import { isEn, tr } from "@/lib/i18n";
import { sfx } from "@/lib/sound";

const L = (ar: string, en: string) => (isEn() ? en : ar);
import type { College, Graduate } from "@/lib/types";
import MiiAvatar from "../avatar/MiiAvatar";
import {
  COLLEGE_META,
  COLLEGE_ORDER,
  DEFAULT_MII_CONFIG,
  deterministicMiiForGraduate,
  getCollegeColor,
  getCollegeShort,
  loadSavedMii,
} from "../avatar/miiData";
import Sheet from "../ui/Sheet";
import { btnPrimary, btnSecondary, card } from "../ui/styles";
import {
  type AlbumPost,
  type CardTheme,
  compressImageToDataUrl,
  deleteUserPost,
  loadReactions,
  loadUserPost,
  type ReactionsMap,
  saveReactions,
  saveUserPost,
  SEEDED_ALBUM_POSTS,
} from "./albumData";

export interface RobeAlbumProps {
  graduate?: Graduate;
  graduates?: Graduate[];
  colleges?: College[];
  onPostChange?: (hasPost: boolean) => void;
}

const THEME_META: Record<CardTheme, { bg: string; label: string; en: string }> = {
  bisht: { bg: "bg-sand", label: "لقطة البشت", en: "Bisht shot" },
  gown: { bg: "bg-mist", label: "رداء التخرج", en: "Graduation gown" },
  campus: { bg: "bg-sky", label: "أجواء الجامعة", en: "Campus vibes" },
  stadium: { bg: "bg-sunk", label: "نحو الاستاد", en: "To the stadium" },
};

export default function RobeAlbum({
  graduate,
  colleges: collegesProp,
  onPostChange,
}: RobeAlbumProps) {
  const gradId = graduate?.graduate_id ?? "guest";
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [userPost, setUserPost] = useState<AlbumPost | null>(null);
  const [reactions, setReactions] = useState<ReactionsMap>({});
  const [collegeFilter, setCollegeFilter] = useState<string>("ALL");

  // Draft composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftPhoto, setDraftPhoto] = useState<string | null>(null);
  const [draftCaption, setDraftCaption] = useState("");
  const [busyPhoto, setBusyPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activePost, setActivePost] = useState<AlbumPost | null>(null);

  // Hydrate persisted post + reactions after mount
  useEffect(() => {
    setUserPost(loadUserPost(gradId));
    setReactions(loadReactions());
  }, [gradId]);

  const collegeList = useMemo(() => {
    if (collegesProp?.length) {
      return collegesProp.map((c) => ({ code: c.code, short: L(c.short, c.en), color: c.color }));
    }
    return COLLEGE_ORDER.map((code) => ({
      code,
      short: COLLEGE_META[code].short,
      color: COLLEGE_META[code].color,
    }));
  }, [collegesProp]);
  // college chip names follow the language when the colleges file is passed in
  const shortOf = (code?: string) => collegeList.find((c) => c.code === code)?.short ?? getCollegeShort(code);

  const allPosts = useMemo(() => {
    const merged = userPost ? [userPost, ...SEEDED_ALBUM_POSTS] : SEEDED_ALBUM_POSTS;
    if (collegeFilter === "ALL") return merged;
    return merged.filter((p) => p.collegeCode === collegeFilter);
  }, [userPost, collegeFilter]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setErrorMsg(null);
    setBusyPhoto(true);
    try {
      let dataUrl = await compressImageToDataUrl(file, 600, 0.72);
      if (dataUrl.length > 180_000) {
        dataUrl = await compressImageToDataUrl(file, 440, 0.55);
      }
      setDraftPhoto(dataUrl);
      setComposerOpen(true);
      sfx.tap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : L("ما قدرنا نجهز الصورة، جرّب صورة ثانية", "We couldn't prepare the photo. Try another one."));
    } finally {
      setBusyPhoto(false);
    }
  };

  const handlePublish = () => {
    if (!draftPhoto) return;
    setErrorMsg(null);
    const savedMii = loadSavedMii(gradId);
    const caption = draftCaption.trim() || "جاهزين ليوم التخرج بزي الدفعة 57";
    const post: AlbumPost = {
      id: `user-${gradId}`,
      graduateId: gradId,
      authorName: graduate?.name ?? "خريج الدفعة 57",
      gender: graduate?.gender ?? "ذكر",
      collegeCode: graduate?.college_code ?? "CEP",
      major: graduate?.major ?? "دفعة 57",
      caption,
      timeLabel: "الآن",
      photoDataUrl: draftPhoto,
      miiOverride:
        savedMii ??
        (graduate ? deterministicMiiForGraduate(graduate) : DEFAULT_MII_CONFIG),
      cardTheme: graduate?.gender === "أنثى" ? "gown" : "bisht",
      baseHearts: 1,
      baseClaps: 1,
      isUserPost: true,
    };

    const ok = saveUserPost(gradId, post);
    if (!ok) {
      setErrorMsg(L("مساحة التخزين في المتصفح ممتلئة، جرّب صورة أصغر", "Browser storage is full. Try a smaller photo."));
      return;
    }

    setUserPost(post);
    setDraftPhoto(null);
    setDraftCaption("");
    setComposerOpen(false);
    onPostChange?.(true);
    celebrateStep();
  };

  const handleDelete = () => {
    sfx.tap();
    deleteUserPost(gradId);
    setUserPost(null);
    setDraftPhoto(null);
    setDraftCaption("");
    setComposerOpen(false);
    if (activePost?.isUserPost) setActivePost(null);
    onPostChange?.(false);
  };

  const toggleReaction = (postId: string, kind: "hearted" | "clapped") => {
    sfx.tap();
    setReactions((prev) => {
      const cur = prev[postId] ?? {};
      const next: ReactionsMap = {
        ...prev,
        [postId]: {
          ...cur,
          [kind]: !cur[kind],
        },
      };
      saveReactions(next);
      return next;
    });
  };

  return (
    <div dir="rtl" className="w-full space-y-4 text-ink" data-no-swipe>
      {/* Header + 1-photo shared wall banner */}
      <div className={`${card} overflow-hidden`}>
        <div className="brand-stripe" />
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-mist text-green">
                <Images size={22} weight="fill" aria-hidden />
              </div>
              <div>
                <h3 className="text-base font-bold text-petrol">{L("ألبوم البشت", "Bisht album")}</h3>
                <p className="mt-0.5 text-xs text-ink3">
                  {L("مجلد الدفعة المشترك بعد استلام الزي · شاركنا لقطة واحدة بالبشت أو الرداء", "Your class's shared album after gown pickup. Share one shot in your bisht or gown.")}
                </p>
              </div>
            </div>
            <span className="tnum shrink-0 rounded-sm bg-sunk px-2.5 py-1 text-xs font-semibold text-petrol">
              {(userPost ? 1 : 0) + SEEDED_ALBUM_POSTS.length} {L("صورة", "photos")}
            </span>
          </div>

          {/* Hidden file inputs */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Composer / Existing post status */}
          <div className="mt-4">
            {composerOpen && draftPhoto ? (
              <div className="space-y-3 rounded-lg border border-line2 bg-sunk p-3">
                <div className="flex items-center gap-3">
                  <div className="chamfer-sm h-20 w-20 shrink-0 overflow-hidden border border-line bg-card">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={draftPhoto}
                      alt={L("معاينة صورتك", "Your photo preview")}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-petrol">{L("لقطتك جاهزة للنشر", "Your shot is ready to post")}</p>
                    <p className="mt-0.5 text-xs text-ink3">
                      {L("انضغطت الصورة تلقائياً عشان تنحفظ بسرعة", "We compressed the photo so it saves fast")}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs text-ink3">
                    <label htmlFor="robe-caption">{L("تعليقك القصير", "Short caption")}</label>
                    <span className="tnum">{draftCaption.length}/90</span>
                  </div>
                  <input
                    id="robe-caption"
                    type="text"
                    maxLength={90}
                    value={draftCaption}
                    onChange={(e) => setDraftCaption(e.target.value)}
                    placeholder={L("مثلاً: أخيراً لبسنا البشت، مبروك يا دفعة 57!", "e.g. Finally in the bisht. Congrats, Class 57!")}
                    className="h-11 w-full rounded-md border border-line2 bg-card px-3 text-sm text-ink placeholder:text-ink3 focus:border-green focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sfx.tap();
                      setDraftPhoto(null);
                      setComposerOpen(false);
                    }}
                    className={`${btnSecondary} h-11 px-3 text-sm`}
                  >
                    {L("إلغاء", "Cancel")}
                  </button>
                  <button
                    type="button"
                    onClick={handlePublish}
                    className={`${btnPrimary} h-11 px-3 text-sm`}
                  >
                    <Sparkle size={18} weight="fill" aria-hidden />
                    <span>{L("انشر اللقطة", "Post the shot")}</span>
                  </button>
                </div>
              </div>
            ) : userPost ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-green/30 bg-mist px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-forest">
                  <CheckCircle size={18} weight="fill" aria-hidden />
                  <span>{L("لقطتك منشورة في الألبوم", "Your shot is in the album")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="rounded-md border border-line2 bg-card px-3 py-1.5 text-xs font-semibold text-petrol hover:bg-sunk"
                  >
                    {L("بدّل الصورة", "Change photo")}
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    aria-label={L("حذف مشاركتك", "Delete your post")}
                    className="inline-flex items-center gap-1 rounded-md border border-danger/30 bg-danger-tint px-2.5 py-1.5 text-xs font-semibold text-danger hover:bg-card"
                  >
                    <Trash size={15} weight="fill" aria-hidden />
                    <span>{L("حذف", "Delete")}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-line2 bg-sunk p-3.5 text-center">
                <p className="text-sm font-semibold text-petrol">
                  {L("صوّر بالبشت أو الرداء وخلّ ذكراك مع الزملاء", "Take a photo in your bisht or gown and keep the memory with your class")}
                </p>
                <p className="mt-1 text-xs text-ink3">
                  {L("صورة وحدة خفيفة تنحفظ مباشرة في جهازك", "One light photo, saved right on your device")}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={busyPhoto}
                    onClick={() => cameraInputRef.current?.click()}
                    className={`${btnPrimary} h-11 px-3 text-sm`}
                  >
                    <Camera size={18} weight="fill" aria-hidden />
                    <span>{busyPhoto ? L("نجهزها...", "Preparing...") : L("التقط صورة", "Take a photo")}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    className={`${btnSecondary} h-11 px-3 text-sm`}
                  >
                    <UploadSimple size={18} weight="bold" aria-hidden />
                    <span>{L("من الألبوم", "From gallery")}</span>
                  </button>
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="mt-2 rounded-md bg-danger-tint px-3 py-2 text-xs font-semibold text-danger">
                {errorMsg}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* College filter bar */}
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
              : "border-line bg-card text-ink2 hover:bg-sunk"
          }`}
        >
          {L("الكل", "All")}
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
                  : "border-line bg-card text-ink2 hover:bg-sunk"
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

      {/* Polaroid Photo Wall Grid */}
      {allPosts.length === 0 ? (
        <div className={`${card} p-6 text-center`}>
          <p className="text-sm font-semibold text-petrol">{L("ما فيه صور لهذي الكلية للحين", "No photos from this college yet")}</p>
          <p className="mt-1 text-xs text-ink3">{L("كن أول من يشارك لقطته بالبشت", "Be the first to share a bisht shot")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3">
          {allPosts.map((post) => {
            const colColor = getCollegeColor(post.collegeCode);
            const colShort = shortOf(post.collegeCode);
            const rState = reactions[post.id] ?? {};
            const heartCount = post.baseHearts + (rState.hearted ? 1 : 0);
            const clapCount = post.baseClaps + (rState.clapped ? 1 : 0);
            const theme = THEME_META[post.cardTheme];
            const miiConfig =
              post.miiOverride ??
              deterministicMiiForGraduate({
                graduate_id: post.graduateId,
                name: post.authorName,
                gender: post.gender,
                college_code: post.collegeCode,
              });

            return (
              <article
                key={post.id}
                className={`${card} flex flex-col overflow-hidden p-2.5 pb-3`}
              >
                {/* Top college pennant stripe */}
                <div
                  className="-mx-2.5 -mt-2.5 mb-2.5 h-1.5"
                  style={{ background: colColor }}
                  aria-hidden
                />

                {/* Polaroid frame */}
                <button
                  type="button"
                  onClick={() => {
                    sfx.tap();
                    setActivePost(post);
                  }}
                  className={`group relative aspect-square w-full overflow-hidden rounded-md border border-line text-start ${
                    post.photoDataUrl ? "bg-sunk" : theme.bg
                  }`}
                >
                  {post.photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.photoDataUrl}
                      alt={`صورة ${post.authorName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-between p-2.5">
                      <div className="flex w-full items-center justify-between">
                        <span className="rounded-sm border border-line bg-card px-2 py-0.5 text-xs font-semibold text-petrol">
                          {L("دفعة 57", "Class 57")}
                        </span>
                        <CoatHanger size={16} weight="fill" className="text-ink3" aria-hidden />
                      </div>
                      <MiiAvatar config={miiConfig} size={96} title={post.authorName} />
                      <span className="rounded-sm bg-card/90 px-2 py-0.5 text-xs font-medium text-ink2">
                        {L(theme.label, theme.en)}
                      </span>
                    </div>
                  )}

                  {post.isUserPost && (
                    <span className="absolute top-2 right-2 rounded-sm bg-green px-2 py-0.5 text-xs font-semibold text-white">
                      {L("مشاركتك", "Your post")}
                    </span>
                  )}
                </button>

                {/* Caption & author */}
                <div className="mt-2.5 flex-1 space-y-1">
                  <p className="line-clamp-2 text-xs font-medium leading-snug text-ink">
                    {post.caption}
                  </p>
                  <p className="truncate text-xs font-bold text-petrol">{post.authorName}</p>
                  <div className="flex items-center justify-between gap-1 text-xs text-ink3">
                    <span className="truncate">{colShort}</span>
                    <span className="shrink-0">{post.timeLabel}</span>
                  </div>
                </div>

                {/* Heart + Clap reactions */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-line pt-2.5">
                  <button
                    type="button"
                    onClick={() => toggleReaction(post.id, "hearted")}
                    aria-pressed={Boolean(rState.hearted)}
                    aria-label={`${L("إعجاب", "Like")} (${heartCount})`}
                    className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-semibold transition-colors ${
                      rState.hearted
                        ? "border-danger/40 bg-danger-tint text-danger"
                        : "border-line bg-sunk text-ink2 hover:bg-card"
                    }`}
                  >
                    <Heart size={16} weight={rState.hearted ? "fill" : "regular"} aria-hidden />
                    <span className="tnum">{heartCount}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleReaction(post.id, "clapped")}
                    aria-pressed={Boolean(rState.clapped)}
                    aria-label={`${L("تصفيق", "Applaud")} (${clapCount})`}
                    className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border px-2 text-xs font-semibold transition-colors ${
                      rState.clapped
                        ? "border-green/40 bg-mist text-forest"
                        : "border-line bg-sunk text-ink2 hover:bg-card"
                    }`}
                  >
                    <HandsClapping
                      size={16}
                      weight={rState.clapped ? "fill" : "regular"}
                      aria-hidden
                    />
                    <span className="tnum">{clapCount}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Polaroid Viewer Sheet */}
      <Sheet
        open={activePost !== null}
        onClose={() => setActivePost(null)}
        title={activePost?.authorName ?? L("لقطة من الألبوم", "Album shot")}
      >
        {activePost && (() => {
          const rState = reactions[activePost.id] ?? {};
          const heartCount = activePost.baseHearts + (rState.hearted ? 1 : 0);
          const clapCount = activePost.baseClaps + (rState.clapped ? 1 : 0);
          const theme = THEME_META[activePost.cardTheme];
          const miiConfig =
            activePost.miiOverride ??
            deterministicMiiForGraduate({
              graduate_id: activePost.graduateId,
              name: activePost.authorName,
              gender: activePost.gender,
              college_code: activePost.collegeCode,
            });
          return (
            <div className="space-y-4 pb-2">
              <div
                className={`overflow-hidden rounded-lg border border-line p-4 ${
                  activePost.photoDataUrl ? "bg-sunk" : theme.bg
                }`}
              >
                {activePost.photoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activePost.photoDataUrl}
                    alt={`صورة ${activePost.authorName}`}
                    className="mx-auto max-h-80 w-full rounded-md object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 py-4">
                    <MiiAvatar config={miiConfig} size={148} title={activePost.authorName} />
                    <span className="rounded-sm border border-line bg-card px-3 py-1 text-xs font-semibold text-petrol">
                      {L(theme.label, theme.en)} · {L("دفعة 57", "Class 57")}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-base font-medium text-ink">{activePost.caption}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink3">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-petrol">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: getCollegeColor(activePost.collegeCode) }}
                      aria-hidden
                    />
                    {shortOf(activePost.collegeCode)}
                  </span>
                  <span>·</span>
                  <span>{tr(activePost.major)}</span>
                  <span>·</span>
                  <span>{activePost.timeLabel}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toggleReaction(activePost.id, "hearted")}
                  className={`inline-flex h-11 items-center justify-center gap-2 rounded-md border text-sm font-semibold ${
                    rState.hearted
                      ? "border-danger/40 bg-danger-tint text-danger"
                      : "border-line2 bg-card text-ink2 hover:bg-sunk"
                  }`}
                >
                  <Heart size={18} weight={rState.hearted ? "fill" : "regular"} aria-hidden />
                  <span className="tnum">{heartCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleReaction(activePost.id, "clapped")}
                  className={`inline-flex h-11 items-center justify-center gap-2 rounded-md border text-sm font-semibold ${
                    rState.clapped
                      ? "border-green/40 bg-mist text-forest"
                      : "border-line2 bg-card text-ink2 hover:bg-sunk"
                  }`}
                >
                  <HandsClapping
                    size={18}
                    weight={rState.clapped ? "fill" : "regular"}
                    aria-hidden
                  />
                  <span className="tnum">{clapCount}</span>
                </button>
              </div>
            </div>
          );
        })()}
      </Sheet>
    </div>
  );
}
