/*
 * The studio: five steps in a tray at the bottom of the screen.
 *   1. Flowers   pick what goes in the bouquet
 *   2. Bouquet   paper, ribbon, fairy lights, fillers
 *   3. Graduate  gender, skin, eyes, hair, outfit style and colour
 *   4. Words     every line of text, including the bouquet tag
 *   5. Celebrate the tray tucks away; tap the graduate to throw the cap
 * Choices are remembered in this browser.
 */
(function () {
  'use strict';

  const MAX_FLOWERS = 18;
  const CELEBRATE = 4;
  const YEAR = String(new Date().getFullYear());

  const FLOWERS = [
    { id: 'sunflower', name: 'Sunflower', icon: iconDisc('#ffc21f', '#e08a06', '#4a2a0c', 16, 9) },
    { id: 'mini', name: 'Mini sunflower', icon: iconDisc('#ffd24a', '#f0a215', '#5a3410', 12, 8) },
    { id: 'roseRed', name: 'Red rose', icon: iconRose('#b0102a') },
    { id: 'roseBlush', name: 'Blush rose', icon: iconRose('#f3a5b6') },
    { id: 'daisy', name: 'Daisy', icon: iconDisc('#ffffff', '#e8e2da', '#f2b52a', 18, 6) },
    { id: 'tulip', name: 'Pink tulip', icon: iconTulip('#ff6f96') },
  ];
  const PAPERS = [['Kraft', '#c3925f'], ['Cream', '#efe2cc'], ['Black', '#2a2730'], ['Blush', '#f2b8c6'], ['Lavender', '#c7b5ea'], ['Navy', '#2c3a66']];
  const RIBBONS = [['Navy', '#1d2a5c'], ['Gold', '#d4a537'], ['Red', '#a3122a'], ['White', '#f4f1ea'], ['Pink', '#e88aa8'], ['Black', '#16141b']];
  const SKINS = [['Fair', '#f9dcc6'], ['Light', '#eebf9b'], ['Medium', '#d39a72'], ['Tan', '#b07a52'], ['Brown', '#8f5b3d'], ['Deep', '#62392a']];
  const EYES = [['Dark brown', '#4a2a14'], ['Brown', '#7a4a22'], ['Hazel', '#8a7a2a'], ['Green', '#2f8a5a'], ['Blue', '#3a78d8'], ['Violet', '#8a5ad8'], ['Gold', '#d49a2a']];
  const HAIRS = [['Black', '#1b1513'], ['Dark brown', '#3b2416'], ['Brown', '#6b4226'], ['Auburn', '#8a3b1f'], ['Blonde', '#d9a852'], ['Silver', '#c9c6d4']];
  const TIPS = [['None', 'none'], ['Blue', '#3d8bff'], ['Pink', '#ff6fae'], ['Purple', '#9b6bff'], ['Gold', '#f2c14e'], ['Teal', '#2ec4b6']];
  const OUTFITS = [['Black', '#1d1a22'], ['Navy', '#22305a'], ['Burgundy', '#6e1730'], ['Emerald', '#1f5e46'], ['Lavender', '#9b86c9'], ['Blush', '#e7a6b8'], ['Ivory', '#efe6d6']];
  const STYLES = {
    girl: [['bob', 'Shoulder bob'], ['long', 'Long & sleek'], ['waves', 'Wavy'], ['curly', 'Curly'], ['ponytail', 'Ponytail']],
    boy: [['short', 'Short'], ['quiff', 'Quiff'], ['curly', 'Curly'], ['bob', 'Shoulder length']],
  };
  const DRESSES = {
    girl: [['mesh', 'Lace gown'], ['long', 'Long gown'], ['balloon', 'Balloon'], ['aline', 'A-line'], ['mermaid', 'Mermaid']],
    boy: [['suit', 'Suit'], ['shirt', 'Shirt & braces']],
  };
  const TEXT_FIELDS = [
    ['line', 'Top line'], ['greeting', 'Greeting'], ['name', 'Name'], ['ending', 'After the name'],
    ['degree', 'Degree'], ['uni', 'University'], ['message', 'Your message'], ['tag1', 'Tag line 1'], ['tag2', 'Tag line 2'],
  ];

  const DEFAULT = {
    step: 0,
    flowers: [],
    paper: '#c3925f', ribbon: '#1d2a5c', lights: true, babys: true, euca: true,
    char: { gender: 'girl', skin: '#8f5b3d', eyes: '#4a2a14', hairStyle: 'bob', hair: '#1b1513', tips: '#3d8bff', dress: 'mesh', outfit: '#1d1a22' },
    texts: {
      line: `Class of ${YEAR}`, greeting: 'Congratulations,', name: 'Rithika', ending: '!',
      degree: 'BSc (Hons) Applied Computing', uni: 'University of Mauritius',
      message: '', tag1: 'Class of', tag2: YEAR,
    },
  };

  let state;
  try { state = Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem('gf-state') || '{}')); }
  catch { state = Object.assign({}, DEFAULT); }
  state.char = Object.assign({}, DEFAULT.char, state.char);
  state.texts = Object.assign({}, DEFAULT.texts, state.texts);
  // older saves
  const legacyName = (() => { try { return localStorage.getItem('gf-name'); } catch { return null; } })();
  if (legacyName && state.texts.name === DEFAULT.texts.name) state.texts.name = legacyName;
  const fromUrl = new URLSearchParams(location.search).get('name');
  if (fromUrl) state.texts.name = fromUrl.slice(0, 40);
  if (!STYLES[state.char.gender].some(([v]) => v === state.char.hairStyle)) state.char.hairStyle = STYLES[state.char.gender][0][0];
  if (!DRESSES[state.char.gender].some(([v]) => v === state.char.dress)) state.char.dress = DRESSES[state.char.gender][0][0];
  if (state.step > CELEBRATE) state.step = CELEBRATE;

  const save = () => { try { localStorage.setItem('gf-state', JSON.stringify(state)); } catch { /* private mode */ } };

  const tray = document.getElementById('studio');
  const tabs = tray.querySelectorAll('.tab');
  const panel = document.getElementById('panel');
  const hint = document.getElementById('emptyHint');

  // ---------- icons for the flower cards ----------
  function iconDisc(petal, edge, centre, n, rc) {
    let p = '';
    for (let k = 0; k < n; k++) {
      p += `<ellipse cx="32" cy="${32 - rc - 8}" rx="${n > 16 ? 3.2 : 4.6}" ry="11" fill="${k % 2 ? petal : edge}" transform="rotate(${(k * 360) / n} 32 32)"/>`;
    }
    return `<svg viewBox="0 0 64 64">${p}<circle cx="32" cy="32" r="${rc}" fill="${centre}"/><circle cx="29" cy="29" r="${rc * 0.4}" fill="#fff" opacity=".15"/></svg>`;
  }
  function iconRose(c) {
    return `<svg viewBox="0 0 64 64">
      <path d="M32 54 C14 52 8 36 14 26 C18 16 30 12 40 16 C54 22 56 40 46 48 C42 52 37 54 32 54Z" fill="${c}"/>
      <path d="M20 34 C22 22 40 18 46 30 C48 40 38 46 30 42 C24 38 28 30 36 32" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M26 24 C32 20 40 22 42 28" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }
  function iconTulip(c) {
    return `<svg viewBox="0 0 64 64">
      <path d="M32 58 L32 40" stroke="#4c7a31" stroke-width="3"/>
      <path d="M18 18 C16 34 22 44 32 44 C42 44 48 34 46 18 L39 26 L32 14 L25 26Z" fill="${c}"/>
      <path d="M32 14 L25 26 C26 34 28 40 32 44 C34 36 34 24 32 14Z" fill="rgba(0,0,0,.15)"/>
    </svg>`;
  }

  // ---------- building blocks ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  const swatches = (list, value, key) => `
    <div class="swatches" role="radiogroup">
      ${list.map(([label, c]) => `
        <button class="swatch${c === value ? ' is-on' : ''}${c === 'none' ? ' swatch--none' : ''}" role="radio"
          aria-checked="${c === value}" data-key="${key}" data-value="${c}" title="${label}"
          style="--c:${c === 'none' ? 'transparent' : c}"><span class="sr">${label}</span></button>`).join('')}
    </div>`;

  const chips = (list, value, key) => `
    <div class="chips" role="radiogroup">
      ${list.map(([v, label]) => `<button class="chip${v === value ? ' is-on' : ''}" role="radio" aria-checked="${v === value}" data-key="${key}" data-value="${v}">${label}</button>`).join('')}
    </div>`;

  const toggle = (key, label) => `
    <button class="chip chip--toggle${state[key] ? ' is-on' : ''}" role="switch" aria-checked="${!!state[key]}" data-toggle="${key}">
      <span class="dot"></span>${label}</button>`;

  // ---------- panels ----------
  function renderPanel() {
    const s = state.step;
    tabs.forEach((t, i) => { t.classList.toggle('is-on', i === s); t.setAttribute('aria-selected', i === s); });
    tray.dataset.step = s;
    const c = state.char;

    if (s === 0) {
      const counts = {};
      state.flowers.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
      panel.innerHTML = `
        <p class="panel__lead">Tap a flower to add it to your bouquet <span class="count">${state.flowers.length} / ${MAX_FLOWERS}</span></p>
        <div class="cards">
          ${FLOWERS.map((f) => `
            <div class="card${counts[f.id] ? ' has' : ''}" data-add="${f.id}" role="button" tabindex="0" aria-label="Add a ${f.name}">
              <div class="card__icon">${f.icon}</div>
              <div class="card__name">${f.name}</div>
              ${counts[f.id] ? `<span class="card__count">${counts[f.id]}</span>
                <span class="card__minus" data-remove="${f.id}" role="button" tabindex="0" aria-label="Remove a ${f.name}">−</span>` : ''}
            </div>`).join('')}
          <div class="card card--clear" data-clear role="button" tabindex="0">
            <div class="card__icon card__icon--text">↺</div><div class="card__name">Start over</div>
          </div>
        </div>`;
    } else if (s === 1) {
      panel.innerHTML = `
        <div class="rows">
          <div class="row"><span class="row__label">Paper</span>${swatches(PAPERS, state.paper, 'paper')}</div>
          <div class="row"><span class="row__label">Ribbon</span>${swatches(RIBBONS, state.ribbon, 'ribbon')}</div>
          <div class="row"><span class="row__label">Extras</span>
            <div class="chips">${toggle('lights', 'Fairy lights')}${toggle('babys', "Baby's breath")}${toggle('euca', 'Eucalyptus')}</div>
          </div>
        </div>`;
    } else if (s === 2) {
      const girl = c.gender === 'girl';
      panel.innerHTML = `
        <div class="rows">
          <div class="row"><span class="row__label">Graduate</span>${chips([['girl', 'Girl'], ['boy', 'Boy']], c.gender, 'gender')}</div>
          <div class="row"><span class="row__label">Skin</span>${swatches(SKINS, c.skin, 'skin')}</div>
          <div class="row"><span class="row__label">Eyes</span>${swatches(EYES, c.eyes, 'eyes')}</div>
          <div class="row"><span class="row__label">Hair</span>${chips(STYLES[c.gender], c.hairStyle, 'hairStyle')}</div>
          <div class="row"><span class="row__label">Hair colour</span>${swatches(HAIRS, c.hair, 'hair')}</div>
          <div class="row"><span class="row__label">Tips</span>${swatches(TIPS, c.tips, 'tips')}</div>
          <div class="row"><span class="row__label">${girl ? 'Dress' : 'Outfit'}</span>${chips(DRESSES[c.gender], c.dress, 'dress')}</div>
          <div class="row"><span class="row__label">Colour</span>${swatches(OUTFITS, c.outfit, 'outfit')}</div>
        </div>`;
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
      panel.innerHTML = `<p class="panel__lead panel__lead--centre">Tap your graduate to throw the cap 🎓 · tap a flower to make it twirl</p>`;
    }
    apply();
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
      b.setPaper(state.paper);
      b.setRibbon(state.ribbon);
      b.setLights(state.lights);
      b.setFillers({ babys: state.babys, euca: state.euca });
    }
    applyTexts();
    hint.classList.toggle('is-shown', state.flowers.length === 0 && state.step === 0);
    window.character?.render(state.char);
    window.character?.show(state.step >= 2);
    document.body.dataset.step = state.step;
    layoutView();
    save();
  }

  /** Shift the 3D picture so the bouquet sits in the free space. */
  function layoutView() {
    const b = window.bouquet3d;
    const header = document.querySelector('.title').getBoundingClientRect();
    const trayBox = tray.getBoundingClientRect();
    const h = window.innerHeight, w = window.innerWidth;
    document.body.style.setProperty('--tray', `${h - trayBox.top}px`);
    if (!b) return;
    const y = (h - (header.bottom + trayBox.top)) / 2;
    const x = state.step >= 2 && w > 760 ? w * 0.12 : 0;
    b.setView({ x, y });
  }

  // ---------- events ----------
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    state.step = i;
    if (i === CELEBRATE) window.bouquet3d?.regrow();
    renderPanel();
  }));

  panel.addEventListener('click', (e) => {
    const minus = e.target.closest('[data-remove]');
    if (minus) {
      const i = state.flowers.lastIndexOf(minus.dataset.remove);
      if (i >= 0) state.flowers.splice(i, 1);
      return renderPanel();
    }
    const add = e.target.closest('[data-add]');
    if (add) {
      if (state.flowers.length >= MAX_FLOWERS) return flash(`Your bouquet is full (${MAX_FLOWERS} flowers)`);
      state.flowers.push(add.dataset.add);
      const r = add.getBoundingClientRect();
      window.magic?.sparkle(r.left + r.width / 2, r.top + r.height / 3, 18, { speed: 2, spread: 2 });
      return renderPanel();
    }
    if (e.target.closest('[data-clear]')) { state.flowers = []; return renderPanel(); }
    if (e.target.closest('[data-reset-text]')) { state.texts = Object.assign({}, DEFAULT.texts); return renderPanel(); }

    const sw = e.target.closest('[data-key]');
    if (sw) {
      const { key, value } = sw.dataset;
      if (key in state.char) {
        state.char[key] = value;
        if (key === 'gender') {
          state.char.hairStyle = STYLES[value][0][0];
          state.char.dress = DRESSES[value][0][0];
        }
      } else {
        state[key] = value;
      }
      return renderPanel();
    }
    const tg = e.target.closest('[data-toggle]');
    if (tg) { state[tg.dataset.toggle] = !state[tg.dataset.toggle]; return renderPanel(); }
  });

  // live typing in the Words step
  panel.addEventListener('input', (e) => {
    const k = e.target.dataset.text;
    if (!k) return;
    state.texts[k] = e.target.value;
    applyTexts();
    layoutView();
    save();
  });

  panel.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) { e.preventDefault(); e.target.click(); }
  });

  let flashTimer = null;
  function flash(msg) {
    const el = document.getElementById('flash');
    el.textContent = msg;
    el.classList.add('is-shown');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => el.classList.remove('is-shown'), 2200);
  }

  // ---------- falling petals for the celebration ----------
  const confetti = document.getElementById('confetti');
  window.celebrate = function () {
    const w = window.innerWidth;
    const bits = ['🎓', '🌻', '✨', '🌻', '💫'];
    for (let k = 0; k < 90; k++) {
      const s = document.createElement('span');
      if (k % 3 === 0) { s.textContent = bits[k % bits.length]; s.style.fontSize = 18 + Math.random() * 18 + 'px'; }
      else s.className = 'petal-bit';
      s.style.left = Math.random() * w + 'px';
      s.style.setProperty('--dx', (Math.random() - 0.5) * 200 + 'px');
      s.style.setProperty('--rot', (Math.random() * 900 - 450) + 'deg');
      s.style.animationDuration = 2.6 + Math.random() * 2.8 + 's';
      s.style.animationDelay = Math.random() * 0.8 + 's';
      confetti.appendChild(s);
      s.addEventListener('animationend', () => s.remove());
    }
  };

  window.addEventListener('resize', layoutView);
  document.addEventListener('bouquet3d-ready', apply);
  renderPanel();
})();
