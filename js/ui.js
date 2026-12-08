/*
 * Page controls: the editable name, "Grow it again" and the falling
 * petals / caps used by the celebration.
 */
(function () {
  'use strict';

  const confetti = document.getElementById('confetti');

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

  document.getElementById('replay').addEventListener('click', () => window.bouquet3d?.regrow());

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
})();
