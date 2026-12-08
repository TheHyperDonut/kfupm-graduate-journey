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
  sky: "#e8ece6",
  ground: "#e6dcc8",
  sand: "#e6dcc8",
  paving: "#ece8df",
  asphalt: "#9aa1a3",
  asphaltEdge: "#c9c6bd",
  laneMark: "#f4f1ea",
  lot: "#b3b8b8",
  lotMark: "#eeeeea",
  building: "#e3d3b4",
  buildingRoof: "#efe4cf",
  buildingDim: "#d6cdbd",
  lawn: "#86ad6c",
  palmTrunk: "#8a6f4e",
  palmLeaf: "#4f8a4a",
  car: ["#f4f4f2", "#c9ccce", "#3b4246", "#8c949a", "#6d2b2b", "#2f4a63"],
  bus: "#008540",
  water: "#7fb3c2",
  you: "#dac961",
  petrol: "#003e51",
  green: "#008540",
};

export const CAMPUS_NIGHT: CampusPalette = {
  ...NIGHT,
  sky: "#0b1a20",
  ground: "#1a2529",
  sand: "#1a2529",
  paving: "#26333a",
  asphalt: "#2b363b",
  asphaltEdge: "#34434a",
  laneMark: "#8b979c",
  lot: "#2e3a40",
  lotMark: "#5d6b71",
  building: "#3b4549",
  buildingRoof: "#46524f",
  buildingDim: "#2f383c",
  lawn: "#24452f",
  palmTrunk: "#3d3126",
  palmLeaf: "#22432a",
  car: ["#9aa3a8", "#5f686d", "#20272b", "#48535a", "#4d2323", "#23384b"],
  bus: "#0a7a42",
  water: "#25424c",
  you: "#dac961",
  petrol: "#003e51",
  green: "#008540",
};
