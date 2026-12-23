// Complete visual redesign of Shukhobrishti C-Gate Society Market Complex & perimeter shops
// Authentic Kolkata neighbourhood bazaar atmosphere:
// - Multilingual Bengali + Hindi + English illuminated acrylic signboards (emissive at dusk/night)
// - Poly Haven PBR anti-skid tiled interiors, corrugated rolling shutters, scalloped awnings w/ steel arms
// - High-DPI stocked wall racks, glass beverage chillers, slatted sabzi bins, jute rice sacks,
//   hanging banana bunches, digital scales, samovar kettles, kulhad stacks, biryani handi & gas cylinders
// - Split-AC compressor units, PVC drain pipes, meter boxes, catenary overhead cables, boom barrier
// - Warm dusk/night shopfront illumination + subtle additive ground glow pools
// - Live MakeHuman shopkeepers & browsing shoppers (WebGL mode only; software tests stay fast/clean)
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { finish } from './finishes.js';
import { makeAvatar, skinTones } from './avatar.js';

function makeCanvasTex(w, h, draw, srgb = true) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(cv);
  if (srgb) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSignTexture(title, local, sub, code, bg, fg, accent) {
  return makeCanvasTex(1024, 256, (g, w, h) => {
    // Rich gradient lightbox backing
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, '#0d1114');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // Subtle acrylic sheen band
    const sheen = g.createLinearGradient(0, 0, 0, h * 0.45);
    sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen;
    g.fillRect(10, 10, w - 20, h * 0.45);
    // Outer metallic/gold bezel
    g.strokeStyle = accent;
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    // Inner hairline
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 2;
    g.strokeRect(20, 20, w - 40, h - 40);
    // Shop code badge top-left
    if (code) {
      g.fillStyle = accent;
      g.fillRect(30, 28, 118, 42);
      g.fillStyle = '#111518';
      g.font = '900 24px -apple-system, system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(code, 89, 50);
    }
    // Opening hours badge top-right
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.fillRect(w - 205, 28, 175, 38);
    g.fillStyle = 'rgba(255,248,230,0.88)';
    g.font = '700 18px -apple-system, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('7 AM – 10 PM', w - 117, 48);
    // Bengali + Hindi local script row (separate font passes so Bengali & Devanagari glyphs never bleed)
    if (local) {
      g.fillStyle = accent;
      g.textAlign = 'center';
      const parts = local.split(' · ');
      if (parts.length === 2) {
        g.font = '700 32px "Kohinoor Bangla", "Noto Sans Bengali", sans-serif';
        g.fillText(parts[0], w / 2 - 148, 72, 275);
        g.font = '700 30px -apple-system, system-ui, sans-serif';
        g.fillText('·', w / 2, 72, 24);
        g.font = '700 32px "Kohinoor Devanagari", "Noto Sans Devanagari", sans-serif';
        g.fillText(parts[1], w / 2 + 148, 72, 275);
      } else {
        g.font = '700 34px "Kohinoor Bangla", "Noto Sans Bengali", "Kohinoor Devanagari", "Noto Sans Devanagari", -apple-system, sans-serif';
        g.fillText(local, w / 2, 72, 620);
      }
    }
    // Main English headline with soft shadow
    g.shadowColor = 'rgba(0,0,0,0.65)';
    g.shadowBlur = 10;
    g.fillStyle = fg;
    g.font = '900 72px -apple-system, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(title, w / 2, local ? 142 : 122, 930);
    g.shadowBlur = 0;
    // Subtitle bar
    if (sub) {
      g.fillStyle = 'rgba(255,248,230,0.82)';
      g.font = '700 25px -apple-system, system-ui, sans-serif';
      g.fillText(sub, w / 2, 208, 880);
    }
    // Subtle weathering dust along bottom edge
    const dust = g.createLinearGradient(0, h - 26, 0, h);
    dust.addColorStop(0, 'rgba(30,24,18,0)');
    dust.addColorStop(1, 'rgba(30,24,18,0.28)');
    g.fillStyle = dust;
    g.fillRect(0, h - 26, w, 26);
  });
}

