/*
 * The graduate, drawn in an anime style: slim proportions, line art,
 * flat (cel) shading, big layered eyes and pointed hair strands.
 *
 *   character.render({ gender, skin, eyes, hairStyle, hair, tips, dress, outfit })
 *   character.show(true / false)
 *   character.toss()      // throws the cap (also on tap)
 *
 * Idle life (blinking, breathing, a small head tilt) and the toss are
 * animated with JavaScript so they behave the same in every browser.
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
  const BANGS = 'M106 122 C102 70 130 42 160 42 C192 42 218 70 214 122 L208 100 L201 113 L191 92 L184 110 L172 86 L165 108 L156 84 L147 109 L138 88 L131 110 L122 94 L113 116Z';
  const SIDE_L = (end) => ` M106 112 C99 160 101 ${end - 40} 110 ${end} L115 ${end - 20} L120 ${end - 6} C115 ${end - 50} 115 150 121 120Z`;
  const SIDE_R = (end) => ` M214 112 C221 160 219 ${end - 40} 210 ${end} L205 ${end - 20} L200 ${end - 6} C205 ${end - 50} 205 150 199 120Z`;
  const jagged = (y, x0, x1, n, depth) => {
    let d = '';
    for (let k = 0; k <= n; k++) {
      const x = x1 - ((x1 - x0) * k) / n;
      d += ` L${x.toFixed(1)} ${(k % 2 ? y - depth : y).toFixed(1)}`;
    }
    return d;
  };
  const HAIR = {
    bob: {
      back: `M104 120 C98 60 130 34 160 34 C190 34 222 60 216 120 C219 160 223 196 224 230${jagged(234, 96, 224, 10, 16)} C97 196 101 160 104 120Z`,
      front: BANGS + SIDE_L(214) + SIDE_R(214),
      bottom: 236,
    },
    long: {
      back: `M104 120 C98 60 130 34 160 34 C190 34 222 60 216 120 C224 200 236 300 232 410${jagged(414, 88, 232, 12, 22)} C84 300 96 200 104 120Z`,
      front: BANGS + SIDE_L(300) + SIDE_R(300),
      bottom: 414,
    },
    ponytail: {
      back: 'M104 120 C98 60 130 34 160 34 C190 34 222 60 216 120 C218 140 216 156 212 168 L108 168 C104 156 102 140 104 120Z' +
        ' M208 70 C246 84 258 150 252 230 C248 290 236 340 226 380 L222 352 L214 372 L214 340 C222 290 226 230 222 180 C220 130 212 100 200 84Z',
      front: BANGS + SIDE_L(190) + SIDE_R(190),
      bottom: 380,
    },
    twintails: {
      back: 'M104 120 C98 60 130 34 160 34 C190 34 222 60 216 120 C218 140 216 156 212 168 L108 168 C104 156 102 140 104 120Z' +
        ' M108 96 C70 110 60 190 66 270 C70 330 80 370 92 400 L94 372 L102 392 L102 360 C92 300 88 220 96 160 C100 130 108 112 116 104Z' +
        ' M212 96 C250 110 260 190 254 270 C250 330 240 370 228 400 L226 372 L218 392 L218 360 C228 300 232 220 224 160 C220 130 212 112 204 104Z',
      front: BANGS + SIDE_L(196) + SIDE_R(196),
      bottom: 400,
      ties: true,
    },
    short: {
      back: 'M104 122 C98 62 130 36 160 36 C190 36 222 62 216 122 L214 150 L208 136 L112 136 L106 150Z',
      front: 'M106 120 C102 70 130 42 160 42 C192 42 218 70 214 120 L208 104 L202 118 L192 94 L184 112 L172 88 L164 108 L154 88 L146 110 L136 92 L128 114 L118 100 L112 122Z' +
        ' M107 112 L110 150 L116 136 L118 118Z M213 112 L210 150 L204 136 L202 118Z',
      bottom: 150,
    },
    spiky: {
      back: 'M100 124 C92 58 128 30 160 30 C192 30 228 58 220 124 L224 150 L212 140 L214 160 L200 142 L120 142 L106 160 L108 140 L96 150Z',
      front: 'M104 122 C100 66 128 38 160 38 C192 38 220 66 216 122 L212 98 L204 124 L196 90 L186 116 L176 82 L166 110 L156 80 L146 112 L134 86 L126 118 L116 94 L110 126Z' +
        ' M106 112 L104 156 L114 138 L118 118Z M214 112 L216 156 L206 138 L202 118Z',
      bottom: 160,
    },
  };

  // ---------- eyes ----------
  const EYE_Y = 128;

  function eyeWhite(cx, cy, flip) {
    const s = flip ? -1 : 1;
    return `M${cx - 15 * s} ${cy + 1} Q${cx - 13 * s} ${cy - 15} ${cx} ${cy - 15} Q${cx + 14 * s} ${cy - 15} ${cx + 17 * s} ${cy - 3}` +
      ` Q${cx + 13 * s} ${cy + 14} ${cx} ${cy + 14} Q${cx - 12 * s} ${cy + 14} ${cx - 15 * s} ${cy + 1}Z`;
  }

  function defs(c) {
    const H = HAIR[c.hairStyle];
    const tipStart = c.tips && c.tips !== 'none' ? 0.7 : 1;
    const eyeC = c.eyes;
    return `
    <defs>
      <linearGradient id="c-hair" gradientUnits="userSpaceOnUse" x1="0" y1="34" x2="0" y2="${H.bottom}">
        <stop offset="0" stop-color="${c.hair}"/>
        <stop offset="${tipStart}" stop-color="${c.hair}"/>
        ${tipStart < 1 ? `<stop offset="${Math.min(1, tipStart + 0.12)}" stop-color="${c.tips}"/><stop offset="1" stop-color="${light(c.tips, 0.25)}"/>` : ''}
      </linearGradient>
      <linearGradient id="c-iris" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${dark(eyeC, 0.65)}"/>
        <stop offset=".38" stop-color="${dark(eyeC, 0.2)}"/>
        <stop offset=".75" stop-color="${eyeC}"/>
        <stop offset="1" stop-color="${light(eyeC, 0.45)}"/>
      </linearGradient>
      <pattern id="c-mesh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0 V5 M0 0 H5" stroke="${dark(c.outfit, 0.2)}" stroke-width=".9"/>
      </pattern>
      <filter id="c-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
      <clipPath id="c-eyeL"><path d="${eyeWhite(139, EYE_Y, false)}"/></clipPath>
      <clipPath id="c-eyeR"><path d="${eyeWhite(181, EYE_Y, true)}"/></clipPath>
      <clipPath id="c-left"><rect x="0" y="0" width="146" height="700"/></clipPath>
    </defs>`;
  }

  function eye(c, cx, cy, flip) {
    const s = flip ? -1 : 1;
    const girl = c.gender === 'girl';
    const line = '#1c110d';
    const id = flip ? 'R' : 'L';
    return `
      <path d="${eyeWhite(cx, cy, flip)}" fill="#fbfbff"/>
      <path d="M${cx - 15 * s} ${cy - 2} Q${cx} ${cy - 12} ${cx + 17 * s} ${cy - 4} L${cx + 17 * s} ${cy - 10} Q${cx} ${cy - 20} ${cx - 15 * s} ${cy - 8}Z" fill="#c9cfe6"/>
      <g clip-path="url(#c-eye${id})">
        <ellipse cx="${cx + s}" cy="${cy + 1}" rx="10.5" ry="13.5" fill="url(#c-iris)" stroke="${dark(c.eyes, 0.6)}" stroke-width="1.2"/>
        <ellipse cx="${cx + s}" cy="${cy + 2}" rx="4.6" ry="7" fill="#120804"/>
        <path d="M${cx - 8 * s} ${cy + 6} Q${cx + s} ${cy + 14} ${cx + 10 * s} ${cy + 6}" stroke="${light(c.eyes, 0.55)}" stroke-width="1.6" fill="none" opacity=".8"/>
        <ellipse cx="${cx - 3.5 * s}" cy="${cy - 5}" rx="4" ry="5.5" fill="#fff"/>
        <circle cx="${cx + 5 * s}" cy="${cy + 7}" r="2" fill="#fff"/>
        <circle cx="${cx + 6 * s}" cy="${cy - 7}" r="1.1" fill="#fff"/>
      </g>
      <path d="M${cx - 16 * s} ${cy + 1} Q${cx - 12 * s} ${cy - 17} ${cx + s} ${cy - 17} Q${cx + 14 * s} ${cy - 17} ${cx + 18 * s} ${cy - 4}
        L${cx + 21 * s} ${cy - 7} Q${cx + 16 * s} ${cy - 21} ${cx + s} ${cy - 21} Q${cx - 14 * s} ${cy - 21} ${cx - 17 * s} ${cy - 1}Z" fill="${line}"/>
      ${girl ? `<path d="M${cx + 17 * s} ${cy - 6} L${cx + 25 * s} ${cy - 10} L${cx + 19 * s} ${cy - 2}Z M${cx + 12 * s} ${cy - 16} L${cx + 17 * s} ${cy - 23} L${cx + 15 * s} ${cy - 14}Z" fill="${line}"/>` : ''}
      <path d="M${cx + 7 * s} ${cy + 14} Q${cx + 13 * s} ${cy + 12} ${cx + 15 * s} ${cy + 7}" stroke="${line}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <path d="M${cx - 12 * s} ${cy - 23} Q${cx} ${cy - 28} ${cx + 14 * s} ${cy - 21}" stroke="${dark(c.skin, 0.3)}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <path class="lid" d="${eyeWhite(cx, cy, flip)}" fill="${c.skin}" stroke="${line}" stroke-width="2" opacity="0"/>`;
  }

  // ---------- head ----------
  function cap() {
    return `
      <g transform="translate(0 4)"><g class="cap-fly">
        <path d="M122 58 L122 76 Q160 92 198 76 L198 58Z" fill="#141218" stroke="#000" stroke-width="1.4"/>
        <path d="M160 22 L226 46 L160 70 L94 46Z" fill="#25212e" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M106 46 L160 26" stroke="#fff" stroke-width="2" opacity=".15"/>
        <circle cx="160" cy="46" r="3.6" fill="#e2b448"/>
        <path d="M160 46 Q192 50 206 62 L208 92" stroke="#e2b448" stroke-width="2.6" fill="none"/>
        <path d="M203 90 L213 90 L216 108 L200 108Z" fill="#e2b448" stroke="#9a7420" stroke-width="1"/>
      </g></g>`;
  }

  function head(c) {
    const H = HAIR[c.hairStyle];
    const shade = dark(c.skin, 0.16);
    const lineSkin = dark(c.skin, 0.45);
    const hairLine = dark(c.hair, 0.5);
    return `
      <ellipse cx="111" cy="130" rx="6" ry="11" fill="${c.skin}" stroke="${lineSkin}" stroke-width="1.2"/>
      <ellipse cx="209" cy="130" rx="6" ry="11" fill="${c.skin}" stroke="${lineSkin}" stroke-width="1.2"/>
      ${c.gender === 'girl' ? '<circle cx="110" cy="144" r="3" fill="#f0c656"/><circle cx="210" cy="144" r="3" fill="#f0c656"/>' : ''}
      <path d="M112 118 C112 74 134 52 160 52 C186 52 208 74 208 118 C208 146 199 166 185 181 C176 191 168 198 160 200 C152 198 144 191 135 181 C121 166 112 146 112 118Z"
        fill="${c.skin}" stroke="${lineSkin}" stroke-width="1.6"/>
      <path d="M114 116 Q160 134 206 116 L206 128 Q160 146 114 128Z" fill="${shade}" opacity=".7"/>
      <ellipse cx="133" cy="152" rx="11" ry="5" fill="#ff8fa3" opacity=".45" filter="url(#c-soft)"/>
      <ellipse cx="187" cy="152" rx="11" ry="5" fill="#ff8fa3" opacity=".45" filter="url(#c-soft)"/>
      <path d="M127 154 l4 -6 M132 155 l4 -6 M137 156 l4 -6 M181 156 l4 -6 M186 155 l4 -6 M191 154 l4 -6" stroke="#f0708a" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>
      ${eye(c, 139, EYE_Y, false)}
      ${eye(c, 181, EYE_Y, true)}
      <path d="M124 103 Q136 97 151 101" stroke="${hairLine}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M169 101 Q184 97 196 103" stroke="${hairLine}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M161 146 L159 153 L163 154" stroke="${dark(c.skin, 0.35)}" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="mouth">
        <path d="M151 166 Q160 179 169 166 Q160 169 151 166Z" fill="#8c2a3c" stroke="#5a1a26" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M155 172 Q160 176 165 172 Q160 174 155 172Z" fill="#ef8091"/>
      </g>
      <path d="${H.front}" fill="url(#c-hair)" stroke="${hairLine}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M124 68 Q160 54 196 68 L192 76 L184 70 L176 78 L168 70 L160 78 L152 70 L144 78 L136 70 L128 76Z" fill="#fff" opacity=".22"/>
      ${H.ties ? '<circle cx="110" cy="100" r="7" fill="#e85b8a" stroke="#8a2a4a" stroke-width="1.2"/><circle cx="210" cy="100" r="7" fill="#e85b8a" stroke="#8a2a4a" stroke-width="1.2"/>' : ''}
      ${cap()}`;
  }

  // ---------- outfits ----------
  const DRESS = {
    mesh: {     // long black gown, spaghetti straps, sheer lace-edged mesh midriff
      bodice: 'M122 252 Q140 244 160 252 Q180 244 198 252 L196 288 L124 288Z',
      mesh: 'M124 288 L196 288 Q191 320 194 350 L126 350 Q129 320 124 288Z',
      skirt: 'M126 350 L194 350 Q204 430 210 520 Q214 600 220 654 Q160 666 100 654 Q106 600 110 520 Q116 430 126 350Z',
      folds: 'M146 362 Q140 500 128 652 M174 362 Q180 500 192 652 M160 366 L160 660',
      straps: 'thin', hem: 654,
    },
    long: {
      bodice: 'M122 252 Q160 242 198 252 L194 330 L126 330Z',
      skirt: 'M126 330 L194 330 Q218 480 236 654 Q160 672 84 654 Q102 480 126 330Z',
      folds: 'M144 342 Q132 500 110 656 M176 342 Q188 500 210 656 M160 346 L160 664',
      straps: 'wide', hem: 656, belt: true,
    },
    balloon: {
      bodice: 'M122 252 Q160 246 198 252 L194 330 L126 330Z',
      skirt: 'M126 330 L194 330 Q238 356 234 418 Q230 452 196 458 Q160 464 124 458 Q90 452 86 418 Q82 356 126 330Z',
      folds: 'M140 336 Q120 400 132 456 M180 336 Q200 400 188 456 M160 338 Q156 400 160 462',
      straps: 'puff', hem: 458, belt: true, bubble: true,
    },
    aline: {
      bodice: 'M122 252 Q160 244 198 252 L194 330 L126 330Z',
      skirt: 'M126 330 L194 330 L226 520 Q160 534 94 520Z',
      folds: 'M146 340 L128 524 M174 340 L192 524 M160 342 L160 530',
      straps: 'wide', hem: 520, belt: true,
    },
    mermaid: {
      bodice: 'M122 252 Q140 244 160 252 Q180 244 198 252 L194 330 L126 330Z',
      skirt: 'M126 330 L194 330 Q202 430 188 540 Q212 600 232 656 Q160 672 88 656 Q108 600 132 540 Q118 430 126 330Z',
      folds: 'M150 344 Q146 450 140 540 Q126 600 112 656 M170 344 Q174 450 180 540 Q194 600 208 656',
      straps: 'thin', hem: 656,
    },
  };

  function legs(c, hem) {
    const top = Math.min(hem - 10, 420);
    const line = dark(c.skin, 0.45);
    return `
      <path d="M141 ${top} L156 ${top} L153 520 L151 652 L144 652 L142 520Z" fill="${c.skin}" stroke="${line}" stroke-width="1.2"/>
      <path d="M164 ${top} L179 ${top} L178 520 L176 652 L169 652 L167 520Z" fill="${c.skin}" stroke="${line}" stroke-width="1.2"/>
      <path d="M152 ${top} L150 652 L147 652Z" fill="${dark(c.skin, 0.16)}" opacity=".6"/>
      <path d="M138 650 L154 650 L157 662 L160 670 L136 670 Q134 662 138 650Z" fill="#141218" stroke="#000" stroke-width="1"/>
      <path d="M163 650 L179 650 L183 662 L186 670 L162 670 Q160 662 163 650Z" fill="#141218" stroke="#000" stroke-width="1"/>
      <path d="M140 660 L141 676 M180 660 L181 676" stroke="#141218" stroke-width="2.5"/>`;
  }

  function girlBody(c) {
    const D = DRESS[c.dress] || DRESS.mesh;
    const o = c.outfit, oLine = dark(o, 0.55), oShade = dark(o, 0.28), oHi = light(o, 0.22);
    let s = legs(c, D.hem);
    // torso skin (shows at the neckline and through the mesh)
    s += `<path d="M118 238 Q124 224 150 222 L170 222 Q196 224 202 238 L198 300 Q194 330 192 350 L128 350 Q126 330 122 300Z" fill="${c.skin}" stroke="${dark(c.skin, 0.45)}" stroke-width="1.2"/>`;
    s += `<path d="M142 234 Q150 238 156 236 M164 236 Q170 238 178 234" stroke="${dark(c.skin, 0.3)}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
    // skirt, cel shadow, folds
    s += `<path d="${D.skirt}" fill="${o}" stroke="${oLine}" stroke-width="1.6" stroke-linejoin="round"/>`;
    s += `<path d="${D.skirt}" fill="${oShade}" clip-path="url(#c-left)" opacity=".75"/>`;
    s += `<path d="${D.folds}" stroke="${oShade}" stroke-width="2" fill="none" opacity=".9"/>`;
    s += `<path d="${D.folds}" stroke="${oHi}" stroke-width="1" fill="none" opacity=".35" transform="translate(3 0)"/>`;
    if (D.bubble) s += `<path d="M90 430 Q160 450 230 430" stroke="${oShade}" stroke-width="2" fill="none"/><path d="M102 360 Q118 344 136 340" stroke="${oHi}" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>`;
    // sheer mesh midriff with scalloped lace edges
    if (D.mesh) {
      s += `<path d="${D.mesh}" fill="${o}" opacity=".28"/>`;
      s += `<path d="${D.mesh}" fill="url(#c-mesh)"/>`;
      s += `<path d="${D.mesh}" fill="none" stroke="${oLine}" stroke-width="1.4"/>`;
      let lace = '';
      for (let x = 125; x < 195; x += 7) lace += `M${x} 288 a3.5 3.5 0 0 0 7 0 `;
      for (let x = 127; x < 193; x += 7) lace += `M${x} 350 a3.5 3.5 0 0 1 7 0 `;
      s += `<path d="${lace}" fill="none" stroke="${o}" stroke-width="2"/>`;
    }
    // bodice
    s += `<path d="${D.bodice}" fill="${o}" stroke="${oLine}" stroke-width="1.6" stroke-linejoin="round"/>`;
    s += `<path d="M126 262 Q132 256 140 256" stroke="${oHi}" stroke-width="2.2" fill="none" opacity=".55" stroke-linecap="round"/>`;
    s += `<path d="M160 252 L160 ${D.mesh ? 288 : 330}" stroke="${oShade}" stroke-width="1.4"/>`;
    if (D.belt) s += `<path d="M126 324 L194 324 L194 332 L126 332Z" fill="${oShade}" stroke="${oLine}" stroke-width="1"/>`;
    if (D.straps === 'thin') {
      s += `<path d="M131 250 L137 226 M189 250 L183 226" stroke="${oLine}" stroke-width="1.8" stroke-linecap="round"/>`;
    } else if (D.straps === 'wide') {
      s += `<path d="M124 252 L128 228 L140 226 L138 250Z M196 252 L192 228 L180 226 L182 250Z" fill="${o}" stroke="${oLine}" stroke-width="1.2"/>`;
    } else if (D.straps === 'puff') {
      s += `<ellipse cx="121" cy="242" rx="15" ry="13" fill="${o}" stroke="${oLine}" stroke-width="1.4"/><ellipse cx="199" cy="242" rx="15" ry="13" fill="${o}" stroke="${oLine}" stroke-width="1.4"/>`;
      s += `<path d="M112 236 Q118 232 126 234 M190 234 Q198 232 206 236" stroke="${oHi}" stroke-width="2" fill="none" opacity=".5"/>`;
    }
    s += `<path d="M146 224 Q160 240 174 224" stroke="#f0c656" stroke-width="1.2" fill="none"/><circle cx="160" cy="236" r="2.2" fill="#ffd977"/>`;
    return s;
  }

  function boyBody(c) {
    const o = c.outfit, oLine = dark(o, 0.55), oShade = dark(o, 0.28);
    const jacket = c.dress !== 'shirt';
    let s = `
      <path d="M126 396 L194 396 L190 652 L167 652 L160 470 L153 652 L130 652Z" fill="${jacket ? '#23212c' : o}" stroke="#000" stroke-width="1.4"/>
      <path d="M128 652 L154 652 L156 668 L124 668 Q122 660 128 652Z M166 652 L192 652 L196 660 L196 668 L164 668Z" fill="#141218" stroke="#000" stroke-width="1"/>
      <path d="M118 238 Q124 226 148 224 L172 224 Q196 226 202 238 L204 400 L116 400Z" fill="#f7f4ee" stroke="#9a968e" stroke-width="1.4"/>`;
    if (jacket) {
      s += `<path d="M116 236 Q122 226 146 224 L160 266 L174 224 Q198 226 204 236 L208 402 Q160 412 112 402Z" fill="${o}" stroke="${oLine}" stroke-width="1.6"/>`;
      s += `<path d="M116 236 Q122 226 146 224 L160 266 L152 402 Q130 404 112 402Z" fill="${oShade}" opacity=".5"/>`;
      s += `<path d="M146 224 L160 266 L150 300 L130 236Z M174 224 L160 266 L170 300 L190 236Z" fill="${oShade}" stroke="${oLine}" stroke-width="1.2"/>`;
      s += `<path d="M146 224 L160 266 L174 224Z" fill="#f7f4ee" stroke="#9a968e" stroke-width="1"/>`;
      s += `<path d="M154 232 L166 232 L170 290 L160 300 L150 290Z" fill="#c9a03c" stroke="#5a4416" stroke-width="1"/>`;
      s += `<circle cx="160" cy="330" r="3" fill="#e2b448"/><circle cx="160" cy="356" r="3" fill="#e2b448"/>`;
    } else {
      s += `<path d="M154 232 L166 232 L170 312 L160 324 L150 312Z" fill="${dark(o, 0.2)}" stroke="#2a2030" stroke-width="1"/>`;
      s += `<path d="M134 230 L136 398 M186 230 L184 398" stroke="${o}" stroke-width="6"/>`;
      s += `<path d="M146 224 L160 246 L174 224" stroke="#9a968e" stroke-width="1.4" fill="none"/>`;
    }
    return s;
  }

  function arm(c, side) {
    const girl = c.gender === 'girl';
    const left = side === 'left';
    const d = left ? 'M120 240 Q104 320 113 392' : 'M200 240 Q216 320 207 392';
    const hand = left ? [113, 398] : [207, 398];
    const sleeve = girl ? c.skin : c.dress === 'shirt' ? '#f7f4ee' : c.outfit;
    const line = girl ? dark(c.skin, 0.45) : dark(sleeve, 0.5);
    return `
      <path d="${d}" stroke="${line}" stroke-width="${girl ? 13 : 17}" stroke-linecap="round" fill="none"/>
      <path d="${d}" stroke="${sleeve}" stroke-width="${girl ? 10.5 : 14.5}" stroke-linecap="round" fill="none"/>
      <ellipse cx="${hand[0]}" cy="${hand[1]}" rx="6.5" ry="8.5" fill="${c.skin}" stroke="${dark(c.skin, 0.45)}" stroke-width="1.2"/>`;
  }

  function diploma() {
    return `
      <g transform="translate(113 396) rotate(-28)">
        <rect x="-34" y="-7" width="68" height="14" rx="7" fill="#fff6e2" stroke="#8a7650" stroke-width="1.2"/>
        <ellipse cx="-34" cy="0" rx="3" ry="7" fill="#ebddbf" stroke="#8a7650" stroke-width="1"/>
        <rect x="-4" y="-8" width="8" height="16" fill="#b3122e"/>
        <path d="M0 8 L-6 20 M0 8 L6 20" stroke="#b3122e" stroke-width="3"/>
      </g>`;
  }

  // ---------- render ----------
  let current = null;
  function render(c) {
    current = Object.assign({ eyes: '#6b3a1a', dress: 'mesh' }, c);
    if (!HAIR[current.hairStyle]) current.hairStyle = current.gender === 'girl' ? 'bob' : 'short';
    const girl = current.gender === 'girl';
    if (girl && !DRESS[current.dress]) current.dress = 'mesh';
    const H = HAIR[current.hairStyle];
    const hairLine = dark(current.hair, 0.5);
    svg.innerHTML = `${defs(current)}
      <ellipse cx="160" cy="678" rx="70" ry="9" fill="#000" opacity=".3"/>
      <g class="ch-root">
        <g class="ch-body">
          <path d="${H.back}" fill="url(#c-hair)" stroke="${hairLine}" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="${H.back}" fill="${dark(current.hair, 0.25)}" opacity=".35" clip-path="url(#c-left)"/>
          <path d="M150 186 L170 186 L171 228 L149 228Z" fill="${current.skin}"/>
          <path d="M148 186 Q160 210 172 186 L172 204 Q160 218 148 204Z" fill="${dark(current.skin, 0.18)}"/>
          ${girl ? girlBody(current) : boyBody(current)}
          ${arm(current, 'left')}
          ${diploma()}
        </g>
        <g class="ch-head">${head(current)}</g>
        <g class="arm-toss">${arm(current, 'right')}</g>
      </g>`;
    svg.setAttribute('aria-label', 'Your graduate, drawn in an anime style, wearing a graduation cap');
  }

  // ---------- idle life + toss (frame by frame) ----------
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOutBack = (x) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  let tossStart = -1;
  let celebrated = false;
  let nextBlink = performance.now() + 2500;
  const LID_TOP = EYE_Y - 15;

  function loop(now) {
    requestAnimationFrame(loop);
    if (!current || !holder.classList.contains('is-shown')) return;
    const q = (sel) => svg.querySelector(sel);
    const body = q('.ch-body');
    if (!body) return;
    const headG = q('.ch-head'), arm = q('.arm-toss'), root = q('.ch-root'), mouth = q('.mouth'), capEl = q('.cap-fly');
    const t = now / 1000;

    // breathing and a small head tilt
    const br = Math.sin(t * 1.7) * 0.006;
    body.setAttribute('transform', `translate(160 676) scale(${(1 + br * 0.5).toFixed(4)} ${(1 + br).toFixed(4)}) translate(-160 -676)`);
    headG.setAttribute('transform', `rotate(${(Math.sin(t * 0.8) * 2.2).toFixed(2)} 160 200)`);

    // blink
    let lid = 0;
    if (now > nextBlink) {
      const b = (now - nextBlink) / 170;
      lid = b < 1 ? Math.sin(b * Math.PI) : 0;
      if (b >= 1) nextBlink = now + 2600 + Math.random() * 3000;
    }
    svg.querySelectorAll('.lid').forEach((l) => {
      l.setAttribute('opacity', lid > 0.05 ? 1 : 0);
      l.setAttribute('transform', `translate(0 ${LID_TOP}) scale(1 ${Math.max(0.01, lid).toFixed(3)}) translate(0 ${-LID_TOP})`);
    });

    // the toss
    if (tossStart < 0) return;
    const s = (now - tossStart) / 1000;
    let a = -160 * easeOutBack(clamp01((s - 0.08) / 0.5));
    if (s > 3.3) a = -160 * (1 - easeInOut(clamp01((s - 3.3) / 0.6)));
    arm.setAttribute('transform', `rotate(${a.toFixed(2)} 200 240)`);
    const hop = Math.sin(Math.PI * clamp01((s - 0.25) / 0.7)) * 18;
    root.setAttribute('transform', `translate(0 ${(-hop).toFixed(2)})`);
    const m = 1 + 0.5 * Math.sin(Math.PI * clamp01((s - 0.3) / 3));
    mouth.setAttribute('transform', `translate(160 166) scale(${(1 + (m - 1) * 0.4).toFixed(3)} ${m.toFixed(3)}) translate(-160 -166)`);
    if (s < 0.4) {
      capEl.removeAttribute('transform');
      capEl.removeAttribute('opacity');
    } else if (s < 3.7) {
      const p = easeOut(clamp01((s - 0.4) / 1.7));
      capEl.setAttribute('transform', `translate(${(170 * p).toFixed(1)} ${(-1150 * p).toFixed(1)}) rotate(${(700 * p).toFixed(1)} 160 46)`);
      if (s < 2.2) {
        const bb = capEl.getBoundingClientRect();
        window.magic?.sparkle(bb.left + bb.width / 2, bb.top + bb.height / 2, 3, { speed: 1.2, spread: 2 });
      }
    } else {
      const p = easeOutBack(clamp01((s - 3.7) / 0.6));
      capEl.setAttribute('transform', `translate(0 ${(-60 * (1 - p)).toFixed(1)})`);
      capEl.setAttribute('opacity', clamp01((s - 3.7) / 0.3).toFixed(2));
    }
    if (!celebrated && s > 0.7) { celebrated = true; window.celebrate?.(); }
    if (s > 4.4) {
      [arm, root, mouth, capEl].forEach((el) => el.removeAttribute('transform'));
      capEl.removeAttribute('opacity');
      tossStart = -1;
    }
  }
  requestAnimationFrame(loop);

  function toss() {
    if (tossStart >= 0 || !current) return;
    tossStart = performance.now();
    celebrated = false;
  }

  svg.addEventListener('click', toss);

  window.character = {
    render,
    toss,
    show(on) { holder.classList.toggle('is-shown', on); },
  };
})();
