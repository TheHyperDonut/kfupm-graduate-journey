/** Shared control styles: flat fills, hairline borders, 6px radius (kfupm.edu.sa uses 4–8px on controls). */
export const btn =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40";
export const btnPrimary = `${btn} h-11 px-5 bg-green text-white hover:bg-forest`;
export const btnSecondary = `${btn} h-11 px-5 border border-line2 bg-card text-petrol hover:bg-sunk`;
export const btnQuiet = `${btn} h-10 px-3 text-petrol hover:bg-sky`;
export const iconBtn = "grid h-11 w-11 place-items-center rounded-md transition-colors";
export const card = "rounded-lg border border-line bg-card";
export const sectionTitle = "mb-3 text-[13px] font-semibold text-petrol";
