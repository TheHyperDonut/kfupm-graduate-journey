"use client";

import {
  Armchair, ArrowDown, ArrowSquareOut, ArrowUp, Backpack, Buildings, Bus, CalendarBlank, CalendarCheck,
  CaretDown, CaretLeft, CaretRight, Car, Certificate, Check, CheckCircle, Circle, ClockCountdown, Clock, CoatHanger,
  Crosshair, Cube, Door, FlagPennant, GraduationCap, Hash, IdentificationCard, Info, LetterCircleP, List,
  MapPin, MapTrifold, Pause, PencilSimple, PersonSimpleWalk, Play, Prohibit, SealCheck, ShareNetwork, SignOut,
  Signpost, SoccerBall, LockSimple, LockSimpleOpen, Lifebuoy, Phone, EnvelopeSimple, DownloadSimple, ArrowCounterClockwise, Confetti, Heart, Eye, UserCircle, Trophy, SpeakerHigh, SpeakerSlash, Star, Ticket, TrafficSignal, UsersThree, WarningCircle, X, Gift, Camera, QrCode, ChartBar, ShieldCheck, Gauge,
  User, Wheelchair, ChatCircleText,
  type Icon as PhosphorIcon, type IconWeight,
} from "@phosphor-icons/react";
import type { IconName } from "@/lib/icons";
import { useLang } from "@/lib/i18n";

// One icon family for the whole product (the guideline asks for filled icons in brand colours).
const MAP: Record<IconName, PhosphorIcon> = {
  calendar: CalendarBlank, calendarCheck: CalendarCheck, pin: MapPin, shirt: CoatHanger, ban: Prohibit,
  parking: LetterCircleP, bus: Bus, door: Door, walk: PersonSimpleWalk, cap: GraduationCap, id: IdentificationCard,
  star: Star, info: Info, ticket: Ticket, clock: Clock, stadium: SoccerBall, building: Buildings, seat: Armchair,
  hash: Hash, flag: FlagPennant, up: ArrowUp, down: ArrowDown, dot: Circle, backpack: Backpack, warning: WarningCircle,
  family: UsersThree, caretDown: CaretDown, external: ArrowSquareOut, check: Check, checkCircle: CheckCircle, close: X,
  sound: SpeakerHigh, mute: SpeakerSlash, menu: List, play: Play, pause: Pause, share: ShareNetwork, edit: PencilSimple,
  car: Car, traffic: TrafficSignal, gift: Gift, target: Crosshair, cube: Cube, map: MapTrifold, certificate: Certificate,
  sealCheck: SealCheck, next: CaretLeft, prev: CaretRight, countdown: ClockCountdown, exit: SignOut, signpost: Signpost,
  lock: LockSimple, unlock: LockSimpleOpen, help: Lifebuoy, phone: Phone, mail: EnvelopeSimple, download: DownloadSimple,
  replay: ArrowCounterClockwise, confetti: Confetti, heart: Heart, eye: Eye, user: UserCircle, trophy: Trophy,
  camera: Camera, qr: QrCode, chart: ChartBar, shield: ShieldCheck, gauge: Gauge,
  person: User, wheelchair: Wheelchair, chat: ChatCircleText,
};

export default function Icon({
  name,
  size = 20,
  weight = "fill",
  className,
  color,
}: {
  name: IconName;
  size?: number;
  weight?: IconWeight;
  className?: string;
  color?: string;
}) {
  // "next"/"prev" point the reading direction: left in Arabic, right in English
  const ltr = useLang() === "en";
  const C = ltr && name === "next" ? CaretRight : ltr && name === "prev" ? CaretLeft : MAP[name];
  return <C size={size} weight={weight} className={className} color={color} aria-hidden focusable={false} />;
}
