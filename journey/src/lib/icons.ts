/** Icon names used by data-driven parts of the UI (rendered by components/ui/Icon). */
export type IconName =
  | "calendar" | "calendarCheck" | "pin" | "shirt" | "ban" | "parking" | "bus" | "door" | "walk"
  | "cap" | "id" | "star" | "info" | "ticket" | "clock" | "stadium" | "building" | "seat" | "hash"
  | "flag" | "up" | "down" | "dot" | "backpack" | "warning" | "family" | "caretDown" | "external"
  | "check" | "checkCircle" | "close" | "sound" | "mute" | "menu" | "play" | "pause" | "share"
  | "edit" | "car" | "traffic" | "gift" | "target" | "cube" | "map" | "certificate" | "sealCheck"
  | "next" | "prev" | "countdown" | "exit" | "signpost" | "lock" | "unlock" | "help" | "phone"
  | "mail" | "download" | "replay" | "confetti" | "heart" | "eye" | "user" | "trophy"
  | "camera" | "qr" | "chart" | "shield" | "gauge" | "person" | "wheelchair" | "chat";

/** One picture per station, shown in the progress rail instead of its number. */
export const STATION_ICON: Record<string, IconName> = {
  "graduation-status": "sealCheck",
  "gown-schedule": "calendarCheck",
  "gown-pickup": "shirt",
  invitations: "ticket",
  rehearsal: "flag",
  parking: "car",
  buses: "bus",
  gate: "door",
  seating: "seat",
  certificate: "certificate",
  after: "cap",
};
