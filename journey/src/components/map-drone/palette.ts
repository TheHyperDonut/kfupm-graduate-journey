import { DAY, NIGHT, type Palette } from "../stadium/theme";

/**
 * Campus colours, layered on the stadium palette. Flat and architectural:
 * sand buildings, pale asphalt, restrained KFUPM green and petrol.
 * Gold #DAC961 is reserved for "you" (your lot, your gate, your seat).
 */
export interface CampusPalette extends Palette {
  sand: string; // open desert / unbuilt ground
  paving: string; // plazas, sidewalks
  asphalt: string;
  asphaltEdge: string;
  laneMark: string;
  lot: string;
  lotMark: string;
  building: string;
  buildingRoof: string;
  buildingDim: string;
  lawn: string;
  palmTrunk: string;
  palmLeaf: string;
  car: string[];
  bus: string;
  water: string;
  you: string; // gold
  petrol: string;
  green: string;
}

export const CAMPUS_DAY: CampusPalette = {
  ...DAY,
  // late-afternoon drone footage: warm sand, dark asphalt, dusty greens, haze toward the horizon
  sky: "#e2d8c7",
  ground: "#ffffff",
  standA: "#c9c3b8",
  standB: "#bcb6ab",
  track: "#a35a49",
  infield: "#71905c",
  pitch: "#6c975a",
  dimSeat: "#b9b6ae",
  hemi: ["#cddae2", "#b5a07c", 0.8],
  sun: 2.6,
  sand: "#ffffff", // white ground, greenery carries the colour
  paving: "#d8cfbe",
  asphalt: "#63676a",
  asphaltEdge: "#b8b0a1",
  laneMark: "#ebe6da",
  lot: "#7a7d7d",
  lotMark: "#dcd7cb",
  building: "#d9c8a8",
  buildingRoof: "#ebe4d6",
  buildingDim: "#c8baa2",
  lawn: "#6e9b4c",
  palmTrunk: "#7a6347",
  palmLeaf: "#57733f",
  car: ["#efefec", "#c3c5c6", "#33393c", "#868c90", "#6a3330", "#33475a", "#d9d2c2", "#efefec"],
  bus: "#00733a",
  water: "#79a1ab",
  you: "#dac961",
  petrol: "#003e51",
  green: "#008540",
};

export const CAMPUS_NIGHT: CampusPalette = {
  ...NIGHT,
  // dusk after sunset rather than pitch black: blue sky light, everything still readable from the air
  sky: "#22343f",
  ground: "#4a4c49",
  standA: "#4a5459",
  standB: "#414b50",
  dimSeat: "#5a666c",
  hemi: ["#a9bfcd", "#3a3c38", 1.15],
  sun: 0.5,
  sand: "#6c716d",
  paving: "#555a5a",
  asphalt: "#2e3539",
  asphaltEdge: "#4b5457",
  laneMark: "#9aa3a6",
  lot: "#3a4348",
  lotMark: "#6c7a80",
  building: "#5f6668",
  buildingRoof: "#6d7476",
  buildingDim: "#51585b",
  lawn: "#30493a",
  palmTrunk: "#463a2f",
  palmLeaf: "#2c4632",
  car: ["#a9b1b5", "#6c757a", "#262d31", "#545f66", "#592b2b", "#2a4054"],
  bus: "#0a7a42",
  water: "#2f4f5a",
  you: "#dac961",
  petrol: "#003e51",
  green: "#008540",
};
