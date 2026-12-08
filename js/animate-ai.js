/*
 * Turns a photo into a 3D animated-film character with Google's Gemini image
 * model ("Nano Banana Pro"), keeping the person recognisable.
 *
 * Needs a Google AI Studio API key (https://aistudio.google.com/apikey). The key
 * is kept only in this browser; the photo is sent to Google to be transformed.
 * If the newest model is not available on the key, an earlier one is tried.
 *
 *   animateCharacter(dataUrl, apiKey, onStatus) -> Promise<dataUrl>
 */
(function () {
  'use strict';

  const MODELS = ['gemini-3-pro-image-preview', 'gemini-2.5-flash-image'];
  const ENDPOINT = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const PROMPT =
    'Transform the person in this photo into a character from a modern 3D animated feature film. ' +
    'Stylised, appealing animated proportions: a slightly larger head, big expressive eyes with catchlights, ' +
    'a small cute nose, a warm friendly smile, smooth soft skin with gentle subsurface scattering, ' +
    'richly detailed stylised hair, soft cinematic studio lighting, high-quality 3D render. ' +
    'Keep the person clearly recognisable: the same face shape and features, the same skin tone, the same ' +
    'hairstyle and hair colour, glasses if they wear them, the same clothes and colours, and a similar pose. ' +
    'Portrait framing from the chest up, a soft blurred background. ' +
    'Do not copy any existing film character. No text, no watermark.';

  function toJpegBase64(src, max) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.9).split(',')[1]);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  async function ask(model, key, b64) {
    const res = await fetch(ENDPOINT(model), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: PROMPT }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '4:5' } },
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(json.error?.message || `The AI service answered ${res.status}`);
      err.status = res.status;
      throw err;
    }
    const parts = json.candidates?.[0]?.content?.parts || [];
    const pic = parts.find((p) => p.inlineData || p.inline_data);
    if (!pic) {
      const why = json.candidates?.[0]?.finishReason || json.promptFeedback?.blockReason;
      throw new Error(why ? `No picture came back (${why}). Try another photo.` : 'No picture came back. Try another photo.');
    }
    const data = pic.inlineData || pic.inline_data;
    return `data:${data.mimeType || data.mime_type || 'image/png'};base64,${data.data}`;
  }

  /** Make the result small enough to keep in the browser. */
  function shrink(src, max) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.9));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });
  }

  async function animateCharacter(src, key, onStatus) {
    if (!key) throw new Error('Add your Google AI key first');
    onStatus?.('Sending your photo to the AI…');
    const b64 = await toJpegBase64(src, 1024);
    let lastErr = null;
    for (const model of MODELS) {
      try {
        onStatus?.('Creating your animated character… (about 10–30 seconds)');
        const out = await ask(model, key, b64);
        return await shrink(out, 1100);
      } catch (e) {
        lastErr = e;
        // try the next model only if this one isn't available on the key
        if (![400, 403, 404].includes(e.status) || /api key/i.test(e.message)) break;
      }
    }
    throw lastErr || new Error('The AI could not make the picture');
  }

  window.animateCharacter = animateCharacter;
})();
