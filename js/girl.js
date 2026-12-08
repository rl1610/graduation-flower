/*
 * "Throw your cap": a graduate (brown skin, shoulder-length dark hair with
 * blue tips, black dress) throws her cap into the air, leaving a trail of
 * sparkles, then petals and caps rain down.
 */
(function () {
  'use strict';

  const overlay = document.getElementById('toss');
  const girl = document.getElementById('girl');
  const button = document.getElementById('celebrate');

  const SKIN = '#8A5638';
  const SKIN_SHADE = '#6E4128';
  const SKIN_LIGHT = '#A26C49';

  function drawGirl() {
    return `
    <defs>
      <linearGradient id="hair" gradientUnits="userSpaceOnUse" x1="0" y1="56" x2="0" y2="224">
        <stop offset="0" stop-color="#1A1311"/>
        <stop offset=".66" stop-color="#1C1515"/>
        <stop offset=".8" stop-color="#1E2F6B"/>
        <stop offset=".9" stop-color="#2F6BE0"/>
        <stop offset="1" stop-color="#5BAEFF"/>
      </linearGradient>
      <linearGradient id="dress" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#0C0A10"/>
        <stop offset=".38" stop-color="#1D1923"/>
        <stop offset=".5" stop-color="#342E3E"/>
        <stop offset=".62" stop-color="#1D1923"/>
        <stop offset="1" stop-color="#0C0A10"/>
      </linearGradient>
      <radialGradient id="face" cx=".42" cy=".4" r=".7">
        <stop offset="0" stop-color="${SKIN_LIGHT}"/>
        <stop offset=".7" stop-color="${SKIN}"/>
        <stop offset="1" stop-color="${SKIN_SHADE}"/>
      </radialGradient>
    </defs>

    <g class="body-bounce">
      <!-- hair behind the head -->
      <g class="hair-sway">
        <path d="M106 100 C100 56 200 56 194 100 C198 140 204 178 204 206
                 C196 222 184 220 176 210 C172 220 162 222 156 214 L144 214
                 C138 222 128 220 124 210 C116 220 104 222 96 206
                 C96 178 102 140 106 100Z" fill="url(#hair)"/>
        <path d="M112 120 C108 150 110 180 106 204" stroke="#3B302C" stroke-width="1.5" fill="none" opacity=".6"/>
        <path d="M188 120 C192 150 190 180 196 204" stroke="#3B302C" stroke-width="1.5" fill="none" opacity=".6"/>
      </g>

      <!-- legs and shoes -->
      <path d="M133 468 L147 468 L145 530 L135 530Z" fill="${SKIN}"/>
      <path d="M153 468 L167 468 L165 530 L155 530Z" fill="${SKIN_SHADE}"/>
      <path d="M128 528 Q140 523 149 530 L149 541 L125 541 Q123 533 128 528Z" fill="#0E0C11"/>
      <path d="M151 530 Q160 523 172 528 Q177 533 175 541 L151 541Z" fill="#0E0C11"/>

      <!-- skirt -->
      <path d="M122 290 L178 290 Q204 380 220 474 Q150 492 80 474 Q96 380 122 290Z" fill="url(#dress)"/>
      <path d="M140 300 Q128 390 114 478" stroke="#2C2735" stroke-width="2" fill="none"/>
      <path d="M160 300 Q172 390 186 478" stroke="#2C2735" stroke-width="2" fill="none"/>
      <path d="M150 300 L150 484" stroke="#26212E" stroke-width="1.5" fill="none"/>
      <g fill="#FFF3D0">
        <circle cx="104" cy="452" r="1.4" opacity=".8"/><circle cx="132" cy="430" r="1.1" opacity=".7"/>
        <circle cx="170" cy="444" r="1.3" opacity=".8"/><circle cx="196" cy="460" r="1.1" opacity=".7"/>
        <circle cx="152" cy="400" r="1" opacity=".6"/><circle cx="118" cy="380" r="1" opacity=".6"/>
        <circle cx="184" cy="372" r="1" opacity=".6"/>
      </g>

      <!-- neck, shoulders, bodice -->
      <path d="M139 140 L161 140 L163 184 L137 184Z" fill="${SKIN_SHADE}"/>
      <path d="M110 210 Q112 188 138 180 L162 180 Q188 188 190 210 Q150 246 110 210 Z" fill="${SKIN}"/>
      <path d="M112 205 Q130 229 150 231 Q170 229 188 205 L186 248 Q182 278 178 294 L122 294 Q118 278 114 248Z" fill="url(#dress)"/>
      <path d="M112 205 L118 186 L127 186 L124 216Z" fill="#17141C"/>
      <path d="M188 205 L182 186 L173 186 L176 216Z" fill="#17141C"/>
      <rect x="121" y="282" width="58" height="9" rx="3" fill="#2B2533"/>
      <!-- a delicate gold necklace -->
      <path d="M140 182 Q150 196 160 182" stroke="#E2B448" stroke-width="1.2" fill="none"/>
      <circle cx="150" cy="193" r="2.2" fill="#F2CE6B"/>

      <!-- left arm holding the rolled degree -->
      <path d="M116 208 Q103 240 105 272 Q107 300 117 318" stroke="${SKIN}" stroke-width="15" stroke-linecap="round" fill="none"/>
      <g transform="translate(119 322) rotate(-28)">
        <rect x="-36" y="-7" width="72" height="14" rx="7" fill="#FFF6E2" stroke="#D9C39A" stroke-width="1.2"/>
        <ellipse cx="-36" cy="0" rx="3" ry="7" fill="#EBDDBF"/>
        <rect x="-5" y="-8" width="10" height="16" fill="#1F2A44"/>
        <path d="M0 8 L-6 20 M0 8 L6 20" stroke="#1F2A44" stroke-width="3"/>
      </g>
      <circle cx="119" cy="322" r="9" fill="${SKIN}"/>

      <!-- head -->
      <ellipse cx="113" cy="112" rx="6" ry="10" fill="${SKIN_SHADE}"/>
      <ellipse cx="187" cy="112" rx="6" ry="10" fill="${SKIN_SHADE}"/>
      <circle cx="113" cy="125" r="3" fill="#E2B448"/>
      <circle cx="187" cy="125" r="3" fill="#E2B448"/>
      <ellipse cx="150" cy="108" rx="37" ry="43" fill="url(#face)"/>

      <!-- face: a big happy smile -->
      <path d="M126 92 Q134 87 142 91" stroke="#1A1311" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M158 91 Q166 87 174 92" stroke="#1A1311" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M126 106 Q134 99 142 106" stroke="#1F1410" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M158 106 Q166 99 174 106" stroke="#1F1410" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M126 106 L121 103 M174 106 L179 103" stroke="#1F1410" stroke-width="2" stroke-linecap="round"/>
      <path d="M150 108 Q146 120 150 123 Q153 124 156 122" stroke="#5E3520" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse cx="128" cy="121" rx="8" ry="5" fill="#D46B5A" opacity=".3"/>
      <ellipse cx="172" cy="121" rx="8" ry="5" fill="#D46B5A" opacity=".3"/>
      <path d="M136 130 Q150 148 164 130 Q150 134 136 130Z" fill="#4A1A1A"/>
      <path d="M139 131 Q150 135 161 131 L160 134 Q150 138 140 134Z" fill="#fff"/>
      <path d="M136 130 Q150 133 164 130" stroke="#7A3434" stroke-width="2" fill="none" stroke-linecap="round"/>

      <!-- hair in front: fringe and side curtains -->
      <g class="hair-sway">
        <path d="M110 106 C106 70 134 58 156 60 C182 62 196 82 192 108
                 C184 92 172 82 156 78 C150 86 136 96 118 100 C114 102 112 104 110 106Z" fill="url(#hair)"/>
        <path d="M110 100 C101 130 103 170 114 200 C116 172 114 136 122 104Z" fill="url(#hair)"/>
        <path d="M190 100 C199 130 197 170 186 200 C184 172 186 136 178 104Z" fill="url(#hair)"/>
        <path d="M140 66 C160 62 178 70 186 86" stroke="#4A3C37" stroke-width="2" fill="none" opacity=".55"/>
      </g>

      <!-- graduation cap (flies away) -->
      <g class="cap-fly" id="capFly">
        <path d="M124 60 L124 74 Q150 86 176 74 L176 60Z" fill="#15131A"/>
        <path d="M150 38 L198 55 L150 72 L102 55Z" fill="#221F2B" stroke="#3A3548" stroke-width="1.5"/>
        <circle cx="150" cy="55" r="3" fill="#E2B448"/>
        <path d="M150 55 Q172 58 180 68 L180 86" stroke="#E2B448" stroke-width="2.2" fill="none"/>
        <path d="M176 84 L184 84 L186 98 L174 98Z" fill="#E2B448"/>
      </g>

      <!-- right arm: swings up to throw the cap -->
      <g class="arm-toss">
        <path d="M186 208 Q198 240 196 272 Q194 300 190 318" stroke="${SKIN}" stroke-width="15" stroke-linecap="round" fill="none"/>
        <circle cx="190" cy="322" r="9.5" fill="${SKIN}"/>
        <path d="M185 318 Q183 326 188 330" stroke="${SKIN_SHADE}" stroke-width="1.5" fill="none"/>
      </g>
    </g>`;
  }

  let timers = [];
  let trail = 0;

  function clear() {
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(trail);
  }

  function leave() {
    clear();
    overlay.classList.add('is-leaving');
    timers.push(setTimeout(() => {
      overlay.hidden = true;
      overlay.classList.remove('is-leaving');
      girl.innerHTML = '';
    }, 600));
  }

  function toss() {
    clear();
    overlay.classList.remove('is-leaving');
    girl.innerHTML = drawGirl(); // fresh copy restarts every animation
    overlay.hidden = false;

    const cap = girl.querySelector('#capFly');
    const start = performance.now();

    // Sparkle trail behind the flying cap.
    const follow = (now) => {
      const t = now - start;
      if (t > 900 && t < 2700) {
        const b = cap.getBoundingClientRect();
        window.magic?.sparkle(b.left + b.width / 2, b.top + b.height / 2, 3, { speed: 1.2, spread: 2 });
      }
      if (t < 2800) trail = requestAnimationFrame(follow);
    };
    trail = requestAnimationFrame(follow);

    timers.push(setTimeout(() => {
      const b = cap.getBoundingClientRect();
      window.magic?.sparkle(b.left + b.width / 2, b.top + b.height / 2, 50, { speed: 3.5, spread: 3 });
    }, 1000));
    timers.push(setTimeout(() => window.celebrate?.(), 1500));
    timers.push(setTimeout(() => {
      window.magic?.sparkle(window.innerWidth / 2, window.innerHeight * 0.25, 80, { speed: 4, spread: 10 });
    }, 2300));
    timers.push(setTimeout(leave, 6500));
  }

  overlay.addEventListener('click', leave);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) leave(); });
  button.addEventListener('click', toss);
})();
