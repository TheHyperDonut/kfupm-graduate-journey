"use client";

import { useEffect, useState } from "react";
import { loadSavedMii, type MiiConfig } from "@/components/avatar/miiData";
import type { Me } from "./personalize";
import type { Graduate } from "./types";

/**
 * The graduate record the social features (Mii studio, robe album, college cup)
 * work with. Graduates who typed their own name have no record in
 * mock_graduates.json, so build a stand-in from their profile: their own
 * college and gender, and a stable local id so their Mii, post and points
 * stay theirs instead of falling back to a shared "guest".
 */
export function graduateFor(me: Me): Graduate {
  if (me.graduate) return me.graduate;
  const p = me.profile;
  const id = `local-${p.college_code}-${p.name.trim().replace(/\s+/g, "-")}`;
  return {
    graduate_id: id,
    student_id: "",
    name: p.name,
    gender: p.gender,
    college: me.college.name,
    college_code: me.college.code,
    degree: p.degree,
    major: "",
    march_group: me.marchGroup?.id ?? "",
    college_order_in_march: me.marchPosition,
    seat_zone: me.zone,
    seat_row: me.row ?? 0,
    seat_number: me.seat ?? 0,
    guest_tickets: me.guestTickets,
    gown_pickup_date: me.gownDate ?? "",
    gown_pickup_location: me.gownLocation ?? "",
    rehearsal_date: "",
    ceremony_date: "",
    stadium_gate: me.gate,
    stadium_exit: me.exit,
  };
}

/** The graduate's saved Mii, kept live: MiiStudio fires "gj57:social-update" on save. */
export function useSavedMii(graduateId: string): MiiConfig | null {
  const [mii, setMii] = useState<MiiConfig | null>(null);
  useEffect(() => {
    const read = () => setMii(loadSavedMii(graduateId));
    read();
    window.addEventListener("gj57:social-update", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("gj57:social-update", read);
      window.removeEventListener("storage", read);
    };
  }, [graduateId]);
  return mii;
}
