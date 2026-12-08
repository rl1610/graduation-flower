/*
 * Turns a photo into a clear, sharp animated (cartoon) picture, entirely in
 * the browser, keeping faces easy to recognise:
 *   1. light edge-preserving smoothing (bilateral filter) to clean the skin
 *   2. soft cartoon shading: light levels gently snapped, colours a bit richer
 *   3. sharpening (unsharp mask) so eyes, glasses and hair stay crisp
 *   4. thin ink lines from the original photo (XDoG, as used for anime filters)
 *
 *   cartoonify(dataUrl) -> Promise<dataUrl>
 */
(function () {
  'use strict';

  const MAX = 1100;

  function load(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function kernel(sigma) {
    const r = Math.max(1, Math.ceil(sigma * 3));
    const k = [];
    let sum = 0;
    for (let i = -r; i <= r; i++) { const v = Math.exp(-(i * i) / (2 * sigma * sigma)); k.push(v); sum += v; }
    return k.map((v) => v / sum);
  }

  /** Separable Gaussian blur of one channel. */
  function blur(src, w, h, sigma) {
    const k = kernel(sigma), r = (k.length - 1) / 2;
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += src[row + Math.min(w - 1, Math.max(0, x + i))] * k[i + r];
        tmp[row + x] = s;
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += tmp[Math.min(h - 1, Math.max(0, y + i)) * w + x] * k[i + r];
        out[y * w + x] = s;
      }
    }
    return out;
  }

  /** Edge-preserving smoothing on three channels. */
  function bilateral(R, G, B, w, h, radius, sigmaColour) {
    const oR = new Float32Array(R.length), oG = new Float32Array(R.length), oB = new Float32Array(R.length);
    const offs = [];
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) offs.push([dx, dy, Math.exp(-(dx * dx + dy * dy) / (2 * radius * radius))]);
    }
    const lut = new Float32Array(766);
    for (let i = 0; i < lut.length; i++) lut[i] = Math.exp(-(i * i) / (2 * sigmaColour * sigmaColour * 3));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        const r0 = R[p], g0 = G[p], b0 = B[p];
        let r = 0, g = 0, b = 0, sum = 0;
        for (let k = 0; k < offs.length; k++) {
          const o = offs[k];
          const q = Math.min(h - 1, Math.max(0, y + o[1])) * w + Math.min(w - 1, Math.max(0, x + o[0]));
          const wgt = o[2] * lut[(Math.abs(R[q] - r0) + Math.abs(G[q] - g0) + Math.abs(B[q] - b0)) | 0];
          r += R[q] * wgt; g += G[q] * wgt; b += B[q] * wgt; sum += wgt;
        }
        oR[p] = r / sum; oG[p] = g / sum; oB[p] = b / sum;
      }
    }
    return [oR, oG, oB];
  }

  async function cartoonify(srcUrl) {
    const img = await load(srcUrl);
    const k = Math.min(1, MAX / Math.max(img.width, img.height));
    const w = Math.round(img.width * k), h = Math.round(img.height * k);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    const id = g.getImageData(0, 0, w, h);
    const d = id.data;
    const n = w * h;

    let R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n);
    const L = new Float32Array(n);
    for (let p = 0, i = 0; p < n; p++, i += 4) {
      R[p] = d[i]; G[p] = d[i + 1]; B[p] = d[i + 2];
      L[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    }

    // 1. light smoothing: cleans skin and backgrounds, keeps features
    [R, G, B] = bilateral(R, G, B, w, h, 2, 18);

    // 2. soft cartoon shading
    const levels = 9, step = 255 / levels, snap = 0.55;
    for (let p = 0; p < n; p++) {
      const lum = 0.299 * R[p] + 0.587 * G[p] + 0.114 * B[p] + 0.001;
      const q = Math.round(lum / step) * step;
      const target = lum + (q - lum) * snap;
      const f = target / lum;
      let r = R[p] * f, gg = G[p] * f, b = B[p] * f;
      const m = (r + gg + b) / 3;
      r = m + (r - m) * 1.18; gg = m + (gg - m) * 1.18; b = m + (b - m) * 1.18;
      R[p] = r; G[p] = gg; B[p] = b;
    }

    // 3. sharpen
    const amount = 0.9;
    [R, G, B] = [R, G, B].map((ch) => {
      const bl = blur(ch, w, h, 1.1);
      const out = new Float32Array(n);
      for (let p = 0; p < n; p++) out[p] = ch[p] + amount * (ch[p] - bl[p]);
      return out;
    });

    // 4. thin ink lines from the original photo (XDoG)
    const s = Math.max(0.7, w / 1100);
    const g1 = blur(L, w, h, 0.9 * s), g2 = blur(L, w, h, 1.6 * s);
    for (let p = 0, i = 0; p < n; p++, i += 4) {
      const dog = g1[p] - 0.985 * g2[p];
      const ink = Math.min(1, Math.max(0, (-dog - 2.2) / 5)) * 0.82;
      d[i] = Math.max(0, Math.min(255, R[p] * (1 - ink) + 34 * ink));
      d[i + 1] = Math.max(0, Math.min(255, G[p] * (1 - ink) + 24 * ink));
      d[i + 2] = Math.max(0, Math.min(255, B[p] * (1 - ink) + 28 * ink));
    }
    g.putImageData(id, 0, 0);
    return c.toDataURL('image/jpeg', 0.92);
  }

  window.cartoonify = cartoonify;
})();
