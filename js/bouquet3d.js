/*
 * The 3D bouquet (Three.js), built from the flowers the user picks.
 *
 *   bouquet3d.setFlowers(['sunflower', 'rose:#b0102a', 'lily:#f07aa6', ...])
 *   bouquet3d.petalRain()           // real petals fall
 *   bouquet3d.setPaper('#c3925f')   bouquet3d.setRibbon('#1d2a5c')
 *   bouquet3d.setLights(true)       bouquet3d.setFillers({ babys, euca })
 *   bouquet3d.setView({ x, y })     // shift the picture (px) to make room for panels
 *   bouquet3d.regrow()
 *
 * Loaded as a normal script that imports Three.js through the import map,
 * so it also works when index.html is opened straight from the disk.
 */
(async function () {
  'use strict';

  const canvas = document.getElementById('scene3d');
  const loading = document.getElementById('loading');

  let THREE, OrbitControls, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, AsciiEffect;
  try {
    THREE = await import('three');
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
    ({ EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js'));
    ({ RenderPass } = await import('three/addons/postprocessing/RenderPass.js'));
    ({ UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js'));
    ({ OutputPass } = await import('three/addons/postprocessing/OutputPass.js'));
    ({ AsciiEffect } = await import('three/addons/effects/AsciiEffect.js'));
  } catch (e) {
    loading.textContent = 'The 3D bouquet needs an internet connection to load. Please connect and refresh.';
    loading.classList.add('is-error');
    return;
  }

  const V3 = THREE.Vector3;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, t) => a + (b - a) * t;
    const easeOut = (x) => 1 - Math.pow(1 - x, 3);

  let seed = 20260;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------------------------------------------------------------------
  // Renderer, scene, camera
  // ---------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 300);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minPolarAngle = Math.PI * 0.2;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.35;

  // ---------------------------------------------------------------------
  // Canvas textures
  // ---------------------------------------------------------------------
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  }
  function colourTex(c, repeat) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function skyTexture() {
    const [c, g] = makeCanvas(16, 512);
    const grd = g.createLinearGradient(0, 0, 0, 512);
    grd.addColorStop(0, '#070519');
    grd.addColorStop(0.45, '#1c1245');
    grd.addColorStop(0.75, '#3a2468');
    grd.addColorStop(1, '#5b3577');
    g.fillStyle = grd; g.fillRect(0, 0, 16, 512);
    return colourTex(c);
  }

  function glowTexture(inner, outer) {
    const [c, g] = makeCanvas(128, 128);
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.25, outer);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    return colourTex(c);
  }

  function veins(g, rgba, n) {
    for (let i = 0; i < n; i++) {
      const x = 8 + i * (112 / n) + rand() * 4;
      g.strokeStyle = `${rgba}${0.12 + rand() * 0.14})`;
      g.lineWidth = 1 + rand();
      g.beginPath();
      g.moveTo(64 + (x - 64) * 0.25, 512);
      g.quadraticCurveTo(x + (rand() - 0.5) * 8, 260, 64 + (x - 64) * 0.7, 0);
      g.stroke();
    }
  }

  /** Sunflower petal: deep orange base to pale-gold tip, with veins. */
  function sunPetalTexture() {
    const [c, g] = makeCanvas(128, 512);
    const grd = g.createLinearGradient(0, 512, 0, 0);
    grd.addColorStop(0, '#9a4502');
    grd.addColorStop(0.1, '#d77405');
    grd.addColorStop(0.32, '#fbb11b');
    grd.addColorStop(0.72, '#ffd03a');
    grd.addColorStop(1, '#ffe27e');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 512);
    veins(g, 'rgba(150,72,0,', 11);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(255,${200 + rand() * 55},${80 + rand() * 80},${rand() * 0.08})`;
      g.fillRect(rand() * 128, rand() * 512, 1 + rand() * 2, 2 + rand() * 6);
    }
    return colourTex(c);
  }

  /** Neutral petal (tinted by the material colour): darker base, fine veins. */
  function softPetalTexture() {
    const [c, g] = makeCanvas(128, 512);
    const grd = g.createLinearGradient(0, 512, 0, 0);
    grd.addColorStop(0, '#b8b0a8');
    grd.addColorStop(0.25, '#ece6e0');
    grd.addColorStop(1, '#ffffff');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 512);
    veins(g, 'rgba(120,100,100,', 9);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = `rgba(255,255,255,${rand() * 0.12})`;
      g.fillRect(rand() * 128, rand() * 512, 1 + rand() * 2, 2 + rand() * 5);
    }
    return colourTex(c);
  }

  /** Seed head (front-on) plus a matching bump map. */
  function discTextures(p) {
    const S = 512, m = S / 2, R = 250;
    const [c, g] = makeCanvas(S, S);
    const [cb, gb] = makeCanvas(S, S);
    g.fillStyle = p.base; g.fillRect(0, 0, S, S);
    const grd = g.createRadialGradient(m - 20, m - 20, 0, m, m, R);
    p.grad.forEach(([o, col]) => grd.addColorStop(o, col));
    g.fillStyle = grd; g.beginPath(); g.arc(m, m, R, 0, Math.PI * 2); g.fill();
    gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S);
    const n = p.seeds;
    for (let k = 1; k < n; k++) {
      const t = Math.sqrt(k / n);
      const a = k * GOLDEN;
      const d = t * (R - 6);
      const x = m + Math.cos(a) * d, y = m + Math.sin(a) * d;
      const s = p.size[0] + t * p.size[1];
      const col = t < p.split[0] ? p.inner[k % 2] : t < p.split[1] ? p.mid[k % 3 ? 0 : 1] : p.outer[k % 2];
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = col;
      g.beginPath(); g.ellipse(0, 0, s, s * 0.72, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,235,170,0.2)';
      g.beginPath(); g.ellipse(-s * 0.25, -s * 0.2, s * 0.35, s * 0.25, 0, 0, Math.PI * 2); g.fill();
      g.restore();
      const rg = gb.createRadialGradient(x, y, 0, x, y, s);
      rg.addColorStop(0, '#fff'); rg.addColorStop(1, '#000');
      gb.fillStyle = rg; gb.beginPath(); gb.arc(x, y, s, 0, Math.PI * 2); gb.fill();
    }
    for (let k = 0; k < 160; k++) {
      const a = rand() * Math.PI * 2, d = R * (0.82 + rand() * 0.16);
      g.fillStyle = `rgba(255,${210 + rand() * 40},90,${0.5 + rand() * 0.5})`;
      g.beginPath(); g.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, 1 + rand() * 1.6, 0, Math.PI * 2); g.fill();
    }
    return [colourTex(c), new THREE.CanvasTexture(cb)];
  }

  const paperCache = {};
  function paperTexture(base) {
    if (paperCache[base]) return paperCache[base];
    const [c, g] = makeCanvas(512, 512);
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      g.strokeStyle = rand() < 0.5 ? 'rgba(255,255,255,1)' : 'rgba(0,0,0,1)';
      g.globalAlpha = 0.03 + rand() * 0.07;
      g.lineWidth = 0.5 + rand();
      const x = rand() * 512, y = rand() * 512, l = 4 + rand() * 16, a = rand() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    g.globalAlpha = 1;
    return (paperCache[base] = colourTex(c, true));
  }

  function leafTexture() {
    const [c, g] = makeCanvas(256, 512);
    const grd = g.createLinearGradient(0, 0, 256, 0);
    grd.addColorStop(0, '#2f5a22');
    grd.addColorStop(0.5, '#5d9140');
    grd.addColorStop(1, '#2f5a22');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 512);
    g.strokeStyle = 'rgba(200,235,150,0.55)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(128, 512); g.lineTo(128, 0); g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(190,230,140,0.35)';
    for (let i = 1; i < 9; i++) {
      const y = 512 - i * 55;
      g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(70, y - 30, 10, y - 70); g.stroke();
      g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(186, y - 30, 246, y - 70); g.stroke();
    }
    return colourTex(c);
  }

  const tagText = ['Class of', String(new Date().getFullYear())];
  function tagTexture() {
    const [c, g] = makeCanvas(256, 140);
    g.fillStyle = '#fff6e3'; g.fillRect(0, 0, 256, 140);
    g.strokeStyle = '#d9a93f'; g.lineWidth = 6; g.strokeRect(6, 6, 244, 128);
    g.textAlign = 'center';
    const fit = (text, font, size, max) => {
      let s = size;
      do { g.font = `700 ${s}px ${font}`; s -= 2; } while (g.measureText(text).width > max && s > 12);
    };
    g.fillStyle = '#8a5212'; fit(tagText[0], '"Dancing Script", cursive', 40, 226);
    g.fillText(tagText[0], 128, 58);
    g.fillStyle = '#1f2a44'; fit(tagText[1], '"Playfair Display", serif', 46, 226);
    g.fillText(tagText[1], 128, 112);
    return colourTex(c);
  }

  // ---------------------------------------------------------------------
  // Materials
  // ---------------------------------------------------------------------
  const sunPetalTex = sunPetalTexture();
  const softPetalTex = softPetalTexture();

  /** Lily petal: green-cream throat, a midrib, optional dark speckles (tinted by colour). */
  function lilyTexture(spots) {
    const [c, g] = makeCanvas(128, 512);
    const grd = g.createLinearGradient(0, 512, 0, 0);
    grd.addColorStop(0, '#bccf7a');
    grd.addColorStop(0.2, '#f3f1d6');
    grd.addColorStop(0.42, '#ffffff');
    grd.addColorStop(1, '#ffffff');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 512);
    g.strokeStyle = 'rgba(170,185,130,0.45)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 20); g.stroke();
    veins(g, 'rgba(150,150,130,', 9);
    if (spots) {
      for (let i = 0; i < 150; i++) {
        const y = 110 + rand() * 300, spread = 40 * (1 - Math.abs(y - 260) / 300);
        g.fillStyle = `rgba(110,10,40,${0.45 + rand() * 0.4})`;
        g.beginPath(); g.ellipse(64 + (rand() - 0.5) * 2 * spread, y, 1.2 + rand() * 2.4, 2 + rand() * 3, 0, 0, Math.PI * 2); g.fill();
      }
    }
    return colourTex(c);
  }
  const lilyTex = lilyTexture(false);
  const lilySpotTex = lilyTexture(true);
  const [sunDisc, sunBump] = discTextures({
    base: '#3a210a', seeds: 1100, size: [2.2, 4.6], split: [0.24, 0.86],
    grad: [[0, '#8a9a3a'], [0.16, '#5e6620'], [0.33, '#5a3a12'], [0.84, '#3e220a'], [1, '#7a4a16']],
    inner: ['#64722a', '#3f4916'], mid: ['#2a1506', '#6a4014'], outer: ['#e8b034', '#b8761c'],
  });
  const [daisyDisc, daisyBump] = discTextures({
    base: '#e0a020', seeds: 700, size: [2.6, 5], split: [0.2, 0.7],
    grad: [[0, '#cfd36a'], [0.3, '#f2c230'], [1, '#e39a12']],
    inner: ['#b9c25a', '#a3ab45'], mid: ['#f6c935', '#e8b324'], outer: ['#ffd84a', '#f0a91c'],
  });

  const MAT = {
    sunFront: new THREE.MeshStandardMaterial({ map: sunPetalTex, side: THREE.DoubleSide, roughness: 0.55, emissive: new THREE.Color('#ff8f00'), emissiveIntensity: 0.07 }),
    sunBack: new THREE.MeshStandardMaterial({ map: sunPetalTex, color: '#e3a04e', side: THREE.DoubleSide, roughness: 0.62, emissive: new THREE.Color('#ff7a00'), emissiveIntensity: 0.04 }),
    bract: new THREE.MeshStandardMaterial({ color: '#4a7a2c', side: THREE.DoubleSide, roughness: 0.7 }),
    sunDisc: new THREE.MeshStandardMaterial({ map: sunDisc, bumpMap: sunBump, bumpScale: 1.2, roughness: 1, emissive: new THREE.Color('#3a2006'), emissiveIntensity: 0.35 }),
    daisyDisc: new THREE.MeshStandardMaterial({ map: daisyDisc, bumpMap: daisyBump, bumpScale: 1.4, roughness: 0.9, emissive: new THREE.Color('#6a4a00'), emissiveIntensity: 0.25 }),
    calyx: new THREE.MeshStandardMaterial({ color: '#4d7a30', roughness: 0.8 }),
    stem: new THREE.MeshStandardMaterial({ color: '#4c7a31', roughness: 0.65 }),
    leaf: new THREE.MeshStandardMaterial({ map: leafTexture(), side: THREE.DoubleSide, roughness: 0.6 }),
    paper: new THREE.MeshStandardMaterial({ map: paperTexture('#c3925f'), side: THREE.DoubleSide, roughness: 0.95, transparent: true, emissive: new THREE.Color('#3a2412'), emissiveIntensity: 0.25 }),
    inner: new THREE.MeshStandardMaterial({ map: paperTexture('#ece0cb'), side: THREE.DoubleSide, roughness: 0.9, transparent: true, emissive: new THREE.Color('#4a3418'), emissiveIntensity: 0.2 }),
    satin: new THREE.MeshPhysicalMaterial({ color: '#1d2a5c', roughness: 0.32, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    gold: new THREE.MeshStandardMaterial({ color: '#e2b448', metalness: 0.85, roughness: 0.3 }),
    wire: new THREE.MeshStandardMaterial({ color: '#4d4030', roughness: 0.6 }),
    tag: new THREE.MeshStandardMaterial({ map: tagTexture(), roughness: 0.8, side: THREE.DoubleSide }),
    babys: new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.6, emissive: new THREE.Color('#fff2d0'), emissiveIntensity: 0.15 }),
    euca: new THREE.MeshStandardMaterial({ color: '#8fae99', roughness: 0.75, side: THREE.DoubleSide }),
  };

  // Petal materials: tinted by colour, with a soft velvet sheen; cached.
  const petalCache = {};
  function petalMat(colour, tex) {
    const key = colour + (tex || '');
    if (petalCache[key]) return petalCache[key];
    const c = new THREE.Color(colour);
    return (petalCache[key] = new THREE.MeshPhysicalMaterial({
      map: tex === 'spots' ? lilySpotTex : tex === 'lily' ? lilyTex : softPetalTex,
      color: c, side: THREE.DoubleSide, roughness: 0.55,
      sheen: 0.7, sheenRoughness: 0.45, sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.5),
      emissive: c.clone().multiplyScalar(0.35), emissiveIntensity: 0.08,
    }));
  }
  const instMat = new THREE.MeshStandardMaterial({ map: softPetalTex, side: THREE.DoubleSide, roughness: 0.55 });
  const budMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });

  // ---------------------------------------------------------------------
  // Geometry
  // ---------------------------------------------------------------------
  /** A petal along +Y from the origin. shape: 'pointed' | 'round' (or true) | 'wide' | 'lily'. */
  function petalGeometry(len, width, curl, cup, shape, ruffle = 0, jag = 0) {
    if (shape === true) shape = 'round';
    const geo = new THREE.PlaneGeometry(1, 1, 10, 20);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), t = p.getY(i) + 0.5;
      let prof;
      if (shape === 'round') prof = Math.pow(Math.sin(Math.PI * Math.min(t * 0.62 + 0.08, 1)), 0.5) * (1 - 0.1 * t);
      else if (shape === 'wide') prof = Math.pow(Math.sin(Math.PI * Math.min(t * 0.7 + 0.06, 1)), 0.42);
      else if (shape === 'lily') prof = Math.pow(Math.sin(Math.PI * Math.min(t * 0.96 + 0.04, 1)), 0.85) * (1 - 0.15 * t);
      else prof = Math.pow(Math.sin(Math.PI * Math.min(t * 0.97 + 0.03, 1)), 0.62) * (1 - 0.18 * t);
      const Y = t * len * (1 - jag * Math.abs(Math.sin(x * Math.PI * 7)) * Math.pow(t, 6));
      const Z = Math.pow(x * 2, 2) * width * cup * prof - len * curl * t * t
        + ruffle * width * Math.sin(x * Math.PI * 4 + t * 6) * Math.pow(t, 1.5);
      p.setXYZ(i, x * width * prof, Y, Z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function leafGeometry(len, width) {
    const geo = new THREE.PlaneGeometry(1, 1, 8, 20);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), t = p.getY(i) + 0.5;
      const prof = Math.pow(Math.sin(Math.PI * t), 0.75) * (1.2 - 0.55 * t);
      p.setXYZ(i, x * width * prof, t * len,
        -len * 0.3 * t * t + Math.pow(x * 2, 2) * width * 0.18 + Math.sin(t * 9 + x * 3) * len * 0.012);
    }
    geo.computeVertexNormals();
    return geo;
  }

  /** Dome facing +Z (facing=1) or -Z (-1), mapped front-on. */
  function domeGeometry(r, depth, facing) {
    const geo = new THREE.SphereGeometry(1, 56, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    geo.rotateX(facing * Math.PI / 2);
    geo.scale(r, r, depth);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * r) + 0.5, p.getY(i) / (2 * r) + 0.5);
    geo.computeVertexNormals();
    return geo;
  }

  // ---------------------------------------------------------------------
  // Flower types. An id is 'type' or 'type:#colour'.
  // ---------------------------------------------------------------------
  const SIZE = {
    sunflower: 0.66, mini: 0.44, daisy: 0.42, rose: 0.42, peony: 0.54, tulip: 0.4,
    lily: 0.56, gerbera: 0.46, carnation: 0.38, orchid: 0.44, hydrangea: 0.52, lavender: 0.24,
  };
  const DEFAULT_COLOUR = {
    sunflower: '#ffc21f', mini: '#ffcf3a', daisy: '#ffffff', rose: '#b0102a', peony: '#f29bb6', tulip: '#ff6f96',
    lily: '#fbf6ef', gerbera: '#ff7a2a', carnation: '#d81f3c', orchid: '#a14fc4', hydrangea: '#7aa6e8', lavender: '#8a6fd1',
  };
  const LEGACY = { roseRed: 'rose:#b0102a', roseBlush: 'rose:#f3a5b6' };
  const DISC = {
    sunflower: { disc: 'sunDisc', dr: 0.4, rings: [
      { n: 16, len: 0.5, w: 0.17, mat: 'bract', open: -0.62, z: -0.28, r0: 0.72, off: 0.5, curl: 0.12, cup: 0.28 },
      { n: 22, len: 0.68, w: 0.2, mat: 'sunBack', open: -0.34, z: -0.13, r0: 0.8, off: 0.5, curl: 0.24, cup: 0.28 },
      { n: 20, len: 0.6, w: 0.19, mat: 'sunFront', open: -0.12, z: -0.02, r0: 0.86, off: 0, curl: 0.2, cup: 0.28 },
    ] },
    mini: { disc: 'sunDisc', dr: 0.42, rings: [
      { n: 14, len: 0.48, w: 0.18, mat: 'bract', open: -0.6, z: -0.28, r0: 0.72, off: 0.5, curl: 0.12, cup: 0.28 },
      { n: 18, len: 0.66, w: 0.22, mat: 'sunBack', open: -0.32, z: -0.13, r0: 0.8, off: 0.5, curl: 0.22, cup: 0.28 },
      { n: 16, len: 0.58, w: 0.21, mat: 'sunFront', open: -0.1, z: -0.02, r0: 0.86, off: 0, curl: 0.2, cup: 0.28 },
    ] },
    daisy: { disc: 'daisyDisc', dr: 0.26, rings: [
      { n: 26, len: 0.7, w: 0.12, mat: '#fbf7f2', open: -0.18, z: -0.06, r0: 0.7, off: 0, curl: 0.18, cup: 0.35 },
      { n: 22, len: 0.62, w: 0.12, mat: '#ffffff', open: 0.0, z: 0.0, r0: 0.78, off: 0.5, curl: 0.14, cup: 0.35 },
    ] },
  };

  const geoCache = {};
  const cachedGeo = (key, make) => geoCache[key] || (geoCache[key] = make());
  const tint = (hex, amt) => '#' + new THREE.Color(hex).lerp(new THREE.Color(amt > 0 ? '#ffffff' : '#000000'), Math.abs(amt)).getHexString();

  // Scene groups
  const bouquet = new THREE.Group();
  scene.add(bouquet);
  const heads = new THREE.Group();
  const stemsGroup = new THREE.Group();
  const wrapGroup = new THREE.Group();
  const extras = new THREE.Group();
  bouquet.add(stemsGroup, heads, wrapGroup, extras);

  const flowers = [];
  let order = 0;

  function addPetal(head, f, geo, mat, angle, z, r0, open, closed, delay, jitter) {
    const pivot = new THREE.Group();
    pivot.rotation.z = angle;
    pivot.position.z = z;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = r0;
    mesh.scale.set(1 + (rand() - 0.5) * jitter * 2, 1 + (rand() - 0.5) * jitter, 1);
    mesh.rotation.y = (rand() - 0.5) * 0.3;
    mesh.rotation.x = closed;
    pivot.add(mesh);
    head.add(pivot);
    f.petals.push({ mesh, open, closed, delay, phase: rand() * Math.PI * 2 });
  }

  /** Rings of petals: each ring {n, len, w, open, r0, z, cup, curl, shape, ruffle, jag, off} (sizes × R). */
  function rings(f, head, R, key, list, matFor) {
    list.forEach((ring, ri) => {
      const geo = cachedGeo(`${key}${ri}`, () => petalGeometry(R * ring.len, R * ring.w, ring.curl || 0.05, ring.cup, ring.shape, ring.ruffle || 0, ring.jag || 0));
      const mat = matFor(ring, ri);
      for (let k = 0; k < ring.n; k++) {
        const open = ring.open + (rand() - 0.5) * 0.1;
        addPetal(head, f, geo, mat, ((k + (ring.off ?? ri * 0.37)) / ring.n) * Math.PI * 2 + (rand() - 0.5) * 0.16,
          R * ring.z, R * ring.r0, open, Math.min(1.55, open + 0.6), (list.length - ri) * 0.05 + rand() * 0.12, ring.jit ?? 0.08);
      }
    });
  }

  function sepals(f, head, R, n) {
    const geo = cachedGeo('sepal' + R, () => petalGeometry(R * 0.7, R * 0.16, 0.3, 0.2));
    for (let k = 0; k < n; k++) addPetal(head, f, geo, MAT.bract, (k / n) * Math.PI * 2, -R * 0.2, R * 0.12, -0.9, -0.5, 0, 0.1);
  }

  const BUILD = {
    disc(f, head, R, colour, T) {
      const dr = R * T.dr;
      head.add(new THREE.Mesh(cachedGeo(f.type + 'disc', () => domeGeometry(dr, dr * 0.18, 1)), MAT[T.disc]));
      head.add(new THREE.Mesh(cachedGeo(f.type + 'calyx', () => domeGeometry(dr * 1.08, dr * 0.62, -1)), MAT.calyx));
      T.rings.forEach((ring, ri) => {
        const geo = cachedGeo(`${f.type}r${ri}`, () => petalGeometry(R * ring.len, R * ring.w, ring.curl, ring.cup));
        const mat = MAT[ring.mat] || petalMat(ring.mat);
        for (let k = 0; k < ring.n; k++) {
          const open = ring.open + (rand() - 0.5) * 0.14;
          addPetal(head, f, geo, mat, ((k + ring.off) / ring.n) * Math.PI * 2 + (rand() - 0.5) * 0.12,
            dr * ring.z, dr * ring.r0, open, open + 0.7, ri * 0.1 + rand() * 0.18, 0.12);
        }
      });
    },
    gerbera(f, head, R, colour) {
      const dr = R * 0.3;
      head.add(new THREE.Mesh(cachedGeo('gerbDisc', () => domeGeometry(dr, dr * 0.22, 1)), MAT.sunDisc));
      head.add(new THREE.Mesh(cachedGeo('gerbCalyx', () => domeGeometry(dr * 1.2, dr * 0.6, -1)), MAT.calyx));
      const main = petalMat(colour), inner = petalMat(tint(colour, 0.35));
      [
        { n: 30, len: 0.66, w: 0.11, open: -0.12, z: -0.05, r0: 0.92, off: 0, curl: 0.12, cup: 0.45, m: main },
        { n: 28, len: 0.58, w: 0.11, open: 0.05, z: 0, r0: 1.0, off: 0.5, curl: 0.08, cup: 0.45, m: main },
        { n: 26, len: 0.2, w: 0.06, open: 0.7, z: 0.05, r0: 0.78, off: 0.25, curl: 0, cup: 0.3, m: inner },
      ].forEach((ring, ri) => {
        const geo = cachedGeo(`gerb${ri}`, () => petalGeometry(R * ring.len, R * ring.w, ring.curl, ring.cup));
        for (let k = 0; k < ring.n; k++) {
          const open = ring.open + (rand() - 0.5) * 0.12;
          addPetal(head, f, geo, ring.m, ((k + ring.off) / ring.n) * Math.PI * 2 + (rand() - 0.5) * 0.1,
            dr * ring.z, dr * ring.r0, open, open + 0.7, ri * 0.08 + rand() * 0.15, 0.1);
        }
      });
    },
    rose(f, head, R, colour) {
      sepals(f, head, R, 5);
      rings(f, head, R, 'rose', [
        { n: 3, len: 0.4, w: 0.46, open: 1.42, r0: 0.03, z: 0.12, cup: 1.1, shape: 'round' },
        { n: 4, len: 0.48, w: 0.56, open: 1.28, r0: 0.07, z: 0.08, cup: 1.0, shape: 'round' },
        { n: 5, len: 0.56, w: 0.66, open: 1.1, r0: 0.11, z: 0.04, cup: 0.9, curl: 0.08, shape: 'round' },
        { n: 6, len: 0.64, w: 0.74, open: 0.85, r0: 0.15, z: 0.0, cup: 0.8, curl: 0.16, shape: 'round' },
        { n: 7, len: 0.7, w: 0.8, open: 0.55, r0: 0.19, z: -0.04, cup: 0.7, curl: 0.26, shape: 'round' },
      ], () => petalMat(colour));
      const core = new THREE.Mesh(cachedGeo('roseCore', () => new THREE.SphereGeometry(R * 0.11, 16, 12)), petalMat(colour));
      core.position.z = R * 0.2;
      head.add(core);
    },
    peony(f, head, R, colour) {
      sepals(f, head, R, 5);
      rings(f, head, R, 'peony', [
        { n: 6, len: 0.28, w: 0.32, open: 1.4, r0: 0.02, z: 0.24, cup: 1.2, ruffle: 0.14, shape: 'round' },
        { n: 8, len: 0.36, w: 0.4, open: 1.25, r0: 0.05, z: 0.18, cup: 1.1, ruffle: 0.14, shape: 'round' },
        { n: 9, len: 0.44, w: 0.46, open: 1.05, r0: 0.08, z: 0.12, cup: 1.0, ruffle: 0.12, shape: 'round' },
        { n: 10, len: 0.52, w: 0.52, open: 0.8, r0: 0.11, z: 0.06, cup: 0.9, ruffle: 0.11, shape: 'round' },
        { n: 10, len: 0.6, w: 0.6, open: 0.5, r0: 0.14, z: 0.0, cup: 0.8, ruffle: 0.09, shape: 'round' },
        { n: 9, len: 0.66, w: 0.66, open: 0.18, r0: 0.17, z: -0.05, cup: 0.7, ruffle: 0.08, curl: 0.18, shape: 'round' },
      ], (ring, ri) => petalMat(ri < 3 ? tint(colour, -0.06) : colour));
    },
    carnation(f, head, R, colour) {
      const calyx = new THREE.Mesh(cachedGeo('carnCalyx', () => new THREE.CylinderGeometry(R * 0.2, R * 0.12, R * 0.6, 16)), MAT.calyx);
      calyx.rotation.x = Math.PI / 2;
      calyx.position.z = -R * 0.35;
      head.add(calyx);
      const list = [];
      for (let ri = 0; ri < 6; ri++) {
        list.push({ n: 7 + ri, len: 0.3 + ri * 0.05, w: 0.42 + ri * 0.04, open: 1.3 - ri * 0.22, r0: 0.02 + ri * 0.03, z: 0.12 - ri * 0.03, cup: 0.55, ruffle: 0.45, jag: 0.35, shape: 'round' });
      }
      rings(f, head, R, 'carn', list, () => petalMat(colour));
    },
    tulip(f, head, R, colour) {
      const mat = petalMat(colour);
      const geo = cachedGeo('tulip', () => petalGeometry(R * 1.05, R * 0.62, -0.04, 0.85, 'round'));
      for (let ring = 0; ring < 2; ring++) {
        for (let k = 0; k < 3; k++) {
          const open = 1.22 - ring * 0.1 + (rand() - 0.5) * 0.05;
          addPetal(head, f, geo, mat, ((k + ring * 0.5) / 3) * Math.PI * 2, -R * 0.35 + ring * R * 0.04, R * (0.1 + ring * 0.04), open, 1.5, ring * 0.12, 0.05);
        }
      }
      const base = new THREE.Mesh(cachedGeo('tulipBase', () => new THREE.SphereGeometry(R * 0.16, 16, 12)), MAT.calyx);
      base.position.z = -R * 0.3;
      head.add(base);
    },
    lily(f, head, R, colour) {
      const spots = colour.toLowerCase() !== '#fbf6ef';
      const mat = petalMat(colour, spots ? 'spots' : 'lily');
      const outer = cachedGeo('lilyO', () => petalGeometry(R * 1.0, R * 0.36, 0.55, 0.35, 'lily', 0.08));
      const inner = cachedGeo('lilyI', () => petalGeometry(R * 0.95, R * 0.3, 0.5, 0.4, 'lily', 0.1));
      for (let k = 0; k < 3; k++) addPetal(head, f, outer, mat, (k / 3) * Math.PI * 2, -R * 0.04, R * 0.05, -0.15 + (rand() - 0.5) * 0.08, 0.9, 0, 0.05);
      for (let k = 0; k < 3; k++) addPetal(head, f, inner, mat, ((k + 0.5) / 3) * Math.PI * 2, 0, R * 0.05, -0.05 + (rand() - 0.5) * 0.08, 1.0, 0.1, 0.05);
      const fil = cachedGeo('lilyFil', () => new THREE.CylinderGeometry(R * 0.008, R * 0.008, R * 0.55, 5));
      const anther = cachedGeo('lilyAnther', () => new THREE.SphereGeometry(R * 0.04, 8, 6));
      const filMat = petalMat('#e6ecc8'), antherMat = petalMat('#8a3a14');
      for (let k = 0; k < 6; k++) {
        const pivot = new THREE.Group();
        pivot.rotation.z = (k / 6) * Math.PI * 2 + 0.5;
        const lean = new THREE.Group();
        lean.rotation.x = 0.85;
        const m = new THREE.Mesh(fil, filMat);
        m.position.y = R * 0.275;
        const a = new THREE.Mesh(anther, antherMat);
        a.position.y = R * 0.56;
        a.scale.set(0.7, 1.6, 0.7);
        lean.add(m, a); pivot.add(lean); head.add(pivot);
      }
      const pistil = new THREE.Mesh(cachedGeo('lilyPistil', () => new THREE.CylinderGeometry(R * 0.012, R * 0.015, R * 0.6, 6)), petalMat('#dfe8b8'));
      pistil.rotation.x = Math.PI / 2;
      pistil.position.z = R * 0.3;
      head.add(pistil);
    },
    orchid(f, head, R, colour) {
      const mat = petalMat(colour), lip = petalMat(tint(colour, -0.25));
      const sep = cachedGeo('orchSep', () => petalGeometry(R * 0.85, R * 0.34, 0.1, 0.25));
      const pet = cachedGeo('orchPet', () => petalGeometry(R * 0.8, R * 0.72, 0.05, 0.2, 'wide'));
      const lipG = cachedGeo('orchLip', () => petalGeometry(R * 0.5, R * 0.46, 0.05, 1.1, 'round', 0.2));
      [0, 2.3, -2.3].forEach((a) => addPetal(head, f, sep, mat, a, -R * 0.02, R * 0.04, -0.05 + (rand() - 0.5) * 0.06, 0.7, 0, 0.04));
      [1.15, -1.15].forEach((a) => addPetal(head, f, pet, mat, a, 0, R * 0.04, 0.0 + (rand() - 0.5) * 0.06, 0.8, 0.1, 0.04));
      addPetal(head, f, lipG, lip, Math.PI, R * 0.05, R * 0.05, 0.55, 1.2, 0.2, 0.03);
      const column = new THREE.Mesh(cachedGeo('orchCol', () => new THREE.SphereGeometry(R * 0.07, 12, 8)), petalMat('#fff6e8'));
      column.position.set(0, R * 0.03, R * 0.08);
      column.scale.set(0.8, 1.3, 0.8);
      head.add(column);
      const spot = new THREE.Mesh(cachedGeo('orchSpot', () => new THREE.SphereGeometry(R * 0.05, 10, 8)), petalMat('#f3c330'));
      spot.position.set(0, -R * 0.1, R * 0.08);
      head.add(spot);
    },
    hydrangea(f, head, R, colour) {
      const n = 54;
      const geo = cachedGeo('hydPetal', () => petalGeometry(R * 0.14, R * 0.13, 0.05, 0.3, 'round'));
      const im = new THREE.InstancedMesh(geo, instMat, n * 4);
      const d = new THREE.Object3D();
      const base = new THREE.Color(colour), c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const th = Math.acos(1 - t * 0.85), ph = i * GOLDEN;
        const nrm = new V3(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th));
        const pos = nrm.clone().multiplyScalar(R * 0.75).add(new V3(0, 0, -R * 0.35));
        const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), nrm);
        c.copy(base).offsetHSL((rand() - 0.5) * 0.05, (rand() - 0.5) * 0.1, (rand() - 0.5) * 0.1);
        const tw = rand() * 0.8;
        for (let k = 0; k < 4; k++) {
          d.position.copy(pos);
          d.quaternion.copy(q);
          d.rotateZ(k * Math.PI / 2 + tw);
          d.rotateX(-0.3);
          d.updateMatrix();
          im.setMatrixAt(i * 4 + k, d.matrix);
          im.setColorAt(i * 4 + k, c);
        }
      }
      head.add(im);
      const ball = new THREE.Mesh(cachedGeo('hydBall', () => new THREE.SphereGeometry(R * 0.62, 20, 14)), MAT.calyx);
      ball.position.z = -R * 0.4;
      head.add(ball);
    },
    lavender(f, head, R, colour) {
      const len = R * 4;
      const stem = new THREE.Mesh(cachedGeo('lavStem', () => new THREE.CylinderGeometry(0.012, 0.016, len, 6)), MAT.stem);
      stem.rotation.x = Math.PI / 2;
      stem.position.z = len / 2 - R;
      head.add(stem);
      const n = 64;
      const im = new THREE.InstancedMesh(cachedGeo('lavBud', () => new THREE.SphereGeometry(1, 8, 6)), budMat, n);
      const d = new THREE.Object3D();
      const base = new THREE.Color(colour), c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const a = i * 2.4, rad = 0.035 * (1 - t * 0.5);
        d.position.set(Math.cos(a) * rad, Math.sin(a) * rad, -R + len * (0.38 + 0.62 * t));
        d.rotation.set(rand() * 0.6, rand() * 0.6, 0);
        d.scale.set(0.024, 0.024, 0.038).multiplyScalar(1 - t * 0.4);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
        c.copy(base).offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.14);
        im.setColorAt(i, c);
      }
      head.add(im);
    },
  };

  function createFlower(id) {
    const [type, colourRaw] = id.split(':');
    const colour = colourRaw || DEFAULT_COLOUR[type];
    const R = SIZE[type];
    const root = new THREE.Group();
    const sway = new THREE.Group();
    const head = new THREE.Group();
    root.add(sway); sway.add(head);
    const f = {
      id, type, colour, R, root, sway, head, petals: [], order: order++,
      born: performance.now() / 1000, phase: rand() * 10,
      ax: 0, ay: 0, vx: 0, vy: 0,
      target: new V3(), quat: new THREE.Quaternion(), dir: new V3(0, 0, 1), placed: false,
    };
    if (DISC[type]) BUILD.disc(f, head, R, colour, DISC[type]);
    else BUILD[type](f, head, R, colour);
    head.scale.setScalar(0.0001);

    f.stem = new THREE.Mesh(new THREE.BufferGeometry(), MAT.stem);
    f.stemKey = '';
    stemsGroup.add(f.stem);
    heads.add(root);
    return f;
  }

  function disposeFlower(f) {
    heads.remove(f.root);
    stemsGroup.remove(f.stem);
    f.stem.geometry.dispose();
  }

  // ---------------------------------------------------------------------
  // Arrangement, wrap, ribbon, lights, leaves, fillers
  // ---------------------------------------------------------------------
  const AXIS = new V3(0, 0.75, 0.66).normalize();
  const AXIS_Q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), AXIS);
  const FOCUS = new V3(0, -0.2, -0.45);
  const FACE_BIAS = new V3(0, 0.2, 1).normalize();

  let L = 1.3;
  let W = null;
  const opts = { paper: '#c3925f', ribbon: '#1d2a5c', lights: true, babys: true, euca: true };

  function arrange() {
    const list = flowers.slice().sort((a, b) => (b.R - a.R) || (a.order - b.order));
    const N = list.length;
    const areas = list.map((f) => Math.PI * Math.pow(f.R * 1.02, 2));
    const A = areas.reduce((s, a) => s + a, 0) || 1;
    const alpha = Math.min(1.05, 0.32 + 0.19 * Math.sqrt(Math.max(N, 1)));
    const cap = 2 * Math.PI * (1 - Math.cos(alpha));
    L = Math.max(1.3, Math.sqrt(0.86 * A / cap));
    let cum = 0;
    list.forEach((f, i) => {
      const frac = N === 1 ? 0 : Math.sqrt((cum + areas[i] / 2) / A);
      cum += areas[i];
      const th = Math.acos(1 - frac * frac * (1 - Math.cos(alpha)));
      const ph = i * GOLDEN + 0.6;
      const local = new V3(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)).applyQuaternion(AXIS_Q);
      f.target.copy(FOCUS).addScaledVector(local, L);
      f.dir.copy(local).lerp(FACE_BIAS, 0.28).normalize();
      f.quat.setFromUnitVectors(new V3(0, 0, 1), f.dir);
      if (!f.placed) { f.root.position.copy(f.target); f.root.quaternion.copy(f.quat); f.placed = true; }
    });
    buildWrap();
    frameCamera(true);
  }

  function wrapRadiusAt(y) { return W.r0 + (y - W.y0) * W.slope; }

  function buildWrap() {
    wrapGroup.clear();
    extras.clear();
    const topFront = FOCUS.y - L * 0.42;
    const topBack = FOCUS.y + L * 0.62;
    const neckY = FOCUS.y - 1.1 - L * 0.35;
    const y0 = neckY - 0.65;
    const zc = FOCUS.z + L * 0.36;
    const rim = L * 0.82 + 0.2;
    W = { topFront, topBack, neckY, y0, zc, r0: 0.1, slope: (rim - 0.1) / ((topFront + topBack) / 2 - y0) };

    wrapGroup.add(
      new THREE.Mesh(wrapGeometry(topBack, topFront, 0.05, 0, 1), MAT.paper),
      new THREE.Mesh(wrapGeometry(topBack + 0.15, topFront + 0.25, 0.07, 1.3, 0.94), MAT.inner),
    );
    wrapGroup.position.z = zc;

    buildRibbon();
    buildLights();
    buildLeaves();
    buildFillers();
  }

  /** Paper cone: higher at the back, lower at the front, ruffled rim. */
  function wrapGeometry(topBack, topFront, ruffle, phase, scale) {
    const segA = 120, segV = 28;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= segA; i++) {
      const phi = (i / segA) * Math.PI * 2;
      const front = Math.pow((Math.cos(phi) + 1) / 2, 1.6);
      const top = lerp(topBack, topFront, front) + Math.sin(phi * 3 + phase) * 0.06;
      for (let j = 0; j <= segV; j++) {
        const v = j / segV;
        const y = lerp(W.y0, top, v);
        let r = wrapRadiusAt(y) * scale;
        r *= 1 + ruffle * Math.sin(phi * 13 + phase) * v * v + 0.025 * Math.sin(phi * 6 + phase * 2) * v;
        pos.push(Math.sin(phi) * r, y, Math.cos(phi) * r);
        uv.push((i / segA) * 3, v * 2);
      }
    }
    for (let i = 0; i < segA; i++) {
      for (let j = 0; j < segV; j++) {
        const a = i * (segV + 1) + j, b = a + segV + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const ribbon = new THREE.Group();
  function buildRibbon() {
    ribbon.clear();
    const y = W.neckY;
    const r = wrapRadiusAt(y);
    const band = new THREE.Mesh(new THREE.TorusGeometry(r + 0.02, 0.05, 12, 72), MAT.satin);
    band.rotation.x = Math.PI / 2;
    band.scale.set(1, 1, 1.6);
    band.position.y = y;
    ribbon.add(band);
    const front = r + 0.07;
    [-1, 1].forEach((s) => {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 14, 40), MAT.satin);
      loop.position.set(s * 0.2, y + 0.03, front);
      loop.scale.set(1.15, 0.62, 0.45);
      loop.rotation.z = s * 0.35;
      ribbon.add(loop);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.014), MAT.satin);
      tail.position.set(s * 0.12, y - 0.31, front + 0.02);
      tail.rotation.z = s * 0.28;
      ribbon.add(tail);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 12), MAT.satin);
    knot.scale.set(1, 1.1, 0.7);
    knot.position.set(0, y + 0.02, front + 0.03);
    ribbon.add(knot);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.27), MAT.tag);
    tag.position.set(0.5, y - 0.42, front + 0.08);
    tag.rotation.set(-0.1, -0.15, -0.22);
    ribbon.add(tag);
    const string = new THREE.QuadraticBezierCurve3(new V3(0.05, y, front + 0.04), new V3(0.3, y - 0.05, front + 0.09), new V3(0.36, y - 0.32, front + 0.07));
    ribbon.add(new THREE.Mesh(new THREE.TubeGeometry(string, 16, 0.007, 5), MAT.gold));
    ribbon.position.z = W.zc;
    extras.add(ribbon);
  }

  let bulbs = [];
  const lightsGroup = new THREE.Group();
  function buildLights() {
    lightsGroup.clear();
    bulbs = [];
    const pts = [];
    const yA = W.neckY + 0.15, yB = W.topFront - 0.08;
    const turns = 2.2, N = 180;
    for (let k = 0; k <= N; k++) {
      const t = k / N;
      const y = lerp(yA, yB, t);
      const phi = t * turns * Math.PI * 2 + 0.6;
      const r = wrapRadiusAt(y) + 0.05;
      pts.push(new V3(Math.sin(phi) * r, y + Math.sin(t * 40) * 0.01, Math.cos(phi) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    lightsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.006, 5), MAT.wire));
    const bulbGeo = new THREE.SphereGeometry(0.03, 12, 8);
    const count = Math.round(26 + L * 8);
    for (let k = 0; k < count; k++) {
      const mat = new THREE.MeshStandardMaterial({ color: '#2a2010', emissive: new THREE.Color('#ffc861'), emissiveIntensity: 0 });
      const b = new THREE.Mesh(bulbGeo, mat);
      b.position.copy(curve.getPoint((k + 0.5) / count));
      lightsGroup.add(b);
      bulbs.push({ mat, phase: rand() * Math.PI * 2, speed: 1.5 + rand() * 2 });
    }
    lightsGroup.position.z = W.zc;
    lightsGroup.visible = opts.lights;
    extras.add(lightsGroup);
  }

  const leafGroup = new THREE.Group();
  function buildLeaves() {
    leafGroup.clear();
    [-2.0, -1.35, 1.35, 2.0, Math.PI].forEach((phi, k) => {
      const front = Math.pow((Math.cos(phi) + 1) / 2, 1.6);
      const y = lerp(W.topBack, W.topFront, front) - 0.2;
      const r = wrapRadiusAt(y) * 0.92;
      const pivot = new THREE.Group();
      pivot.position.set(Math.sin(phi) * r, y, Math.cos(phi) * r);
      pivot.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(Math.sin(phi), 1.1, Math.cos(phi)).normalize());
      const len = 0.7 + L * 0.16 + (k % 2) * 0.12;
      pivot.add(new THREE.Mesh(cachedGeo('leaf' + len.toFixed(2), () => leafGeometry(len, len * 0.5)), MAT.leaf));
      leafGroup.add(pivot);
    });
    leafGroup.position.z = W.zc;
    extras.add(leafGroup);
  }

  const fillGroup = new THREE.Group();
  const babyGeo = new THREE.SphereGeometry(0.03, 8, 6);
  const eucaLeaf = new THREE.CircleGeometry(0.11, 16);
  function buildFillers() {
    fillGroup.clear();
    if (!flowers.length) { extras.add(fillGroup); return; }
    seed = 777;
    const alpha = Math.min(1.15, 0.45 + 0.19 * Math.sqrt(flowers.length));
    const neck = new V3(0, W.neckY + 0.3, W.zc);
    if (opts.euca) {
      for (let k = 0; k < 7; k++) {
        const th = alpha * (0.85 + rand() * 0.3), ph = k * 0.9 + 2.2;
        const dir = new V3(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)).applyQuaternion(AXIS_Q);
        if (dir.y < 0.25) continue;
        const tip = FOCUS.clone().addScaledVector(dir, L + 0.25);
        const curve = new THREE.QuadraticBezierCurve3(neck, neck.clone().lerp(tip, 0.5).add(new V3(0, 0.3, -0.2)), tip);
        fillGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.014, 5), MAT.euca));
        for (let j = 5; j <= 14; j++) {
          const t = j / 14;
          const p = curve.getPoint(t);
          const leaf = new THREE.Mesh(eucaLeaf, MAT.euca);
          leaf.position.copy(p).add(new V3((j % 2 ? 1 : -1) * 0.07, 0, 0.02));
          leaf.lookAt(p.clone().add(dir));
          leaf.scale.setScalar(1.2 - t * 0.5);
          fillGroup.add(leaf);
        }
      }
    }
    if (opts.babys) {
      const n = 60 + flowers.length * 8;
      for (let k = 0; k < n; k++) {
        const th = alpha * Math.sqrt(rand()) * 1.05, ph = rand() * Math.PI * 2;
        const dir = new V3(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)).applyQuaternion(AXIS_Q);
        const m = new THREE.Mesh(babyGeo, MAT.babys);
        m.position.copy(FOCUS).addScaledVector(dir, L * (0.8 + rand() * 0.14));
        m.scale.setScalar(0.6 + rand() * 0.9);
        fillGroup.add(m);
      }
    }
    extras.add(fillGroup);
  }

  function updateStem(f, now) {
    const h = f.root.position;
    const key = `${h.x.toFixed(3)},${h.y.toFixed(3)},${h.z.toFixed(3)},${W.neckY.toFixed(2)}`;
    if (key !== f.stemKey) {
      f.stemKey = key;
      seed = 1000 + f.order * 7;
      const back = h.clone().addScaledVector(f.dir, -f.R * 0.25);
      const neck = new V3((rand() - 0.5) * 0.16, W.neckY, W.zc + (rand() - 0.5) * 0.16);
      const bottom = new V3(neck.x * 1.6, W.y0 - 0.65 - rand() * 0.08, W.zc + (neck.z - W.zc) * 1.6);
      const mid = neck.clone().lerp(back, 0.55).add(new V3(h.x * 0.1, 0, 0));
      f.stem.geometry.dispose();
      f.stem.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([bottom, neck, mid, back]), 40, 0.036, 8, false);
    }
    const grow = easeOut(clamp01((now - f.born) / 0.6));
    const count = f.stem.geometry.index.count;
    f.stem.geometry.setDrawRange(0, Math.floor((count * grow) / 6) * 6);
  }

  // ---------------------------------------------------------------------
  // Light, sky, stars, fireflies, dust
  // ---------------------------------------------------------------------
  const skyTex = skyTexture();
  scene.background = skyTex;
  scene.add(new THREE.HemisphereLight('#e2d6ff', '#3a2412', 0.5));
  const key = new THREE.DirectionalLight('#ffe2b0', 2.7);
  key.position.set(3.5, 6, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9d7cff', 1.5);
  rim.position.set(-5, 3, -5);
  scene.add(rim);
  const fill = new THREE.PointLight('#ffb347', 1.4, 5, 1.8);
  scene.add(fill);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,215,140,0.8)', 'rgba(255,170,80,0.25)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  scene.add(halo);

  const dotTex = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.35)');
  const pointsMat = (size) => new THREE.PointsMaterial({ size, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

  const STAR_N = 700;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(STAR_N * 3), starCol = new Float32Array(STAR_N * 3), starPhase = [];
  for (let k = 0; k < STAR_N; k++) {
    const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = 80;
    const s = Math.sqrt(1 - u * u);
    starPos.set([Math.cos(a) * s * r, Math.abs(u) * r * 0.9 - 8, Math.sin(a) * s * r], k * 3);
    starPhase.push(rand() * Math.PI * 2);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  scene.add(new THREE.Points(starGeo, pointsMat(0.55)));

  const FLY_N = 110;
  const flyGeo = new THREE.BufferGeometry();
  const flyPos = new Float32Array(FLY_N * 3), flyCol = new Float32Array(FLY_N * 3);
  const flyData = [];
  const flyHues = [[1, 0.82, 0.45], [1, 0.7, 0.3], [0.6, 1, 0.85], [0.8, 0.7, 1]];
  for (let k = 0; k < FLY_N; k++) {
    flyData.push({ c: new V3((rand() - 0.5) * 9, rand() * 5 - 2, (rand() - 0.5) * 6), r: 0.2 + rand() * 0.6, s: 0.2 + rand() * 0.5, p: rand() * 10, hue: flyHues[k % 4] });
  }
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  flyGeo.setAttribute('color', new THREE.BufferAttribute(flyCol, 3));
  scene.add(new THREE.Points(flyGeo, pointsMat(0.16)));

  const DUST_N = 170;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(DUST_N * 3), dustCol = new Float32Array(DUST_N * 3);
  const dustData = [];
  function resetDust(d) {
    const th = Math.random() * 0.9, ph = Math.random() * Math.PI * 2;
    const dir = new V3(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)).applyQuaternion(AXIS_Q);
    const p = FOCUS.clone().addScaledVector(dir, L * (0.9 + Math.random() * 0.3));
    d.x = p.x; d.y = p.y; d.z = p.z; d.v = 0.15 + Math.random() * 0.3; d.life = 0;
  }
  for (let k = 0; k < DUST_N; k++) { const d = {}; resetDust(d); d.life = Math.random(); dustData.push(d); }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
  scene.add(new THREE.Points(dustGeo, pointsMat(0.08)));

  // ---------------------------------------------------------------------
  // Post-processing: a soft magical bloom
  // ---------------------------------------------------------------------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.65, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ASCII look: the same live scene drawn with coloured text characters
  let look = 'real', ascii = null, asciiLast = 0;
  function ensureAscii() {
    if (ascii) return ascii;
    ascii = new AsciiEffect(renderer, ' .:-=+*o%#@', { invert: true, color: true, resolution: 0.12 });
    ascii.domElement.className = 'ascii-view';
    ascii.domElement.setAttribute('aria-hidden', 'true');
    canvas.after(ascii.domElement);
    ascii.setSize(window.innerWidth, window.innerHeight);
    return ascii;
  }
  function setLook(v) {
    look = v === 'ascii' ? 'ascii' : 'real';
    if (look === 'ascii') ensureAscii();
    if (ascii) ascii.domElement.style.display = look === 'ascii' ? '' : 'none';
    canvas.style.opacity = look === 'ascii' ? '0' : '1';
    // brighter light in ASCII so the flower colours read clearly as text
    renderer.toneMappingExposure = look === 'ascii' ? 2.1 : 1.1;
    // plain dark sky and no glow behind the bouquet, so only the flowers become text
    scene.background = look === 'ascii' ? new THREE.Color('#000000') : skyTex;
    halo.visible = look !== 'ascii';
  }

  // ---------------------------------------------------------------------
  // Camera framing: close enough to feel the flowers
  // ---------------------------------------------------------------------
  const view = { x: 0, y: 0, cx: 0, cy: 0 };
  let camGoal = null;

  const headCentre = () => FOCUS.clone().addScaledVector(AXIS, L * 0.62).add(new V3(0, -0.35, 0));

  function frameCamera(animate) {
    const aspect = window.innerWidth / window.innerHeight;
    let dist = (L * 1.35 + 1.3) * 3.0;
    if (aspect < 0.85) dist *= Math.pow(0.85 / aspect, 0.85);
    controls.minDistance = dist * 0.5;
    controls.maxDistance = dist * 1.7;
    const tgt = headCentre();
    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 0.01) dir.set(0, 0.28, 1);
    dir.normalize();
    camGoal = { target: tgt, pos: tgt.clone().addScaledVector(dir, dist) };
    if (!animate) { controls.target.copy(camGoal.target); camera.position.copy(camGoal.pos); camGoal = null; }
    halo.position.set(0, tgt.y + 0.2, FOCUS.z - 2.4);
    halo.scale.setScalar(5 + L * 2.6);
    fill.position.set(0, W ? W.neckY + 0.8 : 0, (W ? W.zc : 0) + L + 1.2);
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize(w, h);
    if (ascii) ascii.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    frameCamera(false);
  }

  // ---------------------------------------------------------------------
  // Touch and hover: feel the flowers
  // ---------------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const sphere = new THREE.Sphere();
  const pointer = new THREE.Vector2(2, 2);
  let hovered = null;

  function flowerAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    let best = null, bestD = Infinity;
    const hit = new V3();
    for (const f of flowers) {
      f.root.getWorldPosition(sphere.center);
      sphere.radius = f.R * 0.95;
      if (ray.ray.intersectSphere(sphere, hit)) {
        const d = hit.distanceTo(ray.ray.origin);
        if (d < bestD) { bestD = d; best = f; }
      }
    }
    return best;
  }

  let downAt = null;
  let lastPtr = null;
  canvas.addEventListener('pointermove', (e) => {
    const f = flowerAt(e.clientX, e.clientY);
    canvas.style.cursor = f ? 'pointer' : '';
    if (f && lastPtr) {
      // brushing past a flower pushes it a little, like touching a real one
      const dx = (e.clientX - lastPtr[0]) / window.innerWidth;
      const dy = (e.clientY - lastPtr[1]) / window.innerHeight;
      f.vy += Math.max(-0.8, Math.min(0.8, dx * 9));
      f.vx += Math.max(-0.8, Math.min(0.8, dy * 9));
    }
    lastPtr = [e.clientX, e.clientY];
  });
  canvas.addEventListener('pointerleave', () => { lastPtr = null; });
  canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    const f = flowerAt(e.clientX, e.clientY);
    if (!f) return;
    // a gentle tap: the flower nods and settles back on its stem
    f.vx += 1.4;
    f.vy += (Math.random() - 0.5) * 1.0;
  });

  // ---------------------------------------------------------------------
  // Falling petals (celebration)
  // ---------------------------------------------------------------------
  const RAIN_N = 170;
  const rain = new THREE.InstancedMesh(petalGeometry(0.13, 0.1, 0.18, 0.45, 'round'), instMat, RAIN_N);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  const rainData = [];
  const rainDummy = new THREE.Object3D();
  let rainOn = false, rainT = 0;

  function petalRain() {
    const cols = flowers.length ? flowers.filter((f) => f.type !== 'lavender').map((f) => f.colour) : ['#ffc21f'];
    if (!cols.length) cols.push('#ffc21f');
    const top = headCentre().y + 2.6;
    const c = new THREE.Color();
    rainData.length = 0;
    for (let i = 0; i < RAIN_N; i++) {
      rainData.push({
        p: new V3((Math.random() - 0.5) * (L * 3.2 + 3), top + Math.random() * 3, FOCUS.z + L * 0.5 + (Math.random() - 0.5) * 3),
        vy: -(0.45 + Math.random() * 0.35),
        drift: 0.25 + Math.random() * 0.35,
        r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        w: new V3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(3),
        delay: Math.random() * 3,
        ph: Math.random() * 6,
      });
      c.set(cols[i % cols.length]).offsetHSL(0, 0, (Math.random() - 0.5) * 0.12);
      rain.setColorAt(i, c);
    }
    rain.instanceColor.needsUpdate = true;
    rain.visible = true;
    rainOn = true;
    rainT = 0;
  }

  function updateRain(dt) {
    if (!rainOn) return;
    rainT += dt;
    let alive = false;
    const floor = (W ? W.y0 : -3) - 2.5;
    rainData.forEach((d, i) => {
      if (rainT < d.delay) {
        rainDummy.scale.setScalar(0.0001);
        alive = true;
      } else {
        const t = rainT - d.delay;
        d.p.y += d.vy * dt;
        d.p.x += Math.sin(t * 1.6 + d.ph) * d.drift * dt;
        d.p.z += Math.cos(t * 1.2 + d.ph) * d.drift * 0.5 * dt;
        d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt;
        rainDummy.scale.setScalar(d.p.y > floor ? 1 : 0.0001);
        if (d.p.y > floor) alive = true;
      }
      rainDummy.position.copy(d.p);
      rainDummy.rotation.copy(d.r);
      rainDummy.updateMatrix();
      rain.setMatrixAt(i, rainDummy.matrix);
    });
    rain.instanceMatrix.needsUpdate = true;
    if (!alive) { rainOn = false; rain.visible = false; }
  }

  // ---------------------------------------------------------------------
  // Animation loop
  // ---------------------------------------------------------------------
  let last = performance.now() / 1000;
  const col = new THREE.Color();

  function frame() {
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, now - last);
    last = now;
    const k = 1 - Math.exp(-dt * 5);

    const gust = (tt) => 0.55 * Math.sin(tt * 0.37) + 0.3 * Math.sin(tt * 0.83 + 1.3) + 0.15 * Math.sin(tt * 1.9 + 0.4);
    for (const f of flowers) {
      f.root.position.lerp(f.target, k);
      f.root.quaternion.slerp(f.quat, k);
      f.head.scale.setScalar(Math.max(0.0001, easeOut(clamp01((now - f.born) / 0.9))));
      // the breeze travels across the bouquet
      const wind = gust(now * 0.9 - f.root.position.x * 0.35 - f.root.position.y * 0.15);
      for (const p of f.petals) {
        const o = easeOut(clamp01((now - f.born - 0.1 - p.delay) / 1.4));
        p.mesh.rotation.x = lerp(p.closed, p.open, o) + Math.sin(now * 2.7 + p.phase) * 0.012 * (0.6 + Math.abs(wind));
      }
      // each stem is a spring: pushed by touch, then it settles back
      const stiff = 26 / (0.5 + f.R), damp = 2.6;
      f.vx += (-stiff * f.ax - damp * f.vx) * dt;
      f.vy += (-stiff * f.ay - damp * f.vy) * dt;
      f.ax += f.vx * dt;
      f.ay += f.vy * dt;
      f.sway.rotation.x = 0.035 * wind + f.ax;
      f.sway.rotation.y = 0.03 * gust(now * 0.7 + f.phase) + f.ay;
      f.sway.rotation.z = 0.02 * wind;
      updateStem(f, now);
    }
    updateRain(dt);

    MAT.satin.color.lerp(col.set(opts.ribbon), k);
    const lightsOn = opts.lights ? 1 : 0;
    bulbs.forEach((b) => { b.mat.emissiveIntensity = lightsOn * (1.6 + 2.6 * (0.5 + 0.5 * Math.sin(now * b.speed + b.phase))); });
    fill.intensity = 0.6 + lightsOn * 1.0;

    if (camGoal) {
      controls.target.lerp(camGoal.target, k * 0.8);
      camera.position.lerp(camGoal.pos, k * 0.8);
      if (camera.position.distanceTo(camGoal.pos) < 0.01) camGoal = null;
    }
    view.cx = lerp(view.cx, view.x, k);
    view.cy = lerp(view.cy, view.y, k);
    const w = window.innerWidth, h = window.innerHeight;
    camera.setViewOffset(w, h, -view.cx, view.cy, w, h);

    for (let i = 0; i < STAR_N; i++) {
      const v = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.8 + starPhase[i]));
      starCol[i * 3] = v; starCol[i * 3 + 1] = v * 0.95; starCol[i * 3 + 2] = v * 0.85;
    }
    starGeo.attributes.color.needsUpdate = true;

    for (let i = 0; i < FLY_N; i++) {
      const d = flyData[i];
      const a = now * d.s + d.p;
      flyPos[i * 3] = d.c.x + Math.cos(a) * d.r + Math.sin(a * 0.37) * 0.3;
      flyPos[i * 3 + 1] = d.c.y + Math.sin(a * 1.3) * d.r * 0.6;
      flyPos[i * 3 + 2] = d.c.z + Math.sin(a) * d.r;
      const g = 0.15 + 0.85 * Math.pow(Math.abs(Math.sin(now * 0.9 + d.p)), 3);
      flyCol[i * 3] = d.hue[0] * g; flyCol[i * 3 + 1] = d.hue[1] * g; flyCol[i * 3 + 2] = d.hue[2] * g;
    }
    flyGeo.attributes.position.needsUpdate = true;
    flyGeo.attributes.color.needsUpdate = true;

    const dustOn = flowers.length ? 1 : 0;
    for (let i = 0; i < DUST_N; i++) {
      const d = dustData[i];
      d.life += dt * (0.25 + d.v * 0.3);
      d.y += d.v * dt * 0.4;
      if (d.life > 1) resetDust(d);
      const a = Math.sin(d.life * Math.PI) * dustOn;
      dustPos[i * 3] = d.x + Math.sin(now + i) * 0.05;
      dustPos[i * 3 + 1] = d.y;
      dustPos[i * 3 + 2] = d.z;
      col.setRGB(1, 0.9, 0.6).multiplyScalar(a * 0.45);
      dustCol[i * 3] = col.r; dustCol[i * 3 + 1] = col.g; dustCol[i * 3 + 2] = col.b;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustGeo.attributes.color.needsUpdate = true;

    controls.update();
    if (look === 'ascii') {
      if (now - asciiLast > 0.045) { asciiLast = now; ascii.render(scene, camera); }
    } else {
      composer.render();
    }
    requestAnimationFrame(frame);
  }

  let resumeTimer = null;
  controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(resumeTimer); });
  controls.addEventListener('end', () => { resumeTimer = setTimeout(() => { controls.autoRotate = true; }, 5000); });

  document.fonts?.ready.then(() => { MAT.tag.map = tagTexture(); MAT.tag.needsUpdate = true; });

  // ---------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------
  function setFlowers(ids) {
    // Keep the flowers that are still wanted; grow new ones; remove the rest.
    const pool = {};
    flowers.forEach((f) => { (pool[f.id] = pool[f.id] || []).push(f); });
    const next = [];
    ids.map((id) => LEGACY[id] || id).forEach((id) => {
      if (!SIZE[id.split(':')[0]]) return;
      const reuse = pool[id] && pool[id].shift();
      next.push(reuse || createFlower(id));
    });
    Object.values(pool).flat().forEach(disposeFlower);
    flowers.length = 0;
    flowers.push(...next);
    arrange();
  }

  function regrow() {
    const now = performance.now() / 1000;
    flowers.forEach((f, i) => { f.born = now + i * 0.12; });
  }

  window.bouquet3d = {
    setFlowers,
    setLook,
    regrow,
    petalRain,
    setPaper(c) { opts.paper = c; MAT.paper.map = paperTexture(c); MAT.paper.needsUpdate = true; },
    setRibbon(c) { opts.ribbon = c; },
    setLights(on) { opts.lights = on; lightsGroup.visible = on; },
    setFillers(o) { Object.assign(opts, o); if (W) { fillGroup.clear(); extras.remove(fillGroup); buildFillers(); } },
    setView(v) { view.x = v.x || 0; view.y = v.y || 0; },
    setTag(a, b) {
      if (a === tagText[0] && b === tagText[1]) return;
      tagText[0] = a; tagText[1] = b;
      const old = MAT.tag.map;
      MAT.tag.map = tagTexture(); MAT.tag.needsUpdate = true;
      old.dispose();
    },
  };

  window.addEventListener('resize', resize);
  arrange();
  resize();
  loading.classList.add('is-hidden');
  requestAnimationFrame(frame);
  document.dispatchEvent(new Event('bouquet3d-ready'));
})();
