/*
 * Turns a photo into a cute 3D animated character, for free.
 *
 * Tries two free demos on Hugging Face Spaces, in order:
 *   1. TencentARC's PhotoMaker-Style
 * (https://huggingface.co/spaces/TencentARC/PhotoMaker-Style) with its
 * "Disney Charactor" style, through the demo's public Gradio HTTP API
 * (plain requests, so it works from any web page).
 *   2. Kuaishou's Kolors Portrait, if the first is out of free time or busy.
 * No account or key is needed: free demos give everyone some GPU time each
 * day. A free Hugging Face token (optional) gives more tries.
 * The photo is sent to that Hugging Face demo to make the picture.
 *
 *   animateCharacter(dataUrl, { who: 'girl' | 'boy', token }, onStatus) -> Promise<dataUrl>
 */
(function () {
  'use strict';

  const HOST = 'https://tencentarc-photomaker-style.hf.space';
  const API = `${HOST}/gradio_api`;

  function dataUrlToBlob(url) {
    const [head, b64] = url.split(',');
    const mime = (head.match(/data:(.*?);/) || [])[1] || 'image/jpeg';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  /** The demo works best with a face photo of moderate size. */
  function shrink(src, max) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.92));
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  /** Find the first image URL in whatever shape the gallery output comes in. */
  function firstUrl(x) {
    if (!x) return null;
    if (typeof x === 'string') return /^(https?:|data:)/.test(x) ? x : null;
    if (Array.isArray(x)) { for (const v of x) { const u = firstUrl(v); if (u) return u; } return null; }
    if (typeof x === 'object') return firstUrl(x.url) || firstUrl(x.image) || firstUrl(x.path && x.url) || null;
    return null;
  }

  function friendly(e) {
    const m = String(e?.message || e || '');
    if (/quota|GPU|exceeded|ZeroGPU/i.test(m)) return 'The free AI is out of tries for today. Try again later, or add a free Hugging Face token below for more.';
    if (/face/i.test(m)) return "The AI couldn't find a face. Use a clear photo where the face is visible.";
    if (/sleep|paused|building|starting/i.test(m)) return 'The free AI is waking up. Try again in a minute.';
    if (/fetch|network|Failed to/i.test(m)) return "Couldn't reach the free AI. Check the internet and try again.";
    return m ? `The AI couldn't make it: ${m}` : "The AI couldn't make the picture. Try again.";
  }

  /** Read the server-sent events of a Gradio call until it completes. */
  async function waitForResult(url, headers, onStatus) {
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`The free AI answered ${res.status}`);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '', event = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) {
          const data = line.slice(5).trim();
          if (event === 'complete') return JSON.parse(data);
          if (event === 'error') throw new Error(data && data !== 'null' ? data : 'The free AI had an error (it may be busy or out of free time)');
          if (event === 'generating' || event === 'heartbeat') onStatus?.('Turning your photo into an animated character… (about 30–90 seconds)');
        }
      }
    }
    throw new Error('The free AI stopped before finishing');
  }

  async function upload(api, blob, headers) {
    const form = new FormData();
    form.append('files', blob, 'photo.jpg');
    const up = await fetch(`${api}/upload`, { method: 'POST', body: form, headers });
    if (!up.ok) throw new Error(`Upload failed (${up.status})`);
    return (await up.json())[0];
  }

  async function download(url, headers) {
    if (url.startsWith('data:')) return url;
    const img = await fetch(url, { headers });
    return blobToDataUrl(await img.blob());
  }

  /** 1st choice: PhotoMaker-Style, "Disney Charactor" style (free daily GPU time). */
  async function viaPhotoMaker(blob, who, auth, onStatus) {
    const path = await upload(API, blob, auth);
    onStatus?.('In the queue for the free AI…');
    const start = await fetch(`${API}/call/generate_image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...auth },
      body: JSON.stringify({
        data: [
          [{ path, meta: { _type: 'gradio.FileData' } }],
          `${who === 'boy' ? 'a young man img' : 'a young woman img'}, smiling happily, celebrating graduation, wearing a graduation cap, cute 3D animated movie character, big expressive eyes, upper body portrait`,
          'nsfw, lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, cropped, worst quality, low quality, jpeg artifacts, signature, watermark, blurry',
          'Disney Charactor',
          24,   // steps (fewer steps = less of the free daily GPU time)
          20,   // style strength (%)
          1,    // pictures
          5,    // guidance
          Math.floor(Math.random() * 1e9),
        ],
      }),
    });
    if (!start.ok) throw new Error(`The free AI answered ${start.status}`);
    const { event_id: id } = await start.json();
    const result = await waitForResult(`${API}/call/generate_image/${id}`, auth, onStatus);
    let url = firstUrl(result);
    if (!url) {
      const p = JSON.stringify(result).match(/"path":"([^"]+)"/);
      if (p) url = `${API}/file=${p[1]}`;
    }
    if (!url) throw new Error('No picture came back');
    onStatus?.('Almost done…');
    return download(url, auth);
  }

  /** 2nd choice: Kolors Portrait (Kuaishou), a free demo with its own servers. */
  const KOLORS = 'https://kwai-kolors-kolors-portrait-with-flux.hf.space/gradio_api';
  async function viaKolors(blob, who, onStatus) {
    const path = await upload(KOLORS, blob, {});
    const session = Math.random().toString(36).slice(2, 13);
    const join = await fetch(`${KOLORS}/queue/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [
          { path, meta: { _type: 'gradio.FileData' } },
          null,
          `the ${who === 'boy' ? 'young man' : 'young woman'} as a cute 3D animated movie character, big expressive eyes, warm happy smile, wearing a graduation cap, soft studio lighting`,
          0,
          true,
        ],
        fn_index: 5,
        trigger_id: 30,
        session_hash: session,
        event_data: null,
      }),
    });
    if (!join.ok) throw new Error(`The second free AI answered ${join.status}`);
    onStatus?.('Trying a second free AI… (about a minute)');
    const res = await fetch(`${KOLORS}/queue/data?session_hash=${session}`);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith('data:')) continue;
        const m = JSON.parse(line.slice(5));
        if (m.msg === 'queue_full') throw new Error('The second free AI is full right now');
        if (m.msg === 'process_completed') {
          const out = m.output?.data || [];
          const url = firstUrl(out[0]);
          if (url) return download(url, {});
          throw new Error(out[2] || m.output?.error || 'The second free AI could not make it');
        }
      }
    }
    throw new Error('The second free AI stopped before finishing');
  }

  async function animateCharacter(src, opts, onStatus) {
    const who = opts?.who === 'boy' ? 'boy' : 'girl';
    const auth = opts?.token ? { Authorization: `Bearer ${opts.token}` } : {};
    onStatus?.('Waking up the free AI…');
    const blob = dataUrlToBlob(await shrink(src, 1024));
    try {
      return await viaPhotoMaker(blob, who, auth, onStatus);
    } catch (first) {
      console.warn('[animate] PhotoMaker:', first?.message || first);
      try {
        onStatus?.('The first free AI is busy, trying another one…');
        return await viaKolors(blob, who, onStatus);
      } catch (second) {
        console.warn('[animate] Kolors:', second?.message || second);
        const msg = friendly(first);
        if (/couldn't find a face|internet/.test(msg)) throw new Error(msg);
        throw new Error('Both free AIs are busy or out of free tries right now. Try again a bit later, use another connection (like your phone hotspot), or add a free Hugging Face token below.');
      }
    }
  }

  window.animateCharacter = animateCharacter;
})();
