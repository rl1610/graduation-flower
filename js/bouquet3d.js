/*
 * The 3D sunflower bouquet (Three.js).
 *
 * Real 3D sunflowers (curved, veined petals that open, a seed head with
 * depth), stems, leaves, kraft and cream paper, a satin bow, glowing fairy
 * lights, fireflies and stars. Drag to turn it; tap a sunflower to twirl it.
 *
 * Loaded as a normal script that imports Three.js through the import map,
 * so it also works when index.html is opened straight from the disk.
 */
(async function () {
  'use strict';

  const canvas = document.getElementById('scene3d');
  const loading = document.getElementById('loading');

  let THREE, OrbitControls, EffectComposer, RenderPass, UnrealBloomPass, OutputPass;
  try {
    THREE = await import('three');
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
    ({ EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js'));
    ({ RenderPass } = await import('three/addons/postprocessing/RenderPass.js'));
    ({ UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js'));
    ({ OutputPass } = await import('three/addons/postprocessing/OutputPass.js'));
  } catch (e) {
    loading.textContent = 'The 3D bouquet needs an internet connection to load. Please connect and refresh.';
    document.body.classList.add('no3d');
    return;
  }

  const V3 = THREE.Vector3;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutBack = (x) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);

  let seed = 20260;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------------------------------------------------------------------
  // Renderer, scene, camera
  // ---------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 300);
  const BASE_DIST = 11.2;
  const TARGET = new V3(0, 1.3, 0);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 16;
  controls.minPolarAngle = Math.PI * 0.22;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.55;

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
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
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

  function petalTexture() {
    const [c, g] = makeCanvas(128, 512);
    const grd = g.createLinearGradient(0, 512, 0, 0);
    grd.addColorStop(0, '#9a4502');
    grd.addColorStop(0.1, '#d77405');
    grd.addColorStop(0.32, '#fbb11b');
    grd.addColorStop(0.72, '#ffd03a');
    grd.addColorStop(1, '#ffe27e');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 512);
    // veins running along the petal
    for (let i = 0; i < 11; i++) {
      const x = 8 + i * 11 + rand() * 4;
      g.strokeStyle = `rgba(150,72,0,${0.16 + rand() * 0.14})`;
      g.lineWidth = 1 + rand();
      g.beginPath();
      g.moveTo(64 + (x - 64) * 0.25, 512);
      g.quadraticCurveTo(x + (rand() - 0.5) * 8, 260, 64 + (x - 64) * 0.7, 0);
      g.stroke();
    }
    // soft mottling
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(255,${200 + rand() * 55},${80 + rand() * 80},${rand() * 0.08})`;
      g.fillRect(rand() * 128, rand() * 512, 1 + rand() * 2, 2 + rand() * 6);
    }
    return colourTex(c);
  }

  function discTextures() {
    const S = 512, m = S / 2, R = 250;
    const [c, g] = makeCanvas(S, S);
    const [cb, gb] = makeCanvas(S, S);
    const grd = g.createRadialGradient(m - 20, m - 20, 0, m, m, R);
    grd.addColorStop(0, '#8a9a3a');
    grd.addColorStop(0.16, '#5e6620');
    grd.addColorStop(0.33, '#5a3a12');
    grd.addColorStop(0.84, '#3e220a');
    grd.addColorStop(1, '#7a4a16');
    g.fillStyle = '#3a210a'; g.fillRect(0, 0, S, S);
    g.fillStyle = grd; g.beginPath(); g.arc(m, m, R, 0, Math.PI * 2); g.fill();
    gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S);

    const n = 1100;
    for (let k = 1; k < n; k++) {
      const t = Math.sqrt(k / n);
      const a = k * GOLDEN;
      const d = t * (R - 6);
      const x = m + Math.cos(a) * d, y = m + Math.sin(a) * d;
      const s = 2.2 + t * 4.6;
      let col;
      if (t < 0.24) col = k % 2 ? '#64722a' : '#3f4916';
      else if (t < 0.86) col = k % 3 ? '#2a1506' : '#6a4014';
      else col = k % 2 ? '#e8b034' : '#b8761c';
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = col;
      g.beginPath(); g.ellipse(0, 0, s, s * 0.72, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,230,160,0.18)';
      g.beginPath(); g.ellipse(-s * 0.25, -s * 0.2, s * 0.35, s * 0.25, 0, 0, Math.PI * 2); g.fill();
      g.restore();
      const rg = gb.createRadialGradient(x, y, 0, x, y, s);
      rg.addColorStop(0, '#fff'); rg.addColorStop(1, '#000');
      gb.fillStyle = rg; gb.beginPath(); gb.arc(x, y, s, 0, Math.PI * 2); gb.fill();
    }
    // pollen
    for (let k = 0; k < 160; k++) {
      const a = rand() * Math.PI * 2, d = R * (0.82 + rand() * 0.16);
      g.fillStyle = `rgba(255,${210 + rand() * 40},90,${0.5 + rand() * 0.5})`;
      g.beginPath(); g.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, 1 + rand() * 1.6, 0, Math.PI * 2); g.fill();
    }
    const bump = new THREE.CanvasTexture(cb);
    return [colourTex(c), bump];
  }

  function paperTexture(base, fibreLight, fibreDark) {
    const [c, g] = makeCanvas(512, 512);
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      g.strokeStyle = rand() < 0.5 ? fibreLight : fibreDark;
      g.globalAlpha = 0.05 + rand() * 0.12;
      g.lineWidth = 0.5 + rand();
      const x = rand() * 512, y = rand() * 512, l = 4 + rand() * 16, a = rand() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    g.globalAlpha = 1;
    return colourTex(c, true);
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
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(${20 + rand() * 40},${60 + rand() * 60},20,${rand() * 0.12})`;
      g.fillRect(rand() * 256, rand() * 512, 2, 2);
    }
    return colourTex(c);
  }

  function tagTexture() {
    const [c, g] = makeCanvas(256, 140);
    g.fillStyle = '#fff6e3'; g.fillRect(0, 0, 256, 140);
    g.strokeStyle = '#d9a93f'; g.lineWidth = 6; g.strokeRect(6, 6, 244, 128);
    g.fillStyle = '#8a5212'; g.font = '700 40px "Dancing Script", cursive'; g.textAlign = 'center';
    g.fillText('Class of', 128, 58);
    g.fillStyle = '#1f2a44'; g.font = '700 46px "Playfair Display", serif';
    g.fillText(String(new Date().getFullYear()), 128, 112);
    return colourTex(c);
  }

  // ---------------------------------------------------------------------
  // Materials
  // ---------------------------------------------------------------------
  const petalTex = petalTexture();
  const [discTex, discBump] = discTextures();
  const MAT = {
    petalFront: new THREE.MeshStandardMaterial({ map: petalTex, side: THREE.DoubleSide, roughness: 0.55, emissive: new THREE.Color('#ff8f00'), emissiveIntensity: 0.07 }),
    petalBack: new THREE.MeshStandardMaterial({ map: petalTex, color: '#e3a04e', side: THREE.DoubleSide, roughness: 0.62, emissive: new THREE.Color('#ff7a00'), emissiveIntensity: 0.04 }),
    bract: new THREE.MeshStandardMaterial({ color: '#4a7a2c', side: THREE.DoubleSide, roughness: 0.7 }),
    disc: new THREE.MeshStandardMaterial({ map: discTex, bumpMap: discBump, bumpScale: 1.2, roughness: 1, metalness: 0, emissive: new THREE.Color('#3a2006'), emissiveIntensity: 0.35 }),
    calyx: new THREE.MeshStandardMaterial({ color: '#4d7a30', roughness: 0.8 }),
    stem: new THREE.MeshStandardMaterial({ color: '#4c7a31', roughness: 0.65 }),
    leaf: new THREE.MeshStandardMaterial({ map: leafTexture(), side: THREE.DoubleSide, roughness: 0.6 }),
    kraft: new THREE.MeshStandardMaterial({ map: paperTexture('#c3925f', '#e2bb8b', '#8d6137'), side: THREE.DoubleSide, roughness: 0.95, transparent: true, emissive: new THREE.Color('#5a3412'), emissiveIntensity: 0.3 }),
    cream: new THREE.MeshStandardMaterial({ map: paperTexture('#e9dac2', '#f8efdf', '#cdb999'), side: THREE.DoubleSide, roughness: 0.9, transparent: true, emissive: new THREE.Color('#4a3418'), emissiveIntensity: 0.25 }),
    satin: new THREE.MeshPhysicalMaterial({ color: '#1d2a5c', roughness: 0.32, sheen: 1, sheenColor: new THREE.Color('#8ea0ff'), sheenRoughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    gold: new THREE.MeshStandardMaterial({ color: '#e2b448', metalness: 0.85, roughness: 0.3 }),
    wire: new THREE.MeshStandardMaterial({ color: '#4d4030', roughness: 0.6 }),
    tag: new THREE.MeshStandardMaterial({ map: tagTexture(), roughness: 0.8, side: THREE.DoubleSide }),
    babys: new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.6, emissive: new THREE.Color('#fff2d0'), emissiveIntensity: 0.15 }),
    euca: new THREE.MeshStandardMaterial({ color: '#8fae99', roughness: 0.75, side: THREE.DoubleSide }),
  };

  // ---------------------------------------------------------------------
  // Geometry builders
  // ---------------------------------------------------------------------
  /** A petal: pointed, cupped across, tip curling back. Base at origin, along +Y. */
  function petalGeometry(len, width, curl) {
    const geo = new THREE.PlaneGeometry(1, 1, 6, 18);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), t = p.getY(i) + 0.5;
      const prof = Math.pow(Math.sin(Math.PI * Math.min(t * 0.97 + 0.03, 1)), 0.62) * (1 - 0.18 * t);
      const X = x * width * prof;
      const Y = t * len;
      const Z = Math.pow(x * 2, 2) * width * 0.28 * prof - len * curl * t * t;
      p.setXYZ(i, X, Y, Z);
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
      const X = x * width * prof;
      const Y = t * len;
      const Z = -len * 0.3 * t * t + Math.pow(x * 2, 2) * width * 0.18 + Math.sin(t * 9 + x * 3) * len * 0.012;
      p.setXYZ(i, X, Y, Z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  /** A seed-head dome facing +Z with flat (front-on) texture mapping. */
  function domeGeometry(r, depth, facing) {
    const geo = new THREE.SphereGeometry(1, 56, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    geo.rotateX(facing * Math.PI / 2);
    geo.scale(r, r, depth);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * r) + 0.5, p.getY(i) / (2 * r) + 0.5);
    geo.computeVertexNormals();
    return geo;
  }

  /** Paper cone around the stems; higher at the back, lower at the front. */
  const WRAP = { y0: -0.95, r0: 0.1, slope: 0.74 };
  const wrapRadiusAt = (y) => WRAP.r0 + (y - WRAP.y0) * WRAP.slope;

  function wrapGeometry(topBack, topFront, ruffle, phase, scale) {
    const segA = 120, segV = 28;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= segA; i++) {
      const phi = (i / segA) * Math.PI * 2;
      const front = Math.pow((Math.cos(phi) + 1) / 2, 1.6);
      const top = lerp(topBack, topFront, front) + Math.sin(phi * 3 + phase) * 0.05;
      for (let j = 0; j <= segV; j++) {
        const v = j / segV;
        const y = lerp(WRAP.y0, top, v);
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

  // ---------------------------------------------------------------------
  // A sunflower
  // ---------------------------------------------------------------------
  const flowers = [];
  const pickables = [];

  function createSunflower(R) {
    const root = new THREE.Group();
    const sway = new THREE.Group();
    const head = new THREE.Group();
    root.add(sway); sway.add(head);

    const dr = R * 0.4;
    const disc = new THREE.Mesh(domeGeometry(dr, dr * 0.16, 1), MAT.disc);
    disc.position.z = dr * 0.02;
    head.add(disc);
    const calyx = new THREE.Mesh(domeGeometry(dr * 1.08, dr * 0.62, -1), MAT.calyx);
    head.add(calyx);

    const petals = [];
    const rings = [
      { n: 16, len: R * 0.5, w: R * 0.17, mat: MAT.bract, open: -0.62, z: -dr * 0.28, r0: dr * 0.72, off: 0.5, curl: 0.12 },
      { n: 22, len: R * 0.68, w: R * 0.2, mat: MAT.petalBack, open: -0.34, z: -dr * 0.13, r0: dr * 0.8, off: 0.5, curl: 0.24 },
      { n: 20, len: R * 0.6, w: R * 0.19, mat: MAT.petalFront, open: -0.12, z: -dr * 0.02, r0: dr * 0.86, off: 0, curl: 0.2 },
    ];
    rings.forEach((ring, ri) => {
      const geo = petalGeometry(ring.len, ring.w, ring.curl);
      for (let k = 0; k < ring.n; k++) {
        const pivot = new THREE.Group();
        pivot.rotation.z = ((k + ring.off) / ring.n) * Math.PI * 2 + (rand() - 0.5) * 0.12;
        pivot.position.z = ring.z;
        const mesh = new THREE.Mesh(geo, ring.mat);
        mesh.position.y = ring.r0;
        mesh.scale.set(0.85 + rand() * 0.3, 0.9 + rand() * 0.2, 1);
        mesh.rotation.y = (rand() - 0.5) * 0.35;
        pivot.add(mesh);
        head.add(pivot);
        petals.push({ mesh, open: ring.open + (rand() - 0.5) * 0.14, closed: 1.5, delay: ri * 0.1 + rand() * 0.18 });
      }
    });

    const f = { root, sway, head, petals, R, spin: -1, phase: rand() * 10 };
    head.traverse((o) => { if (o.isMesh) { o.userData.flower = f; pickables.push(o); } });
    flowers.push(f);
    return f;
  }

  // ---------------------------------------------------------------------
  // The bouquet
  // ---------------------------------------------------------------------
  const bouquet = new THREE.Group();
  scene.add(bouquet);

  const NECK = new V3(0, -0.3, 0);
  const FOCUS = new V3(0, 0.55, -2.1);
  const LAYOUT = [
    [0, 1.78, 0.42, 0.56],
    [-0.8, 1.55, 0.12, 0.5],
    [0.82, 1.58, 0.1, 0.5],
    [-0.42, 2.3, -0.2, 0.44],
    [0.46, 2.34, -0.22, 0.45],
    [-1.2, 1.02, 0.05, 0.44],
    [1.22, 1.05, 0.02, 0.45],
    [-0.5, 1.05, 0.62, 0.48],
    [0.52, 1.08, 0.6, 0.48],
    [0, 2.62, -0.5, 0.36],
    [-1.05, 2.0, -0.45, 0.36],
    [1.08, 2.02, -0.48, 0.36],
  ];

  const stems = [];
  LAYOUT.forEach(([x, y, z, R], i) => {
    const f = createSunflower(R);
    const pos = new V3(x, y, z);
    const dir = pos.clone().sub(FOCUS).normalize();
    f.root.position.copy(pos);
    f.root.lookAt(pos.clone().add(dir));
    f.index = i;
    bouquet.add(f.root);

    const back = pos.clone().sub(dir.clone().multiplyScalar(R * 0.22));
    const neck = NECK.clone().add(new V3((rand() - 0.5) * 0.12, 0, (rand() - 0.5) * 0.12));
    const bottom = new V3(neck.x * 1.6, -1.55 - rand() * 0.08, neck.z * 1.6);
    const mid = neck.clone().lerp(back, 0.55).add(new V3(x * 0.12, 0, z * 0.1));
    const curve = new THREE.CatmullRomCurve3([bottom, neck, mid, back]);
    const geo = new THREE.TubeGeometry(curve, 48, 0.034, 8, false);
    const stem = new THREE.Mesh(geo, MAT.stem);
    stem.userData.count = geo.index.count;
    geo.setDrawRange(0, 0);
    bouquet.add(stem);
    stems.push(stem);
  });

  // Big sunflower leaves coming out of the wrap
  const leaves = [];
  [
    [-1.05, 0.55, 0.35, 0.95, 0.5, -0.9, 0.5],
    [1.05, 0.58, 0.3, 0.95, 0.5, 0.9, 0.5],
    [-0.6, 0.35, 0.85, 0.8, 0.42, -0.6, 0.9],
    [0.62, 0.36, 0.82, 0.8, 0.42, 0.6, 0.9],
    [0, 0.9, -1.1, 0.9, 0.48, 0, -0.4],
  ].forEach(([x, y, z, len, w, rz, rx]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x * 0.55, y, z * 0.45);
    pivot.rotation.set(rx * 0.6, 0, rz);
    const leaf = new THREE.Mesh(leafGeometry(len, w), MAT.leaf);
    pivot.add(leaf);
    pivot.scale.setScalar(0.0001);
    bouquet.add(pivot);
    leaves.push(pivot);
  });

  // Eucalyptus sprigs and baby's breath peeking out
  const fillers = new THREE.Group();
  bouquet.add(fillers);
  const eucaLeaf = new THREE.CircleGeometry(0.07, 16);
  [[-1.5, 2.1, -0.6], [1.55, 2.0, -0.6], [-0.9, 2.9, -0.8], [0.95, 2.85, -0.8], [-1.7, 1.4, -0.2], [1.72, 1.45, -0.2]].forEach(([x, y, z]) => {
    const tip = new V3(x, y, z);
    const curve = new THREE.QuadraticBezierCurve3(NECK.clone().add(new V3(0, 0.5, 0)), new V3(x * 0.4, y * 0.6, z * 0.4), tip);
    fillers.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.012, 5), MAT.euca));
    for (let k = 4; k <= 12; k++) {
      const t = k / 12;
      const p = curve.getPoint(t);
      const leaf = new THREE.Mesh(eucaLeaf, MAT.euca);
      leaf.position.copy(p).add(new V3((k % 2 ? 1 : -1) * 0.06, 0, 0.02));
      leaf.lookAt(p.clone().add(new V3(0, 0, 1)));
      leaf.scale.setScalar(1 - t * 0.4);
      fillers.add(leaf);
    }
  });
  const babyGeo = new THREE.SphereGeometry(0.028, 8, 6);
  for (let k = 0; k < 90; k++) {
    const a = rand() * Math.PI * 2, rr = 1.0 + rand() * 0.75;
    const m = new THREE.Mesh(babyGeo, MAT.babys);
    m.position.set(Math.cos(a) * rr, 1.2 + rand() * 1.6 - Math.abs(Math.cos(a)) * 0.4, -0.35 + Math.sin(a) * 0.45 - 0.2);
    m.scale.setScalar(0.6 + rand() * 0.8);
    fillers.add(m);
  }
  fillers.scale.setScalar(0.0001);

  // Paper wrap: kraft outside, cream inside
  const kraft = new THREE.Mesh(wrapGeometry(1.4, 0.32, 0.05, 0, 1), MAT.kraft);
  const cream = new THREE.Mesh(wrapGeometry(1.55, 0.58, 0.07, 1.3, 0.94), MAT.cream);
  bouquet.add(kraft, cream);

  // Satin ribbon, bow, tails and a gift tag
  const ribbon = new THREE.Group();
  const RIB_Y = -0.42;
  const band = new THREE.Mesh(new THREE.TorusGeometry(wrapRadiusAt(RIB_Y) + 0.02, 0.045, 12, 72), MAT.satin);
  band.rotation.x = Math.PI / 2;
  band.position.y = RIB_Y;
  band.scale.set(1, 1, 1.6);
  ribbon.add(band);
  const front = wrapRadiusAt(RIB_Y) + 0.06;
  [-1, 1].forEach((s) => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.052, 14, 40), MAT.satin);
    loop.position.set(s * 0.17, RIB_Y + 0.03, front);
    loop.scale.set(1.15, 0.62, 0.45);
    loop.rotation.z = s * 0.35;
    ribbon.add(loop);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.5, 0.012), MAT.satin);
    tail.position.set(s * 0.1, RIB_Y - 0.26, front + 0.02);
    tail.rotation.z = s * 0.28;
    ribbon.add(tail);
  });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), MAT.satin);
  knot.scale.set(1, 1.1, 0.7);
  knot.position.set(0, RIB_Y + 0.02, front + 0.03);
  ribbon.add(knot);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.23), MAT.tag);
  tag.position.set(0.42, RIB_Y - 0.36, front + 0.06);
  tag.rotation.set(-0.1, -0.15, -0.22);
  ribbon.add(tag);
  const stringCurve = new THREE.QuadraticBezierCurve3(new V3(0.05, RIB_Y, front + 0.04), new V3(0.25, RIB_Y - 0.05, front + 0.08), new V3(0.3, RIB_Y - 0.27, front + 0.06));
  ribbon.add(new THREE.Mesh(new THREE.TubeGeometry(stringCurve, 16, 0.006, 5), MAT.gold));
  ribbon.scale.setScalar(0.0001);
  bouquet.add(ribbon);

  // Fairy lights spiralling round the wrap
  const bulbs = [];
  const lights = new THREE.Group();
  {
    const pts = [];
    const turns = 2.2, N = 160;
    for (let k = 0; k <= N; k++) {
      const t = k / N;
      const y = lerp(-0.62, 0.3, t);
      const phi = t * turns * Math.PI * 2 + 0.6;
      const r = wrapRadiusAt(y) + 0.045;
      pts.push(new V3(Math.sin(phi) * r, y + Math.sin(t * 40) * 0.01, Math.cos(phi) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    lights.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 300, 0.005, 5), MAT.wire));
    const bulbGeo = new THREE.SphereGeometry(0.026, 12, 8);
    const count = 34;
    for (let k = 0; k < count; k++) {
      const mat = new THREE.MeshStandardMaterial({ color: '#2a2010', emissive: new THREE.Color('#ffc861'), emissiveIntensity: 0 });
      const b = new THREE.Mesh(bulbGeo, mat);
      b.position.copy(curve.getPoint((k + 0.5) / count));
      lights.add(b);
      bulbs.push({ mat, phase: rand() * Math.PI * 2, speed: 1.5 + rand() * 2 });
    }
  }
  bouquet.add(lights);

  // ---------------------------------------------------------------------
  // Light, sky, stars, fireflies
  // ---------------------------------------------------------------------
  scene.background = skyTexture();
  scene.add(new THREE.HemisphereLight('#e2d6ff', '#3a2412', 0.5));
  const key = new THREE.DirectionalLight('#ffe2b0', 2.6);
  key.position.set(3.5, 6, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9d7cff', 1.6);
  rim.position.set(-5, 3, -5);
  scene.add(rim);
  const fill = new THREE.PointLight('#ffb347', 1.6, 4, 1.8);
  fill.position.set(0, 0.0, 1.9);
  scene.add(fill);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,215,140,0.85)', 'rgba(255,170,80,0.28)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.position.set(0, 1.1, -3);
  halo.scale.set(9.5, 9.5, 1);
  scene.add(halo);

  const dotTex = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.35)');

  // Stars on a far sphere
  const starGeo = new THREE.BufferGeometry();
  const STAR_N = 700;
  const starPos = new Float32Array(STAR_N * 3), starCol = new Float32Array(STAR_N * 3), starPhase = [];
  for (let k = 0; k < STAR_N; k++) {
    const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = 80;
    const s = Math.sqrt(1 - u * u);
    starPos.set([Math.cos(a) * s * r, Math.abs(u) * r * 0.9 - 8, Math.sin(a) * s * r], k * 3);
    starPhase.push(rand() * Math.PI * 2);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.55, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(stars);

  // Fireflies drifting around the bouquet
  const FLY_N = 110;
  const flyGeo = new THREE.BufferGeometry();
  const flyPos = new Float32Array(FLY_N * 3), flyCol = new Float32Array(FLY_N * 3);
  const flyData = [];
  const flyHues = [[1, 0.82, 0.45], [1, 0.7, 0.3], [0.6, 1, 0.85], [0.8, 0.7, 1]];
  for (let k = 0; k < FLY_N; k++) {
    flyData.push({
      c: new V3((rand() - 0.5) * 7, rand() * 4.2 - 1.2, (rand() - 0.5) * 5),
      r: 0.2 + rand() * 0.6, s: 0.2 + rand() * 0.5, p: rand() * 10, hue: flyHues[k % 4],
    });
  }
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  flyGeo.setAttribute('color', new THREE.BufferAttribute(flyCol, 3));
  const fireflies = new THREE.Points(flyGeo, new THREE.PointsMaterial({ size: 0.16, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(fireflies);

  // Magic dust rising from the flowers
  const DUST_N = 160;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(DUST_N * 3), dustCol = new Float32Array(DUST_N * 3);
  const dustData = [];
  function resetDust(d, k) {
    d.x = (rand() - 0.5) * 3; d.y = 0.6 + rand() * 2; d.z = (rand() - 0.5) * 1.6 + 0.2;
    d.v = 0.15 + rand() * 0.3; d.life = rand(); d.k = k;
  }
  for (let k = 0; k < DUST_N; k++) { const d = {}; resetDust(d, k); dustData.push(d); }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.07, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  // ---------------------------------------------------------------------
  // Post-processing: a soft magical bloom
  // ---------------------------------------------------------------------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.65, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize(w, h);
    camera.aspect = w / h;
    // Step back on narrow (phone) screens so the whole bouquet fits.
    const dist = BASE_DIST * Math.max(1, Math.pow(0.85 / camera.aspect, 0.8));
    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 0.01) dir.set(0, 0.16, 1);
    camera.position.copy(controls.target).add(dir.normalize().multiplyScalar(dist));
    controls.maxDistance = dist * 1.5;
    camera.updateProjectionMatrix();
  }
  camera.position.set(0, TARGET.y + 1.1, BASE_DIST);
  window.addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------------
  // Tap a sunflower
  // ---------------------------------------------------------------------
  const ray = new THREE.Raycaster();
  let downAt = null;
  canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    const p = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(p, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (!hit) return;
    const f = hit.object.userData.flower;
    f.spin = performance.now() / 1000;
    window.magic?.sparkle(e.clientX, e.clientY, 45, { speed: 3, spread: 3 });
  });

  // ---------------------------------------------------------------------
  // Animation
  // ---------------------------------------------------------------------
  let t0 = performance.now() / 1000;
  let burstDone = false;

  function regrow() {
    t0 = performance.now() / 1000;
    burstDone = false;
  }

  function screenOf(v) {
    const p = v.clone().project(camera);
    return [(p.x + 1) / 2 * window.innerWidth, (1 - p.y) / 2 * window.innerHeight];
  }

  const col = new THREE.Color();
  function frame() {
    const now = performance.now() / 1000;
    const t = now - t0;

    // Paper appears, stems grow, then leaves, flowers and petals open.
    const paper = clamp01(t / 0.9);
    MAT.kraft.opacity = paper; MAT.cream.opacity = paper;
    MAT.kraft.transparent = MAT.cream.transparent = paper < 1;

    stems.forEach((s, i) => {
      const p = easeOut(clamp01((t - 0.25 - i * 0.05) / 1.2));
      s.geometry.setDrawRange(0, Math.floor((s.userData.count * p) / 6) * 6);
    });
    leaves.forEach((l, i) => l.scale.setScalar(Math.max(0.0001, easeOutBack(clamp01((t - 0.9 - i * 0.08) / 0.7)))));
    fillers.scale.setScalar(Math.max(0.0001, easeOut(clamp01((t - 1.1) / 0.8))));

    flowers.forEach((f, i) => {
      const start = 1.1 + i * 0.11;
      f.head.scale.setScalar(Math.max(0.0001, easeOutBack(clamp01((t - start) / 0.8))));
      for (const p of f.petals) {
        const k = clamp01((t - start - 0.15 - p.delay) / 1.1);
        p.mesh.rotation.x = lerp(p.closed, p.open, easeOutBack(k));
      }
      // gentle breeze
      f.sway.rotation.x = Math.sin(now * 0.7 + f.phase) * 0.045;
      f.sway.rotation.y = Math.sin(now * 0.5 + f.phase * 1.7) * 0.05;
      // tap to twirl
      if (f.spin > 0) {
        const s = clamp01((now - f.spin) / 1.1);
        f.head.rotation.z = easeOutBack(s) * Math.PI * 2;
        if (s >= 1) { f.spin = -1; f.head.rotation.z = 0; }
      }
    });

    ribbon.scale.setScalar(Math.max(0.0001, easeOutBack(clamp01((t - 2.5) / 0.7))));

    const lightsOn = clamp01((t - 2.8) / 1.0);
    bulbs.forEach((b) => {
      b.mat.emissiveIntensity = lightsOn * (1.6 + 2.6 * (0.5 + 0.5 * Math.sin(now * b.speed + b.phase)));
    });
    fill.intensity = 0.6 + lightsOn * 1.1;

    if (!burstDone && t > 3) {
      burstDone = true;
      const [x, y] = screenOf(new V3(0, 1.7, 0.4));
      window.magic?.sparkle(x, y, 70, { speed: 3.4, spread: 8 });
    }

    // Stars twinkle
    for (let k = 0; k < STAR_N; k++) {
      const v = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.8 + starPhase[k]));
      starCol[k * 3] = v; starCol[k * 3 + 1] = v * 0.95; starCol[k * 3 + 2] = v * 0.85;
    }
    starGeo.attributes.color.needsUpdate = true;

    // Fireflies drift and pulse
    for (let k = 0; k < FLY_N; k++) {
      const d = flyData[k];
      const a = now * d.s + d.p;
      flyPos[k * 3] = d.c.x + Math.cos(a) * d.r + Math.sin(a * 0.37) * 0.3;
      flyPos[k * 3 + 1] = d.c.y + Math.sin(a * 1.3) * d.r * 0.6;
      flyPos[k * 3 + 2] = d.c.z + Math.sin(a) * d.r;
      const g = 0.15 + 0.85 * Math.pow(Math.abs(Math.sin(now * 0.9 + d.p)), 3);
      flyCol[k * 3] = d.hue[0] * g; flyCol[k * 3 + 1] = d.hue[1] * g; flyCol[k * 3 + 2] = d.hue[2] * g;
    }
    flyGeo.attributes.position.needsUpdate = true;
    flyGeo.attributes.color.needsUpdate = true;

    // Magic dust rises and fades once the flowers are open
    const dustOn = clamp01((t - 2.6) / 1.5);
    for (let k = 0; k < DUST_N; k++) {
      const d = dustData[k];
      d.life += 0.004 + d.v * 0.004;
      d.y += d.v * 0.006;
      if (d.life > 1) resetDust(d, k);
      const a = Math.sin(d.life * Math.PI) * dustOn;
      dustPos[k * 3] = d.x + Math.sin(now + k) * 0.05;
      dustPos[k * 3 + 1] = d.y;
      dustPos[k * 3 + 2] = d.z;
      col.setRGB(1, 0.88, 0.55).multiplyScalar(a);
      dustCol[k * 3] = col.r; dustCol[k * 3 + 1] = col.g; dustCol[k * 3 + 2] = col.b;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustGeo.attributes.color.needsUpdate = true;

    controls.update();
    composer.render();
    requestAnimationFrame(frame);
  }

  // Stop the slow spin while someone is turning it, resume afterwards.
  let resumeTimer = null;
  controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(resumeTimer); });
  controls.addEventListener('end', () => { resumeTimer = setTimeout(() => { controls.autoRotate = true; }, 4000); });

  // Redraw the tag once the fonts are ready.
  document.fonts?.ready.then(() => { MAT.tag.map = tagTexture(); MAT.tag.needsUpdate = true; });

  loading.classList.add('is-hidden');
  document.body.classList.add('ready');
  requestAnimationFrame(frame);

  window.bouquet3d = { regrow };
})();
