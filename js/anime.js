/*
 * Animated portrait with an AI model that runs inside the browser.
 *
 * Uses AnimeGANv2 "Face Portrait v2" (face_paint_512_v2, from the MIT-licensed
 * animegan2-pytorch project) in ONNX form, run with ONNX Runtime Web.
 * The photo never leaves the device: the model is downloaded once (~9 MB,
 * then cached by the browser) and runs locally.
 *
 *   animeify(dataUrl, onStatus) -> Promise<dataUrl>
 */
(function () {
  'use strict';

  const ORT_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.js';
  const ORT_DIR = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
  const MODEL_URL = 'https://huggingface.co/akhaliq/AnimeGANv2-ONNX/resolve/main/face_paint_512_v2_0.onnx';

  let sessionPromise = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (window.ort) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Could not load the AI engine'));
      document.head.appendChild(s);
    });
  }

  function session(onStatus) {
    if (!sessionPromise) {
      sessionPromise = (async () => {
        onStatus?.('Loading the AI painter…');
        await loadScript(ORT_URL);
        window.ort.env.wasm.wasmPaths = ORT_DIR;
        onStatus?.('Downloading the portrait model (first time only, about 9 MB)…');
        const res = await fetch(MODEL_URL);
        if (!res.ok) throw new Error('Could not download the model');
        const bytes = new Uint8Array(await res.arrayBuffer());
        return window.ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
      })().catch((e) => { sessionPromise = null; throw e; });
    }
    return sessionPromise;
  }

  function load(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  /** Portrait crop (4:5), a little above centre where faces usually are. */
  function crop(img, W, H) {
    const target = W / H;
    let sw = img.width, sh = img.height;
    if (sw / sh > target) sw = sh * target; else sh = sw / target;
    const sx = (img.width - sw) / 2;
    const sy = Math.max(0, Math.min(img.height - sh, (img.height - sh) * 0.3));
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
    return g.getImageData(0, 0, W, H);
  }

  async function run(sess, img, W, H) {
    const { data } = crop(img, W, H);
    const n = W * H;
    const input = new Float32Array(3 * n);
    for (let p = 0, i = 0; p < n; p++, i += 4) {
      input[p] = data[i] / 127.5 - 1;
      input[n + p] = data[i + 1] / 127.5 - 1;
      input[2 * n + p] = data[i + 2] / 127.5 - 1;
    }
    const feeds = { [sess.inputNames[0]]: new window.ort.Tensor('float32', input, [1, 3, H, W]) };
    const out = (await sess.run(feeds))[sess.outputNames[0]];
    const [, , oh, ow] = out.dims;
    const o = out.data;
    const on = ow * oh;
    const c = document.createElement('canvas');
    c.width = ow; c.height = oh;
    const g = c.getContext('2d');
    const imgData = g.createImageData(ow, oh);
    const px = imgData.data;
    for (let p = 0, i = 0; p < on; p++, i += 4) {
      px[i] = Math.max(0, Math.min(255, (o[p] * 0.5 + 0.5) * 255));
      px[i + 1] = Math.max(0, Math.min(255, (o[on + p] * 0.5 + 0.5) * 255));
      px[i + 2] = Math.max(0, Math.min(255, (o[2 * on + p] * 0.5 + 0.5) * 255));
      px[i + 3] = 255;
    }
    g.putImageData(imgData, 0, 0);
    return c.toDataURL('image/jpeg', 0.93);
  }

  async function animeify(srcUrl, onStatus) {
    const sess = await session(onStatus);
    const img = await load(srcUrl);
    onStatus?.('Painting your animated portrait…');
    // let the message show before the heavy work starts
    await new Promise((r) => setTimeout(r, 50));
    try {
      return await run(sess, img, 512, 640);   // 4:5 portrait
    } catch (e) {
      return run(sess, img, 512, 512);         // in case the model only takes squares
    }
  }

  window.animeify = animeify;
})();
