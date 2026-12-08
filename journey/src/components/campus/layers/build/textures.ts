import * as THREE from "three";

/**
 * Small canvas textures, painted in greys so the material colour (from the
 * palette) tints them. Canvas row 0 is the top of a floor (v = 1).
 */
function canvasTex(size: number, paint: (c: CanvasRenderingContext2D) => void, srgb = true): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = size;
  cv.height = size;
  const c = cv.getContext("2d")!;
  paint(c);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Academic facade: one bay x one floor, recessed glazed band with a mullion. */
export function windowBand(mask = false) {
  return canvasTex(64, (c) => {
    c.fillStyle = mask ? "#000000" : "#ffffff";
    c.fillRect(0, 0, 64, 64);
    if (!mask) {
      c.fillStyle = "#e9e4dc"; // floor line
      c.fillRect(0, 61, 64, 3);
      c.fillStyle = "#cfc8bc"; // shadow under the recess
      c.fillRect(4, 46, 56, 3);
    }
    c.fillStyle = mask ? "#ffffff" : "#56636b";
    c.fillRect(4, 14, 56, 32);
    c.fillStyle = mask ? "#000000" : "#d8dad8";
    c.fillRect(30, 14, 4, 32);
    if (!mask) {
      c.fillStyle = "#3f4b52"; // deeper head of the recess
      c.fillRect(4, 14, 56, 4);
    }
  }, !mask);
}

/** Residences: two punched windows with a balcony slab per bay. */
export function residenceFacade(mask = false) {
  return canvasTex(64, (c) => {
    c.fillStyle = mask ? "#000000" : "#ffffff";
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = mask ? "#ffffff" : "#66727a";
    c.fillRect(10, 16, 16, 26);
    c.fillRect(38, 16, 16, 26);
    if (!mask) {
      c.fillStyle = "#dcd5c8";
      c.fillRect(6, 44, 52, 4);
      c.fillStyle = "#c9c1b3";
      c.fillRect(6, 48, 52, 2);
    }
  }, !mask);
}

/** Shaded arcade: piers with an arched opening, one bay x ground floor. */
export function arcade() {
  return canvasTex(64, (c) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = "#e6e0d6";
    c.fillRect(0, 0, 64, 6);
    c.fillStyle = "#4d4a45";
    c.beginPath();
    c.moveTo(10, 64);
    c.lineTo(10, 30);
    c.arc(32, 30, 22, Math.PI, 0, false);
    c.lineTo(54, 64);
    c.closePath();
    c.fill();
    c.fillStyle = "#6b665e"; // lit floor of the arcade
    c.fillRect(10, 58, 44, 6);
  });
}

/** Very low-contrast sand speckle, tiles seamlessly. */
export function sandTexture() {
  return canvasTex(128, (c) => {
    const img = c.createImageData(128, 128);
    let s = 1234567;
    const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
    for (let i = 0; i < 128 * 128; i++) {
      const v = 255 - Math.floor(rnd() * rnd() * 16);
      img.data[i * 4] = v;
      img.data[i * 4 + 1] = v;
      img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    // a few soft drifts
    c.globalAlpha = 0.05;
    c.fillStyle = "#9c8f78";
    for (let k = 0; k < 7; k++) {
      const x = rnd() * 128;
      const y = rnd() * 128;
      const r = 8 + rnd() * 18;
      for (const [ox, oy] of [[0, 0], [128, 0], [-128, 0], [0, 128], [0, -128]]) {
        c.beginPath();
        c.ellipse(x + ox, y + oy, r * 1.6, r, 0.3, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  });
}
