/*
 * Magic layer: twinkling stars, drifting fireflies and sparkle bursts,
 * drawn on one full-screen canvas.
 *
 *   magic.sparkle(x, y, count, { spread, speed, colour })
 *   magic.aroundBouquet(on)   // magic dust drifting around the flowers
 */
(function () {
  'use strict';

  const canvas = document.getElementById('magic');
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1;

  // ---------- pre-drawn sprites ----------
  function glowSprite(rgb, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.18, `rgba(${rgb},0.95)`);
    grad.addColorStop(0.45, `rgba(${rgb},0.28)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function starSprite(rgb, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const m = size / 2;
    g.drawImage(glowSprite(rgb, size), 0, 0, size, size);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    // four-point sparkle
    g.moveTo(m, 0);
    g.quadraticCurveTo(m + size * 0.06, m - size * 0.06, size, m);
    g.quadraticCurveTo(m + size * 0.06, m + size * 0.06, m, size);
    g.quadraticCurveTo(m - size * 0.06, m + size * 0.06, 0, m);
    g.quadraticCurveTo(m - size * 0.06, m - size * 0.06, m, 0);
    g.fill();
    return c;
  }

  const SPRITES = {
    gold: glowSprite('255,206,92', 64),
    warm: glowSprite('255,170,70', 64),
    mint: glowSprite('150,255,220', 64),
    lilac: glowSprite('205,170,255', 64),
    starGold: starSprite('255,214,120', 64),
    starWhite: starSprite('230,220,255', 64),
    starBlue: starSprite('120,180,255', 64),
  };

  // ---------- particles ----------
  const stars = [];
  const flies = [];
  const sparks = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function seed() {
    stars.length = 0;
    flies.length = 0;
    // The 3D scene draws its own stars and fireflies.
    if (document.body.dataset.scene === '3d') return;
    const nStars = Math.round((W * H) / 9000);
    for (let i = 0; i < nStars; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.85,
        r: 0.4 + Math.random() * 1.3,
        p: Math.random() * Math.PI * 2,
        s: 0.6 + Math.random() * 1.8,
      });
    }
    const nFlies = reduce ? 10 : Math.round(Math.min(60, (W * H) / 26000));
    const kinds = ['gold', 'gold', 'warm', 'mint', 'lilac'];
    for (let i = 0; i < nFlies; i++) {
      flies.push({
        x: Math.random() * W,
        y: Math.random() * H,
        size: 8 + Math.random() * 16,
        a: Math.random() * Math.PI * 2,
        v: 0.15 + Math.random() * 0.35,
        p: Math.random() * Math.PI * 2,
        kind: kinds[i % kinds.length],
      });
    }
  }

  function sparkle(x, y, count, opts) {
    const o = Object.assign({ spread: 1, speed: 2.4, colour: null, up: 0 }, opts || {});
    const kinds = ['starGold', 'starGold', 'starWhite', 'gold', 'starBlue'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random()) * o.speed;
      sparks.push({
        x: x + (Math.random() - 0.5) * 10 * o.spread,
        y: y + (Math.random() - 0.5) * 10 * o.spread,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - o.up,
        life: 1,
        decay: 0.008 + Math.random() * 0.018,
        size: 8 + Math.random() * 18,
        rot: Math.random() * Math.PI,
        kind: o.colour || kinds[i % kinds.length],
      });
    }
    if (sparks.length > 900) sparks.splice(0, sparks.length - 900);
  }

  // Magic dust drifting up around the bouquet.
  let dustOn = false;
  let dustTimer = 0;
  function aroundBouquet(on) { dustOn = on; }

  function dust(t) {
    if (!dustOn || reduce) return;
    if (t - dustTimer < 70) return;
    dustTimer = t;
    const el = document.getElementById('bouquet');
    if (!el) return;
    const b = el.getBoundingClientRect();
    if (b.bottom < 0 || b.top > H) return;
    // Spawn near the flower heads (upper 60 % of the bouquet).
    const x = b.left + b.width * (0.12 + Math.random() * 0.76);
    const y = b.top + b.height * (0.08 + Math.random() * 0.5);
    sparks.push({
      x, y,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -0.25 - Math.random() * 0.5,
      life: 1,
      decay: 0.006 + Math.random() * 0.008,
      size: 6 + Math.random() * 12,
      rot: Math.random() * Math.PI,
      kind: Math.random() < 0.6 ? 'starGold' : (Math.random() < 0.5 ? 'gold' : 'starWhite'),
    });
  }

  // ---------- loop ----------
  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    // Stars
    for (const s of stars) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.001 * s.s + s.p));
      ctx.globalAlpha = tw * 0.9;
      ctx.fillStyle = '#fff6e0';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fireflies
    for (const f of flies) {
      f.a += (Math.random() - 0.5) * 0.12;
      f.x += Math.cos(f.a) * f.v;
      f.y += Math.sin(f.a) * f.v - 0.05;
      if (f.x < -20) f.x = W + 20; if (f.x > W + 20) f.x = -20;
      if (f.y < -20) f.y = H + 20; if (f.y > H + 20) f.y = -20;
      const glow = 0.25 + 0.75 * Math.pow(Math.abs(Math.sin(t * 0.0012 + f.p)), 3);
      ctx.globalAlpha = glow;
      const s = f.size * (0.8 + glow * 0.4);
      ctx.drawImage(SPRITES[f.kind], f.x - s / 2, f.y - s / 2, s, s);
    }

    // Sparkles
    dust(t);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.012;
      p.life -= p.decay;
      p.rot += 0.02;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.life * 1.4);
      const s = p.size * (0.5 + p.life * 0.5);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.drawImage(SPRITES[p.kind], -s / 2, -s / 2, s, s);
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);

  window.magic = { sparkle, aroundBouquet };
})();
