/*
 * Turns a photo into an animated (cartoon) picture, entirely in the browser:
 *   1. edge-preserving smoothing (bilateral filter, two passes)
 *   2. flat cartoon shading (light levels quantised, colours kept)
 *   3. soft ink outlines from the edges of the smoothed picture
 *   4. a little extra colour and brightness
 *
 *   cartoonify(dataUrl) -> Promise<dataUrl>
 */
(function () {
  'use strict';

  function load(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function bilateral(src, w, h, radius, sigmaColour) {
    const out = new Float32Array(src.length);
    const spatial = [];
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        spatial.push([dx, dy, Math.exp(-(dx * dx + dy * dy) / (2 * radius * radius))]);
      }
    }
    const lut = new Float32Array(766);
    for (let i = 0; i < lut.length; i++) lut[i] = Math.exp(-(i * i) / (2 * sigmaColour * sigmaColour * 3));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 3;
        const r0 = src[i], g0 = src[i + 1], b0 = src[i + 2];
        let r = 0, g = 0, b = 0, sum = 0;
        for (let k = 0; k < spatial.length; k++) {
          const s = spatial[k];
          const xx = Math.min(w - 1, Math.max(0, x + s[0]));
          const yy = Math.min(h - 1, Math.max(0, y + s[1]));
          const j = (yy * w + xx) * 3;
          const diff = Math.abs(src[j] - r0) + Math.abs(src[j + 1] - g0) + Math.abs(src[j + 2] - b0);
          const wgt = s[2] * lut[diff | 0];
          r += src[j] * wgt; g += src[j + 1] * wgt; b += src[j + 2] * wgt; sum += wgt;
        }
        out[i] = r / sum; out[i + 1] = g / sum; out[i + 2] = b / sum;
      }
    }
    return out;
  }

  async function cartoonify(srcUrl) {
    const img = await load(srcUrl);
    const max = 560;
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.round(img.width * k), h = Math.round(img.height * k);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, h);
    const id = g.getImageData(0, 0, w, h);
    const d = id.data;

    let a = new Float32Array(w * h * 3);
    for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { a[j] = d[i]; a[j + 1] = d[i + 1]; a[j + 2] = d[i + 2]; }
    a = bilateral(a, w, h, 3, 26);
    a = bilateral(a, w, h, 2, 22);

    // luminance of the smoothed picture, for the outlines
    const Y = new Float32Array(w * h);
    for (let p = 0, j = 0; p < w * h; p++, j += 3) Y[p] = 0.299 * a[j] + 0.587 * a[j + 1] + 0.114 * a[j + 2];

    const levels = 7;
    const step = 255 / levels;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x, j = p * 3, o = p * 4;
        // Sobel edge strength
        const at = (xx, yy) => Y[Math.min(h - 1, Math.max(0, yy)) * w + Math.min(w - 1, Math.max(0, xx))];
        const gx = -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) + at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
        const gy = -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
        const edge = Math.min(1, Math.max(0, (Math.hypot(gx, gy) - 70) / 90));

        // flat cartoon shading: snap the light level, keep the colour
        const lum = Y[p] + 0.001;
        const q = Math.min(255, (Math.round(lum / step) + 0.15) * step);
        let r = a[j] * (q / lum), gg = a[j + 1] * (q / lum), b = a[j + 2] * (q / lum);
        // a touch more colour
        const m = (r + gg + b) / 3;
        r = m + (r - m) * 1.22; gg = m + (gg - m) * 1.22; b = m + (b - m) * 1.22;
        // ink outline
        const ink = edge * 0.85;
        d[o] = Math.max(0, Math.min(255, r * (1 - ink) + 40 * ink));
        d[o + 1] = Math.max(0, Math.min(255, gg * (1 - ink) + 26 * ink));
        d[o + 2] = Math.max(0, Math.min(255, b * (1 - ink) + 30 * ink));
      }
    }
    g.putImageData(id, 0, 0);
    return c.toDataURL('image/jpeg', 0.9);
  }

  window.cartoonify = cartoonify;
})();
