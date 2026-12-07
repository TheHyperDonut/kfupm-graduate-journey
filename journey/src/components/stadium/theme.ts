/**
 * Stadium colours. KFUPM Identity Guideline v3: green #008540, petrol #003E51,
 * gold #DAC961 (used only to mark "you"). College colours come from data/colleges.json.
 * Change the palette here; nothing else in the stadium hard-codes colours.
 */
export const BRAND = {
  green: "#008540",
  forest: "#00573f",
  petrol: "#003e51",
  gold: "#dac961", // the graduate's zone, seat and figure
  ink: "#21272a",
  line: "#c4cad1",
};

export interface Palette {
  sky: string;
  ground: string;
  standA: string;
  standB: string;
  track: string;
  infield: string;
  pitch: string;
  dimSeat: string;
  screen: string;
  hemi: [string, string, number];
  sun: number;
  night: boolean;
}

export const DAY: Palette = {
  sky: "#e9ede8",
  ground: "#e2e7df",
  standA: "#d9dae4",
  standB: "#cdd0da",
  track: "#b65a45",
  infield: "#4f9a5c",
  pitch: "#5aa566",
  dimSeat: "#c4cad1",
  screen: "#21272a",
  hemi: ["#ffffff", "#9aa59a", 0.9],
  sun: 1.6,
  night: false,
};

/** Ceremony night (8 pm): dark sky, floodlights on. */
export const NIGHT: Palette = {
  sky: "#0b1a20",
  ground: "#14242a",
  standA: "#2a3a41",
  standB: "#24333a",
  track: "#7a3e31",
  infield: "#2f6b3b",
  pitch: "#367a44",
  dimSeat: "#4a5a61",
  screen: "#0a1418",
  hemi: ["#9fb4bd", "#0b1a20", 0.35],
  sun: 0.25,
  night: true,
};
