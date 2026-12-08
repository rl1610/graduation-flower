/*
 * The graduate, in a Barbie-movie style: doll proportions, big sparkly
 * eyes, a big smile, glossy voluminous hair (sleek, wavy or curly) and
 * soft shading. The lace gown has a sheer floral lace (dentelle) panel.
 *
 *   character.render({ gender, skin, eyes, hairStyle, hair, tips, dress, outfit })
 *   character.show(true / false)
 *   character.toss()      // throws the cap (also on tap)
 *
 * The hair behind the body moves together with the head, so the head and
 * hair always stay one shape. Blinking, breathing, the head tilt and the
 * toss are animated with JavaScript so they work the same in every browser.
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

  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const circle = (x, y, r) => `M${(x - r).toFixed(1)} ${y.toFixed(1)} a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0 a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z `;

  // ---------- hair ----------
  // crown: covers the whole top of the head down to a side-swept hairline,
  // so there is always hair under the cap.
  const CROWN = 'M117 106 C110 64 134 38 160 38 C188 38 212 62 203 106 C199 90 190 80 178 74 C170 71 162 71 156 72 C146 76 134 84 126 96 C122 100 119 103 117 106Z';
  const FRINGE = 'M156 42 C140 52 130 70 127 94 C140 78 158 70 182 68 C174 56 166 46 156 42Z';
  const SIDES = (end) =>
    ` M150 46 C128 50 116 72 117 102 C115 140 113 ${end - 30} 108 ${end} Q118 ${end + 8} 127 ${end} C126 ${end - 30} 128 142 132 114 C136 90 144 70 158 57Z` +
    ` M150 46 C176 48 202 64 203 98 C205 136 207 ${end - 30} 212 ${end} Q202 ${end + 8} 193 ${end} C192 ${end - 30} 189 142 186 114 C182 90 172 70 148 58Z`;

  function curly() {
    seed = 11;
    let back = '', front = '', curls = [];
    // big cloud of curls behind
    for (let y = 70; y <= 300; y += 18) {
      const half = y < 110 ? 40 + (y - 70) * 0.6 : 64 - Math.max(0, y - 250) * 0.25;
      for (let x = 160 - half; x <= 160 + half; x += 17) {
        back += circle(x + (rand() - 0.5) * 6, y + (rand() - 0.5) * 6, 15 + rand() * 6);
      }
    }
    // curls round the crown
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI * (1.08 + (k / 10) * 0.84);
      const x = 160 + Math.cos(a) * 48, y = 100 + Math.sin(a) * 58;
      front += circle(x, y, 12 + rand() * 3);
      curls.push([x, y, 12]);
    }
    // ringlets framing the face
    for (let y = 104; y <= 250; y += 16) {
      [[116, 1], [204, -1]].forEach(([x, s]) => {
        const xx = x + (rand() - 0.5) * 5 - s * Math.max(0, (y - 180) * 0.08);
        const r = 10 + rand() * 3;
        front += circle(xx, y, r);
        curls.push([xx, y, r]);
      });
    }
    return {
      back,
      front: CROWN + ' ' + front,
      strands: curls.map(([x, y, r]) => `M${(x - r * 0.55).toFixed(1)} ${(y + r * 0.1).toFixed(1)} a${(r * 0.5).toFixed(1)} ${(r * 0.5).toFixed(1)} 0 1 1 ${(r * 0.7).toFixed(1)} ${(r * 0.35).toFixed(1)}`),
      bottom: 316,
      curlyStrands: true,
    };
  }

  const HAIR = {
    bob: {
      back: 'M116 100 C108 58 134 36 160 36 C188 36 212 58 204 100 C208 134 214 172 216 208 Q200 218 184 210 L136 210 Q120 218 104 208 C106 172 112 134 116 100Z',
      front: CROWN + SIDES(207) + ' ' + FRINGE,
      strands: ['M124 110 C121 150 118 180 113 204', 'M130 96 C126 140 125 176 121 205', 'M196 110 C199 150 202 180 207 204', 'M190 96 C194 140 195 176 199 205', 'M150 56 C140 64 134 76 131 90', 'M170 46 C182 52 192 64 196 80'],
      bottom: 216,
    },
    long: {
      back: 'M116 100 C108 58 134 36 160 36 C188 36 212 58 204 100 C212 160 222 250 224 340 Q206 356 186 346 L134 346 Q114 356 96 340 C98 250 108 160 116 100Z',
      front: CROWN + SIDES(330) + ' ' + FRINGE,
      strands: ['M124 110 C120 180 120 260 123 328', 'M196 110 C200 180 200 260 197 328', 'M130 120 C128 200 127 270 129 330', 'M190 120 C192 200 193 270 191 330', 'M170 46 C182 52 192 64 196 80'],
      bottom: 352,
    },
    waves: {
      back: 'M116 100 C108 58 134 36 160 36 C188 36 212 58 204 100 C218 140 230 190 220 230 C232 270 226 310 218 340 Q198 358 178 346 L142 346 Q122 358 102 340 C94 310 88 270 100 230 C90 190 102 140 116 100Z',
      front: CROWN + ' ' + FRINGE +
        ' M150 46 C128 50 116 72 117 102 C108 140 122 170 112 204 C104 240 124 270 114 310 Q124 326 134 314 C140 280 122 246 130 214 C138 176 124 146 132 114 C136 90 144 70 158 57Z' +
        ' M150 46 C176 48 202 64 203 98 C212 140 198 170 208 204 C216 240 196 270 206 310 Q196 326 186 314 C180 280 198 246 190 214 C182 176 196 146 186 114 C182 90 172 70 148 58Z',
      strands: ['M122 120 C116 150 126 176 118 204 C112 236 128 262 120 300', 'M198 120 C204 150 194 176 202 204 C208 236 192 262 200 300', 'M128 130 C124 160 132 186 126 214 C120 246 134 270 128 304', 'M192 130 C196 160 188 186 194 214 C200 246 186 270 192 304'],
      bottom: 350,
    },
    curly: curly(),
    ponytail: {
      back: 'M116 100 C108 58 134 36 160 36 C188 36 212 58 204 100 C206 118 204 134 200 144 L120 144 C116 134 114 118 116 100Z' +
        ' M196 64 C228 78 234 130 228 190 C224 240 216 290 208 330 Q200 338 194 326 C198 280 204 230 204 186 C204 130 196 96 186 76Z',
      front: CROWN + ' ' + FRINGE +
        ' M150 46 C130 50 120 68 118 96 C120 112 122 126 122 138 L128 138 C128 114 134 84 158 60Z' +
        ' M150 46 C174 48 198 62 202 92 C200 110 198 124 198 138 L192 138 C192 114 186 84 150 60Z',
      strands: ['M206 90 C216 150 214 230 204 320', 'M200 100 C208 160 206 240 200 320', 'M170 46 C182 52 192 64 196 80'],
      bottom: 336,
      tie: [196, 70],
    },
    short: {
      back: 'M118 100 C112 58 136 40 160 40 C184 40 208 58 202 100 L200 124 L120 124Z',
      front: 'M117 102 C112 60 136 40 162 40 C188 40 208 60 203 102 C198 88 190 80 180 76 C164 84 142 84 128 80 C122 86 119 94 117 102Z' +
        ' M118 98 L120 122 L126 118 L125 100Z M202 98 L200 122 L194 118 L195 100Z',
      strands: ['M136 70 C146 64 160 62 176 66', 'M130 78 C146 72 166 72 186 76'],
      bottom: 124,
    },
    quiff: {
      back: 'M118 100 C112 58 136 38 160 38 C184 38 208 58 202 100 L200 126 L120 126Z',
      front: 'M117 102 C110 56 132 30 160 30 C192 30 212 54 203 102 C198 86 188 76 176 72 C160 78 140 78 126 76 C121 84 119 92 117 102Z' +
        ' M118 98 L120 124 L126 120 L125 100Z M202 98 L200 124 L194 120 L195 100Z',
      strands: ['M132 62 C146 46 168 42 188 54', 'M128 70 C146 58 170 56 192 68'],
      bottom: 126,
    },
  };

  // ---------- eyes ----------
  const EYE_Y = 108;
  const EYE_X = [143, 177];

  function eyeShape(cx, cy, s) {
    return `M${cx - 12 * s} ${cy - 1} Q${cx - 6 * s} ${cy - 9.6} ${cx + 2 * s} ${cy - 9} Q${cx + 9 * s} ${cy - 8} ${cx + 11.5 * s} ${cy + 0.5}` +
      ` Q${cx + 6 * s} ${cy + 7} ${cx} ${cy + 7} Q${cx - 7 * s} ${cy + 7} ${cx - 12 * s} ${cy - 1}Z`;
  }

  const MOUTH_OPEN = 'M148 137 Q160 151 172 137 Q160 140.5 148 137Z';

  function defs(c) {
    const H = HAIR[c.hairStyle];
    const tipStart = c.tips && c.tips !== 'none' ? 0.7 : 1;
    const o = c.outfit;
    const laceInk = dark(o, 0.12);
    return `
    <defs>
      <linearGradient id="c-hair" gradientUnits="userSpaceOnUse" x1="0" y1="34" x2="0" y2="${H.bottom}">
        <stop offset="0" stop-color="${light(c.hair, 0.14)}"/>
        <stop offset=".28" stop-color="${c.hair}"/>
        <stop offset="${tipStart}" stop-color="${dark(c.hair, 0.08)}"/>
        ${tipStart < 1 ? `<stop offset="${Math.min(1, tipStart + 0.16)}" stop-color="${c.tips}"/><stop offset="1" stop-color="${light(c.tips, 0.3)}"/>` : ''}
      </linearGradient>
      <linearGradient id="c-hairShade" gradientUnits="userSpaceOnUse" x1="96" y1="0" x2="224" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity=".32"/>
        <stop offset=".3" stop-color="#000" stop-opacity="0"/>
        <stop offset=".7" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".32"/>
      </linearGradient>
      <radialGradient id="c-face" cx=".45" cy=".38" r=".7">
        <stop offset="0" stop-color="${light(c.skin, 0.13)}"/>
        <stop offset=".65" stop-color="${c.skin}"/>
        <stop offset="1" stop-color="${dark(c.skin, 0.15)}"/>
      </radialGradient>
      <linearGradient id="c-limb" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${dark(c.skin, 0.14)}"/>
        <stop offset=".5" stop-color="${light(c.skin, 0.08)}"/>
        <stop offset="1" stop-color="${dark(c.skin, 0.2)}"/>
      </linearGradient>
      <radialGradient id="c-iris" cx=".5" cy=".62" r=".6">
        <stop offset="0" stop-color="${light(c.eyes, 0.45)}"/>
        <stop offset=".55" stop-color="${c.eyes}"/>
        <stop offset="1" stop-color="${dark(c.eyes, 0.55)}"/>
      </radialGradient>
      <linearGradient id="c-fabric" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${dark(o, 0.35)}"/>
        <stop offset=".35" stop-color="${o}"/>
        <stop offset=".5" stop-color="${light(o, 0.14)}"/>
        <stop offset=".65" stop-color="${o}"/>
        <stop offset="1" stop-color="${dark(o, 0.4)}"/>
      </linearGradient>
      <pattern id="c-lace" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M0 8 Q4 3.5 8 8 Q12 12.5 16 8 M8 0 Q3.5 4 8 8 Q12.5 12 8 16" fill="none" stroke="${laceInk}" stroke-width=".7"/>
        <g transform="translate(8 8)" fill="${laceInk}">
          ${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-2.6" rx="1.3" ry="2.3" transform="rotate(${a})"/>`).join('')}
          <circle r="1.1" fill="${light(o, 0.2)}"/>
        </g>
        <circle cx="0" cy="0" r=".9" fill="${laceInk}"/><circle cx="16" cy="0" r=".9" fill="${laceInk}"/>
        <circle cx="0" cy="16" r=".9" fill="${laceInk}"/><circle cx="16" cy="16" r=".9" fill="${laceInk}"/>
      </pattern>
      <filter id="c-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
      <filter id="c-blur1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1"/></filter>
      <clipPath id="c-eyeL"><path d="${eyeShape(EYE_X[0], EYE_Y, 1)}"/></clipPath>
      <clipPath id="c-eyeR"><path d="${eyeShape(EYE_X[1], EYE_Y, -1)}"/></clipPath>
      <clipPath id="c-mouth"><path d="${MOUTH_OPEN}"/></clipPath>
    </defs>`;
  }

  function eye(c, cx, cy, s) {
    const girl = c.gender === 'girl';
    const ink = '#22140f';
    const id = s > 0 ? 'L' : 'R';
    let lashes = '';
    if (girl) {
      for (let k = 0; k < 7; k++) {
        const t = k / 6;
        const x = cx - 12 * s + t * 16 * s, y = cy - 1 - Math.sin(t * Math.PI * 0.9 + 0.2) * 8.8;
        const len = 1.2 - t * 0.7;
        lashes += `M${x.toFixed(1)} ${y.toFixed(1)} q${(-2.4 * s * len).toFixed(1)} -2.6 ${(-4 * s * len - 0.6 * s).toFixed(1)} -3.6 `;
      }
    }
    return `
      <ellipse cx="${cx}" cy="${cy - 9}" rx="13" ry="5.5" fill="${girl ? '#b0607a' : dark(c.skin, 0.25)}" opacity="${girl ? 0.3 : 0.15}" filter="url(#c-blur)"/>
      <path d="${eyeShape(cx, cy, s)}" fill="#fdfbfa"/>
      <g clip-path="url(#c-eye${id})">
        <circle cx="${cx}" cy="${cy + 0.5}" r="7.2" fill="url(#c-iris)"/>
        <circle cx="${cx}" cy="${cy + 0.5}" r="7.2" fill="none" stroke="${dark(c.eyes, 0.55)}" stroke-width=".9"/>
        <circle cx="${cx}" cy="${cy + 0.5}" r="3.3" fill="#0f0806"/>
        <ellipse cx="${cx + 2.4 * s}" cy="${cy - 2.4}" rx="2.4" ry="2.8" fill="#fff"/>
        <circle cx="${cx - 2.6 * s}" cy="${cy + 3}" r="1" fill="#fff" opacity=".85"/>
        <circle cx="${cx + 3.8 * s}" cy="${cy + 2.6}" r=".6" fill="#fff" opacity=".7"/>
        <path d="${eyeShape(cx, cy, s)}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="3.4" transform="translate(0 -1.6)"/>
      </g>
      <path d="M${cx - 12.5 * s} ${cy - 0.5} Q${cx - 6 * s} ${cy - 10.6} ${cx + 2 * s} ${cy - 9.8} Q${cx + 9 * s} ${cy - 8.4} ${cx + 12 * s} ${cy}"
        fill="none" stroke="${ink}" stroke-width="${girl ? 2.2 : 1.5}" stroke-linecap="round"/>
      ${girl ? `<path d="M${cx - 12.5 * s} ${cy - 0.5} l${-3.6 * s} -2.6" stroke="${ink}" stroke-width="1.7" stroke-linecap="round"/>
        <path d="${lashes}" fill="none" stroke="${ink}" stroke-width=".95" stroke-linecap="round"/>` : ''}
      <path d="M${cx - 10 * s} ${cy + 2.5} Q${cx} ${cy + 8} ${cx + 9 * s} ${cy + 3}" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width=".8"/>
      <path d="M${cx - 10 * s} ${cy - 11} Q${cx} ${cy - 15} ${cx + 10 * s} ${cy - 11.4}" fill="none" stroke="${dark(c.skin, 0.3)}" stroke-width=".9" opacity=".8"/>
      <path class="lid" d="${eyeShape(cx, cy, s)}" fill="${c.skin}" opacity="0"/>`;
  }

  function face(c) {
    const girl = c.gender === 'girl';
    const brow = dark(c.hair, 0.05);
    const lip = girl ? '#d0587a' : mix(dark(c.skin, 0.1), '#b05a60', 0.35);
    const lipDark = dark(lip, 0.18);
    const shape = girl
      ? 'M127 104 C127 72 142 58 160 58 C178 58 193 72 193 104 C193 128 187 145 177 155 C171 161 166 165 160 165 C154 165 149 161 143 155 C133 145 127 128 127 104Z'
      : 'M126 102 C126 72 142 58 160 58 C178 58 194 72 194 102 C194 126 189 142 181 152 C174 160 167 166 160 166 C153 166 146 160 139 152 C131 142 126 126 126 102Z';
    const browW = girl ? 0.6 : 1.4;
    return `
      <ellipse cx="126" cy="112" rx="5" ry="9" fill="${dark(c.skin, 0.08)}"/>
      <ellipse cx="194" cy="112" rx="5" ry="9" fill="${dark(c.skin, 0.08)}"/>
      ${girl ? '<circle cx="125" cy="124" r="2.4" fill="#f4d27a"/><circle cx="195" cy="124" r="2.4" fill="#f4d27a"/>' : ''}
      <path d="${shape}" fill="url(#c-face)"/>
      <path d="M131 124 C134 142 146 156 160 160 C150 152 140 140 136 124Z" fill="${dark(c.skin, 0.25)}" opacity=".2" filter="url(#c-blur)"/>
      <path d="M189 124 C186 142 174 156 160 160 C170 152 180 140 184 124Z" fill="${dark(c.skin, 0.25)}" opacity=".2" filter="url(#c-blur)"/>
      <ellipse cx="150" cy="82" rx="14" ry="7" fill="#fff" opacity=".12" filter="url(#c-blur)"/>
      <ellipse cx="138" cy="126" rx="9" ry="5" fill="#ff7f95" opacity="${girl ? 0.38 : 0.15}" filter="url(#c-blur)"/>
      <ellipse cx="182" cy="126" rx="9" ry="5" fill="#ff7f95" opacity="${girl ? 0.38 : 0.15}" filter="url(#c-blur)"/>
      ${eye(c, EYE_X[0], EYE_Y, 1)}
      ${eye(c, EYE_X[1], EYE_Y, -1)}
      <path d="M155 93 Q144 84 130 92 Q144 88 155 ${girl ? 95.5 : 96.5}Z" fill="${brow}" stroke="${brow}" stroke-width="${browW}" stroke-linejoin="round"/>
      <path d="M165 93 Q176 84 190 92 Q176 88 165 ${girl ? 95.5 : 96.5}Z" fill="${brow}" stroke="${brow}" stroke-width="${browW}" stroke-linejoin="round"/>
      <path d="M161 106 Q160 117 156.5 123" fill="none" stroke="${dark(c.skin, 0.3)}" stroke-width="1.3" opacity=".35" filter="url(#c-blur1)"/>
      <path d="M156 125 Q160 128 164 125" fill="none" stroke="${dark(c.skin, 0.42)}" stroke-width="1.1" stroke-linecap="round"/>
      <ellipse cx="160.5" cy="121.5" rx="2.3" ry="1.4" fill="#fff" opacity=".32"/>
      <g class="mouth">
        <path d="${MOUTH_OPEN}" fill="#5a1a26"/>
        <g clip-path="url(#c-mouth)">
          <path d="M148 137 Q160 141.5 172 137 L172 141.2 Q160 145.6 148 141.2Z" fill="#fffdf8"/>
          <ellipse cx="160" cy="148" rx="6.5" ry="2.6" fill="#d96a80"/>
        </g>
        <path d="M146.5 136.6 Q152.5 132.4 160 134.4 Q167.5 132.4 173.5 136.6 Q160 139.2 146.5 136.6Z" fill="${lipDark}"/>
        <path d="M148 137.6 Q160 151 172 137.6 Q160 155.6 148 137.6Z" fill="${lip}"/>
        <ellipse cx="163" cy="152.6" rx="3.4" ry=".9" fill="#fff" opacity=".5"/>
        <path d="M145.8 136.2 q-1.6 -1.6 -3 -1.2 M174.2 136.2 q1.6 -1.6 3 -1.2" stroke="${dark(c.skin, 0.38)}" stroke-width=".9" stroke-linecap="round" fill="none"/>
      </g>`;
  }

  function hairFront(c, H) {
    const w = H.curlyStrands ? 1.2 : 1.1;
    const strands = H.strands.map((d) => `<path d="${d}" fill="none" stroke="${light(c.hair, 0.3)}" stroke-width="${w}" opacity=".4" stroke-linecap="round"/>`).join('');
    const darkStrands = H.curlyStrands ? '' : H.strands.map((d) => `<path d="${d}" fill="none" stroke="${dark(c.hair, 0.35)}" stroke-width="1.6" opacity=".3" stroke-linecap="round" transform="translate(2 1)"/>`).join('');
    return `
      <path d="${H.front}" fill="url(#c-hair)"/>
      <path d="${H.front}" fill="url(#c-hairShade)"/>
      ${darkStrands}${strands}
      <path d="M152 44 Q149 56 152 70" stroke="${dark(c.hair, 0.4)}" stroke-width="1" fill="none" opacity=".5"/>
      <path d="M132 58 Q160 44 190 60" fill="none" stroke="#fff" stroke-width="5" opacity=".2" stroke-linecap="round" filter="url(#c-blur1)"/>
      ${H.tie ? `<ellipse cx="${H.tie[0]}" cy="${H.tie[1]}" rx="5" ry="7" fill="${dark(c.outfit, 0.1)}"/>` : ''}`;
  }

  function cap() {
    return `
      <g transform="translate(0 -2)"><g class="cap-fly">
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
      <path d="M143 632 L157 632 L159 646 Q154 660 141 664 Q136 662 139 652Z" fill="#141218"/>
      <path d="M163 632 L177 632 L181 652 Q184 662 179 664 Q166 660 161 646Z" fill="#141218"/>
      <path d="M142 648 L141 668 M178 648 L179 668" stroke="#141218" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M146 638 Q150 640 154 638 M166 638 Q170 640 174 638" stroke="#fff" stroke-width="1" opacity=".25"/>`;
  }

  function girlBody(c) {
    const D = DRESS[c.dress] || DRESS.mesh;
    const o = c.outfit, oShade = dark(o, 0.3), oHi = light(o, 0.25);
    let s = legs(c);
    s += `<path d="M112 214 C116 198 134 192 148 190 L172 190 C186 192 204 198 208 214 C210 232 204 252 200 266 Q190 296 190 322 L130 322 Q130 296 120 266 C116 252 110 232 112 214Z" fill="url(#c-limb)"/>`;
    s += `<path d="M140 204 Q148 208 155 206 M165 206 Q172 208 180 204" stroke="${dark(c.skin, 0.25)}" stroke-width="1" fill="none" opacity=".6" stroke-linecap="round"/>`;
    s += `<ellipse cx="160" cy="292" rx="2" ry="3" fill="${dark(c.skin, 0.3)}" opacity=".35"/>`;
    s += `<path d="${D.skirt}" fill="url(#c-fabric)"/>`;
    s += `<path d="${D.folds}" stroke="${oShade}" stroke-width="2.4" fill="none" opacity=".55" filter="url(#c-blur1)"/>`;
    s += `<path d="${D.folds}" stroke="${oHi}" stroke-width="1" fill="none" opacity=".3" transform="translate(3 0)"/>`;
    if (D.bubble) s += `<path d="M96 404 Q160 424 224 404" stroke="${oShade}" stroke-width="2" fill="none" opacity=".6"/><path d="M104 344 Q118 330 136 326" stroke="${oHi}" stroke-width="3" fill="none" opacity=".45" stroke-linecap="round"/>`;
    if (D.lace) {
      s += `<path d="${D.lace}" fill="${o}" opacity=".3"/>`;
      s += `<path d="${D.lace}" fill="url(#c-lace)" opacity=".95"/>`;
      s += `<path d="${lacePath(124, 196, 269, 0)}" fill="none" stroke="${o}" stroke-width="1.8"/>`;
      s += `<path d="${lacePath(132, 188, 319, 1)}" fill="none" stroke="${o}" stroke-width="1.8"/>`;
    }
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
    const sleeve = c.dress === 'shirt' ? '#f6f3ec' : 'url(#c-fabric)';
    const shape = left
      ? 'M112 206 C103 224 100 252 100 284 C100 310 104 336 108 356 L117 356 C116 334 114 310 114 288 C116 260 120 236 126 214Z'
      : 'M208 206 C217 224 220 252 220 284 C220 310 216 336 212 356 L203 356 C204 334 206 310 206 288 C204 260 200 236 194 214Z';
    const hx = left ? 112 : 208;
    const hand = `
      <path d="M${hx - 6} 354 Q${hx - 7} 366 ${hx - 3} 372 Q${hx + 1} 376 ${hx + 4} 370 Q${hx + 7} 362 ${hx + 5} 354Z" fill="url(#c-limb)"/>
      <path d="M${hx + (left ? 4 : -4)} 358 q${left ? 4 : -4} 3 ${left ? 3 : -3} 8" stroke="${dark(c.skin, 0.25)}" stroke-width=".9" fill="none" opacity=".6"/>`;
    if (girl) return `<path d="${shape}" fill="url(#c-limb)"/>${hand}`;
    return `<path d="${shape}" fill="${sleeve}"/>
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
        <g class="ch-hairback">
          <path d="${H.back}" fill="url(#c-hair)"/>
          <path d="${H.back}" fill="url(#c-hairShade)"/>
        </g>
        <g class="ch-body">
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
  const LID_TOP = EYE_Y - 9.6;

  function loop(now) {
    requestAnimationFrame(loop);
    if (!current || !holder.classList.contains('is-shown')) return;
    const q = (sel) => svg.querySelector(sel);
    const body = q('.ch-body');
    if (!body) return;
    const headG = q('.ch-head'), hairBack = q('.ch-hairback'), arm = q('.arm-toss');
    const root = q('.ch-root'), mouth = q('.mouth'), capEl = q('.cap-fly');
    const t = now / 1000;

    // breathing; head and the hair behind it tilt together as one
    const br = Math.sin(t * 1.7) * 0.005;
    body.setAttribute('transform', `translate(160 664) scale(${(1 + br * 0.5).toFixed(4)} ${(1 + br).toFixed(4)}) translate(-160 -664)`);
    const tilt = `rotate(${(Math.sin(t * 0.8) * 2).toFixed(2)} 160 170)`;
    headG.setAttribute('transform', tilt);
    hairBack.setAttribute('transform', tilt);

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
    const m = 1 + 0.22 * Math.sin(Math.PI * clamp01((s - 0.3) / 3));
    mouth.setAttribute('transform', `translate(160 136) scale(${(1 + (m - 1) * 0.6).toFixed(3)} ${m.toFixed(3)}) translate(-160 -136)`);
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
