/*
 * The graduate: a Pixar-style character drawn in SVG with soft shading,
 * big shiny eyes, blinking and breathing. Fully customisable:
 *
 *   character.render({ gender, skin, hairStyle, hair, tips, outfit })
 *   character.show(true / false)
 *   character.toss()      // throws the cap (also on tap)
 */
(function () {
  'use strict';

  const holder = document.getElementById('character');
  const svg = document.getElementById('characterSvg');

  // ---------- colour helpers ----------
  function mix(hex, toward, amt) {
    const a = parseInt(hex.slice(1), 16), b = parseInt(toward.slice(1), 16);
    const ch = (n, s) => (n >> s) & 255;
    const m = (s) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * amt);
    return '#' + [16, 8, 0].map((s) => m(s).toString(16).padStart(2, '0')).join('');
  }
  const light = (h, a) => mix(h, '#ffffff', a);
  const dark = (h, a) => mix(h, '#000000', a);

  // ---------- hair ----------
  // Each style: back (behind the head/body), front (over the forehead/face).
  const FRINGE = 'M74 156 C70 88 110 46 164 46 C214 48 250 86 248 146 C236 112 212 92 182 90 C168 110 130 126 96 132 C86 140 78 148 74 156Z';
  const HAIR = {
    bob: {
      back: 'M70 150 C62 70 110 36 160 36 C210 36 258 70 250 150 C254 210 258 262 250 292 C236 304 216 300 206 288 L114 288 C104 300 84 304 70 292 C62 262 66 210 70 150Z',
      front: FRINGE +
        ' M76 140 C62 192 68 248 88 290 C92 252 90 200 98 150Z' +
        ' M244 140 C258 192 252 248 232 290 C228 252 230 200 222 150Z',
      bottom: 304,
    },
    long: {
      back: 'M70 150 C62 70 110 36 160 36 C210 36 258 70 250 150 C258 240 272 330 254 420 C240 436 218 430 210 414 C202 430 182 434 172 420 L148 420 C138 434 118 430 110 414 C102 430 80 436 66 420 C48 330 62 240 70 150Z',
      front: FRINGE +
        ' M76 140 C58 210 62 290 84 350 C92 300 88 220 98 150Z' +
        ' M244 140 C262 210 258 290 236 350 C228 300 232 220 222 150Z',
      bottom: 436,
    },
    ponytail: {
      back: 'M72 156 C66 76 112 40 160 40 C208 40 254 76 248 156 C246 182 240 200 232 214 C214 196 106 196 88 214 C80 200 74 182 72 156Z' +
        ' M226 96 C276 120 284 200 270 270 C262 312 246 336 236 352 C238 300 246 250 236 200 C230 168 220 130 214 110Z',
      front: FRINGE,
      bottom: 352,
    },
    short: {
      back: 'M72 152 C64 76 112 38 160 38 C210 38 258 76 248 152 C246 170 242 182 236 190 L84 190 C78 182 74 170 72 152Z',
      front: 'M74 150 C66 74 112 40 160 40 C210 40 256 74 246 150 C240 124 230 106 214 98 C190 112 132 114 104 102 C90 112 80 128 74 150Z' +
        ' M78 150 L84 196 L92 196 L92 152Z M242 150 L236 196 L228 196 L228 152Z',
      bottom: 196,
    },
    curly: {
      back: 'M66 156 C56 70 110 30 160 30 C212 30 266 70 254 156 C262 200 256 236 240 250 L80 250 C64 236 58 200 66 156Z',
      front: (() => {
        let d = '';
        for (let k = 0; k <= 12; k++) {
          const a = Math.PI * (1.05 + (k / 12) * 0.9);
          const x = 160 + Math.cos(a) * 92, y = 150 + Math.sin(a) * 100;
          const r = 20 + (k % 3) * 4;
          d += ` M${x - r} ${y} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`;
        }
        return d;
      })(),
      bottom: 250,
    },
  };

  // ---------- pieces ----------
  function defs(c) {
    const hairTop = 30, hairBottom = HAIR[c.hairStyle].bottom;
    const tipStart = c.tips && c.tips !== 'none' ? 0.72 : 1;
    return `
    <defs>
      <radialGradient id="c-skin" cx=".42" cy=".36" r=".72">
        <stop offset="0" stop-color="${light(c.skin, 0.16)}"/>
        <stop offset=".6" stop-color="${c.skin}"/>
        <stop offset="1" stop-color="${dark(c.skin, 0.2)}"/>
      </radialGradient>
      <linearGradient id="c-limb" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${dark(c.skin, 0.12)}"/>
        <stop offset=".45" stop-color="${light(c.skin, 0.08)}"/>
        <stop offset="1" stop-color="${dark(c.skin, 0.18)}"/>
      </linearGradient>
      <linearGradient id="c-hair" gradientUnits="userSpaceOnUse" x1="0" y1="${hairTop}" x2="0" y2="${hairBottom}">
        <stop offset="0" stop-color="${light(c.hair, 0.12)}"/>
        <stop offset=".35" stop-color="${c.hair}"/>
        <stop offset="${tipStart}" stop-color="${dark(c.hair, 0.15)}"/>
        ${tipStart < 1 ? `<stop offset="${Math.min(1, tipStart + 0.14)}" stop-color="${c.tips}"/><stop offset="1" stop-color="${light(c.tips, 0.3)}"/>` : ''}
      </linearGradient>
      <linearGradient id="c-outfit" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${dark(c.outfit, 0.35)}"/>
        <stop offset=".42" stop-color="${light(c.outfit, 0.12)}"/>
        <stop offset=".55" stop-color="${light(c.outfit, 0.22)}"/>
        <stop offset="1" stop-color="${dark(c.outfit, 0.4)}"/>
      </linearGradient>
      <radialGradient id="c-iris" cx=".45" cy=".4" r=".6">
        <stop offset="0" stop-color="#b07a42"/>
        <stop offset=".55" stop-color="#6b3f1c"/>
        <stop offset="1" stop-color="#2a1608"/>
      </radialGradient>
      <radialGradient id="c-white" cx=".5" cy=".62" r=".6">
        <stop offset=".6" stop-color="#ffffff"/>
        <stop offset="1" stop-color="#d9dde8"/>
      </radialGradient>
      <filter id="c-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
      <clipPath id="c-mouth"><path d="M130 202 Q160 238 190 202 Q160 212 130 202Z"/></clipPath>
    </defs>`;
  }

  function eye(cx, cy, flip, girl) {
    const s = flip ? -1 : 1;
    return `
      <ellipse cx="${cx}" cy="${cy}" rx="24" ry="28" fill="url(#c-white)"/>
      <circle cx="${cx + s * 1}" cy="${cy + 5}" r="17" fill="url(#c-iris)"/>
      <circle cx="${cx + s * 1}" cy="${cy + 6}" r="8.5" fill="#120a06"/>
      <circle cx="${cx + 7}" cy="${cy - 3}" r="6" fill="#fff"/>
      <circle cx="${cx - 6}" cy="${cy + 12}" r="2.8" fill="#fff" opacity=".9"/>
      <g class="lid"><ellipse cx="${cx}" cy="${cy}" rx="25" ry="29" fill="url(#c-skin)"/></g>
      <path d="M${cx - 25} ${cy - 2} Q${cx} ${cy - 34} ${cx + 25} ${cy - 2}" fill="none" stroke="#24150f" stroke-width="4.5" stroke-linecap="round"/>
      ${girl ? `<path d="M${cx + s * 22} ${cy - 10} l${s * 9} -7 M${cx + s * 17} ${cy - 18} l${s * 7} -9 M${cx + s * 10} ${cy - 23} l${s * 4} -9"
        stroke="#24150f" stroke-width="3.2" stroke-linecap="round"/>` : ''}`;
  }

  function face(c) {
    const girl = c.gender === 'girl';
    const browC = dark(c.hair, 0.1);
    return `
      <ellipse cx="78" cy="162" rx="14" ry="20" fill="${dark(c.skin, 0.1)}"/>
      <ellipse cx="242" cy="162" rx="14" ry="20" fill="${dark(c.skin, 0.1)}"/>
      <ellipse cx="80" cy="162" rx="7" ry="11" fill="${dark(c.skin, 0.25)}"/>
      <ellipse cx="240" cy="162" rx="7" ry="11" fill="${dark(c.skin, 0.25)}"/>
      ${girl ? '<circle cx="76" cy="182" r="4.5" fill="#f0c656"/><circle cx="244" cy="182" r="4.5" fill="#f0c656"/>' : ''}
      <path d="M160 64 C222 64 244 112 242 158 C240 206 206 240 160 240 C114 240 80 206 78 158 C76 112 98 64 160 64Z" fill="url(#c-skin)"/>
      <ellipse cx="112" cy="198" rx="18" ry="12" fill="#ff7f7f" opacity=".35" filter="url(#c-soft)"/>
      <ellipse cx="208" cy="198" rx="18" ry="12" fill="#ff7f7f" opacity=".35" filter="url(#c-soft)"/>
      ${eye(124, 158, false, girl)}
      ${eye(196, 158, true, girl)}
      <path d="M104 116 Q122 100 144 106" stroke="${browC}" stroke-width="${girl ? 4.5 : 6.5}" fill="none" stroke-linecap="round"/>
      <path d="M176 106 Q198 100 216 116" stroke="${browC}" stroke-width="${girl ? 4.5 : 6.5}" fill="none" stroke-linecap="round"/>
      <path d="M152 188 Q160 197 170 189" stroke="${dark(c.skin, 0.28)}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="163" cy="181" rx="4" ry="3" fill="#fff" opacity=".35"/>
      <g class="mouth">
        <path d="M130 202 Q160 238 190 202 Q160 212 130 202Z" fill="#5a1a24"/>
        <g clip-path="url(#c-mouth)">
          <path d="M132 200 Q160 214 188 200 L188 210 Q160 220 132 210Z" fill="#fff"/>
          <ellipse cx="160" cy="230" rx="16" ry="9" fill="#e86f7d"/>
        </g>
        <path d="M130 202 Q160 238 190 202" fill="none" stroke="${girl ? '#b94a5a' : dark(c.skin, 0.35)}" stroke-width="${girl ? 3 : 2}" stroke-linecap="round"/>
      </g>`;
  }

  function body(c) {
    const girl = c.gender === 'girl';
    const shoe = '#1a1720';
    if (girl) {
      return `
      <path d="M138 528 L152 528 L151 590 L139 590Z" fill="url(#c-limb)"/>
      <path d="M168 528 L182 528 L181 590 L169 590Z" fill="url(#c-limb)"/>
      <ellipse cx="144" cy="594" rx="16" ry="8" fill="${shoe}"/><ellipse cx="176" cy="594" rx="16" ry="8" fill="${shoe}"/>
      <ellipse cx="140" cy="591" rx="5" ry="2" fill="#fff" opacity=".25"/><ellipse cx="172" cy="591" rx="5" ry="2" fill="#fff" opacity=".25"/>
      <path d="M122 368 L198 368 Q232 450 252 532 Q160 556 68 532 Q88 450 122 368Z" fill="url(#c-outfit)"/>
      <path d="M142 380 Q128 460 112 540 M178 380 Q192 460 208 540 M160 384 L160 552" stroke="${dark(c.outfit, 0.3)}" stroke-width="2.5" fill="none" opacity=".7"/>
      <path d="M68 532 Q160 556 252 532" stroke="${light(c.outfit, 0.25)}" stroke-width="2" fill="none" opacity=".6"/>
      <path d="M146 232 L174 232 L176 270 Q160 278 144 270Z" fill="${dark(c.skin, 0.15)}"/>
      <path d="M112 282 Q116 258 146 254 L174 254 Q204 258 208 282 Q160 320 112 282Z" fill="url(#c-skin)"/>
      <path d="M112 278 Q132 306 160 308 Q188 306 208 278 L204 330 Q200 356 196 372 L124 372 Q120 356 116 330Z" fill="url(#c-outfit)"/>
      <path d="M112 278 L120 258 L131 258 L128 292Z" fill="${dark(c.outfit, 0.2)}"/>
      <path d="M208 278 L200 258 L189 258 L192 292Z" fill="${dark(c.outfit, 0.2)}"/>
      <rect x="122" y="362" width="76" height="11" rx="5" fill="${dark(c.outfit, 0.3)}"/>
      <path d="M146 258 Q160 282 174 258" stroke="#f0c656" stroke-width="1.6" fill="none"/>
      <circle cx="160" cy="276" r="3" fill="#ffd977"/>`;
    }
    return `
      <path d="M118 414 L202 414 L200 584 L168 584 L160 470 L152 584 L120 584Z" fill="#23212c"/>
      <path d="M160 470 L160 584" stroke="#15141b" stroke-width="2"/>
      <ellipse cx="136" cy="592" rx="19" ry="9" fill="${shoe}"/><ellipse cx="184" cy="592" rx="19" ry="9" fill="${shoe}"/>
      <ellipse cx="131" cy="588" rx="6" ry="2" fill="#fff" opacity=".25"/><ellipse cx="179" cy="588" rx="6" ry="2" fill="#fff" opacity=".25"/>
      <path d="M146 232 L174 232 L176 270 Q160 278 144 270Z" fill="${dark(c.skin, 0.15)}"/>
      <path d="M106 272 Q110 256 140 254 L160 300 L180 254 Q210 256 214 272 L216 422 Q160 436 104 422Z" fill="url(#c-outfit)"/>
      <path d="M140 254 L160 300 L180 254 Z" fill="#f7f4ee"/>
      <path d="M154 262 L166 262 L171 334 L160 348 L149 334Z" fill="#c9a03c"/>
      <path d="M140 254 L160 300 L150 336 L126 264Z" fill="${dark(c.outfit, 0.25)}"/>
      <path d="M180 254 L160 300 L170 336 L194 264Z" fill="${dark(c.outfit, 0.25)}"/>
      <circle cx="160" cy="366" r="3.5" fill="#e2b448"/><circle cx="160" cy="392" r="3.5" fill="#e2b448"/>`;
  }

  function arm(c, side) {
    const girl = c.gender === 'girl';
    const sleeve = girl ? 'url(#c-limb)' : 'url(#c-outfit)';
    const left = side === 'left';
    const pts = left ? 'M116 282 Q96 350 112 410' : 'M204 282 Q224 350 208 410';
    const hand = left ? [113, 420] : [207, 420];
    return `
      <path d="${pts}" stroke="${girl ? dark(c.skin, 0.02) : dark(c.outfit, 0.05)}" stroke-width="25" stroke-linecap="round" fill="none"/>
      <path d="${pts}" stroke="${sleeve}" stroke-width="20" stroke-linecap="round" fill="none" opacity=".9"/>
      ${girl ? '' : `<circle cx="${hand[0]}" cy="${hand[1] - 12}" r="12" fill="#f7f4ee"/>`}
      <circle cx="${hand[0]}" cy="${hand[1]}" r="15" fill="url(#c-skin)"/>
      <ellipse cx="${hand[0] + (left ? 10 : -10)}" cy="${hand[1] - 6}" rx="6" ry="9" fill="url(#c-skin)" transform="rotate(${left ? -25 : 25} ${hand[0] + (left ? 10 : -10)} ${hand[1] - 6})"/>`;
  }

  function diploma() {
    return `
      <g transform="translate(113 418) rotate(-28)">
        <rect x="-44" y="-9" width="88" height="18" rx="9" fill="#fff6e2" stroke="#d9c39a" stroke-width="1.4"/>
        <ellipse cx="-44" cy="0" rx="4" ry="9" fill="#ebddbf"/>
        <rect x="-6" y="-10" width="12" height="20" fill="#b3122e"/>
        <path d="M0 10 L-7 26 M0 10 L7 26" stroke="#b3122e" stroke-width="4"/>
      </g>`;
  }

  function cap() {
    return `
      <g transform="translate(0 14)"><g class="cap-fly">
        <path d="M116 64 L116 84 Q160 102 204 84 L204 64Z" fill="#15131a"/>
        <path d="M160 22 L236 50 L160 78 L84 50Z" fill="#26222f"/>
        <path d="M160 22 L236 50 L160 78 L84 50Z" fill="none" stroke="#45405a" stroke-width="2"/>
        <path d="M100 50 L160 28" stroke="#fff" stroke-width="2" opacity=".12"/>
        <circle cx="160" cy="50" r="4.5" fill="#e2b448"/>
        <path d="M160 50 Q196 54 212 68 L214 100" stroke="#e2b448" stroke-width="3" fill="none"/>
        <path d="M208 98 L220 98 L223 118 L205 118Z" fill="#e2b448"/>
      </g></g>`;
  }

  // ---------- render ----------
  let current = null;
  function render(c) {
    current = c;
    const H = HAIR[c.hairStyle] || HAIR.bob;
    svg.innerHTML = `${defs(c)}
      <ellipse cx="160" cy="600" rx="96" ry="12" fill="#000" opacity=".28"/>
      <g class="ch-root">
        <g class="ch-body">
          <path d="${H.back}" fill="url(#c-hair)" class="hair-back"/>
          ${body(c)}
          ${arm(c, 'left')}
          ${diploma()}
        </g>
        <g class="ch-head">
          ${face(c)}
          <path d="${H.front}" fill="url(#c-hair)"/>
          <path d="M104 76 Q160 52 218 78" stroke="#fff" stroke-width="7" fill="none" opacity=".14" stroke-linecap="round"/>
          ${cap()}
        </g>
        <g class="arm-toss">${arm(c, 'right')}</g>
      </g>`;
    svg.setAttribute('aria-label', `Your graduate: a ${c.gender === 'girl' ? 'girl' : 'boy'} in a graduation cap`);
  }

  // ---------- toss (animated frame by frame, so it works in every browser) ----------
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOutBack = (x) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  let busy = false;
  function toss() {
    if (busy || !current) return;
    busy = true;
    const arm = svg.querySelector('.arm-toss');
    const capEl = svg.querySelector('.cap-fly');
    const root = svg.querySelector('.ch-root');
    const mouth = svg.querySelector('.mouth');
    const t0 = performance.now();
    let celebrated = false;

    function step(now) {
      const t = (now - t0) / 1000;

      // arm swings up, stays up cheering, then comes back down
      let a = -158 * easeOutBack(clamp01((t - 0.08) / 0.5));
      if (t > 3.3) a = -158 * (1 - easeInOut(clamp01((t - 3.3) / 0.6)));
      arm.setAttribute('transform', `rotate(${a.toFixed(2)} 204 282)`);

      // a happy little hop
      const hop = Math.sin(Math.PI * clamp01((t - 0.25) / 0.7)) * 16;
      root.setAttribute('transform', `translate(0 ${(-hop).toFixed(2)})`);

      // big open-mouthed cheer
      const m = 1 + 0.25 * Math.sin(Math.PI * clamp01((t - 0.3) / 3));
      mouth.setAttribute('transform', `translate(160 204) scale(${(1 + (m - 1) * 0.5).toFixed(3)} ${m.toFixed(3)}) translate(-160 -204)`);

      // the cap flies up spinning, then a new one pops back onto the head
      if (t < 0.4) {
        capEl.removeAttribute('transform');
        capEl.removeAttribute('opacity');
      } else if (t < 3.7) {
        const p = easeOut(clamp01((t - 0.4) / 1.7));
        capEl.setAttribute('transform', `translate(${(170 * p).toFixed(1)} ${(-1150 * p).toFixed(1)}) rotate(${(700 * p).toFixed(1)} 160 56)`);
        if (t < 2.2) {
          const b = capEl.getBoundingClientRect();
          window.magic?.sparkle(b.left + b.width / 2, b.top + b.height / 2, 3, { speed: 1.2, spread: 2 });
        }
      } else {
        const p = easeOutBack(clamp01((t - 3.7) / 0.6));
        capEl.setAttribute('transform', `translate(0 ${(-60 * (1 - p)).toFixed(1)})`);
        capEl.setAttribute('opacity', clamp01((t - 3.7) / 0.3).toFixed(2));
      }

      if (!celebrated && t > 0.7) { celebrated = true; window.celebrate?.(); }

      if (t < 4.4) requestAnimationFrame(step);
      else {
        [arm, root, mouth, capEl].forEach((el) => el.removeAttribute('transform'));
        capEl.removeAttribute('opacity');
        busy = false;
      }
    }
    requestAnimationFrame(step);
  }

  svg.addEventListener('click', toss);

  window.character = {
    render,
    toss,
    show(on) { holder.classList.toggle('is-shown', on); },
  };
})();
