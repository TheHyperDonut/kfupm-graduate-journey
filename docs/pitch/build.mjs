// Builds docs/pitch/deck.html: one self-contained file with fonts, screenshots
// and the QR code inlined, so the deck runs offline on any laptop.
// Usage: node docs/pitch/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "src");
const b64 = (p) => readFileSync(join(src, p)).toString("base64");

// IBM Plex Sans Arabic (SIL OFL 1.1): Arabic and Latin subsets, 400/600/700.
const AR = "u+06??,u+0750-077f,u+0870-0891,u+0897-08e1,u+08e3-08ff,u+200c-200e,u+2010-2011,u+204f,u+2e41,u+fb50-fdff,u+fe70-fe74,u+fe76-fefc";
const LAT = "u+00??,u+0131,u+0152-0153,u+02bb-02bc,u+02c6,u+02da,u+02dc,u+0304,u+0308,u+0329,u+2000-206f,u+20ac,u+2122,u+2190-2193,u+2212,u+2215,u+feff,u+fffd";
const fonts = [400, 600, 700]
  .flatMap((w) => [
    [`plex-ar-${w}.woff2`, w, AR],
    [`plex-lat-${w}.woff2`, w, LAT],
  ])
  .map(
    ([file, w, range]) =>
      `@font-face{font-family:"IBM Plex Sans Arabic";font-weight:${w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${b64("fonts/" + file)}) format("woff2");unicode-range:${range}}`,
  )
  .join("\n");

let html = readFileSync(join(src, "slides.html"), "utf8");
html = html.replace("{{FONTS}}", fonts);
html = html.replace("{{QR}}", readFileSync(join(src, "img/qr.svg"), "utf8"));
html = html.replace(/src="img\/([\w-]+)\.jpg"/g, (_, name) => `src="data:image/jpeg;base64,${b64(`img/${name}.jpg`)}"`);

if (/(src|href)="(https?:)?\/\//.test(html)) throw new Error("external asset found in deck");
writeFileSync(join(here, "deck.html"), html);
console.log(`deck.html written, ${(html.length / 1024).toFixed(0)} KB`);