function makeShutterTex() {
  return makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5c666b';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const gr = g.createLinearGradient(0, y, 0, y + 16);
      gr.addColorStop(0, '#41494d');
      gr.addColorStop(0.35, '#869297');
      gr.addColorStop(0.65, '#687378');
      gr.addColorStop(1, '#31373b');
      g.fillStyle = gr;
      g.fillRect(0, y, w, 16);
    }
    // Subtle vertical smudge + bottom rust/dust
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(60,44,30,${0.03 + Math.random() * 0.05})`;
      g.fillRect(Math.random() * w, 0, 2 + Math.random() * 6, h);
    }
  });
}

function makeShelfStockTex(kind) {
  return makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = kind === 'pharmacy' ? '#edf3f5' : '#2a241e';
    g.fillRect(0, 0, w, h);
    const palette =
      kind === 'pharmacy'
        ? ['#ffffff', '#2e9e6d', '#347fa8', '#e6f5ee', '#1f7a53', '#dce8ee']
        : kind === 'bakery'
        ? ['#f5c8d4', '#e8a24a', '#7c4829', '#fff1cc', '#d45a6e', '#9c6844']
        : ['#d9534f', '#f0ad4e', '#337ab7', '#5cb85c', '#ede4cf', '#c9723c', '#8b5ea3', '#e8d84d'];
    // 4 horizontal shelf tiers densely packed with retail cartons, jars & packets
    for (let row = 0; row < 4; row++) {
      const sy = row * 64;
      // Back shadow under shelf
      g.fillStyle = 'rgba(0,0,0,0.42)';
      g.fillRect(0, sy, w, 14);
      let x = 6;
      while (x < w - 18) {
        const bw = kind === 'pharmacy' ? 16 + (x * 7) % 18 : 18 + (x * 13 + row * 19) % 28;
        const bh = 30 + (x * 3 + row * 11) % 22;
        const col = palette[(x + row * 3) % palette.length];
        g.fillStyle = col;
        g.fillRect(x, sy + 56 - bh, bw, bh);
        // Tiny label band & specular edge
        g.fillStyle = 'rgba(255,255,255,0.65)';
        g.fillRect(x + 2, sy + 56 - bh + 6, bw - 4, Math.max(4, bh * 0.22));
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(x + bw - 3, sy + 56 - bh, 3, bh);
        x += bw + 4;
      }
      // Shelf plank edge
      g.fillStyle = kind === 'pharmacy' ? '#9cb2b8' : '#8c6b47';
      g.fillRect(0, sy + 56, w, 8);
    }
  });
}

function makeChillerTex() {
  return makeCanvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#dff5ff');
    gr.addColorStop(1, '#a8d5e8');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    const cols = ['#1f9e49', '#e63946', '#1d70b8', '#f4a261', '#f7f9fc', '#6a4c93', '#2a9d8f'];
    for (let r = 0; r < 5; r++) {
      const sy = 26 + r * 92;
      g.fillStyle = 'rgba(20,50,70,0.22)';
      g.fillRect(10, sy + 68, w - 20, 8);
      for (let c = 0; c < 6; c++) {
        const bx = 18 + c * 38;
        g.fillStyle = cols[(r * 3 + c) % cols.length];
        g.fillRect(bx, sy + 12, 24, 56);
        g.fillStyle = 'rgba(255,255,255,0.75)';
        g.fillRect(bx + 2, sy + 28, 20, 12);
        g.fillStyle = '#222';
        g.fillRect(bx + 7, sy + 4, 10, 8);
      }
    }
    // Glossy diagonal glass sheen
    g.fillStyle = 'rgba(255,255,255,0.26)';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(110, 0); g.lineTo(0, 260); g.closePath(); g.fill();
  });
}

function makeWeatheredWallTex(hex) {
  return makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = hex;
    g.fillRect(0, 0, w, h);
    // Subtle plaster variation & rain streak stains
    for (let i = 0; i < 65; i++) {
      g.fillStyle = `rgba(75,62,48,${0.02 + Math.random() * 0.05})`;
      g.fillRect(Math.random() * w, 0, 3 + Math.random() * 14, h * (0.2 + Math.random() * 0.8));
    }
    // Damp rising plinth band near ground
    const damp = g.createLinearGradient(0, h - 68, 0, h);
    damp.addColorStop(0, 'rgba(62,56,44,0)');
    damp.addColorStop(1, 'rgba(54,48,38,0.34)');
    g.fillStyle = damp;
    g.fillRect(0, h - 68, w, 68);
  });
}

function makeGroundGlowTex() {
  return makeCanvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,222,162,0.85)');
    gr.addColorStop(0.55, 'rgba(255,194,112,0.28)');
    gr.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
}

function addSignMesh(scene, tex, x, y, z, w, h, ry, emissiveList) {
  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissive: new T.Color('#ffffff'),
    emissiveMap: tex,
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.08,
    side: T.DoubleSide,
  });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  scene.add(m);
  emissiveList.push({ mat, day: 0.14, night: 1.05 });
  return m;
}

export function buildMarketComplex(scene, { software, box, cyl, ball, block, bench, points, lighting }) {
  // Exact verified clear plot (40x40m, zero road/building overlap)
  const CX = 1182, CZ = 584, HW = 19, HD = 19;
  const rich = !software && typeof document !== 'undefined';

  const emissiveMats = [];
  const glowPools = [];
  const marketActors = [];
  const shopLights = [];

  // Shared PBR textures & materials (created once for all 24 shops!)
  let shutterMat, metalDarkMat, acBodyMat, pipeMat, pvcMat, glassMat, chillerTex, glowMat, tileFloorMat, woodCrateMat, sackMat, scaleMat, kulhadMat, copperMat;
  const shelfMats = {};
  const wallTexCache = new Map();
  const group = rich ? new T.Group() : null;
  if (rich) {
    group.name = 'MarketDetail';
    scene.add(group);
    const shutterTex = makeShutterTex();
    shutterMat = new T.MeshStandardMaterial({ map: shutterTex, roughness: 0.52, metalness: 0.72 });
    metalDarkMat = new T.MeshStandardMaterial({ color: '#262d31', roughness: 0.45, metalness: 0.65 });
    acBodyMat = new T.MeshStandardMaterial({ color: '#d4d6d1', roughness: 0.62, metalness: 0.2 });
    pipeMat = new T.MeshStandardMaterial({ color: '#6b7278', roughness: 0.68, metalness: 0.15 });
    pvcMat = new T.MeshStandardMaterial({ color: '#2a2e33', roughness: 0.55, metalness: 0.1 });
    glassMat = new T.MeshPhysicalMaterial({ color: '#b8dbe6', roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.34, clearcoat: 1.0, clearcoatRoughness: 0.05 });
    chillerTex = makeChillerTex();
    const glowTex = makeGroundGlowTex();
    glowMat = new T.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
    tileFloorMat = new T.MeshStandardMaterial({ map: finish('anti_skid_tiles'), color: '#d6cfc2', roughness: 0.78, metalness: 0.02 });
    woodCrateMat = new T.MeshStandardMaterial({ map: finish('wood_table_001'), color: '#8f6942', roughness: 0.88, metalness: 0 });
    sackMat = new T.MeshStandardMaterial({ color: '#b08b58', roughness: 0.96, metalness: 0 });
    scaleMat = new T.MeshStandardMaterial({ color: '#c4ccd1', roughness: 0.28, metalness: 0.78 });
    kulhadMat = new T.MeshStandardMaterial({ color: '#b5633d', roughness: 0.92, metalness: 0 });
    copperMat = new T.MeshStandardMaterial({ color: '#b86c3b', roughness: 0.3, metalness: 0.82 });
    for (const k of ['grocery', 'pharmacy', 'bakery']) {
      shelfMats[k] = new T.MeshStandardMaterial({ map: makeShelfStockTex(k), roughness: 0.68, metalness: 0.05 });
    }
  }

  function wallMatFor(hex) {
    if (!wallTexCache.has(hex)) {
      wallTexCache.set(hex, new T.MeshStandardMaterial({ map: makeWeatheredWallTex(hex), roughness: 0.9, metalness: 0.02 }));
    }
    return wallTexCache.get(hex);
  }

  // Paved courtyard floor with concrete grid + raised plinth
  box(CX, 0.08, CZ, HW * 2 + 1.4, 0.16, HD * 2 + 1.4, '#c7bdab');
  box(CX, 0.17, CZ, HW * 2 - 0.5, 0.04, HD * 2 - 0.5, '#d1c7b4');
  // Cross courtyard sandstone spine leading from West C-Gate & South Gate
  box(CX, 0.195, CZ, HW * 2 - 2, 0.02, 4.4, '#b88464');
  box(CX, 0.195, CZ, 4.4, 0.02, HD * 2 - 2, '#b88464');

  // Subtle courtyard drainage grates tucked along the side wings (never crossing the central walkway)
  if (rich) {
    const grateMat = new T.MeshStandardMaterial({ color: '#2b3033', roughness: 0.5, metalness: 0.75 });
    for (const gx of [CX - 14.5, CX + 14.5]) for (const gz of [CZ - 8.5, CZ + 8.5]) {
      const gr = new T.Mesh(new T.BoxGeometry(0.42, 0.04, 6.2), grateMat);
      gr.position.set(gx, 0.195, gz);
      group.add(gr);
    }
    for (const [lx, lz] of [[CX - 6, CZ - 6], [CX + 6, CZ + 6]]) {
      const pl = new T.PointLight('#ffd08a', 0, 26, 1.5);
      pl.position.set(lx, 5.2, lz);
      group.add(pl);
      shopLights.push({ light: pl, max: 32 });
    }
  }

  // Helper to build plastered compound wall segments with coping cap + iron grille
  function wallSeg(x, z, w, d, solid = true) {
    box(x, 1.15, z, w, 2.3, d, '#e4dac8');
    box(x, 0.25, z, w + 0.08, 0.44, d + 0.08, '#8a8072');
    box(x, 2.35, z, w + 0.16, 0.14, d + 0.16, '#ad9f8b');
    box(x, 2.68, z, w > d ? w : 0.08, 0.55, d > w ? d : 0.08, '#283330');
    box(x, 2.96, z, w > d ? w + 0.06 : 0.12, 0.06, d > w ? d + 0.06 : 0.12, '#1c2422');
    if (solid) block(x, z, w, d);
  }
  function pillar(x, z, h = 3.2) {
    box(x, h / 2, z, 0.94, h, 0.94, '#d1c2ab');
    box(x, 0.24, z, 1.04, 0.48, 1.04, '#83786a');
    box(x, h + 0.1, z, 1.16, 0.22, 1.16, '#874c34');
  }

  // Compound walls
  wallSeg(CX, CZ - HD, HW * 2, 0.55);
  wallSeg(CX + HW, CZ, 0.55, HD * 2);
  wallSeg(CX - 11.2, CZ + HD, 15.6, 0.55);
  wallSeg(CX + 11.2, CZ + HD, 15.6, 0.55);
  wallSeg(CX - HW, CZ - 11.8, 0.55, 14.4);
  wallSeg(CX - HW, CZ + 11.8, 0.55, 14.4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pillar(CX + sx * HW, CZ + sz * HD, 3.25);
  for (const ox of [-9.5, 0, 9.5]) pillar(CX + ox, CZ - HD, 3.05);
  for (const oz of [-9.5, 0, 9.5]) pillar(CX + HW, CZ + oz, 3.05);

  // Grand C-Gate Archway (West Side facing Road 4)
  const gx = CX - HW, gz = CZ;
  pillar(gx, gz - 4.7, 5.5);
  pillar(gx, gz + 4.7, 5.5);
  box(gx, 5.25, gz, 1.4, 1.5, 10.6, '#163c33');
  box(gx, 6.1, gz, 1.85, 0.28, 11.3, '#a8593c');
  ball(gx - 0.55, 4.35, gz - 4.7, 0.42, 0.48, 0.42, '#ffe5a2');
  ball(gx - 0.55, 4.35, gz + 4.7, 0.42, 0.48, 0.42, '#ffe5a2');
  if (lighting) {
    lighting.install(gx - 1.6, gz - 5.4);
    lighting.install(gx - 1.6, gz + 5.4);
  }
  if (rich) {
    const mainSignTex = makeSignTexture('SHUKHOBRISHTI MARKET', 'সুখবৃষ্টি বাজার · सुखोबृष्टि बाज़ार', 'C-GATE  ·  SOCIETY BAZAAR', 'GATE C', '#143c32', '#fff7e0', '#f0c250');
    addSignMesh(scene, mainSignTex, gx - 0.74, 5.26, gz, 9.2, 1.45, -Math.PI / 2, emissiveMats);
    const backSignTex = makeSignTexture('SHUKHOBRISHTI MARKET', 'ধন্যবাদ · আবার আসবেন', 'THANK YOU  ·  VISIT AGAIN', 'EXIT', '#143c32', '#fff7e0', '#f0c250');
    addSignMesh(scene, backSignTex, gx + 0.74, 5.26, gz, 9.2, 1.45, Math.PI / 2, emissiveMats);
    // Red-and-white striped boom barrier angled cleanly UP (open for pedestrians & bikes)
    const armGroup = new T.Group();
    armGroup.position.set(gx - 0.85, 0.98, gz - 3.6);
    armGroup.rotation.x = -1.06; // raised upward above the yellow pedestal
    const barBase = new T.Mesh(new T.BoxGeometry(0.32, 1.12, 0.32), new T.MeshStandardMaterial({ color: '#d4a026', roughness: 0.45, metalness: 0.3 }));
    barBase.position.set(gx - 0.85, 0.56, gz - 3.6);
    group.add(barBase);
    for (let i = 0; i < 6; i++) {
      const seg = new T.Mesh(new T.BoxGeometry(0.08, 0.1, 0.52), new T.MeshStandardMaterial({ color: i % 2 ? '#e63946' : '#f5f5f5', roughness: 0.4 }));
      seg.position.set(0, 0, i * 0.52 + 0.28);
      armGroup.add(seg);
    }
    group.add(armGroup);
    // Overhead sagging black utility cables across C-Gate Market (iconic Kolkata realism!)
    const cableRuns = [
      [[gx + 0.2, 4.9, gz - 4.7], [CX - 8, 4.15, CZ - HD + 3.2], [CX - 3, 4.5, CZ - HD + 2.8]],
      [[gx + 0.2, 4.7, gz + 4.7], [CX - 8, 4.0, CZ + HD - 3.2], [CX + 4, 4.45, CZ + HD - 2.8]],
      [[CX - 10, 4.2, CZ - 14.5], [CX, 3.65, CZ - 4.6], [CX + 14.8, 4.25, CZ - 10.6]],
      [[CX - 10, 4.2, CZ + 14.5], [CX, 3.65, CZ + 4.6], [CX + 14.8, 4.25, CZ + 11.0]],
    ];
    for (const pts of cableRuns) {
      const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
      const cable = new T.Mesh(new T.TubeGeometry(curve, 14, 0.022, 5, false), pvcMat);
      group.add(cable);
    }
  }

  // South pedestrian arch
  pillar(CX - 3.6, CZ + HD, 4.35);
  pillar(CX + 3.6, CZ + HD, 4.35);
  box(CX, 4.22, CZ + HD, 8.2, 0.98, 1.0, '#163c33');
  if (rich) {
    const sTex = makeSignTexture('MARKET GATE', 'দক্ষিণ প্রবেশ · दक्षिण द्वार', 'SOUTH ENTRY', 'SOUTH', '#143c32', '#fff7e0', '#f0c250');
    addSignMesh(scene, sTex, CX, 4.24, CZ + HD + 0.54, 6.4, 0.92, 0, emissiveMats);
  }

  // Security Guard Cabin inside West C-Gate
  box(gx + 2.3, 1.4, gz - 7.1, 2.35, 2.55, 2.25, '#dfd8ca');
  box(gx + 2.3, 2.78, gz - 7.1, 2.72, 0.24, 2.62, '#34534b');
  if (rich) {
    const boothGlass = new T.Mesh(new T.BoxGeometry(0.08, 0.9, 1.45), glassMat);
    boothGlass.position.set(gx + 1.12, 1.62, gz - 7.1);
    group.add(boothGlass);
    const deskGlow = new T.Mesh(new T.BoxGeometry(0.55, 0.08, 0.55), new T.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf7a', emissiveIntensity: 0.9 }));
    deskGlow.position.set(gx + 1.85, 2.45, gz - 7.1);
    group.add(deskGlow);
    emissiveMats.push({ mat: deskGlow.material, day: 0.2, night: 1.8 });
    // Potted palms flanking the C-Gate entry
    for (const sz of [-1, 1]) {
      const pot = new T.Mesh(new T.CylinderGeometry(0.38, 0.26, 0.62, 10), new T.MeshStandardMaterial({ color: '#a35e3e', roughness: 0.88 }));
      pot.position.set(gx - 0.9, 0.31, gz + sz * 5.8);
      group.add(pot);
      for (let f = 0; f < 5; f++) {
        const a = (f / 5) * Math.PI * 2;
        const leaf = new T.Mesh(new T.ConeGeometry(0.14, 1.05, 5), new T.MeshStandardMaterial({ color: f % 2 ? '#34693a' : '#4a8544', roughness: 0.78 }));
        leaf.position.set(gx - 0.9 + Math.cos(a) * 0.22, 0.95, gz + sz * 5.8 + Math.sin(a) * 0.22);
        leaf.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
        group.add(leaf);
      }
    }
  }
  block(gx + 2.3, gz - 7.1, 2.35, 2.25);

  // Reusable high-detail Kolkata shop builder
  function shopUnit({ name, local = '', sub, code = '', x, z, ry = 0, w = 5.4, d = 3.6, color = '#246b5c', stripe = '#f2ede2', kind = 'grocery', desc = 'Daily society shop.', keeper = false }) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const putBox = (lx, ly, lz, sw, sh, sd, col) =>
      box(x + lx * c + lz * s, ly, z - lx * s + lz * c, sw, sh, sd, col, ry);

    // Lightweight fallback geometry for software tests
    if (!rich) {
      putBox(0, 0.22, 0, w + 0.3, 0.18, d + 0.3, '#bfb4a2');
      putBox(0, 1.65, -d / 2 + 0.16, w, 2.9, 0.32, '#ebe4d6');
      putBox(-w / 2 + 0.14, 1.65, 0, 0.28, 2.9, d, color);
      putBox(w / 2 - 0.14, 1.65, 0, 0.28, 2.9, d, color);
      putBox(0, 3.16, 0.12, w + 0.25, 0.26, d + 0.55, '#d5cdbe');
      putBox(0, 0.72, d / 2 - 0.5, w - 0.56, 0.98, 0.78, color);
      block(x, z, Math.abs(c) > 0.5 ? w : d, Math.abs(c) > 0.5 ? d : w);
      points.push({ x: x + (d / 2 + 1.55) * s, z: z + (d / 2 + 1.55) * c, type: 'shop', name, description: desc });
      return;
    }

    // Rich 3D shop assembly in local coordinates (origin centered on shop footprint, front along +Z)
    const sg = new T.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = ry;
    group.add(sg);

    const addM = (geo, mat, lx, ly, lz, rx = 0, ryL = 0, rz = 0, cast = true) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(lx, ly, lz);
      m.rotation.set(rx, ryL, rz);
      m.castShadow = cast;
      m.receiveShadow = true;
      sg.add(m);
      return m;
    };

    const wallM = wallMatFor('#ede5d6');
    const accentWallM = wallMatFor(color);

    // Raised PBR anti-skid tiled floor slab + concrete kerb lip
    addM(new T.BoxGeometry(w + 0.35, 0.22, d + 0.45), pipeMat, 0, 0.11, 0.05, 0, 0, 0, false);
    addM(new T.BoxGeometry(w - 0.2, 0.06, d + 0.1), tileFloorMat, 0, 0.23, 0.05, 0, 0, 0, false);

    // Back wall + shaded upper interior recess + side plastered pilasters
    addM(new T.BoxGeometry(w, 3.15, 0.26), wallM, 0, 1.72, -d / 2 + 0.13);
    addM(new T.BoxGeometry(0.3, 3.15, d), accentWallM, -w / 2 + 0.15, 1.72, 0);
    addM(new T.BoxGeometry(0.3, 3.15, d), accentWallM, w / 2 - 0.15, 1.72, 0);
    // Concrete roof parapet & cornice overhang
    addM(new T.BoxGeometry(w + 0.28, 0.3, d + 0.65), wallMatFor('#d8cfc0'), 0, 3.34, 0.18);
    addM(new T.BoxGeometry(w + 0.4, 0.12, d + 0.78), metalDarkMat, 0, 3.52, 0.2);

    // Overhead recessed LED tubelight illuminating shop interior (glows brightly at night!)
    const tubeMat = new T.MeshStandardMaterial({ color: '#fffbf0', emissive: '#ffebb8', emissiveIntensity: 0.45, roughness: 0.2 });
    addM(new T.BoxGeometry(w * 0.56, 0.08, 0.18), tubeMat, 0, 3.12, 0.25, 0, 0, 0, false);
    emissiveMats.push({ mat: tubeMat, day: 0.35, night: 2.3 });

    // Subtle warm additive floor glow apron projecting out onto courtyard at sunset/night
    const pool = new T.Mesh(new T.PlaneGeometry(w + 1.8, 3.8), glowMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.22, d / 2 + 1.2);
    sg.add(pool);
    glowPools.push(pool);

    // Corrugated rolling shutter hood box + side guide rails + partially pulled shutter lip!
    addM(new T.BoxGeometry(w - 0.2, 0.42, 0.42), shutterMat, 0, 2.98, d / 2 - 0.18);
    addM(new T.BoxGeometry(w - 0.55, 0.34, 0.07), shutterMat, 0, 2.66, d / 2 - 0.04); // pulled-down shutter edge
    for (const sx of [-1, 1]) {
      addM(new T.BoxGeometry(0.1, 2.75, 0.12), metalDarkMat, sx * (w / 2 - 0.32), 1.56, d / 2 - 0.04);
    }

    // Sloped striped fabric awning + scalloped valance edge + steel diagonal support struts
    const awZ = d / 2 + 0.58;
    const nStripes = Math.max(5, Math.round(w / 0.72));
    const sw = (w + 0.16) / nStripes;
    for (let i = 0; i < nStripes; i++) {
      const lx = -((nStripes - 1) / 2) * sw + i * sw;
      const sm = new T.MeshStandardMaterial({ color: i % 2 ? stripe : color, roughness: 0.88, metalness: 0 });
      addM(new T.BoxGeometry(sw - 0.012, 0.06, 1.48), sm, lx, 2.62, awZ, 0.26);
      // Hanging scalloped valance flap
      addM(new T.BoxGeometry(sw - 0.02, 0.28, 0.04), sm, lx, 2.34, d / 2 + 1.26);
    }
    for (const sx of [-1, 1]) {
      addM(new T.CylinderGeometry(0.025, 0.025, 1.48, 6), metalDarkMat, sx * (w / 2 - 0.25), 2.32, d / 2 + 0.68, -0.95);
    }

    // Illuminated Multilingual Lightbox Signboard (Bengali + Hindi + English!)
    const signTex = makeSignTexture(name.toUpperCase(), local, sub, code, color, '#fff8e8', '#f2c85b');
    addM(new T.BoxGeometry(w, 0.94, 0.2), metalDarkMat, 0, 3.84, d / 2 + 0.16);
    const sgnX = x + (d / 2 + 0.28) * s, sgnZ = z + (d / 2 + 0.28) * c;
    addSignMesh(scene, signTex, sgnX, 3.84, sgnZ, w - 0.16, 0.82, ry, emissiveMats);

    // Roof Split-AC outdoor compressor unit + PVC drain pipe + electric meter box (authentic Kolkata facade!)
    if ((code.charCodeAt(code.length - 1) || 0) % 2 === 0 || kind === 'pharmacy' || kind === 'bakery') {
      addM(new T.BoxGeometry(0.86, 0.56, 0.36), acBodyMat, w / 2 - 0.9, 3.84, -d / 2 + 0.5);
      addM(new T.CylinderGeometry(0.18, 0.18, 0.05, 14), metalDarkMat, w / 2 - 1.08, 3.84, -d / 2 + 0.69, Math.PI / 2);
      addM(new T.CylinderGeometry(0.04, 0.04, 3.1, 7), pipeMat, w / 2 - 0.02, 1.75, d / 2 - 0.22);
    }
    addM(new T.BoxGeometry(0.32, 0.42, 0.14), pvcMat, -w / 2 + 0.05, 1.75, d / 2 - 0.32);

    // Interior counter with granite/wood top + UPI QR standee
    const cMat = wallMatFor(color);
    addM(new RoundedBoxGeometry(w - 0.72, 0.96, 0.74, 1, 0.04), cMat, 0, 0.72, d / 2 - 0.62);
    addM(new T.BoxGeometry(w - 0.56, 0.09, 0.88), woodCrateMat, 0, 1.22, d / 2 - 0.58);
    // Tiny UPI payment standee plaque on counter corner
    addM(new T.BoxGeometry(0.18, 0.26, 0.04), new T.MeshStandardMaterial({ color: '#1b6dc1', roughness: 0.4 }), w / 2 - 0.75, 1.38, d / 2 - 0.45, -0.2);

    // Stocked rear wall merchandise panel (high-DPI packed retail shelves!)
    const shelfKey = kind === 'pharmacy' ? 'pharmacy' : kind === 'bakery' ? 'bakery' : 'grocery';
    addM(new T.BoxGeometry(w - 0.7, 2.25, 0.46), woodCrateMat, 0, 1.5, -d / 2 + 0.48);
    const stockPlane = new T.Mesh(new T.PlaneGeometry(w - 0.76, 2.18), shelfMats[shelfKey]);
    stockPlane.position.set(0, 1.5, -d / 2 + 0.72);
    sg.add(stockPlane);

    // Type-specific realistic merchandise, chillers, crates, hanging goods & tools
    if (kind === 'veg') {
      // Slatted sloped wooden vegetable bins heaped with organic produce clusters (varied sizes/shapes!)
      const items = [
        ['#c8372d', 0.09], ['#327d36', 0.11], ['#d98d2b', 0.08],
        ['#5e2f6e', 0.10], ['#d4b26a', 0.09], ['#e8e3d5', 0.11],
      ];
      for (let i = -2; i <= 2; i++) {
        const bx = i * 0.96;
        addM(new T.BoxGeometry(0.84, 0.54, 0.86), woodCrateMat, bx, 0.48, d / 2 + 0.42, 0.22);
        const [col, rad] = items[(i + 3) % items.length];
        const pMat = new T.MeshStandardMaterial({ color: col, roughness: col === '#5e2f6e' || col === '#c8372d' ? 0.36 : 0.78 });
        for (let k = 0; k < 5; k++) {
          const ox = ((k % 3) - 1) * 0.19;
          const oz = (Math.floor(k / 3) - 0.5) * 0.2;
          const veg = addM(new T.IcosahedronGeometry(rad, 1), pMat, bx + ox, 0.82 + (k % 2) * 0.05, d / 2 + 0.42 + oz, 0, k, 0, false);
          veg.scale.set(1.15, 0.85, 1.1);
        }
      }
      // Hanging golden banana bunch from awning beam
      const banMat = new T.MeshStandardMaterial({ color: '#e6b82e', roughness: 0.62 });
      for (let b = 0; b < 4; b++) {
        addM(new T.TorusGeometry(0.11, 0.032, 6, 10, Math.PI * 0.9), banMat, -w / 2 + 0.65, 2.15 - b * 0.07, d / 2 + 0.65, 0.2, b * 0.8, 1.4, false);
      }
      // Stainless digital weighing scale on counter
      addM(new T.BoxGeometry(0.42, 0.1, 0.36), scaleMat, -0.5, 1.32, d / 2 - 0.56);
      // Stacked plastic delivery crates beside stall
      const crateCol = ['#265c9e', '#b8322c'];
      for (let st = 0; st < 2; st++) {
        addM(new T.BoxGeometry(0.68, 0.38, 0.52), new T.MeshStandardMaterial({ color: crateCol[st], roughness: 0.55 }), w / 2 - 0.42, 0.42 + st * 0.39, d / 2 + 0.48);
      }
    } else if (kind === 'fruit') {
      const fruits = ['#d4382c', '#f0a628', '#e67822', '#5aa142', '#e8c42e'];
      for (let i = -2; i <= 2; i++) {
        addM(new T.BoxGeometry(0.82, 0.22, 0.7), woodCrateMat, i * 0.92, 1.36, d / 2 - 0.52, 0.18);
        const fm = new T.MeshStandardMaterial({ color: fruits[(i + 5) % fruits.length], roughness: 0.42 });
        for (let k = 0; k < 4; k++) {
          addM(new T.SphereGeometry(0.1, 9, 8), fm, i * 0.92 + ((k % 2) - 0.5) * 0.24, 1.52, d / 2 - 0.52 + (Math.floor(k / 2) - 0.5) * 0.2, 0, 0, 0, false);
        }
      }
      // Hanging banana bunches
      const banMat = new T.MeshStandardMaterial({ color: '#e6b82e', roughness: 0.62 });
      for (const side of [-1, 1]) {
        for (let b = 0; b < 3; b++) {
          addM(new T.TorusGeometry(0.12, 0.032, 6, 10, Math.PI * 0.9), banMat, side * (w / 2 - 0.55), 2.1 - b * 0.07, d / 2 + 0.62, 0.2, b * 1.1, 1.4, false);
        }
      }
    } else if (kind === 'pharmacy') {
      // Glowing green LED medical cross sign projecting out from pilaster
      const crossMat = new T.MeshStandardMaterial({ color: '#14b86a', emissive: '#0fd976', emissiveIntensity: 0.7, roughness: 0.25 });
      addM(new T.BoxGeometry(0.54, 0.16, 0.12), crossMat, w / 2 - 0.48, 3.84, d / 2 + 0.42, 0, 0, 0, false);
      addM(new T.BoxGeometry(0.16, 0.54, 0.12), crossMat, w / 2 - 0.48, 3.84, d / 2 + 0.42, 0, 0, 0, false);
      emissiveMats.push({ mat: crossMat, day: 0.45, night: 2.2 });
      // Clean glass prescription screen above counter
      addM(new T.BoxGeometry(w - 1.2, 0.85, 0.06), glassMat, 0, 1.72, d / 2 - 0.46, 0, 0, 0, false);
      // Blue vaccine/syrup glass chiller
      const cMatBack = new T.MeshStandardMaterial({ map: chillerTex, emissive: '#b8e8ff', emissiveMap: chillerTex, emissiveIntensity: 0.3, roughness: 0.2 });
      addM(new T.BoxGeometry(0.92, 1.85, 0.68), metalDarkMat, -w / 2 + 0.78, 1.16, -d / 2 + 1.2);
      const door = new T.Mesh(new T.PlaneGeometry(0.8, 1.65), cMatBack);
      door.position.set(-w / 2 + 0.78, 1.18, -d / 2 + 1.55);
      sg.add(door);
      emissiveMats.push({ mat: cMatBack, day: 0.28, night: 1.15 });
    } else if (kind === 'bakery') {
      // Warm backlit glass pastry & sweet showcase on counter
      addM(new T.BoxGeometry(2.35, 0.72, 0.74), glassMat, -0.55, 1.62, d / 2 - 0.52, 0, 0, 0, false);
      const pastryStrip = new T.MeshStandardMaterial({ color: '#ffefc9', emissive: '#ffcf7a', emissiveIntensity: 0.85 });
      addM(new T.BoxGeometry(2.2, 0.05, 0.1), pastryStrip, -0.55, 1.94, d / 2 - 0.52, 0, 0, 0, false);
      emissiveMats.push({ mat: pastryStrip, day: 0.35, night: 1.8 });
      // Brass trays of Bengali sweets & pastries inside glass case
      const sweets = ['#7a3c22', '#f2a4b8', '#f5ede1', '#e0a23b'];
      for (let i = 0; i < 4; i++) {
        addM(new T.BoxGeometry(0.46, 0.14, 0.42), new T.MeshStandardMaterial({ color: sweets[i], roughness: 0.52 }), -1.35 + i * 0.52, 1.38, d / 2 - 0.52, 0, 0, 0, false);
      }
      // Chiller cabinet on right side
      const cMatBack = new T.MeshStandardMaterial({ map: chillerTex, emissive: '#d8f4ff', emissiveMap: chillerTex, emissiveIntensity: 0.32, roughness: 0.2 });
      addM(new T.BoxGeometry(0.95, 1.92, 0.68), metalDarkMat, w / 2 - 0.82, 1.2, -d / 2 + 1.25);
      const door = new T.Mesh(new T.PlaneGeometry(0.84, 1.72), cMatBack);
      door.position.set(w / 2 - 0.82, 1.22, -d / 2 + 1.6);
      sg.add(door);
      emissiveMats.push({ mat: cMatBack, day: 0.28, night: 1.1 });
    } else if (kind === 'chai') {
      // Brushed-steel tea samovar urn + tap + stacked terracotta kulhads (bhar)
      addM(new T.CylinderGeometry(0.28, 0.25, 0.68, 16), scaleMat, -1.15, 1.6, d / 2 - 0.56);
      addM(new T.CylinderGeometry(0.3, 0.3, 0.08, 16), metalDarkMat, -1.15, 1.95, d / 2 - 0.56);
      for (let i = 0; i < 4; i++) {
        addM(new T.CylinderGeometry(0.06, 0.04, 0.12, 8), kulhadMat, -0.35 + i * 0.15, 1.34, d / 2 - 0.54, 0, 0, 0, false);
      }
      // Red-cloth-wrapped Kolkata copper biryani handi / degchi
      addM(new T.SphereGeometry(0.34, 14, 10), copperMat, 1.15, 1.54, d / 2 - 0.56);
      addM(new T.CylinderGeometry(0.36, 0.36, 0.18, 14), new T.MeshStandardMaterial({ color: '#b5282c', roughness: 0.86 }), 1.15, 1.48, d / 2 - 0.56);
      // Red LPG gas cylinder tucked neatly beside counter
      addM(new T.CylinderGeometry(0.22, 0.22, 0.68, 12), new T.MeshStandardMaterial({ color: '#b82924', roughness: 0.45, metalness: 0.3 }), -w / 2 + 0.55, 0.58, d / 2 + 0.45);
      // Low wooden adda stool outside
      addM(new T.BoxGeometry(0.95, 0.08, 0.4), woodCrateMat, 0.9, 0.48, d / 2 + 0.95);
      for (const sx of [-0.36, 0.36]) addM(new T.BoxGeometry(0.08, 0.44, 0.36), metalDarkMat, 0.9 + sx, 0.22, d / 2 + 0.95);
    } else {
      // Grocery / Mini-Mart / Dairy: illuminated glass beverage refrigerator + jute rice sacks + hanging chip strip!
      const cMatBack = new T.MeshStandardMaterial({ map: chillerTex, emissive: '#cceeff', emissiveMap: chillerTex, emissiveIntensity: 0.3, roughness: 0.2 });
      addM(new T.BoxGeometry(1.05, 1.98, 0.72), metalDarkMat, w / 2 - 0.86, 1.22, -d / 2 + 1.22);
      const door = new T.Mesh(new T.PlaneGeometry(0.92, 1.78), cMatBack);
      door.position.set(w / 2 - 0.86, 1.24, -d / 2 + 1.59);
      sg.add(door);
      emissiveMats.push({ mat: cMatBack, day: 0.26, night: 1.15 });
      // Bulging tied jute rice sacks beside counter
      for (let i = 0; i < 2; i++) {
        const sack = addM(new T.SphereGeometry(0.32, 12, 10), sackMat, -w / 2 + 0.65 + i * 0.56, 0.56, d / 2 + 0.45);
        sack.scale.set(0.92, 1.28, 0.82);
      }
      // Hanging snack/chips packet strip dangling off awning pole
      const chipCols = ['#e63946', '#f4a261', '#2a9d8f', '#f4d35e', '#457b9d'];
      for (let k = 0; k < 5; k++) {
        addM(new T.BoxGeometry(0.18, 0.24, 0.05), new T.MeshStandardMaterial({ color: chipCols[k], roughness: 0.35 }), -w / 2 + 0.28, 2.1 - k * 0.24, d / 2 + 1.18, 0, 0.25, 0, false);
      }
      // Digital weighing scale on counter
      addM(new T.BoxGeometry(0.4, 0.1, 0.34), scaleMat, -0.4, 1.32, d / 2 - 0.56);
    }

    // Live MakeHuman shopkeeper standing behind the counter!
    if (keeper) {
      const shirtCol = ['#2c6b4f', '#3a5d8a', '#9e4726', '#7c3f62', '#2f7282', '#a83e36'][marketActors.length % 6];
      const av = makeAvatar(scene, shirtCol, skinTones[1 + (marketActors.length % 3)], marketActors.length % 2 ? 3 : 0);
      av.dress(shirtCol, marketActors.length % 2 ? 3 : 0, skinTones[1 + (marketActors.length % 3)], { gender: marketActors.length % 3 === 1 ? 'female' : 'male', outfit: 3, mood: 0 });
      av.root.position.set(x - 0.12 * s, 0.24, z - 0.12 * c);
      av.root.rotation.y = ry;
      marketActors.push({ av, phase: marketActors.length * 1.4, baseYaw: ry, walking: false });
    }

    block(x, z, Math.abs(c) > 0.5 ? w : d, Math.abs(c) > 0.5 ? d : w);
    points.push({ x: x + (d / 2 + 1.65) * s, z: z + (d / 2 + 1.65) * c, type: 'shop', name, description: desc });
  }

  // --- North Row inside Walled Market (facing south into courtyard) ---
  shopUnit({ name: 'Sabzi Mandi', local: 'সবজি মান্ডি · सब्ज़ी मंडी', sub: 'FRESH VEGETABLES & GREENS', code: 'C-01', x: CX - 11.2, z: CZ - HD + 2.6, ry: 0, w: 6.4, d: 3.4, color: '#246638', kind: 'veg', desc: 'Daily fresh potatoes, tomatoes, onions, greens & seasonal vegetables.', keeper: true });
  shopUnit({ name: 'Fresh Fruits', local: 'তাজা ফল · ताज़े फल', sub: 'MANGO · APPLE · BANANA', code: 'C-02', x: CX - 3.8, z: CZ - HD + 2.6, ry: 0, w: 6.2, d: 3.4, color: '#c46a20', kind: 'fruit', desc: 'Fresh fruit baskets and seasonal produce.' });
  shopUnit({ name: 'Khushi Grocery', local: 'খুশি গ্রোসারি · खुशी ग्रोसरी', sub: 'MUDI BHANDAR · DAILY NEEDS', code: 'C-03', x: CX + 3.8, z: CZ - HD + 2.6, ry: 0, w: 6.2, d: 3.4, color: '#204f7c', kind: 'grocery', desc: 'Rice, dal, oil, biscuits, dairy & daily household staples.', keeper: true });
  shopUnit({ name: 'Dairy & Paneer', local: 'দুগ্ধ ও পনির · डेयरी', sub: 'MILK · CURD · BREAD', code: 'C-04', x: CX + 11.2, z: CZ - HD + 2.6, ry: 0, w: 6.0, d: 3.4, color: '#2e6f92', kind: 'grocery', desc: 'Fresh milk packets, paneer, dahi & morning bread.' });

  // --- East Row inside Walled Market (facing west into courtyard) ---
  shopUnit({ name: 'C-Gate Pharmacy', local: 'ফার্মেসি · दवाखाना', sub: 'MEDICINES & FIRST AID · 24×7', code: 'C-05', x: CX + HW - 2.6, z: CZ - 10.6, ry: -Math.PI / 2, w: 6.0, d: 3.4, color: '#16784d', kind: 'pharmacy', desc: 'Medicines, OTC essentials, baby care & first aid.', keeper: true });
  shopUnit({ name: 'Mio Bakery', local: 'মিও বেকারি · मिओ बेकरी', sub: 'CAKES · PASTRIES · SWEETS', code: 'C-06', x: CX + HW - 2.6, z: CZ - 3.4, ry: -Math.PI / 2, w: 6.0, d: 3.4, color: '#a33558', kind: 'bakery', desc: 'Pastries, patties, puffs, cakes & Bengali sweets.', keeper: true });
  shopUnit({ name: 'Stationery & Xerox', local: 'স্টেশনারি ও জেরক্স', sub: 'PRINT · RECHARGE · BOOKS', code: 'C-07', x: CX + HW - 2.6, z: CZ + 3.8, ry: -Math.PI / 2, w: 6.0, d: 3.4, color: '#334e61', kind: 'grocery', desc: 'Notebooks, pens, photocopying & mobile top-up.' });
  shopUnit({ name: 'Fish & Chicken', local: 'মাছ ও মাংস · ताज़ा', sub: 'DAILY FRESH CUTS & EGGS', code: 'C-08', x: CX + HW - 2.6, z: CZ + 11.0, ry: -Math.PI / 2, w: 5.8, d: 3.4, color: '#54423a', kind: 'grocery', desc: 'Fresh fish, chicken & eggs every morning.' });

  // --- South Row inside Walled Market (flanking south gate, facing north) ---
  shopUnit({ name: 'Bela Biryani', local: 'বেলা বিরিয়ানি · बिरयानी', sub: 'KOLKATA BIRYANI · ROLLS · MOMOS', code: 'C-09', x: CX - 10.4, z: CZ + HD - 2.6, ry: Math.PI, w: 6.6, d: 3.4, color: '#9c2828', kind: 'chai', desc: 'Hot Kolkata biryani, egg rolls, chowmein & momos.', keeper: true });
  shopUnit({ name: 'C-Gate Chai', local: 'চা ও সিঙ্গারা · चाय अड्डा', sub: 'MASALA CHAI · SNACKS · TOAST', code: 'C-10', x: CX + 10.4, z: CZ + HD - 2.6, ry: Math.PI, w: 6.6, d: 3.4, color: '#913e20', kind: 'chai', desc: 'Hot masala chai, singara & evening adda spot.', keeper: true });

  // --- Central Open Bazaar Canopy (2 back-to-back covered flower/sabzi stalls with hanging warm bulbs!) ---
  const midX = CX, midZ = CZ;
  for (const dz of [-4.6, 4.6]) {
    const tz = midZ + dz;
    for (const px of [-3.4, 3.4]) for (const pz of [-1.4, 1.4]) box(midX + px, 1.65, tz + pz, 0.16, 3.0, 0.16, '#4d3725');
    for (let i = 0; i < 8; i++) {
      box(midX - 3.5 + i * 1.0, 3.22, tz, 0.98, 0.12, 3.45, i % 2 ? '#efe8d8' : (dz < 0 ? '#27703d' : '#c95e22'));
    }
    box(midX, 0.78, tz, 6.2, 0.85, 2.0, '#735337');
    const items = dz < 0 ? ['#36853c', '#cf4436', '#e0b134', '#4d9e4d', '#733f85'] : ['#d95066', '#e8901e', '#cc3d4b', '#f2d068', '#c96288'];
    for (let i = -2; i <= 2; i++) ball(midX + i * 1.1, 1.38, tz, 0.62, 0.36, 0.72, items[i + 2]);
    if (rich) {
      // Glowing warm hanging bulbs + ground pool under bazaar canopy
      const bulbM = new T.MeshStandardMaterial({ color: '#fff3ce', emissive: '#ffbf5e', emissiveIntensity: 0.7 });
      for (const lx of [-2.5, -0.8, 0.8, 2.5]) {
        const cord = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.35, 5), pvcMat);
        cord.position.set(midX + lx, 3.02, tz); group.add(cord);
        const bulb = new T.Mesh(new T.SphereGeometry(0.09, 8, 8), bulbM);
        bulb.position.set(midX + lx, 2.84, tz); group.add(bulb);
      }
      emissiveMats.push({ mat: bulbM, day: 0.35, night: 2.8 });
      const pool = new T.Mesh(new T.PlaneGeometry(8.5, 5.2), glowMat);
      pool.rotation.x = -Math.PI / 2; pool.position.set(midX, 0.22, tz); group.add(pool); glowPools.push(pool);
    }
    block(midX, tz, 6.4, 2.2);
    points.push({
      x: midX, z: tz + (dz < 0 ? -2.2 : 2.2), type: 'shop',
      name: dz < 0 ? 'Sabzi Stall' : 'Flower & Garland Stall',
      description: dz < 0 ? 'Handpicked local vegetables straight from the mandi.' : 'Marigold garlands, puja flowers & fresh greens.',
    });
  }

  // Seating benches inside market courtyard + 3 browsing shoppers!
  bench(CX - 7.5, CZ, Math.PI / 2);
  bench(CX + 7.5, CZ, -Math.PI / 2);
  if (rich) {
    const shoppers = [
      [CX - 10.6, CZ - 11.4, 0, '#d96b43', 'female'],
      [CX + 4.2, CZ - 11.2, 0.2, '#3d749c', 'male'],
      [CX + 12.2, CZ - 3.6, -Math.PI / 2, '#6b8c4e', 'female'],
    ];
    for (let i = 0; i < shoppers.length; i++) {
      const [sx, sz, sry, scol, sgen] = shoppers[i];
      const av = makeAvatar(scene, scol, skinTones[1 + (i % 3)], i + 1);
      av.dress(scol, i + 1, skinTones[1 + (i % 3)], { gender: sgen, outfit: i % 2 ? 0 : 2, bag: 3, mood: 0 });
      av.root.position.set(sx, 0.2, sz);
      av.root.rotation.y = sry;
      marketActors.push({ av, phase: i * 2.1 + 0.5, baseYaw: sry, walking: false });
    }
  }

  // =========================================================================
  // Perimeter Small Shops across Shukhobrishti (C-Gate Blvd, J-Gate, Main Rd)
  // =========================================================================
  const blvdShops = [
    { name: 'Gas & Hardware', local: 'গ্যাস ও হার্ডওয়্যার', sub: 'LPG · ELECTRICALS · REPAIRS', code: 'B-01', x: 1136, color: '#33506b', kind: 'grocery', desc: 'LPG accessories, electricals & plumbing fixes.' },
    { name: 'Arambagh Mini-Mart', local: 'মিনি মার্ট · मिनी मार्ट', sub: 'SUPERMARKET · FROZEN', code: 'B-02', x: 1152, color: '#195e50', kind: 'grocery', desc: 'Packaged groceries, frozen items & daily supplies.' },
    { name: 'Salon & Tailor', local: 'সেলুন ও টেইলার্স', sub: 'GROOMING · ALTERATIONS', code: 'B-03', x: 1168, color: '#5e3d63', kind: 'grocery', desc: 'Haircuts, grooming & garment alterations.' },
    { name: 'Dryclean & Iron', local: 'ড্রাইক্লিন ও ইস্ত্রি', sub: 'STEAM PRESS · LAUNDRY', code: 'B-04', x: 1184, color: '#245e78', kind: 'grocery', desc: 'Steam pressing, laundry & dry cleaning.' },
    { name: 'Auto & Toto Stand', local: 'অটো ও টোটো স্ট্যান্ড', sub: 'C-GATE PICKUP HUB', code: 'B-05', x: 1200, color: '#9e681c', kind: 'chai', desc: 'Quick auto, toto & cab pickup hub right at C-Gate.' },
  ];
  for (const s of blvdShops) shopUnit({ ...s, z: 456, ry: Math.PI, w: 6.2, d: 3.4 });

  const jGateShops = [
    { name: 'J-Gate Tea & Pan', local: 'জে-গেট চা ও পান', sub: 'CHAI · SNACKS · ADDA', code: 'J-01', z: 465, color: '#8c3d1e', kind: 'chai', desc: 'Morning tea & snacks by J-Gate.' },
    { name: 'J-Gate Sabzi', local: 'সবজি দোকান · सब्ज़ी', sub: 'FRESH VEGETABLES', code: 'J-02', z: 485, color: '#246337', kind: 'veg', desc: 'Fresh daily veggies right outside the west blocks.' },
    { name: 'J-Gate Grocery', local: 'মুদি দোকান · किराना', sub: 'DAILY ESSENTIALS', code: 'J-03', z: 505, color: '#1f4f7d', kind: 'grocery', desc: 'Neighbourhood grocery store near J-Gate.' },
  ];
  for (const s of jGateShops) shopUnit({ ...s, x: 205, ry: Math.PI / 2, w: 6.0, d: 3.4 });

  const mainRdShops = [
    { name: 'Main Rd Pharmacy', local: 'মেডিক্যাল শপ · दवा', sub: 'MEDICINES & FIRST AID', code: 'M-01', x: 690, color: '#16784d', kind: 'pharmacy', desc: 'Medicines & healthcare supplies.' },
    { name: 'Sweet & Mishti', local: 'রসগোল্লা ও মিষ্টি', sub: 'ROSHOGOLLA · MISHTI DOI', code: 'M-02', x: 720, color: '#b04c2f', kind: 'bakery', desc: 'Classic Bengali sweets & mishti doi.' },
    { name: 'Fruit Cart', local: 'ফলের দোকান · फल', sub: 'FRESH SEASONAL FRUITS', code: 'M-03', x: 735, color: '#c46a20', kind: 'fruit', desc: 'Seasonal fruit vendor on Main Road.' },
    { name: 'Mobile & Recharge', local: 'মোবাইল ও রিচার্জ', sub: 'SIM · CABLES · REPAIRS', code: 'M-04', x: 780, color: '#2f445c', kind: 'grocery', desc: 'SIM cards, cables, chargers & repairs.' },
  ];
  for (const s of mainRdShops) shopUnit({ ...s, z: 735, ry: Math.PI, w: 6.0, d: 3.4 });

  // Live animation & dusk/night illumination hook invoked by main.js
  if (rich) {
    let lastLevel = -1;
    scene.userData.marketUpdate = (t, level = 0) => {
      if (Math.abs(level - lastLevel) > 0.02) {
        lastLevel = level;
        for (const e of emissiveMats) {
          e.mat.emissiveIntensity = e.day + (e.night - e.day) * level;
        }
        glowMat.opacity = level * 0.42;
        for (const p of glowPools) p.visible = level > 0.05;
        for (const sl of shopLights) sl.light.intensity = sl.max * level;
      }
      for (const a of marketActors) {
        a.av.root.rotation.y = a.baseYaw + Math.sin(t * 0.55 + a.phase) * 0.14;
        a.av.update(t + a.phase, false, 0, false, false, '', '', 0, false, 0, 0, false);
      }
    };
    scene.userData.marketUpdate(0, 0);
  }
}
