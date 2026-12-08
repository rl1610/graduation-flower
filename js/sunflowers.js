/*
 * Graduation Flower: draws a sunflower bouquet in SVG and animates it.
 * Everything is drawn in code; there are no image files.
 */
(function () {
  'use strict';

  const svg = document.getElementById('bouquet');
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const NECK = { x: 300, y: 610 };

  // x, y, radius, tilt (deg), squash (fake 3-D turn)
  const FLOWERS = [
    { x: 300, y: 205, r: 84, tilt: 0, sq: 1 },
    { x: 222, y: 128, r: 50, tilt: -18, sq: 0.86 },
    { x: 378, y: 124, r: 52, tilt: 16, sq: 0.86 },
    { x: 172, y: 262, r: 70, tilt: -14, sq: 0.9 },
    { x: 430, y: 258, r: 72, tilt: 12, sq: 0.9 },
    { x: 236, y: 372, r: 66, tilt: -6, sq: 0.95 },
    { x: 366, y: 368, r: 68, tilt: 8, sq: 0.95 },
    { x: 104, y: 384, r: 54, tilt: -24, sq: 0.84 },
    { x: 498, y: 380, r: 55, tilt: 24, sq: 0.84 },
  ];
  const BUDS = [
    { x: 118, y: 172, r: 18, a: -30 },
    { x: 486, y: 168, r: 19, a: 28 },
    { x: 300, y: 92, r: 16, a: 0 },
  ];

  // Seeded random: the bouquet looks the same every time it grows.
  let seed = 20260;
  function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  const f = (n) => Math.round(n * 10) / 10;

  // ---------------------------------------------------------------------
  // Shared paints
  // ---------------------------------------------------------------------
  function defs() {
    return `
    <defs>
      <linearGradient id="petalBack" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#9C4E03"/>
        <stop offset=".5" stop-color="#D98A0C"/>
        <stop offset="1" stop-color="#EDA51C"/>
      </linearGradient>
      <linearGradient id="petalMid" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#C46A05"/>
        <stop offset=".4" stop-color="#F4AA16"/>
        <stop offset="1" stop-color="#FFCD3C"/>
      </linearGradient>
      <linearGradient id="petalFront" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#D97906"/>
        <stop offset=".35" stop-color="#FFBE24"/>
        <stop offset=".8" stop-color="#FFDA55"/>
        <stop offset="1" stop-color="#FFE98C"/>
      </linearGradient>
      <linearGradient id="petalSheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0"/>
        <stop offset=".35" stop-color="#fff" stop-opacity=".28"/>
        <stop offset=".6" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="disc" cx=".46" cy=".44" r=".58">
        <stop offset="0" stop-color="#6F7D2C"/>
        <stop offset=".16" stop-color="#4C5219"/>
        <stop offset=".34" stop-color="#3B260B"/>
        <stop offset=".8" stop-color="#2A1606"/>
        <stop offset="1" stop-color="#4A2A0C"/>
      </radialGradient>
      <radialGradient id="discShadow">
        <stop offset=".62" stop-color="#3C1A00" stop-opacity=".6"/>
        <stop offset="1" stop-color="#3C1A00" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="bulbGlow">
        <stop offset="0" stop-color="#FFF6CF" stop-opacity="1"/>
        <stop offset=".35" stop-color="#FFD66B" stop-opacity=".7"/>
        <stop offset="1" stop-color="#FFB443" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="kraft" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#D9AC7A"/>
        <stop offset="1" stop-color="#A9784A"/>
      </linearGradient>
      <linearGradient id="kraftDark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#A97A4C"/>
        <stop offset="1" stop-color="#7E5530"/>
      </linearGradient>
      <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#FFF9EE"/>
        <stop offset="1" stop-color="#E5D3B8"/>
      </linearGradient>
      <linearGradient id="bow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#34467A"/>
        <stop offset="1" stop-color="#18203A"/>
      </linearGradient>
      <linearGradient id="leafGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#36602A"/>
        <stop offset=".6" stop-color="#5C8F40"/>
        <stop offset="1" stop-color="#7BAA52"/>
      </linearGradient>
    </defs>`;
  }

  /** A petal pointing up from (0,0), slightly uneven like a real one. */
  function petalPath(len, w, lean) {
    const l = lean || 0;
    return `M0 0 C${f(w * 1.05)} ${f(-len * 0.2)} ${f(w * 0.9 + l)} ${f(-len * 0.74)} ${f(l * 0.6)} ${f(-len)} ` +
      `C${f(-w * 0.75 + l)} ${f(-len * 0.8)} ${f(-w * 1.05)} ${f(-len * 0.24)} 0 0Z`;
  }

  function petal(len, w, angle, start, paint, r) {
    const lean = (rand() - 0.5) * w * 0.6;
    const sx = (0.85 + rand() * 0.3).toFixed(2);
    return `<g transform="rotate(${f(angle)}) translate(0 ${f(-start)}) scale(${sx} 1)">` +
      `<path d="${petalPath(len, w, lean)}" fill="url(#${paint})"/>` +
      `<path d="${petalPath(len, w, lean)}" fill="url(#petalSheen)"/>` +
      `<path d="M0 ${f(-len * 0.06)} Q${f(lean * 0.3)} ${f(-len * 0.5)} ${f(lean * 0.55)} ${f(-len * 0.9)}" fill="none" stroke="#A65A05" stroke-opacity=".35" stroke-width="${f(r * 0.012)}"/>` +
      `<path d="M${f(-w * 0.35)} ${f(-len * 0.12)} Q${f(-w * 0.4)} ${f(-len * 0.5)} ${f(-w * 0.15)} ${f(-len * 0.8)}" fill="none" stroke="#A65A05" stroke-opacity=".18" stroke-width="${f(r * 0.009)}"/>` +
      `<path d="M${f(w * 0.35)} ${f(-len * 0.12)} Q${f(w * 0.4)} ${f(-len * 0.5)} ${f(w * 0.15)} ${f(-len * 0.8)}" fill="none" stroke="#A65A05" stroke-opacity=".18" stroke-width="${f(r * 0.009)}"/>` +
      `</g>`;
  }

  // ---------------------------------------------------------------------
  // Pieces
  // ---------------------------------------------------------------------
  function sunflower(fl, i) {
    const r = fl.r;
    let face = '';

    // Green bracts peeking out behind the petals.
    for (let k = 0; k < 16; k++) {
      const a = k * 22.5 + (rand() - 0.5) * 8;
      face += `<path d="${petalPath(r * 0.52, r * 0.12)}" fill="${k % 2 ? '#4E7B33' : '#3D6528'}"
        transform="rotate(${f(a)}) translate(0 ${f(-r * 0.3)})"/>`;
    }

    // Three rings of petals: back (deep orange), middle, front (bright).
    const rings = [
      { n: 24, len: 0.8, w: 0.15, paint: 'petalBack', off: 0.5 },
      { n: 22, len: 0.72, w: 0.15, paint: 'petalMid', off: 0.25 },
      { n: 20, len: 0.62, w: 0.14, paint: 'petalFront', off: 0 },
    ];
    for (const ring of rings) {
      for (let k = 0; k < ring.n; k++) {
        const a = (k + ring.off) * (360 / ring.n) + (rand() - 0.5) * 7;
        const len = r * (ring.len + (rand() - 0.5) * 0.12);
        face += petal(len, r * ring.w, a, r * 0.3, ring.paint, r);
      }
    }

    // Seed disc: shadow, base, then a golden-angle spiral of florets.
    const dr = r * 0.42;
    face += `<circle r="${f(dr * 1.32)}" fill="url(#discShadow)"/>`;
    face += `<circle r="${f(dr + r * 0.025)}" fill="#6E3F10"/>`;
    face += `<circle r="${f(dr)}" fill="url(#disc)"/>`;
    const seeds = Math.round(r * 2.8);
    for (let k = 1; k < seeds; k++) {
      const t = Math.sqrt(k / seeds);
      const a = k * GOLDEN;
      const d = dr * 0.95 * t;
      const sr = r * (0.014 + t * 0.016);
      let col;
      if (t < 0.28) col = k % 2 ? '#5F6B22' : '#46501A';
      else if (t < 0.82) col = k % 3 ? '#1C0E03' : '#4B2B0D';
      else col = k % 2 ? '#E0A62F' : '#B9771C';
      face += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(sr)}" fill="${col}"/>`;
    }
    // Pollen glints and a soft highlight.
    for (let k = 0; k < 10; k++) {
      const a = rand() * Math.PI * 2, d = dr * (0.86 + rand() * 0.12);
      face += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(r * 0.018)}" fill="#FFE27A" opacity=".9"/>`;
    }
    face += `<ellipse cx="${f(-dr * 0.3)}" cy="${f(-dr * 0.38)}" rx="${f(dr * 0.5)}" ry="${f(dr * 0.3)}" fill="#fff" opacity=".08"/>`;

    const bloomDelay = (1.2 + i * 0.13).toFixed(2);
    const swayDelay = (-rand() * 5).toFixed(2);
    return `
      <g class="sf" data-i="${i}" transform="translate(${fl.x} ${fl.y})">
        <g class="sf__sway" style="animation-delay:${swayDelay}s">
          <g class="sf__bloom" style="animation-delay:${bloomDelay}s">
            <g transform="rotate(${fl.tilt}) scale(1 ${fl.sq})">
              <g class="sf__face">${face}</g>
            </g>
          </g>
        </g>
      </g>`;
  }

  function bud(b, i) {
    const r = b.r;
    let out = '';
    for (let k = 0; k < 7; k++) {
      out += `<path d="${petalPath(r * 1.05, r * 0.28)}" fill="${k % 2 ? '#F7B724' : '#FFD449'}" transform="rotate(${-36 + k * 12}) translate(0 ${f(-r * 0.1)})"/>`;
    }
    for (let k = 0; k < 8; k++) {
      out += `<path d="${petalPath(r * 0.85, r * 0.22)}" fill="${k % 2 ? '#4E7B33' : '#5F8F3E'}" transform="translate(0 ${f(r * 0.3)}) rotate(${-70 + k * 20})"/>`;
    }
    out += `<ellipse cx="0" cy="${f(r * 0.3)}" rx="${f(r * 0.7)}" ry="${f(r * 0.55)}" fill="#4A7530"/>`;
    return `
      <g transform="translate(${b.x} ${b.y}) rotate(${b.a})">
        <g class="sf__bloom" style="animation-delay:${(2.2 + i * 0.12).toFixed(2)}s">${out}</g>
      </g>`;
  }

  /** Stems gather at the neck inside the wrap, then fan out above it. */
  function stem(tx, ty, i, width) {
    const off = ((i % 6) - 2.5) * 4;
    const bx = NECK.x + off * 1.4;
    const by = 765 - Math.abs(off) * 1.5;
    const nx = NECK.x + off, ny = NECK.y + 10;
    const cx = NECK.x + off + (tx - NECK.x) * 0.25;
    const cy = NECK.y - 130;
    const delay = (0.35 + i * 0.08).toFixed(2);
    return `<path class="stem" pathLength="1" d="M${f(bx)} ${f(by)} L${f(nx)} ${ny} Q${f(cx)} ${cy} ${tx} ${ty}"
      stroke="#4A7530" stroke-width="${width}" stroke-linecap="round" fill="none"
      style="animation-delay:${delay}s"/>`;
  }

  function leaf(x, y, len, angle, delay) {
    const w = len * 0.42;
    let veins = '';
    [0.25, 0.42, 0.58, 0.74].forEach((t) => {
      veins += `<path d="M${f(len * t)} 0 Q${f(len * (t + 0.06))} ${f(-w * 0.3)} ${f(len * (t + 0.14))} ${f(-w * 0.55)}" stroke="#2F5222" stroke-width="1.2" fill="none" opacity=".7"/>`;
      veins += `<path d="M${f(len * t)} 0 Q${f(len * (t + 0.06))} ${f(w * 0.3)} ${f(len * (t + 0.14))} ${f(w * 0.55)}" stroke="#2F5222" stroke-width="1.2" fill="none" opacity=".7"/>`;
    });
    return `
      <g transform="translate(${x} ${y}) rotate(${angle})">
        <g class="leaf" style="animation-delay:${delay}s">
          <path d="M0 0 C${f(len * 0.2)} ${f(-w * 1.1)} ${f(len * 0.78)} ${f(-w * 0.8)} ${len} 0
                   C${f(len * 0.78)} ${f(w * 0.8)} ${f(len * 0.2)} ${f(w * 1.1)} 0 0Z" fill="url(#leafGrad)"/>
          <path d="M0 0 L${f(len * 0.95)} 0" stroke="#2C4D20" stroke-width="2.2" stroke-linecap="round"/>
          ${veins}
        </g>
      </g>`;
  }

  /** Eucalyptus sprig: a curved twig with round grey-green leaves. */
  function sprig(x1, y1, x2, y2, bend) {
    const mx = (x1 + x2) / 2 + bend, my = (y1 + y2) / 2;
    let out = `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" stroke="#6E8B74" stroke-width="2.5" fill="none"/>`;
    for (let k = 1; k <= 7; k++) {
      const t = k / 8;
      const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
      const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
      const side = k % 2 ? 1 : -1;
      out += `<circle cx="${f(px + side * 9)}" cy="${f(py + side * 3)}" r="${f(8 - t * 3)}" fill="${k % 3 ? '#9DB8A4' : '#87A691'}"/>`;
    }
    return out;
  }

  function babysBreath(x, y) {
    let out = '';
    for (let k = 0; k < 9; k++) {
      out += `<circle cx="${f(x + (rand() - 0.5) * 34)}" cy="${f(y + (rand() - 0.5) * 30)}" r="${f(2.4 + rand() * 2)}"
        fill="#FFFDF8" stroke="#E8DCCB" stroke-width=".8"/>`;
    }
    return out;
  }

  function capTopper() {
    return `
      <g transform="translate(404 118)"><g class="cap-topper">
        <line x1="0" y1="12" x2="-6" y2="70" stroke="#6B5434" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M-20 -2 L-20 13 Q0 23 20 13 L20 -2 Z" fill="#14121A"/>
        <path d="M0 -20 L40 -5 L0 10 L-40 -5 Z" fill="#221F2C"/>
        <path d="M0 -20 L40 -5 L0 10 L-40 -5 Z" fill="none" stroke="#3A3548" stroke-width="1.5"/>
        <circle cx="0" cy="-5" r="3.2" fill="#E2B448"/>
        <path d="M0 -5 Q20 -3 27 8 L27 24" fill="none" stroke="#E2B448" stroke-width="2.4"/>
        <path d="M23 22 L31 22 L33 36 L21 36 Z" fill="#E2B448"/>
      </g></g>`;
  }

  function wrapBack() {
    return `
      <g class="wrap-back">
        <path d="M70 318 Q300 228 530 318 L332 690 L268 690 Z" fill="url(#kraftDark)"/>
        <path d="M70 318 Q300 228 530 318" fill="none" stroke="#C59A6B" stroke-width="3"/>
      </g>`;
  }

  function wrapFront() {
    return `
      <g class="wrap-front">
        <path d="M118 418 Q300 520 482 418 L312 708 L288 708 Z" fill="url(#paper)"/>
        <path d="M78 440 Q170 462 262 520 L300 712 L280 712 Z" fill="url(#kraft)"/>
        <path d="M522 440 Q430 462 338 520 L320 712 L300 712 Z" fill="url(#kraft)"/>
        <path d="M78 440 L280 712" stroke="#E8C79F" stroke-width="2" opacity=".8"/>
        <path d="M522 440 L320 712" stroke="#94673C" stroke-width="2" opacity=".6"/>
        <path d="M150 455 Q200 470 250 512 L292 690 Z" fill="#fff" opacity=".12"/>
        <path d="M118 418 Q300 520 482 418" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>
      </g>`;
  }

  /** A string of warm fairy lights draped across the wrap. */
  function fairyLights() {
    // Two loops of wire: P0 -> P2 with control P1.
    const loops = [
      [[92, 452], [300, 590], [508, 452]],
      [[150, 530], [300, 640], [450, 530]],
    ];
    let out = '<g class="lights">';
    loops.forEach(([p0, p1, p2], li) => {
      out += `<path d="M${p0[0]} ${p0[1]} Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}" stroke="#6B5A3A" stroke-width="1.4" fill="none" opacity=".85"/>`;
      const n = li === 0 ? 11 : 8;
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const x = (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0];
        const y = (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1];
        const d = (rand() * 1.6).toFixed(2);
        out += `<g class="bulb" style="animation-delay:-${d}s">
          <circle cx="${f(x)}" cy="${f(y + 4)}" r="13" fill="url(#bulbGlow)"/>
          <circle cx="${f(x)}" cy="${f(y + 4)}" r="3.6" fill="#FFF4C9"/>
        </g>`;
      }
    });
    return out + '</g>';
  }

  function ribbon() {
    const y = NECK.y;
    return `
      <g class="ribbon">
        <rect x="270" y="${y - 11}" width="60" height="22" rx="4" fill="url(#bow)"/>
        <path d="M300 ${y} Q246 ${y - 52} 236 ${y - 8} Q240 ${y + 30} 300 ${y} Z" fill="url(#bow)"/>
        <path d="M300 ${y} Q354 ${y - 52} 364 ${y - 8} Q360 ${y + 30} 300 ${y} Z" fill="url(#bow)"/>
        <path d="M300 ${y} Q258 ${y - 36} 250 ${y - 10}" stroke="#E2B448" stroke-width="2" fill="none"/>
        <path d="M300 ${y} Q342 ${y - 36} 350 ${y - 10}" stroke="#E2B448" stroke-width="2" fill="none"/>
        <path d="M294 ${y + 6} L262 ${y + 78} L276 ${y + 72} L282 ${y + 88} Z" fill="#18203A"/>
        <path d="M306 ${y + 6} L338 ${y + 78} L324 ${y + 72} L318 ${y + 88} Z" fill="#18203A"/>
        <rect x="289" y="${y - 13}" width="22" height="26" rx="7" fill="#26324F" stroke="#E2B448" stroke-width="2"/>
        <path d="M318 ${y + 10} Q336 ${y + 34} 350 ${y + 44}" stroke="#E2B448" stroke-width="1.5" fill="none"/>
        <g transform="translate(350 ${y + 40}) rotate(-12)">
          <path d="M0 0 L16 -14 L92 -14 L92 30 L16 30 Z" fill="#FFF7E6" stroke="#D9A93F" stroke-width="2"/>
          <circle cx="12" cy="8" r="3" fill="#D9A93F"/>
          <text x="54" y="5" text-anchor="middle" font-family="'Dancing Script', cursive" font-size="15" font-weight="700" fill="#8A5212">Class of</text>
          <text x="54" y="23" text-anchor="middle" font-family="'Playfair Display', serif" font-size="15" font-weight="700" fill="#1F2A44" class="tag-year">2026</text>
        </g>
      </g>`;
  }

  // ---------------------------------------------------------------------
  // Build
  // ---------------------------------------------------------------------
  let dustTimer = null;

  function build() {
    seed = 20260;
    const year = new Date().getFullYear();
    let out = defs();

    out += wrapBack();

    out += '<g class="greens">';
    out += sprig(300, 330, 70, 200, -30);
    out += sprig(300, 330, 535, 196, 30);
    out += sprig(300, 300, 222, 92, -10);
    out += sprig(300, 300, 380, 88, 14);
    out += babysBreath(110, 290);
    out += babysBreath(492, 285);
    out += babysBreath(232, 150);
    out += babysBreath(372, 140);
    out += babysBreath(300, 300);
    out += '</g>';

    BUDS.forEach((b, i) => { out += stem(b.x, b.y + b.r * 0.6, i + 9, 5); });
    FLOWERS.forEach((fl, i) => { out += stem(fl.x, fl.y + fl.r * 0.3, i, 8); });

    out += leaf(150, 420, 125, 200, 0.9);
    out += leaf(450, 418, 125, -20, 1.0);
    out += leaf(205, 452, 98, 160, 1.1);
    out += leaf(395, 452, 98, 20, 1.15);

    BUDS.forEach((b, i) => { out += bud(b, i); });

    FLOWERS.map((fl, i) => ({ fl, i }))
      .sort((a, b) => a.fl.y - b.fl.y)
      .forEach(({ fl, i }) => { out += sunflower(fl, i); });

    out += capTopper();
    out += wrapFront();
    out += fairyLights();
    out += ribbon();

    svg.innerHTML = out;
    svg.querySelectorAll('.tag-year').forEach((t) => { t.textContent = year; });

    // Magic dust starts once the flowers have opened.
    window.magic?.aroundBouquet(false);
    clearTimeout(dustTimer);
    dustTimer = setTimeout(() => {
      window.magic?.aroundBouquet(true);
      const b = svg.getBoundingClientRect();
      window.magic?.sparkle(b.left + b.width / 2, b.top + b.height * 0.3, 60, { speed: 3.2, spread: 6 });
    }, 2800);
  }

  // ---------------------------------------------------------------------
  // Interaction
  // ---------------------------------------------------------------------
  const confetti = document.getElementById('confetti');

  function petalsFrom(x, y, count, spread) {
    for (let k = 0; k < count; k++) {
      const s = document.createElement('span');
      s.className = 'petal-bit';
      s.style.left = x + (Math.random() - 0.5) * spread + 'px';
      s.style.top = y + 'px';
      s.style.setProperty('--dx', (Math.random() - 0.5) * 240 + 'px');
      s.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      s.style.animationDuration = 1.8 + Math.random() * 1.6 + 's';
      confetti.appendChild(s);
      s.addEventListener('animationend', () => s.remove());
    }
  }

  /** Petals, sunflowers and caps falling from the sky. */
  function celebrate() {
    const w = window.innerWidth;
    const bits = ['🎓', '🌻', '✨', '🌻', '💫'];
    for (let k = 0; k < 90; k++) {
      const s = document.createElement('span');
      if (k % 3 === 0) {
        s.textContent = bits[k % bits.length];
        s.style.fontSize = 18 + Math.random() * 18 + 'px';
      } else {
        s.className = 'petal-bit';
      }
      s.style.left = Math.random() * w + 'px';
      s.style.setProperty('--dx', (Math.random() - 0.5) * 200 + 'px');
      s.style.setProperty('--rot', (Math.random() * 900 - 450) + 'deg');
      s.style.animationDuration = 2.6 + Math.random() * 2.8 + 's';
      s.style.animationDelay = Math.random() * 0.8 + 's';
      confetti.appendChild(s);
      s.addEventListener('animationend', () => s.remove());
    }
  }
  window.celebrate = celebrate;

  svg.addEventListener('click', (e) => {
    const flower = e.target.closest('.sf');
    if (!flower) return;
    flower.classList.remove('is-spinning');
    void flower.getBoundingClientRect(); // restart the animation
    flower.classList.add('is-spinning');
    const box = flower.getBoundingClientRect();
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    petalsFrom(cx, cy, 12, box.width * 0.6);
    window.magic?.sparkle(cx, cy, 40, { speed: 3, spread: 3 });
  });
  svg.addEventListener('animationend', (e) => {
    if (e.animationName === 'twirl') e.target.closest('.sf')?.classList.remove('is-spinning');
  });

  document.getElementById('replay').addEventListener('click', build);

  // Name: from ?name=..., then the saved choice, else the default.
  const nameEl = document.getElementById('name');
  const fromUrl = new URLSearchParams(location.search).get('name');
  const saved = (() => { try { return localStorage.getItem('gf-name'); } catch { return null; } })();
  if (fromUrl) nameEl.textContent = fromUrl.slice(0, 30);
  else if (saved) nameEl.textContent = saved;
  nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nameEl.blur(); } });
  nameEl.addEventListener('blur', () => {
    const v = nameEl.textContent.trim().slice(0, 30) || 'Graduate';
    nameEl.textContent = v;
    try { localStorage.setItem('gf-name', v); } catch { /* private mode */ }
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  build();
})();
