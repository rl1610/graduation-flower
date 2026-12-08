/*
 * The graduate: a cute, realistic fashion-doll illustration.
 * Doll proportions, soft shading (no heavy outlines), almond eyes with
 * lashes, glossy lips and smooth glossy hair. Dresses use real-looking
 * fabric shading; the mesh gown has a sheer floral lace (dentelle) panel.
 *
 *   character.render({ gender, skin, eyes, hairStyle, hair, tips, dress, outfit })
 *   character.show(true / false)
 *   character.toss()      // throws the cap (also on tap)
 *
 * Blinking, breathing, a small head tilt and the toss are animated with
 * JavaScript so they behave the same in every browser.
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

  // ---------- hair: one smooth back shape + front pieces, no outlines ----------
  const HAIR = {
    bob: {
      back: 'M118 98 C112 60 136 42 160 42 C186 42 208 60 202 98 C206 132 212 172 214 206 Q200 216 184 208 L136 208 Q120 216 106 206 C108 172 114 132 118 98Z',
      front: 'M152 48 C128 50 116 72 117 102 C115 140 112 178 106 207 Q117 214 127 207 C126 178 128 142 132 114 C136 90 144 70 158 57Z' +
        ' M150 48 C176 48 202 64 203 98 C205 136 208 178 214 207 Q203 214 193 207 C191 178 189 142 186 114 C182 90 172 70 148 58Z' +
        ' M154 48 C140 56 131 72 128 94 C140 78 158 70 180 68 C172 58 164 50 154 48Z',
      strands: ['M124 110 C121 150 118 180 113 204', 'M130 96 C126 140 125 176 121 205', 'M196 110 C199 150 202 180 207 204', 'M190 96 C194 140 195 176 199 205', 'M150 56 C140 64 134 76 131 90'],
      bottom: 214,
    },
    long: {
      back: 'M118 98 C112 60 136 42 160 42 C186 42 208 60 202 98 C210 160 220 250 222 340 Q206 356 186 346 L134 346 Q114 356 98 340 C100 250 110 160 118 98Z',
      front: 'M152 48 C128 50 116 72 117 102 C114 160 112 240 116 330 Q126 340 134 330 C128 250 128 160 132 114 C136 90 144 70 158 57Z' +
        ' M150 48 C176 48 202 64 203 98 C206 160 208 240 204 330 Q194 340 186 330 C192 250 192 160 186 114 C182 90 172 70 148 58Z' +
        ' M154 48 C140 56 131 72 128 94 C140 78 158 70 180 68 C172 58 164 50 154 48Z',
      strands: ['M124 110 C120 180 120 260 123 328', 'M196 110 C200 180 200 260 197 328', 'M130 120 C128 200 127 270 129 330', 'M190 120 C192 200 193 270 191 330'],
      bottom: 352,
    },
    waves: {
      back: 'M118 98 C112 60 136 42 160 42 C186 42 208 60 202 98 C214 140 226 190 216 230 C228 270 222 310 214 340 Q196 356 178 344 L142 344 Q124 356 106 340 C98 310 92 270 104 230 C94 190 106 140 118 98Z',
      front: 'M152 48 C128 50 116 72 117 102 C108 140 122 170 112 204 C104 240 124 270 114 310 Q124 326 134 314 C140 280 122 246 130 214 C138 176 124 146 132 114 C136 90 144 70 158 57Z' +
        ' M150 48 C176 48 202 64 203 98 C212 140 198 170 208 204 C216 240 196 270 206 310 Q196 326 186 314 C180 280 198 246 190 214 C182 176 196 146 186 114 C182 90 172 70 148 58Z' +
        ' M154 48 C140 56 131 72 128 94 C140 78 158 70 180 68 C172 58 164 50 154 48Z',
      strands: ['M122 120 C116 150 126 176 118 204 C112 236 128 262 120 300', 'M198 120 C204 150 194 176 202 204 C208 236 192 262 200 300'],
      bottom: 350,
    },
    ponytail: {
      back: 'M118 98 C112 60 136 42 160 42 C186 42 208 60 202 98 C204 116 202 132 198 142 L122 142 C118 132 116 116 118 98Z' +
        ' M196 66 C226 80 232 130 226 190 C222 240 214 290 206 330 Q198 336 194 326 C198 280 204 230 204 186 C204 130 196 96 186 78Z',
      front: 'M154 48 C134 50 120 66 118 94 C122 112 124 124 124 136 L130 136 C130 112 136 82 160 62Z' +
        ' M150 48 C174 48 198 62 202 92 C200 110 196 124 196 136 L190 136 C190 112 184 82 150 60Z' +
        ' M154 48 C140 56 131 72 128 94 C140 78 158 70 180 68 C172 58 164 50 154 48Z',
      strands: ['M206 90 C216 150 214 230 204 320', 'M200 100 C208 160 206 240 200 320'],
      bottom: 336,
      tie: [196, 72],
    },
    short: {
      back: 'M120 100 C114 60 138 42 160 42 C184 42 206 60 200 100 L198 124 L122 124Z',
      front: 'M118 100 C114 62 138 44 162 44 C186 44 206 62 202 100 C198 88 190 80 180 76 C164 84 142 84 128 80 C123 86 120 92 118 100Z' +
        ' M119 98 L121 122 L126 118 L125 100Z M201 98 L199 122 L194 118 L195 100Z',
      strands: ['M136 74 C146 68 160 66 176 70', 'M130 80 C146 74 166 74 186 78'],
      bottom: 124,
    },
    quiff: {
      back: 'M120 100 C114 60 138 40 160 40 C184 40 206 60 200 100 L198 126 L122 126Z',
      front: 'M118 100 C112 58 132 34 160 34 C190 34 210 56 202 100 C198 86 188 76 176 72 C160 78 140 78 126 76 C122 84 120 92 118 100Z' +
        ' M119 98 L121 124 L126 120 L125 100Z M201 98 L199 124 L194 120 L195 100Z',
      strands: ['M132 64 C146 50 168 46 188 58', 'M128 72 C146 60 170 58 192 70'],
      bottom: 126,
    },
  };

  // ---------- shared paints ----------
  const EYE_Y = 108;
  function eyeShape(cx, cy, s) {
    // almond: outer corner (cx - 11s) slightly lifted
    return `M${cx - 12 * s} ${cy - 1} Q${cx - 6 * s} ${cy - 8.4} ${cx + 2 * s} ${cy - 7.8} Q${cx + 9 * s} ${cy - 6.6} ${cx + 11 * s} ${cy + 0.5}` +
      ` Q${cx + 6 * s} ${cy + 6} ${cx} ${cy + 6} Q${cx - 7 * s} ${cy + 6} ${cx - 12 * s} ${cy - 1}Z`;
  }

  function defs(c) {
    const H = HAIR[c.hairStyle];
    const tipStart = c.tips && c.tips !== 'none' ? 0.72 : 1;
    const o = c.outfit;
    const laceInk = dark(o, 0.12);
    return `
    <defs>
      <linearGradient id="c-hair" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="${H.bottom}">
        <stop offset="0" stop-color="${light(c.hair, 0.1)}"/>
        <stop offset=".3" stop-color="${c.hair}"/>
        <stop offset="${tipStart}" stop-color="${dark(c.hair, 0.1)}"/>
        ${tipStart < 1 ? `<stop offset="${Math.min(1, tipStart + 0.16)}" stop-color="${c.tips}"/><stop offset="1" stop-color="${light(c.tips, 0.3)}"/>` : ''}
      </linearGradient>
      <linearGradient id="c-hairShade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity=".35"/>
        <stop offset=".25" stop-color="#000" stop-opacity="0"/>
        <stop offset=".75" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".35"/>
      </linearGradient>
      <radialGradient id="c-face" cx=".45" cy=".38" r=".7">
        <stop offset="0" stop-color="${light(c.skin, 0.12)}"/>
        <stop offset=".65" stop-color="${c.skin}"/>
        <stop offset="1" stop-color="${dark(c.skin, 0.16)}"/>
      </radialGradient>
      <linearGradient id="c-limb" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${dark(c.skin, 0.14)}"/>
        <stop offset=".5" stop-color="${light(c.skin, 0.08)}"/>
        <stop offset="1" stop-color="${dark(c.skin, 0.2)}"/>
      </linearGradient>
      <linearGradient id="c-iris" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${dark(c.eyes, 0.55)}"/>
        <stop offset=".6" stop-color="${c.eyes}"/>
        <stop offset="1" stop-color="${light(c.eyes, 0.35)}"/>
      </linearGradient>
      <linearGradient id="c-fabric" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${dark(o, 0.35)}"/>
        <stop offset=".35" stop-color="${o}"/>
        <stop offset=".5" stop-color="${light(o, 0.14)}"/>
        <stop offset=".65" stop-color="${o}"/>
        <stop offset="1" stop-color="${dark(o, 0.4)}"/>
      </linearGradient>
      <!-- floral lace (dentelle): little flowers, scrolls and dots on a sheer net -->
      <pattern id="c-lace" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M0 8 Q4 3.5 8 8 Q12 12.5 16 8 M8 0 Q3.5 4 8 8 Q12.5 12 8 16" fill="none" stroke="${laceInk}" stroke-width=".7"/>
        <g transform="translate(8 8)" fill="${laceInk}">
          ${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-2.6" rx="1.3" ry="2.3" transform="rotate(${a})"/>`).join('')}
          <circle r="1.1" fill="${light(o, 0.2)}"/>
        </g>
        <circle cx="0" cy="0" r=".9" fill="${laceInk}"/><circle cx="16" cy="0" r=".9" fill="${laceInk}"/>
        <circle cx="0" cy="16" r=".9" fill="${laceInk}"/><circle cx="16" cy="16" r=".9" fill="${laceInk}"/>
        <path d="M2 14 l1 -1 M14 2 l-1 1" stroke="${laceInk}" stroke-width=".6"/>
      </pattern>
      <filter id="c-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
      <filter id="c-blur1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1"/></filter>
      <clipPath id="c-eyeL"><path d="${eyeShape(146, EYE_Y, 1)}"/></clipPath>
      <clipPath id="c-eyeR"><path d="${eyeShape(174, EYE_Y, -1)}"/></clipPath>
    </defs>`;
  }

  // ---------- face ----------
  function eye(c, cx, cy, s) {
    const girl = c.gender === 'girl';
    const ink = '#22140f';
    const id = s > 0 ? 'L' : 'R';
    let lashes = '';
    if (girl) {
      for (let k = 0; k < 6; k++) {
        const t = k / 5;
        const x = cx - 12 * s + t * 15 * s, y = cy - 1 - Math.sin(t * Math.PI * 0.9 + 0.2) * 7.6;
        lashes += `M${x.toFixed(1)} ${y.toFixed(1)} q${(-2.2 * s * (1.2 - t)).toFixed(1)} -2.4 ${(-3.4 * s * (1.2 - t) - 0.6 * s).toFixed(1)} -3.4 `;
      }
    }
    return `
      <ellipse cx="${cx}" cy="${cy - 7}" rx="12" ry="5" fill="${girl ? '#8a4a5a' : dark(c.skin, 0.25)}" opacity="${girl ? 0.28 : 0.15}" filter="url(#c-blur)"/>
      <path d="${eyeShape(cx, cy, s)}" fill="#fbf8f6"/>
      <g clip-path="url(#c-eye${id})">
        <circle cx="${cx}" cy="${cy}" r="6.4" fill="url(#c-iris)"/>
        <circle cx="${cx}" cy="${cy}" r="6.4" fill="none" stroke="${dark(c.eyes, 0.5)}" stroke-width=".8"/>
        <circle cx="${cx}" cy="${cy}" r="3" fill="#0f0806"/>
        <circle cx="${cx + 2}" cy="${cy - 2.2}" r="1.8" fill="#fff"/>
        <circle cx="${cx - 2}" cy="${cy + 2}" r=".7" fill="#fff" opacity=".8"/>
        <path d="${eyeShape(cx, cy, s)}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="3" transform="translate(0 -1.4)"/>
      </g>
      <path d="M${cx - 12.5 * s} ${cy - 0.5} Q${cx - 6 * s} ${cy - 9} ${cx + 2 * s} ${cy - 8.3} Q${cx + 9 * s} ${cy - 7} ${cx + 11.5 * s} ${cy}"
        fill="none" stroke="${ink}" stroke-width="${girl ? 2 : 1.4}" stroke-linecap="round"/>
      ${girl ? `<path d="M${cx - 12.5 * s} ${cy - 0.5} l${-3.4 * s} -2.4" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>
        <path d="${lashes}" fill="none" stroke="${ink}" stroke-width=".9" stroke-linecap="round"/>` : ''}
      <path d="M${cx - 9 * s} ${cy + 2} Q${cx} ${cy + 6} ${cx + 8 * s} ${cy + 2.5}" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width=".8"/>
      <path d="M${cx - 9 * s} ${cy - 8} Q${cx} ${cy - 12} ${cx + 9 * s} ${cy - 8.6}" fill="none" stroke="${dark(c.skin, 0.3)}" stroke-width=".9" opacity=".8"/>
      <path class="lid" d="${eyeShape(cx, cy, s)}" fill="${c.skin}" opacity="0"/>`;
  }

  function face(c) {
    const girl = c.gender === 'girl';
    const brow = dark(c.hair, 0.05);
    const lip = girl ? '#bf4e66' : mix(dark(c.skin, 0.12), '#b0545a', 0.35);
    const lipDark = dark(lip, 0.22);
    const shape = girl
      ? 'M127 104 C127 74 142 58 160 58 C178 58 193 74 193 104 C193 128 186 144 176 154 C170 160 165 164 160 164 C155 164 150 160 144 154 C134 144 127 128 127 104Z'
      : 'M126 102 C126 72 142 58 160 58 C178 58 194 72 194 102 C194 126 189 142 181 152 C174 160 167 166 160 166 C153 166 146 160 139 152 C131 142 126 126 126 102Z';
    return `
      <ellipse cx="126" cy="112" rx="5" ry="9" fill="${dark(c.skin, 0.08)}"/>
      <ellipse cx="194" cy="112" rx="5" ry="9" fill="${dark(c.skin, 0.08)}"/>
      ${girl ? '<circle cx="125" cy="124" r="2.2" fill="#f4d27a"/><circle cx="195" cy="124" r="2.2" fill="#f4d27a"/>' : ''}
      <path d="${shape}" fill="url(#c-face)"/>
      <path d="M131 124 C134 142 146 156 160 160 C150 152 140 140 136 124Z" fill="${dark(c.skin, 0.25)}" opacity=".22" filter="url(#c-blur)"/>
      <path d="M189 124 C186 142 174 156 160 160 C170 152 180 140 184 124Z" fill="${dark(c.skin, 0.25)}" opacity=".22" filter="url(#c-blur)"/>
      <ellipse cx="150" cy="80" rx="14" ry="7" fill="#fff" opacity=".12" filter="url(#c-blur)"/>
      <ellipse cx="141" cy="124" rx="8" ry="4.5" fill="#ff8a8a" opacity="${girl ? 0.32 : 0.15}" filter="url(#c-blur)"/>
      <ellipse cx="179" cy="124" rx="8" ry="4.5" fill="#ff8a8a" opacity="${girl ? 0.32 : 0.15}" filter="url(#c-blur)"/>
      ${eye(c, 146, EYE_Y, 1)}
      ${eye(c, 174, EYE_Y, -1)}
      <path d="M156 95 Q146 88 133 95.5 Q146 91.5 156 ${girl ? 97.5 : 98.5}Z" fill="${brow}" stroke="${brow}" stroke-width="${girl ? 0.6 : 1.4}" stroke-linejoin="round"/>
      <path d="M164 95 Q174 88 187 95.5 Q174 91.5 164 ${girl ? 97.5 : 98.5}Z" fill="${brow}" stroke="${brow}" stroke-width="${girl ? 0.6 : 1.4}" stroke-linejoin="round"/>
      <path d="M161 104 Q160 116 156 124" fill="none" stroke="${dark(c.skin, 0.3)}" stroke-width="1.3" opacity=".35" filter="url(#c-blur1)"/>
      <path d="M155.5 126 Q160 129.5 164.5 126" fill="none" stroke="${dark(c.skin, 0.42)}" stroke-width="1.1" stroke-linecap="round"/>
      <ellipse cx="160.5" cy="122.5" rx="2.4" ry="1.5" fill="#fff" opacity=".3"/>
      <g class="mouth">
        <path d="M150 139 Q155 135.5 160 137.5 Q165 135.5 170 139 Q165 141 160 141 Q155 141 150 139Z" fill="${lipDark}"/>
        <path d="M151 139.6 Q160 148.5 169 139.6 Q160 142 151 139.6Z" fill="${lip}"/>
        <path d="M150 139 Q160 142.4 170 139" fill="none" stroke="${dark(lip, 0.45)}" stroke-width=".9" stroke-linecap="round"/>
        <path d="M149.5 138.6 q-1 -1.4 -2 -1.2 M170.5 138.6 q1 -1.4 2 -1.2" stroke="${dark(c.skin, 0.4)}" stroke-width=".8" stroke-linecap="round"/>
        <ellipse cx="162" cy="143.6" rx="3.4" ry="1.1" fill="#fff" opacity=".45"/>
      </g>`;
  }

  function hairFront(c, H) {
    const strands = H.strands.map((d) => `<path d="${d}" fill="none" stroke="${light(c.hair, 0.28)}" stroke-width="1.1" opacity=".35" stroke-linecap="round"/>`).join('');
    const darkStrands = H.strands.map((d) => `<path d="${d}" fill="none" stroke="${dark(c.hair, 0.35)}" stroke-width="1.6" opacity=".3" stroke-linecap="round" transform="translate(2 1)"/>`).join('');
    return `
      <path d="${H.front}" fill="url(#c-hair)"/>
      <path d="${H.front}" fill="url(#c-hairShade)"/>
      ${darkStrands}${strands}
      <path d="M134 62 Q160 50 188 64" fill="none" stroke="#fff" stroke-width="5" opacity=".18" stroke-linecap="round" filter="url(#c-blur1)"/>
      ${H.tie ? `<ellipse cx="${H.tie[0]}" cy="${H.tie[1]}" rx="5" ry="7" fill="${dark(c.outfit, 0.1)}"/>` : ''}`;
  }

  function cap() {
    return `
      <g transform="translate(0 2)"><g class="cap-fly">
        <path d="M128 44 L128 58 Q160 70 192 58 L192 44Z" fill="#17151c"/>
        <path d="M128 52 Q160 64 192 52" stroke="#2c2834" stroke-width="2" fill="none"/>
        <path d="M160 18 L212 37 L160 56 L108 37Z" fill="#26222e"/>
        <path d="M160 18 L212 37 L160 56" fill="#1b1922"/>
        <path d="M118 37 L160 21" stroke="#fff" stroke-width="1.6" opacity=".14"/>
        <circle cx="160" cy="37" r="2.8" fill="#e2b448"/>
        <path d="M160 37 Q186 40 196 50 L197 74" stroke="#e2b448" stroke-width="2" fill="none"/>
        <path d="M193 72 L201 72 L203 86 L191 86Z" fill="#e2b448"/>
      </g></g>`;
  }

  // ---------- body ----------
  const DRESS = {
    mesh: {   // black ankle-length gown, spaghetti straps, sheer floral lace midriff
      lace: 'M124 268 L196 268 Q186 296 188 320 L132 320 Q134 296 124 268Z',
      bodice: 'M121 236 Q132 226 146 232 Q153 236 160 242 Q167 236 174 232 Q188 226 199 236 L196 270 L124 270Z',
      skirt: 'M132 318 L188 318 Q198 380 202 450 Q206 560 214 640 Q160 652 106 640 Q114 560 118 450 Q122 380 132 318Z',
      folds: 'M150 330 Q146 480 136 640 M170 330 Q174 480 184 640 M160 330 L160 646',
      straps: 'thin', hem: 640,
    },
    long: {
      bodice: 'M121 236 Q132 228 146 232 Q153 236 160 240 Q167 236 174 232 Q188 228 199 236 L190 318 L130 318Z',
      skirt: 'M130 316 L190 316 Q214 450 230 642 Q160 658 90 642 Q106 450 130 316Z',
      folds: 'M148 330 Q138 480 118 644 M172 330 Q182 480 202 644 M160 330 L160 650',
      straps: 'wide', hem: 642, belt: true,
    },
    balloon: {
      bodice: 'M121 236 Q160 226 199 236 L190 318 L130 318Z',
      skirt: 'M130 316 L190 316 Q232 340 228 396 Q224 426 194 430 Q160 436 126 430 Q96 426 92 396 Q88 340 130 316Z',
      folds: 'M142 322 Q124 380 134 428 M178 322 Q196 380 186 428 M160 324 Q156 380 160 434',
      straps: 'puff', hem: 430, belt: true, bubble: true,
    },
    aline: {
      bodice: 'M121 236 Q132 228 146 232 Q153 236 160 240 Q167 236 174 232 Q188 228 199 236 L190 318 L130 318Z',
      skirt: 'M130 316 L190 316 L222 488 Q160 502 98 488Z',
      folds: 'M148 326 L130 492 M172 326 L190 492 M160 326 L160 498',
      straps: 'wide', hem: 488, belt: true,
    },
    mermaid: {
      bodice: 'M121 236 Q132 226 146 232 Q153 236 160 242 Q167 236 174 232 Q188 226 199 236 L190 318 L130 318Z',
      skirt: 'M130 316 L190 316 Q200 400 186 504 Q210 570 230 644 Q160 660 90 644 Q110 570 134 504 Q120 400 130 316Z',
      folds: 'M150 330 Q146 430 140 504 Q126 570 112 644 M170 330 Q174 430 180 504 Q194 570 208 644',
      straps: 'thin', hem: 644,
    },
  };

  function lacePath(x0, x1, y, dir) {
    let d = '';
    for (let x = x0; x < x1; x += 6) d += `M${x} ${y} a3 3 0 0 ${dir} 6 0 `;
    return d;
  }

  function legs(c) {
    return `
      <path d="M138 340 C136 400 138 460 142 500 C140 560 142 610 146 636 L154 636 C154 610 156 560 156 500 C158 460 158 400 158 340Z" fill="url(#c-limb)"/>
      <path d="M182 340 C184 400 182 460 178 500 C180 560 178 610 174 636 L166 636 C166 610 164 560 164 500 C162 460 162 400 162 340Z" fill="url(#c-limb)"/>
      <ellipse cx="149" cy="500" rx="5" ry="3" fill="${dark(c.skin, 0.2)}" opacity=".25" filter="url(#c-blur1)"/>
      <ellipse cx="171" cy="500" rx="5" ry="3" fill="${dark(c.skin, 0.2)}" opacity=".25" filter="url(#c-blur1)"/>`;
  }

  function heels() {
    return `
      <path d="M143 632 L157 632 L159 646 Q154 660 141 664 Q136 662 139 652Z" fill="#141218"/>
      <path d="M163 632 L177 632 L181 652 Q184 662 179 664 Q166 660 161 646Z" fill="#141218"/>
      <path d="M142 648 L141 668 M178 648 L179 668" stroke="#141218" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M146 638 Q150 640 154 638 M166 638 Q170 640 174 638" stroke="#fff" stroke-width="1" opacity=".25"/>`;
  }

  function girlBody(c) {
    const D = DRESS[c.dress] || DRESS.mesh;
    const o = c.outfit, oShade = dark(o, 0.3), oHi = light(o, 0.25);
    let s = legs(c) + heels();
    // torso skin (neckline, shoulders, and under the lace)
    s += `<path d="M112 214 C116 198 134 192 148 190 L172 190 C186 192 204 198 208 214 C210 232 204 252 200 266 Q190 296 190 322 L130 322 Q130 296 120 266 C116 252 110 232 112 214Z" fill="url(#c-limb)"/>`;
    s += `<path d="M140 204 Q148 208 155 206 M165 206 Q172 208 180 204" stroke="${dark(c.skin, 0.25)}" stroke-width="1" fill="none" opacity=".6" stroke-linecap="round"/>`;
    s += `<ellipse cx="160" cy="292" rx="2" ry="3" fill="${dark(c.skin, 0.3)}" opacity=".35"/>`;
    // skirt
    s += `<path d="${D.skirt}" fill="url(#c-fabric)"/>`;
    s += `<path d="${D.folds}" stroke="${oShade}" stroke-width="2.4" fill="none" opacity=".55" filter="url(#c-blur1)"/>`;
    s += `<path d="${D.folds}" stroke="${oHi}" stroke-width="1" fill="none" opacity=".3" transform="translate(3 0)"/>`;
    if (D.bubble) s += `<path d="M96 404 Q160 424 224 404" stroke="${oShade}" stroke-width="2" fill="none" opacity=".6"/><path d="M104 344 Q118 330 136 326" stroke="${oHi}" stroke-width="3" fill="none" opacity=".45" stroke-linecap="round"/>`;
    // sheer floral lace midriff
    if (D.lace) {
      s += `<path d="${D.lace}" fill="${o}" opacity=".3"/>`;
      s += `<path d="${D.lace}" fill="url(#c-lace)" opacity=".95"/>`;
      s += `<path d="${lacePath(124, 196, 269, 0)}" fill="none" stroke="${o}" stroke-width="1.8"/>`;
      s += `<path d="${lacePath(132, 188, 319, 1)}" fill="none" stroke="${o}" stroke-width="1.8"/>`;
    }
    // bodice with a soft bust shadow and sheen
    s += `<path d="${D.bodice}" fill="url(#c-fabric)"/>`;
    s += `<path d="M128 244 Q140 236 152 242" stroke="${oHi}" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>`;
    s += `<path d="M168 242 Q180 236 192 244" stroke="${oHi}" stroke-width="2" fill="none" opacity=".3" stroke-linecap="round"/>`;
    s += `<path d="M126 262 Q160 270 194 262" stroke="${oShade}" stroke-width="3" fill="none" opacity=".4" filter="url(#c-blur1)"/>`;
    if (D.lace) s += `<path d="${lacePath(122, 198, 236, 1)}" fill="none" stroke="${o}" stroke-width="1.2" opacity=".8"/>`;
    if (D.belt) s += `<path d="M130 312 L190 312 L190 320 L130 320Z" fill="${oShade}"/><path d="M130 313 L190 313" stroke="${oHi}" stroke-width="1" opacity=".4"/>`;
    if (D.straps === 'thin') {
      s += `<path d="M130 234 L134 198 M190 234 L186 198" stroke="${dark(o, 0.2)}" stroke-width="1.5" stroke-linecap="round"/>`;
    } else if (D.straps === 'wide') {
      s += `<path d="M123 236 L128 202 L139 200 L137 234Z M197 236 L192 202 L181 200 L183 234Z" fill="url(#c-fabric)"/>`;
    } else if (D.straps === 'puff') {
      s += `<ellipse cx="117" cy="214" rx="13" ry="11" fill="url(#c-fabric)"/><ellipse cx="203" cy="214" rx="13" ry="11" fill="url(#c-fabric)"/>`;
      s += `<path d="M108 210 Q114 205 122 207 M198 207 Q206 205 212 210" stroke="${oHi}" stroke-width="2" fill="none" opacity=".45"/>`;
    }
    s += `<path d="M148 192 Q160 208 172 192" stroke="#f0c656" stroke-width="1" fill="none"/><circle cx="160" cy="203" r="1.8" fill="#ffd977"/>`;
    return s;
  }

  function boyBody(c) {
    const o = c.outfit, oShade = dark(o, 0.3), oHi = light(o, 0.2);
    const jacket = c.dress !== 'shirt';
    let s = `
      <path d="M130 352 L190 352 L186 640 L166 640 L160 452 L154 640 L134 640Z" fill="${jacket ? '#24222c' : dark(o, 0.1)}"/>
      <path d="M160 452 L160 640" stroke="#000" stroke-opacity=".3" stroke-width="1.5"/>
      <path d="M131 638 L156 638 L158 652 L126 652 Q124 644 131 638Z M164 638 L189 638 L194 644 L194 652 L162 652Z" fill="#141218"/>
      <path d="M114 214 C118 200 134 194 148 192 L172 192 C186 194 202 200 206 214 L206 358 L114 358Z" fill="#f6f3ec"/>
      <path d="M114 214 C118 200 134 194 148 192 L160 210 L152 358 L114 358Z" fill="#000" opacity=".06"/>`;
    if (jacket) {
      s += `<path d="M112 210 C118 198 134 194 148 192 L160 236 L172 192 C186 194 202 198 208 210 L210 362 Q160 372 110 362Z" fill="url(#c-fabric)"/>`;
      s += `<path d="M148 192 L160 236 L152 262 L132 206Z M172 192 L160 236 L168 262 L188 206Z" fill="${oShade}"/>`;
      s += `<path d="M148 192 L160 236 L172 192Z" fill="#f6f3ec"/>`;
      s += `<path d="M156 200 L164 200 L167 252 L160 260 L153 252Z" fill="#c9a03c"/>`;
      s += `<circle cx="160" cy="296" r="2.6" fill="#e2b448"/><circle cx="160" cy="318" r="2.6" fill="#e2b448"/>`;
      s += `<path d="M118 230 Q124 280 120 352" stroke="${oHi}" stroke-width="2" fill="none" opacity=".3"/>`;
    } else {
      s += `<path d="M156 200 L164 200 L167 280 L160 290 L153 280Z" fill="${oShade}"/>`;
      s += `<path d="M136 200 L138 356 M184 200 L182 356" stroke="${o}" stroke-width="5"/>`;
      s += `<path d="M148 192 L160 212 L172 192" stroke="#bdb8ae" stroke-width="1.2" fill="none"/>`;
    }
    return s;
  }

  function arm(c, side) {
    const girl = c.gender === 'girl';
    const left = side === 'left';
    const sleeve = girl ? null : c.dress === 'shirt' ? '#f6f3ec' : c.outfit;
    const shape = left
      ? 'M112 206 C103 224 100 252 100 284 C100 310 104 336 108 356 L117 356 C116 334 114 310 114 288 C116 260 120 236 126 214Z'
      : 'M208 206 C217 224 220 252 220 284 C220 310 216 336 212 356 L203 356 C204 334 206 310 206 288 C204 260 200 236 194 214Z';
    const hx = left ? 112 : 208;
    const hand = `
      <path d="M${hx - 6} 354 Q${hx - 7} 366 ${hx - 3} 372 Q${hx + 1} 376 ${hx + 4} 370 Q${hx + 7} 362 ${hx + 5} 354Z" fill="url(#c-limb)"/>
      <path d="M${hx + (left ? 4 : -4)} 358 q${left ? 4 : -4} 3 ${left ? 3 : -3} 8" stroke="${dark(c.skin, 0.25)}" stroke-width=".9" fill="none" opacity=".6"/>`;
    if (girl) return `<path d="${shape}" fill="url(#c-limb)"/>${hand}`;
    return `<path d="${shape}" fill="${sleeve === '#f6f3ec' ? sleeve : 'url(#c-fabric)'}"/>
      <path d="${left ? 'M104 340 L118 340' : 'M202 340 L216 340'}" stroke="#f6f3ec" stroke-width="4"/>${hand}`;
  }

  function diploma() {
    return `
      <g transform="translate(112 364) rotate(-30)">
        <rect x="-30" y="-6" width="60" height="12" rx="6" fill="#fff6e2"/>
        <rect x="-30" y="-6" width="60" height="5" rx="3" fill="#fff" opacity=".5"/>
        <ellipse cx="-30" cy="0" rx="2.6" ry="6" fill="#e6d6b4"/>
        <rect x="-3.5" y="-7" width="7" height="14" fill="#b3122e"/>
        <path d="M0 7 L-5 17 M0 7 L5 17" stroke="#b3122e" stroke-width="2.6"/>
      </g>`;
  }

  // ---------- render ----------
  let current = null;
  function render(c) {
    current = Object.assign({ eyes: '#4a2a14', dress: 'mesh' }, c);
    if (!HAIR[current.hairStyle]) current.hairStyle = current.gender === 'girl' ? 'bob' : 'short';
    const girl = current.gender === 'girl';
    if (girl && !DRESS[current.dress]) current.dress = 'mesh';
    const H = HAIR[current.hairStyle];
    svg.innerHTML = `${defs(current)}
      <ellipse cx="160" cy="668" rx="62" ry="8" fill="#000" opacity=".3" filter="url(#c-blur)"/>
      <g class="ch-root">
        <g class="ch-body">
          <path d="${H.back}" fill="url(#c-hair)"/>
          <path d="${H.back}" fill="url(#c-hairShade)"/>
          <path d="M151 150 C152 168 150 182 148 194 L172 194 C170 182 168 168 169 150Z" fill="url(#c-limb)"/>
          <path d="M150 150 Q160 174 170 150 L170 166 Q160 182 150 166Z" fill="${dark(current.skin, 0.3)}" opacity=".3" filter="url(#c-blur1)"/>
          ${girl ? girlBody(current) : boyBody(current)}
          ${arm(current, 'left')}
          ${diploma()}
        </g>
        <g class="ch-head">${face(current)}${hairFront(current, H)}${cap()}</g>
        <g class="arm-toss">${arm(current, 'right')}</g>
      </g>`;
    svg.setAttribute('aria-label', 'Your graduate in a graduation cap');
  }

  // ---------- idle life + toss (frame by frame) ----------
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOutBack = (x) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  let tossStart = -1;
  let celebrated = false;
  let nextBlink = performance.now() + 2500;
  const LID_TOP = EYE_Y - 7;

  function loop(now) {
    requestAnimationFrame(loop);
    if (!current || !holder.classList.contains('is-shown')) return;
    const q = (sel) => svg.querySelector(sel);
    const body = q('.ch-body');
    if (!body) return;
    const headG = q('.ch-head'), arm = q('.arm-toss'), root = q('.ch-root'), mouth = q('.mouth'), capEl = q('.cap-fly');
    const t = now / 1000;

    const br = Math.sin(t * 1.7) * 0.005;
    body.setAttribute('transform', `translate(160 664) scale(${(1 + br * 0.5).toFixed(4)} ${(1 + br).toFixed(4)}) translate(-160 -664)`);
    headG.setAttribute('transform', `rotate(${(Math.sin(t * 0.8) * 2).toFixed(2)} 160 170)`);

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

    if (tossStart < 0) return;
    const s = (now - tossStart) / 1000;
    let a = -160 * easeOutBack(clamp01((s - 0.08) / 0.5));
    if (s > 3.3) a = -160 * (1 - easeInOut(clamp01((s - 3.3) / 0.6)));
    arm.setAttribute('transform', `rotate(${a.toFixed(2)} 204 208)`);
    const hop = Math.sin(Math.PI * clamp01((s - 0.25) / 0.7)) * 16;
    root.setAttribute('transform', `translate(0 ${(-hop).toFixed(2)})`);
    const m = 1 + 0.35 * Math.sin(Math.PI * clamp01((s - 0.3) / 3));
    mouth.setAttribute('transform', `translate(160 140) scale(${(1 + (m - 1) * 0.5).toFixed(3)} ${m.toFixed(3)}) translate(-160 -140)`);
    if (s < 0.4) {
      capEl.removeAttribute('transform');
      capEl.removeAttribute('opacity');
    } else if (s < 3.7) {
      const p = easeOut(clamp01((s - 0.4) / 1.7));
      capEl.setAttribute('transform', `translate(${(170 * p).toFixed(1)} ${(-1150 * p).toFixed(1)}) rotate(${(700 * p).toFixed(1)} 160 37)`);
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
