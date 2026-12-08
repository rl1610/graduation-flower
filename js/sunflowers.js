/*
 * Graduation Flower: draws a sunflower bouquet in SVG and animates it.
 * Everything is drawn in code; there are no image files.
 */
(function () {
  'use strict';

  const svg = document.getElementById('bouquet');
  const NS = 'http://www.w3.org/2000/svg';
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
  // Pieces
  // ---------------------------------------------------------------------
  function defs() {
    return `
    <defs>
      <linearGradient id="petalFront" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#E07F05"/>
        <stop offset=".45" stop-color="#FBB91E"/>
        <stop offset="1" stop-color="#FFE066"/>
      </linearGradient>
      <linearGradient id="petalBack" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#B86404"/>
        <stop offset="1" stop-color="#F0A812"/>
      </linearGradient>
      <radialGradient id="disc" cx=".45" cy=".42" r=".6">
        <stop offset="0" stop-color="#6E4316"/>
        <stop offset=".55" stop-color="#3E230A"/>
        <stop offset="1" stop-color="#2A1606"/>
      </radialGradient>
      <linearGradient id="kraft" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#D3A574"/>
        <stop offset="1" stop-color="#A9784A"/>
      </linearGradient>
      <linearGradient id="kraftDark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#A97A4C"/>
        <stop offset="1" stop-color="#8A5F36"/>
      </linearGradient>
      <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#FFF9EE"/>
        <stop offset="1" stop-color="#EBDCC4"/>
      </linearGradient>
      <linearGradient id="bow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2E3D63"/>
        <stop offset="1" stop-color="#1A2338"/>
      </linearGradient>
    </defs>`;
  }

  /** A petal pointing up from (0,0). */
  function petalPath(len, w) {
    return `M0 0 C${f(w)} ${f(-len * 0.22)} ${f(w * 0.95)} ${f(-len * 0.72)} 0 ${f(-len)} ` +
      `C${f(-w * 0.95)} ${f(-len * 0.72)} ${f(-w)} ${f(-len * 0.22)} 0 0Z`;
  }

  function sunflower(fl, i) {
    const r = fl.r;
    let face = '';

    // Back ring of petals (darker), then the front ring.
    const n = 22;
    for (let k = 0; k < n; k++) {
      const a = (k + 0.5) * (360 / n) + (rand() - 0.5) * 5;
      face += `<path d="${petalPath(r * (0.74 + rand() * 0.08), r * 0.17)}" fill="url(#petalBack)"
        transform="rotate(${f(a)}) translate(0 ${f(-r * 0.3)})"/>`;
    }
    for (let k = 0; k < n; k++) {
      const a = k * (360 / n) + (rand() - 0.5) * 6;
      face += `<path d="${petalPath(r * (0.64 + rand() * 0.1), r * 0.16)}" fill="url(#petalFront)"
        stroke="#D98205" stroke-width=".6" stroke-opacity=".5"
        transform="rotate(${f(a)}) translate(0 ${f(-r * 0.3)})"/>`;
    }

    // Seed disc with a golden-angle spiral of seeds.
    const dr = r * 0.42;
    face += `<circle r="${f(dr + r * 0.03)}" fill="#7B4A16"/>`;
    face += `<circle r="${f(dr)}" fill="url(#disc)"/>`;
    const seeds = Math.round(r * 2.4);
    for (let k = 1; k < seeds; k++) {
      const t = Math.sqrt(k / seeds);
      const a = k * GOLDEN;
      const d = dr * 0.92 * t;
      const sr = r * (0.016 + t * 0.014);
      const col = t > 0.75 ? (k % 2 ? '#C98A2B' : '#9C6420') : (k % 3 ? '#1E0F03' : '#5A3511');
      face += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(sr)}" fill="${col}"/>`;
    }
    face += `<ellipse cx="${f(-dr * 0.3)}" cy="${f(-dr * 0.35)}" rx="${f(dr * 0.45)}" ry="${f(dr * 0.28)}" fill="#fff" opacity=".07"/>`;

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
    return `
      <g transform="translate(${b.x} ${b.y}) rotate(${b.a})">
        <g class="sf__bloom" style="animation-delay:${(2.2 + i * 0.12).toFixed(2)}s">
          <path d="${petalPath(r * 1.1, r * 0.35)}" fill="#F5B21E" transform="rotate(-18)"/>
          <path d="${petalPath(r * 1.1, r * 0.35)}" fill="#FFCF3D" transform="rotate(16)"/>
          <ellipse cx="0" cy="${f(r * 0.25)}" rx="${f(r * 0.78)}" ry="${f(r * 0.62)}" fill="#5E8C3E"/>
          <path d="M${f(-r * 0.7)} ${f(r * 0.1)} Q0 ${f(-r * 0.5)} ${f(r * 0.7)} ${f(r * 0.1)}" stroke="#7FAA55" stroke-width="2" fill="none"/>
        </g>
      </g>`;
  }

  /** Quadratic stem from the cut end below the wrap up to the flower. */
  function stem(tx, ty, i, width) {
    const off = ((i % 6) - 2.5) * 4;
    const bx = NECK.x + off * 1.4;
    const by = 765 - Math.abs(off) * 1.5;
    const nx = NECK.x + off, ny = NECK.y + 10;
    const cx = NECK.x + off + (tx - NECK.x) * 0.25;
    const cy = NECK.y - 130;
    const delay = (0.35 + i * 0.08).toFixed(2);
    return `<path class="stem" pathLength="1" d="M${f(bx)} ${f(by)} L${f(nx)} ${ny} Q${f(cx)} ${cy} ${tx} ${ty}"
      stroke="#4F7D3A" stroke-width="${width}" stroke-linecap="round" fill="none"
      style="animation-delay:${delay}s"/>`;
  }

  function leaf(x, y, len, angle, delay, colour) {
    const w = len * 0.42;
    return `
      <g transform="translate(${x} ${y}) rotate(${angle})">
        <g class="leaf" style="animation-delay:${delay}s">
          <path d="M0 0 C${f(len * 0.25)} ${f(-w)} ${f(len * 0.8)} ${f(-w * 0.7)} ${len} 0
                   C${f(len * 0.8)} ${f(w * 0.7)} ${f(len * 0.25)} ${f(w)} 0 0Z" fill="${colour}"/>
          <path d="M0 0 L${f(len * 0.92)} 0" stroke="#355A26" stroke-width="2" stroke-linecap="round"/>
          ${[0.3, 0.5, 0.7].map((t) => `
            <path d="M${f(len * t)} 0 L${f(len * (t + 0.12))} ${f(-w * 0.45)}" stroke="#355A26" stroke-width="1.2"/>
            <path d="M${f(len * t)} 0 L${f(len * (t + 0.12))} ${f(w * 0.45)}" stroke="#355A26" stroke-width="1.2"/>`).join('')}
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
        <path d="M-20 -2 L-20 13 Q0 23 20 13 L20 -2 Z" fill="#1A2338"/>
        <path d="M0 -20 L40 -5 L0 10 L-40 -5 Z" fill="#26324F"/>
        <path d="M0 -20 L40 -5 L0 10 L-40 -5 Z" fill="none" stroke="#3B4A70" stroke-width="1.5"/>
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
        <!-- inner cream paper -->
        <path d="M118 418 Q300 520 482 418 L312 708 L288 708 Z" fill="url(#paper)"/>
        <!-- kraft flaps -->
        <path d="M78 440 Q170 462 262 520 L300 712 L280 712 Z" fill="url(#kraft)"/>
        <path d="M522 440 Q430 462 338 520 L320 712 L300 712 Z" fill="url(#kraft)"/>
        <!-- folds and shine -->
        <path d="M78 440 L280 712" stroke="#E2BE93" stroke-width="2" opacity=".8"/>
        <path d="M522 440 L320 712" stroke="#94673C" stroke-width="2" opacity=".6"/>
        <path d="M150 455 Q200 470 250 512 L292 690 Z" fill="#fff" opacity=".12"/>
        <path d="M118 418 Q300 520 482 418" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>
      </g>`;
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
        <path d="M294 ${y + 6} L262 ${y + 78} L276 ${y + 72} L282 ${y + 88} Z" fill="#1A2338"/>
        <path d="M306 ${y + 6} L338 ${y + 78} L324 ${y + 72} L318 ${y + 88} Z" fill="#1A2338"/>
        <rect x="289" y="${y - 13}" width="22" height="26" rx="7" fill="#26324F" stroke="#E2B448" stroke-width="2"/>
        <!-- gift tag -->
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
  function build() {
    seed = 20260;
    const year = new Date().getFullYear();
    let out = defs();

    out += wrapBack();

    // Greenery behind the flowers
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

    // Stems
    BUDS.forEach((b, i) => { out += stem(b.x, b.y + b.r * 0.6, i + 9, 5); });
    FLOWERS.forEach((fl, i) => { out += stem(fl.x, fl.y + fl.r * 0.3, i, 8); });

    // Big sunflower leaves
    out += leaf(150, 420, 120, 200, 0.9, '#4F7D3A');
    out += leaf(450, 418, 120, -20, 1.0, '#5A8A41');
    out += leaf(205, 452, 95, 160, 1.1, '#41702F');
    out += leaf(395, 452, 95, 20, 1.15, '#4F7D3A');

    BUDS.forEach((b, i) => { out += bud(b, i); });

    // Flowers, back to front
    FLOWERS.map((fl, i) => ({ fl, i }))
      .sort((a, b) => a.fl.y - b.fl.y)
      .forEach(({ fl, i }) => { out += sunflower(fl, i); });

    out += capTopper();
    out += wrapFront();
    out += ribbon();

    svg.innerHTML = out;
    svg.querySelectorAll('.tag-year').forEach((t) => { t.textContent = year; });
  }

  // ---------------------------------------------------------------------
  // Interaction
  // ---------------------------------------------------------------------
  const confetti = document.getElementById('confetti');

  function burst(x, y, count, spread) {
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

  function celebrate() {
    const w = window.innerWidth;
    const bits = ['🎓', '🌻', '✨', '🌻', '🎉'];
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

  svg.addEventListener('click', (e) => {
    const flower = e.target.closest('.sf');
    if (!flower) return;
    flower.classList.remove('is-spinning');
    void flower.getBoundingClientRect(); // restart the animation
    flower.classList.add('is-spinning');
    const box = flower.getBoundingClientRect();
    burst(box.left + box.width / 2, box.top + box.height / 2, 14, box.width * 0.6);
  });
  svg.addEventListener('animationend', (e) => {
    if (e.animationName === 'twirl') e.target.closest('.sf')?.classList.remove('is-spinning');
  });

  document.getElementById('celebrate').addEventListener('click', celebrate);
  document.getElementById('replay').addEventListener('click', build);

  // Name: from ?name=..., then saved choice, else the default.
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
  // A little celebration once the bouquet has finished growing.
  setTimeout(celebrate, 3600);
})();
