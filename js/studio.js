/*
 * The studio: five steps in a side panel that can be opened and closed.
 *   1. Flowers   pick flowers and their colours
 *   2. Bouquet   paper, ribbon, fairy lights, fillers
 *   3. Photos    up to 6 polaroids: each as it is, or as a cute 3D animated character
 *                (free AI demos on Hugging Face), with its own caption; still or gently moving
 *   4. Words     every line of text, including the bouquet tag
 *   5. Celebrate real petals fall; tap a photo for more
 * Choices (and the photos) are remembered in this browser.
 */
(function () {
  'use strict';

  const MAX_FLOWERS = 24;
  const MAX_PHOTOS = 6;
  const CELEBRATE = 4;
  const YEAR = String(new Date().getFullYear());

  // Flowers and the colours they come in (first colour = default).
  const FLOWERS = [
    { type: 'sunflower', name: 'Sunflower', icon: () => iconDisc('#ffc21f', '#e08a06', '#4a2a0c', 16, 9) },
    { type: 'mini', name: 'Mini sunflower', icon: () => iconDisc('#ffd24a', '#f0a215', '#5a3410', 12, 8) },
    { type: 'rose', name: 'Rose', colours: [['Red', '#b0102a'], ['Blush', '#f3a5b6'], ['White', '#f6f1ea'], ['Yellow', '#f6d04d'], ['Peach', '#f7a983'], ['Lilac', '#b79ad8']], icon: iconRose },
    { type: 'peony', name: 'Peony', colours: [['Pink', '#f29bb6'], ['Coral', '#f47e77'], ['White', '#f8efe9'], ['Magenta', '#c8337a']], icon: iconPeony },
    { type: 'lily', name: 'Lily', colours: [['White', '#fbf6ef'], ['Pink', '#f07aa6'], ['Peach', '#f6b48c']], icon: iconLily },
    { type: 'tulip', name: 'Tulip', colours: [['Pink', '#ff6f96'], ['Yellow', '#f7cf3c'], ['Red', '#d8233a'], ['Purple', '#7d4fb8'], ['White', '#f7f3ec']], icon: iconTulip },
    { type: 'gerbera', name: 'Gerbera', colours: [['Orange', '#ff7a2a'], ['Pink', '#ff5d8f'], ['Yellow', '#ffc928'], ['Red', '#e0283a']], icon: (c) => iconDisc(c, c, '#3a2410', 26, 6) },
    { type: 'carnation', name: 'Carnation', colours: [['Red', '#d81f3c'], ['Pink', '#f58bb0'], ['White', '#f8f3ee']], icon: iconCarnation },
    { type: 'orchid', name: 'Orchid', colours: [['Purple', '#a14fc4'], ['White', '#f7f2f6'], ['Pink', '#f08fc0']], icon: iconOrchid },
    { type: 'hydrangea', name: 'Hydrangea', colours: [['Blue', '#7aa6e8'], ['Lilac', '#b89be0'], ['Pink', '#f2a6c8'], ['White', '#f2f1ec']], icon: iconHydrangea },
    { type: 'lavender', name: 'Lavender', colours: [['Lavender', '#8a6fd1']], icon: iconLavender },
    { type: 'daisy', name: 'Daisy', icon: () => iconDisc('#ffffff', '#e8e2da', '#f2b52a', 18, 6) },
  ];
  const PAPERS = [['Kraft', '#c3925f'], ['Cream', '#efe2cc'], ['Black', '#2a2730'], ['Blush', '#f2b8c6'], ['Lavender', '#c7b5ea'], ['Navy', '#2c3a66']];
  const RIBBONS = [['Navy', '#1d2a5c'], ['Gold', '#d4a537'], ['Red', '#a3122a'], ['White', '#f4f1ea'], ['Pink', '#e88aa8'], ['Black', '#16141b']];
  const FRAMES = [['polaroid', 'Polaroid'], ['plain', 'No frame']];
  const PHOTO_STYLES = [['original', 'Keep my photo'], ['cartoon', 'Animated']];
  const MOTIONS = [['still', 'Still'], ['living', 'Gently moving']];
  const WHO = [['girl', 'Girl'], ['boy', 'Boy']];
  const LOOKS = [['real', 'Realistic 3D'], ['ascii', 'ASCII art']];
  const TEXT_FIELDS = [
    ['line', 'Top line'], ['greeting', 'Greeting'], ['name', 'Name'], ['ending', 'After the name'],
    ['degree', 'Degree'], ['uni', 'University'], ['message', 'Your message'], ['tag1', 'Tag line 1'], ['tag2', 'Tag line 2'],
  ];
  const LEGACY = { roseRed: 'rose:#b0102a', roseBlush: 'rose:#f3a5b6', tulip: 'tulip:#ff6f96' };

  const DEFAULT = {
    step: 0,
    flowers: [],
    look: 'real', paper: '#c3925f', ribbon: '#1d2a5c', lights: true, babys: true, euca: true,
    frame: 'polaroid', photoMotion: 'still', panelOpen: null,
    photos: [],        // [{ id, style: 'original'|'cartoon', who: 'girl'|'boy', caption }]
    sel: null,         // the photo being edited
    texts: {
      line: `Class of ${YEAR}`, greeting: 'Congratulations,', name: 'Rithika', ending: '!',
      degree: 'BSc (Hons) Applied Computing', uni: 'University of Mauritius',
      message: '', tag1: 'Class of', tag2: YEAR,
    },
  };

  let state;
  try { state = Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem('gf-state') || '{}')); }
  catch { state = Object.assign({}, DEFAULT); }
  state.texts = Object.assign({}, DEFAULT.texts, state.texts);
  state.flowers = (state.flowers || []).map((id) => LEGACY[id] || id);
  delete state.char;
  const fromUrl = new URLSearchParams(location.search).get('name');
  if (fromUrl) state.texts.name = fromUrl.slice(0, 40);
  if (state.step > CELEBRATE) state.step = CELEBRATE;
  if (!FRAMES.some(([v]) => v === state.frame)) state.frame = 'polaroid';

  // Pictures live in their own storage keys (they are big); state.photos keeps the details.
  const imgs = {};      // id -> { src, anim, making, msg, error }
  let hfToken = '';
  const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
  const drop = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };
  hfToken = get('gf-hf-token') || '';
  drop('gf-ai-key'); // no paid key is used any more

  // move a single photo from the earlier version into the new list
  if (!Array.isArray(state.photos)) state.photos = [];
  const oldPhoto = get('gf-photo');
  if (oldPhoto && !state.photos.length) {
    state.photos.push({ id: 'p1', style: state.photoStyle === 'cartoon' ? 'cartoon' : 'original', who: state.photoWho === 'boy' ? 'boy' : 'girl', caption: '' });
    put('gf-p-p1', oldPhoto);
    const oldAnim = get('gf-photo-anim');
    if (oldAnim) put('gf-pa-p1', oldAnim);
    drop('gf-photo'); drop('gf-photo-anim');
  }
  delete state.photoStyle; delete state.photoWho;
  state.photos = state.photos.filter((p) => {
    const src = get(`gf-p-${p.id}`);
    if (!src) return false;
    imgs[p.id] = { src, anim: get(`gf-pa-${p.id}`), making: false, msg: '', error: '' };
    return true;
  });
  if (!state.photos.some((p) => p.id === state.sel)) state.sel = state.photos[0]?.id || null;

  const photoOf = (id) => state.photos.find((p) => p.id === id);
  const shownSrc = (p) => (p.style === 'cartoon' && imgs[p.id]?.anim ? imgs[p.id].anim : imgs[p.id]?.src);

  /** Animated character for one photo, made for free by AI demos on Hugging Face (one at a time). */
  function makeCartoon(p) {
    const im = imgs[p.id];
    if (!im || im.anim || im.making || im.error || !window.animateCharacter) return;
    if (Object.values(imgs).some((x) => x.making)) return; // the next one starts when this finishes
    im.making = true;
    im.msg = 'Getting ready…';
    if (state.step === 2) renderPanel();
    const status = (msg) => {
      im.msg = msg;
      const el = panel.querySelector(`.making[data-for="${p.id}"]`);
      if (el) el.textContent = msg;
    };
    window.animateCharacter(im.src, { who: p.who, token: hfToken }, status)
      .then((url) => {
        im.anim = url;
        if (!put(`gf-pa-${p.id}`, url)) flash('Animated photo made (too large to remember after closing)');
      })
      .catch((e) => { im.error = e.message || 'The AI could not make the picture'; })
      .finally(() => { im.making = false; renderPanel(); });
  }

  const save = () => { try { localStorage.setItem('gf-state', JSON.stringify(state)); } catch { /* full or private */ } };

  const tray = document.getElementById('studio');
  const toggleBtn = document.getElementById('panelToggle');
  const closeBtn = document.getElementById('panelClose');
  const tabs = tray.querySelectorAll('.tab');
  const panel = document.getElementById('panel');
  const hint = document.getElementById('emptyHint');
  const photosBox = document.getElementById('photos');

  // ---------- small card icons ----------
  function iconDisc(petal, edge, centre, n, rc) {
    let p = '';
    for (let k = 0; k < n; k++) {
      p += `<ellipse cx="32" cy="${32 - rc - 8}" rx="${n > 16 ? 3 : 4.6}" ry="11" fill="${k % 2 ? petal : edge}" transform="rotate(${(k * 360) / n} 32 32)"/>`;
    }
    return `<svg viewBox="0 0 64 64">${p}<circle cx="32" cy="32" r="${rc}" fill="${centre}"/><circle cx="29" cy="29" r="${rc * 0.4}" fill="#fff" opacity=".15"/></svg>`;
  }
  function iconRose(c) {
    return `<svg viewBox="0 0 64 64">
      <path d="M32 54 C14 52 8 36 14 26 C18 16 30 12 40 16 C54 22 56 40 46 48 C42 52 37 54 32 54Z" fill="${c}"/>
      <path d="M20 34 C22 22 40 18 46 30 C48 40 38 46 30 42 C24 38 28 30 36 32" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M26 24 C32 20 40 22 42 28" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  function iconPeony(c) {
    let p = '';
    [[32, 30, 22], [24, 34, 14], [40, 34, 14], [32, 26, 13], [32, 34, 10]].forEach(([x, y, r], i) => {
      p += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="rgba(0,0,0,${0.12 + i * 0.03})" stroke-width="1.5"/>`;
    });
    return `<svg viewBox="0 0 64 64">${p}</svg>`;
  }
  function iconLily(c) {
    let p = '';
    for (let k = 0; k < 6; k++) p += `<path d="M32 32 Q${k % 2 ? 26 : 24} 16 32 4 Q${k % 2 ? 38 : 40} 16 32 32Z" fill="${c}" stroke="rgba(0,0,0,.15)" transform="rotate(${k * 60} 32 32)"/>`;
    return `<svg viewBox="0 0 64 64">${p}<circle cx="32" cy="32" r="4" fill="#c9d06a"/><g stroke="#8a3a14" stroke-width="1.5"><path d="M32 32 L24 22 M32 32 L40 22 M32 32 L32 20"/></g></svg>`;
  }
  function iconTulip(c) {
    return `<svg viewBox="0 0 64 64">
      <path d="M32 60 L32 40" stroke="#4c7a31" stroke-width="3"/>
      <path d="M18 16 C16 34 22 44 32 44 C42 44 48 34 46 16 L39 24 L32 12 L25 24Z" fill="${c}"/>
      <path d="M32 12 L25 24 C26 34 28 40 32 44 C34 36 34 24 32 12Z" fill="rgba(0,0,0,.14)"/></svg>`;
  }
  function iconCarnation(c) {
    let p = '';
    for (let k = 0; k < 10; k++) p += `<path d="M32 32 L${32 + Math.cos(k * 0.63) * 22} ${32 + Math.sin(k * 0.63) * 22} l3 -3 l2 4 l3 -3Z" fill="${c}"/>`;
    return `<svg viewBox="0 0 64 64">${p}<circle cx="32" cy="32" r="15" fill="${c}" stroke="rgba(0,0,0,.15)" stroke-dasharray="3 2"/><circle cx="32" cy="32" r="8" fill="${c}" stroke="rgba(0,0,0,.2)" stroke-dasharray="2 2"/></svg>`;
  }
  function iconOrchid(c) {
    return `<svg viewBox="0 0 64 64">
      <ellipse cx="32" cy="16" rx="7" ry="13" fill="${c}"/><ellipse cx="18" cy="42" rx="6" ry="12" fill="${c}" transform="rotate(50 18 42)"/><ellipse cx="46" cy="42" rx="6" ry="12" fill="${c}" transform="rotate(-50 46 42)"/>
      <ellipse cx="16" cy="28" rx="13" ry="11" fill="${c}" stroke="rgba(0,0,0,.1)"/><ellipse cx="48" cy="28" rx="13" ry="11" fill="${c}" stroke="rgba(0,0,0,.1)"/>
      <path d="M26 36 Q32 50 38 36 Q32 40 26 36Z" fill="rgba(0,0,0,.3)"/><circle cx="32" cy="34" r="3" fill="#f3c330"/></svg>`;
  }
  function iconHydrangea(c) {
    let p = '';
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4, r = 6 + (k % 3) * 6;
      const x = 32 + Math.cos(a) * r, y = 32 + Math.sin(a) * r;
      p += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M0 -6 L4 0 L0 6 L-4 0Z M-6 0 L0 -4 L6 0 L0 4Z" fill="${c}" stroke="rgba(0,0,0,.12)"/></g>`;
    }
    return `<svg viewBox="0 0 64 64">${p}</svg>`;
  }
  function iconLavender(c) {
    let p = '<path d="M32 62 L32 10" stroke="#5f7d47" stroke-width="2"/>';
    for (let k = 0; k < 9; k++) p += `<ellipse cx="${32 + (k % 2 ? 4 : -4)}" cy="${12 + k * 4.5}" rx="3.4" ry="4.4" fill="${c}"/>`;
    return `<svg viewBox="0 0 64 64">${p}</svg>`;
  }

  // ---------- building blocks ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  const swatches = (list, value, key) => `
    <div class="swatches" role="radiogroup">
      ${list.map(([label, c]) => `
        <button class="swatch${c === value ? ' is-on' : ''}" role="radio" aria-checked="${c === value}"
          data-key="${key}" data-value="${c}" title="${label}" style="--c:${c}"><span class="sr">${label}</span></button>`).join('')}
    </div>`;

  const chips = (list, value, key) => `
    <div class="chips" role="radiogroup">
      ${list.map(([v, label]) => `<button class="chip${v === value ? ' is-on' : ''}" role="radio" aria-checked="${v === value}" data-key="${key}" data-value="${v}">${label}</button>`).join('')}
    </div>`;

  const pchips = (list, value, key) => `
    <div class="chips" role="radiogroup">
      ${list.map(([v, label]) => `<button class="chip${v === value ? ' is-on' : ''}" role="radio" aria-checked="${v === value}" data-pkey="${key}" data-value="${v}">${label}</button>`).join('')}
    </div>`;

  const toggle = (key, label) => `
    <button class="chip chip--toggle${state[key] ? ' is-on' : ''}" role="switch" aria-checked="${!!state[key]}" data-toggle="${key}">
      <span class="dot"></span>${label}</button>`;

  // which colour each card is showing
  const cardColour = {};
  FLOWERS.forEach((f) => { cardColour[f.type] = f.colours ? f.colours[0][1] : null; });
  const idOf = (f) => (f.colours ? `${f.type}:${cardColour[f.type]}` : f.type);

  // ---------- panels ----------
  function renderPanel() {
    const s = state.step;
    tabs.forEach((t, i) => { t.classList.toggle('is-on', i === s); t.setAttribute('aria-selected', i === s); });
    tray.dataset.step = s;

    if (s === 0) {
      const counts = {};
      state.flowers.forEach((id) => { const t = id.split(':')[0]; counts[t] = (counts[t] || 0) + 1; });
      panel.innerHTML = `
        <p class="panel__lead">Tap a flower to add it · pick its colour first <span class="count">${state.flowers.length} / ${MAX_FLOWERS}</span></p>
        <div class="cards">
          ${FLOWERS.map((f) => `
            <div class="card${counts[f.type] ? ' has' : ''}">
              <div class="card__add" data-add="${f.type}" role="button" tabindex="0" aria-label="Add a ${f.name}">
                <div class="card__icon">${f.icon(cardColour[f.type])}</div>
                <div class="card__name">${f.name}</div>
              </div>
              ${f.colours && f.colours.length > 1 ? `<div class="card__colours">
                ${f.colours.map(([label, c]) => `<button class="dot-swatch${c === cardColour[f.type] ? ' is-on' : ''}" data-colour="${f.type}" data-value="${c}" title="${label}" style="--c:${c}"><span class="sr">${label}</span></button>`).join('')}
              </div>` : ''}
              ${counts[f.type] ? `<span class="card__count">${counts[f.type]}</span>
                <span class="card__minus" data-remove="${f.type}" role="button" tabindex="0" aria-label="Remove a ${f.name}">−</span>` : ''}
            </div>`).join('')}
          <div class="card card--clear" data-clear role="button" tabindex="0">
            <div class="card__icon card__icon--text">↺</div><div class="card__name">Start over</div>
          </div>
        </div>`;
    } else if (s === 1) {
      panel.innerHTML = `
        <div class="rows">
          <div class="row"><span class="row__label">Look</span>${chips(LOOKS, state.look, 'look')}</div>
          <div class="row"><span class="row__label">Paper</span>${swatches(PAPERS, state.paper, 'paper')}</div>
          <div class="row"><span class="row__label">Ribbon</span>${swatches(RIBBONS, state.ribbon, 'ribbon')}</div>
          <div class="row"><span class="row__label">Extras</span>
            <div class="chips">${toggle('lights', 'Fairy lights')}${toggle('babys', "Baby's breath")}${toggle('euca', 'Eucalyptus')}</div>
          </div>
        </div>`;
    } else if (s === 2) {
      const p = photoOf(state.sel);
      const im = p && imgs[p.id];
      let detail = '';
      if (p) {
        const anim = p.style === 'cartoon';
        let aiBlock = '';
        if (anim) {
          let status = '';
          if (im.making) status = `<span class="making" data-for="${p.id}">${im.msg}</span>`;
          else if (im.error) status = `<p class="ai-error">${esc(im.error)}</p><div class="chips"><button class="chip is-on" data-retry>Try again</button></div>`;
          else if (im.anim) status = '<div class="chips"><button class="chip" data-remake>✨ Make a new one</button></div>';
          else if (Object.values(imgs).some((x) => x.making)) status = '<span class="making">Waiting for the other photo to finish…</span>';
          aiBlock = `
            <div class="ai-box">
              <div class="group"><span class="group__label">Who's in the photo?</span>${pchips(WHO, p.who, 'who')}</div>
              ${status}
              <details class="ai-more">
                <summary>Out of free tries?</summary>
                <p>The animated look is made for free by AI demos on Hugging Face, which give everyone some tries each day.
                For more, make a free account and paste a token from <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noopener">huggingface.co/settings/tokens</a> (a "Read" token is enough).</p>
                <div class="ai-box__row">
                  <input type="password" id="hfTokenInput" placeholder="${hfToken ? 'Token saved' : 'hf_… (optional)'}" autocomplete="off" spellcheck="false">
                  <button class="chip" data-save-token>Save</button>
                  ${hfToken ? '<button class="chip" data-forget-token>Remove</button>' : ''}
                </div>
              </details>
            </div>`;
        }
        detail = `
          <div class="group"><span class="group__label">This photo</span>${pchips(PHOTO_STYLES, p.style, 'style')}</div>
          ${aiBlock}
          <label class="field" style="width:100%"><span>Caption</span>
            <input type="text" data-caption maxlength="32" value="${esc(p.caption)}" placeholder="${state.photos[0] === p ? esc(state.texts.name) : 'e.g. Best friends ♡'}">
          </label>
          <button class="chip" data-remove-photo>Remove this photo</button>`;
      }
      panel.innerHTML = `
        <div class="photo-panel">
          <p class="panel__lead">Add up to ${MAX_PHOTOS} polaroids <span class="count">${state.photos.length} / ${MAX_PHOTOS}</span></p>
          <div class="photo-strip">
            ${state.photos.map((ph) => `
              <button class="thumb${ph.id === state.sel ? ' is-on' : ''}" data-sel="${ph.id}" title="Edit this photo">
                <img src="${shownSrc(ph)}" alt="">${ph.style === 'cartoon' ? '<span class="thumb__badge">✨</span>' : ''}
              </button>`).join('')}
            ${state.photos.length < MAX_PHOTOS ? `
              <label class="thumb thumb--add" title="Add a photo">
                <input type="file" accept="image/*" id="photoInput" multiple hidden><span>+</span>
              </label>` : ''}
          </div>
          ${state.photos.length ? '' : '<p class="panel__note">Add photos of the graduate, friends or family.</p>'}
          ${detail}
          ${state.photos.length ? `
            <div class="group"><span class="group__label">Motion (all photos)</span>${chips(MOTIONS, state.photoMotion, 'photoMotion')}</div>
            <div class="group"><span class="group__label">Frame (all photos)</span>${chips(FRAMES, state.frame, 'frame')}</div>` : ''}
          <p class="panel__note">${p && p.style === 'cartoon' ? 'Free and fun ✨ To make the animated version, the photo is sent to free AI demos on Hugging Face. The original stays here.' : 'Photos stay on this device. They are not uploaded anywhere.'}</p>
        </div>`;
      panel.querySelector('#photoInput')?.addEventListener('change', onPhoto);
    } else if (s === 3) {
      panel.innerHTML = `
        <div class="fields">
          ${TEXT_FIELDS.map(([k, label]) => `
            <label class="field${k === 'message' ? ' field--wide' : ''}">
              <span>${label}</span>
              <input type="text" data-text="${k}" value="${esc(state.texts[k])}" maxlength="${k === 'message' ? 120 : 48}"
                ${k === 'message' ? 'placeholder="Optional, e.g. So proud of you!"' : ''}>
            </label>`).join('')}
          <button class="chip field__reset" data-reset-text>↺ Original words</button>
        </div>`;
    } else {
      panel.innerHTML = `<p class="panel__lead panel__lead--centre">Touch the flowers · tap a photo to let petals fall again</p>`;
    }
    apply();
  }

  // ---------- photos ----------
  function readPhoto(file) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        // keep it small enough to remember in the browser
        const max = 1100;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  async function onPhoto(e) {
    const files = [...(e.target.files || [])].slice(0, MAX_PHOTOS - state.photos.length);
    for (const file of files) {
      const src = await readPhoto(file);
      if (!src) { flash('That file could not be opened as a picture'); continue; }
      const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      imgs[id] = { src, anim: null, making: false, msg: '', error: '' };
      state.photos.push({ id, style: 'original', who: 'girl', caption: '' });
      state.sel = id;
      if (!put(`gf-p-${id}`, src)) flash('Photo added (too many to remember after closing)');
    }
    renderPanel();
  }

  /** Keep the polaroids on the page in step with state.photos. */
  function renderPhotos() {
    const ids = new Set(state.photos.map((p) => p.id));
    photosBox.querySelectorAll('.photo').forEach((el) => { if (!ids.has(el.dataset.id)) el.remove(); });
    state.photos.forEach((p, i) => {
      let el = photosBox.querySelector(`.photo[data-id="${p.id}"]`);
      if (!el) {
        el = document.createElement('figure');
        el.className = 'photo';
        el.dataset.id = p.id;
        el.innerHTML = '<div class="photo__frame"><div class="photo__pic"><img alt=""></div><figcaption></figcaption></div>';
        photosBox.appendChild(el);
      }
      const src = shownSrc(p);
      const img = el.querySelector('img');
      if (img.getAttribute('src') !== src) img.src = src;
      img.alt = p.caption || (i === 0 ? state.texts.name : 'Photo');
      el.querySelector('figcaption').textContent = p.caption || (i === 0 ? state.texts.name : '');
      el.dataset.frame = state.frame;
      el.classList.toggle('is-living', state.photoMotion === 'living');
      el.style.animationDelay = `${-i * 1.3}s`;
    });
    photosBox.classList.toggle('is-shown', state.step >= 2);
    placePhotos();
  }

  /** Arrange the polaroids beside the bouquet: on the left when the panel is open, both sides when closed. */
  let photoArea = { left: 0, right: 0 };
  function placePhotos() {
    const w = window.innerWidth, h = window.innerHeight;
    const n = state.photos.length;
    const els = [...photosBox.querySelectorAll('.photo')];
    photoArea = { left: 0, right: 0 };
    if (!n || state.step < 2) return;
    const top = document.querySelector('.title').getBoundingClientRect().bottom + 10;
    if (w <= 760) {
      // phones: a small fan in the bottom-left corner
      const pw = Math.min(w * 0.26, 120);
      els.forEach((el, i) => {
        el.style.width = `${pw}px`;
        el.style.left = `${w * 0.05 + pw / 2 + i * pw * 0.42}px`;
        el.style.top = `${h * 0.66 + (i % 2) * 14}px`;
        el.style.setProperty('--r', `${(i % 2 ? 5 : -5) + (i % 3) - 1}deg`);
        el.style.zIndex = String(i + 1);
      });
      return;
    }
    const panelOpen = state.panelOpen;
    const leftN = panelOpen ? n : Math.ceil(n / 2);
    const area = Math.min(w * (panelOpen ? 0.3 : 0.25), 360);
    const sides = [{ k: leftN, cx: area / 2 }, { k: n - leftN, cx: w - area / 2 }];
    let idx = 0;
    sides.forEach(({ k, cx }, s) => {
      if (!k) return;
      if (s === 0) photoArea.left = area; else photoArea.right = area;
      const avail = h - top - 20;
      // polaroid height ≈ 1.45 × width; overlap them when there are several
      const ph = Math.min(avail / (1 + (k - 1) * 0.62), area * 0.9 * 1.45);
      const pw = Math.min(ph / 1.45, area * 0.88, 290);
      const step = k > 1 ? (avail - pw * 1.45) / (k - 1) : 0;
      for (let j = 0; j < k; j++, idx++) {
        const el = els[idx];
        const zig = (j % 2 ? 1 : -1) * area * 0.08;
        el.style.width = `${pw}px`;
        el.style.left = `${cx + zig}px`;
        el.style.top = `${top + pw * 0.725 + j * step + (k === 1 ? (avail - pw * 1.45) / 2 : 0)}px`;
        el.style.setProperty('--r', `${(j % 2 ? 1 : -1) * (3 + (idx % 3) * 1.5)}deg`);
        el.style.zIndex = String(j + 1);
      }
    });
  }

  // ---------- apply state to the page and scene ----------
  function applyTexts() {
    const t = state.texts;
    document.getElementById('tLine').textContent = t.line;
    document.getElementById('tGreeting').textContent = t.greeting;
    document.getElementById('name').textContent = t.name;
    document.getElementById('tEnding').textContent = t.ending;
    document.getElementById('tDegree').textContent = t.degree;
    document.getElementById('tUni').textContent = t.uni;
    const msg = document.getElementById('tMessage');
    msg.textContent = t.message;
    msg.hidden = !t.message.trim();
    document.title = `${t.greeting} ${t.name}${t.ending} 🌻`.trim();
    window.bouquet3d?.setTag(t.tag1, t.tag2);
  }

  function apply() {
    const b = window.bouquet3d;
    if (b) {
      b.setFlowers(state.flowers);
      b.setLook(state.look);
      b.setPaper(state.paper);
      b.setRibbon(state.ribbon);
      b.setLights(state.lights);
      b.setFillers({ babys: state.babys, euca: state.euca });
    }
    applyTexts();
    hint.classList.toggle('is-shown', state.flowers.length === 0 && state.step === 0);
    state.photos.filter((p) => p.style === 'cartoon').forEach(makeCartoon);
    document.body.dataset.step = state.step;
    renderPhotos();
    layoutView();
    save();
  }

  /** Open or close the side panel. */
  function setPanel(open) {
    state.panelOpen = open;
    document.body.classList.toggle('panel-open', open);
    renderPhotos();
    tray.setAttribute('aria-hidden', String(!open));
    toggleBtn.setAttribute('aria-expanded', String(open));
    layoutView();
    save();
  }

  /** Shift the 3D picture so the bouquet sits in the free space between the photo and the panel. */
  function layoutView() {
    const b = window.bouquet3d;
    const header = document.querySelector('.title').getBoundingClientRect();
    const h = window.innerHeight, w = window.innerWidth;
    const wide = w > 760;
    const panelW = state.panelOpen && wide ? tray.getBoundingClientRect().width + 16 : 0;
    placePhotos();
    const left = wide ? photoArea.left : 0;
    const rightReserved = Math.max(panelW, wide ? photoArea.right : 0);
    const right = w - rightReserved;
    document.body.style.setProperty('--free-left', `${left}px`);
    document.body.style.setProperty('--free-right', `${rightReserved}px`);
    if (!b) return;
    b.setView({ x: (left + right) / 2 - w / 2, y: (h - (header.bottom + h)) / 2 + 10 });
  }

  // ---------- events ----------
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    state.step = i;
    renderPanel();
    if (i === CELEBRATE) window.bouquet3d?.petalRain();
  }));

  panel.addEventListener('click', (e) => {
    const colourDot = e.target.closest('[data-colour]');
    if (colourDot) { cardColour[colourDot.dataset.colour] = colourDot.dataset.value; return renderPanel(); }
    const minus = e.target.closest('[data-remove]');
    if (minus) {
      const t = minus.dataset.remove;
      for (let i = state.flowers.length - 1; i >= 0; i--) {
        if (state.flowers[i].split(':')[0] === t) { state.flowers.splice(i, 1); break; }
      }
      return renderPanel();
    }
    const add = e.target.closest('[data-add]');
    if (add) {
      if (state.flowers.length >= MAX_FLOWERS) return flash(`Your bouquet is full (${MAX_FLOWERS} flowers)`);
      state.flowers.push(idOf(FLOWERS.find((f) => f.type === add.dataset.add)));
      return renderPanel();
    }
    if (e.target.closest('[data-clear]')) { state.flowers = []; return renderPanel(); }
    if (e.target.closest('[data-reset-text]')) { state.texts = Object.assign({}, DEFAULT.texts); return renderPanel(); }
    if (e.target.closest('[data-save-token]')) {
      const v = (panel.querySelector('#hfTokenInput')?.value || '').trim();
      if (!v) return flash('Paste your token first');
      hfToken = v;
      Object.values(imgs).forEach((x) => { x.error = ''; });
      try { localStorage.setItem('gf-hf-token', v); } catch { /* private mode */ }
      return renderPanel();
    }
    if (e.target.closest('[data-forget-token]')) {
      hfToken = '';
      try { localStorage.removeItem('gf-hf-token'); } catch { /* ignore */ }
      return renderPanel();
    }
    const sel = e.target.closest('[data-sel]');
    if (sel) { state.sel = sel.dataset.sel; return renderPanel(); }
    const p = photoOf(state.sel);
    if (p && e.target.closest('[data-retry]')) { imgs[p.id].error = ''; return renderPanel(); }
    if (p && e.target.closest('[data-remake]')) {
      imgs[p.id].anim = null;
      drop(`gf-pa-${p.id}`);
      return renderPanel();
    }
    if (p && e.target.closest('[data-remove-photo]')) {
      drop(`gf-p-${p.id}`); drop(`gf-pa-${p.id}`);
      delete imgs[p.id];
      state.photos = state.photos.filter((x) => x !== p);
      state.sel = state.photos[state.photos.length - 1]?.id || null;
      return renderPanel();
    }
    const pk = e.target.closest('[data-pkey]');
    if (p && pk) {
      const { pkey, value } = pk.dataset;
      if (pkey === 'who' && value !== p.who) {
        imgs[p.id].anim = null;
        imgs[p.id].error = '';
        drop(`gf-pa-${p.id}`);
      }
      p[pkey] = value;
      return renderPanel();
    }
    const sw = e.target.closest('[data-key]');
    if (sw) {
      const { key, value } = sw.dataset;
      state[key] = value;
      return renderPanel();
    }
    const tg = e.target.closest('[data-toggle]');
    if (tg) { state[tg.dataset.toggle] = !state[tg.dataset.toggle]; return renderPanel(); }
  });

  panel.addEventListener('input', (e) => {
    if (e.target.matches('[data-caption]')) {
      const p = photoOf(state.sel);
      if (p) { p.caption = e.target.value; renderPhotos(); save(); }
      return;
    }
    const k = e.target.dataset.text;
    if (!k) return;
    state.texts[k] = e.target.value;
    applyTexts();
    renderPhotos();
    layoutView();
    save();
  });

  panel.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) { e.preventDefault(); e.target.click(); }
  });

  photosBox.addEventListener('click', (e) => { if (e.target.closest('.photo')) window.bouquet3d?.petalRain(); });

  let flashTimer = null;
  function flash(msg) {
    const el = document.getElementById('flash');
    el.textContent = msg;
    el.classList.add('is-shown');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => el.classList.remove('is-shown'), 2400);
  }

  toggleBtn.addEventListener('click', () => setPanel(!state.panelOpen));
  closeBtn.addEventListener('click', () => setPanel(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.panelOpen) setPanel(false); });
  window.addEventListener('resize', layoutView);
  document.addEventListener('bouquet3d-ready', apply);
  if (typeof state.panelOpen !== 'boolean') state.panelOpen = window.innerWidth > 760;
  renderPanel();
  setPanel(state.panelOpen);
})();
