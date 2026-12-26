import * as T from 'three';
import { makeAvatar, skinTones } from './avatar.js';

const AMPHI_WEST = { ax: 1008, az: 793 };
const AMPHI_PLAZA = { ax: 1200, az: 859 };
const TERRACE = { x0: 1187.5, x1: 1211.0, z0: 827.5, z1: 838.5, y: 0.98 };

function makePlazaSign(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function drawStoreSign(title, local, sub, code, bg, fg, accent) {
  return makePlazaSign(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, bg);
    gr.addColorStop(1, '#101518');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = accent;
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    if (code) {
      g.fillStyle = accent;
      g.fillRect(28, 28, 120, 42);
      g.fillStyle = '#14181b';
      g.font = '900 24px -apple-system, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(code, 88, 50);
    }
    if (local) {
      g.fillStyle = accent;
      g.font = '700 32px "Kohinoor Bangla", "Noto Sans Bengali", -apple-system, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(local, w / 2, 68, 660);
    }
    g.fillStyle = fg;
    g.font = '900 66px -apple-system, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(title, w / 2, local ? 138 : 115, 920);
    if (sub) {
      g.fillStyle = 'rgba(255,248,230,0.84)';
      g.font = '700 24px -apple-system, system-ui, sans-serif';
      g.fillText(sub, w / 2, 204, 880);
    }
  });
}

export function buildABlockPlaza(scene, { software, box, cyl, block, bench, points, lighting, tree }) {
  const rich = !software && typeof document !== 'undefined';
  const group = rich ? new T.Group() : null;
  const ablockActors = [];
  if (rich) {
    group.name = 'ABlockCommercialEntertainmentPlaza';
    scene.add(group);
  }

  const addPlane = (tex, x, y, z, w, h, ry, emissive = 0.22) => {
    if (!rich) return;
    const mat = new T.MeshStandardMaterial({
      map: tex,
      emissive: '#ffffff',
      emissiveMap: tex,
      emissiveIntensity: emissive,
      roughness: 0.30,
      side: T.DoubleSide,
    });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    group.add(m);
  };

  // =========================================================================
  // 1. CONTINUOUS STONE SHOPPING & ENTERTAINMENT PROMENADE BASE
  // =========================================================================
  // Replaces old flat terracotta/teal placeholder slabs with paved Shukhobrishti Plaza stone
  box(1181.5, 0.06, 847.5, 103.0, 0.12, 50.0, '#c8c0b2');
  box(1156.5, 0.11, 846.5, 48.0, 0.05, 42.0, '#d5cebf');
  // Subtle paving cross aisles inside central Store Plaza around (1156, 845)
  box(1157.5, 0.128, 844.5, 19.0, 0.03, 3.6, '#b8afa0');
  box(1156.5, 0.128, 846.5, 3.6, 0.03, 34.0, '#b8afa0');

  // =========================================================================
  // 2. ANCHOR PROPER STORE — SHUKHOBRISHTI A-BLOCK SUPER MART (1141.5, 841.0)
  // 2-story commercial wing flanking the West edge of the shopping plaza
  // =========================================================================
  {
    const sx = 1141.5, sz = 841.0, sw = 12.6, sd = 23.0, sh = 7.4;
    // Lower storefront glass & plaster mass + upper story commercial wing
    box(sx, 0.20, sz, sw + 1.6, 0.24, sd + 1.6, '#b8b1a3');
    // Solid core plaster walls (matching Shukhobrishti A-Block chalk-white & apricot-sand facade)
    box(sx - 0.6, sh * 0.5 + 0.25, sz, sw - 1.4, sh, sd - 0.6, '#f0eee8');
    // Upper second-floor overhanging commercial facade + terracotta roof parapet
    box(sx, 5.75, sz, sw + 0.4, 3.4, sd + 0.4, '#ebe7de');
    box(sx, 7.65, sz, sw + 0.9, 0.48, sd + 0.9, '#8c2e32');
    box(sx, 7.94, sz, sw + 0.6, 0.14, sd + 0.6, '#50565c');
    // Upper floor recessed gallery glass strip on East (+X plaza) and South (+Z)
    box(sx + sw / 2 + 0.18, 5.85, sz, 0.14, 1.85, sd - 2.4, '#475f6e');
    box(sx, 5.85, sz + sd / 2 + 0.18, sw - 2.2, 1.85, 0.14, '#475f6e');
    // Vertical architectural pilasters
    for (const pz of [-9.5, -3.2, 3.2, 9.5]) {
      box(sx + sw / 2 + 0.16, 4.0, sz + pz, 0.55, 7.5, 0.85, '#e6cfa8');
    }
    for (const px of [-4.5, 0, 4.5]) {
      box(sx + px, 4.0, sz + sd / 2 + 0.16, 0.85, 7.5, 0.55, '#e6cfa8');
    }
    // Ground-floor illuminated green corporate fascia + steel entry canopy (East & South)
    box(sx + sw / 2 + 0.28, 3.72, sz, 0.42, 1.05, sd + 0.4, '#185c3f');
    box(sx, 3.72, sz + sd / 2 + 0.28, sw + 0.4, 1.05, 0.42, '#185c3f');
    box(sx + sw / 2 + 1.15, 3.12, sz, 1.9, 0.18, sd - 1.5, '#2b3238');
    box(sx, 3.12, sz + sd / 2 + 1.15, sw - 1.5, 0.18, 1.9, '#2b3238');
    // Ground storefront glass panes & mullions facing East & South
    box(sx + sw / 2 + 0.08, 1.72, sz, 0.14, 2.85, sd - 2.0, '#6a9ab0');
    box(sx, 1.72, sz + sd / 2 + 0.08, sw - 2.0, 2.85, 0.14, '#6a9ab0');
    // Rooftop AC chillers & water tank
    box(sx - 2.5, 8.35, sz - 5.0, 2.4, 1.1, 1.8, '#aeb4ba');
    box(sx - 2.5, 8.35, sz + 5.0, 2.4, 1.1, 1.8, '#aeb4ba');
    if (rich) {
      const martTex = drawStoreSign(
        'A-BLOCK SUPER MART',
        'সুখবৃষ্টি এ-ব্লক সুপার মার্কেট · দৈনন্দিন পণ্য',
        'GROCERIES · DAIRY · FRESH PRODUCE · HOUSEHOLD',
        'STORE',
        '#144d35',
        '#ffffff',
        '#ffd45a',
      );
      addPlane(martTex, sx + sw / 2 + 0.52, 3.72, sz, 14.5, 1.0, Math.PI / 2, 0.26);
      addPlane(martTex, sx, 3.72, sz + sd / 2 + 0.52, sw - 1.4, 1.0, 0, 0.26);
      // Warm glazed storefront window interior glow & stocked racks visible from plaza
      const rackMat = new T.MeshStandardMaterial({ color: '#f2f0ea', roughness: 0.65 });
      const goodsCols = ['#2e7d32', '#ef6c00', '#1565c0', '#c62828'];
      for (let i = 0; i < 4; i++) {
        const rx = new T.Mesh(new T.BoxGeometry(0.9, 2.2, 3.2), rackMat);
        rx.position.set(sx + sw / 2 - 1.2, 1.4, sz - 6.8 + i * 4.5);
        group.add(rx);
        const gd = new T.Mesh(
          new T.BoxGeometry(1.02, 1.65, 2.9),
          new T.MeshStandardMaterial({ color: goodsCols[i], roughness: 0.68 }),
        );
        gd.position.set(sx + sw / 2 - 1.2, 1.45, sz - 6.8 + i * 4.5);
        group.add(gd);
      }
      // Outdoor shopping trolleys beside entrance
      for (let c = 0; c < 3; c++) {
        const cart = new T.Mesh(new T.BoxGeometry(0.66, 0.84, 0.92), new T.MeshStandardMaterial({ color: '#bfc7cf', metalness: 0.7, roughness: 0.3 }));
        cart.position.set(sx + sw / 2 + 0.8, 0.60, sz + 3.4 + c * 1.15);
        group.add(cart);
      }
    }
    block(sx, sz, sw, sd);
    points.push({
      x: sx + sw / 2 + 1.9, z: sz, type: 'shop',
      name: 'A-Block Super Mart',
      description: 'Proper A-Block neighborhood supermarket — fresh vegetables, rice, dairy, snacks & household essentials.',
    });
    points.push({
      x: sx, z: sz + sd / 2 + 1.9, type: 'shop',
      name: 'A-Block Super Mart',
      description: 'South entrance to the A-Block Super Mart & Commercial Plaza.',
    });
  }

  // =========================================================================
  // 3. SIX PROPER SURROUNDING STORES WRAPPING THE A-BLOCK PLAZA
  // Forming an L-shaped colonnade arcade (North Wing x4, East Wing x2)
  // around the open shopping court centered on (1156, 845)
  // =========================================================================
  const keeperPalette = ['#2c6b4f', '#3a5d8a', '#9e4726', '#7c3f62', '#2f7282', '#a83e36'];

  // Shared 2-story gallery / colonnade cornice roof linking North Row (4 shops)
  box(1165.0, 4.95, 825.5, 31.0, 3.0, 4.6, '#ece8de');
  box(1165.0, 6.60, 825.5, 31.6, 0.44, 5.1, '#8c2e32');
  box(1165.0, 3.30, 827.6, 31.4, 0.16, 2.2, '#2d343b');

  // Shared colonnade upper gallery roof linking East Row (2 shops facing West onto 1156, 845)
  box(1171.2, 4.95, 851.8, 4.6, 3.0, 17.5, '#ece8de');
  box(1171.2, 6.60, 851.8, 5.1, 0.44, 18.0, '#8c2e32');
  box(1169.1, 3.30, 851.8, 2.2, 0.16, 17.8, '#2d343b');

  function surroundingStore({ name, local, sub, code, x, z, ry, w, d, color, desc, idx }) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const pt = (lx, ly, lz, W, H, D, col) => {
      box(x + lx * c + lz * s, ly, z - lx * s + lz * c, W, H, D, col, ry);
    };
    // Walls, glazing & signboard facing forward (+Z in local frame rotated by ry)
    pt(0, 1.80, -0.1, w - 0.15, 3.35, d - 0.25, '#f2eee5');
    pt(0, 1.75, d * 0.5 - 0.12, w - 0.85, 2.45, 0.16, '#6290a6');
    pt(-w * 0.5 + 0.24, 1.80, d * 0.5 - 0.05, 0.48, 3.4, 0.45, '#dfd8ca');
    pt(w * 0.5 - 0.24, 1.80, d * 0.5 - 0.05, 0.48, 3.4, 0.45, '#dfd8ca');
    // Counter sill inside storefront glass
    pt(0, 0.65, d * 0.5 - 0.35, w - 1.2, 0.95, 0.45, color);
    // Colored signage band
    pt(0, 3.12, d * 0.5 + 0.12, w - 0.2, 0.82, 0.26, color);

    if (rich) {
      const tex = drawStoreSign(name.toUpperCase(), local, sub, code, color, '#ffffff', '#ffe38c');
      const sx = x + (d * 0.5 + 0.27) * s;
      const sz = z + (d * 0.5 + 0.27) * c;
      addPlane(tex, sx, 3.12, sz, w - 0.35, 0.78, ry, 0.22);

      // Warm backlit interior shelves & friendly shopkeeper
      const av = makeAvatar(scene, keeperPalette[idx % keeperPalette.length], skinTones[1 + (idx % 3)], idx % 2 ? 3 : 0);
      av.dress(keeperPalette[idx % keeperPalette.length], idx % 2 ? 3 : 0, skinTones[1 + (idx % 3)], { gender: idx % 2 ? 'female' : 'male', outfit: 3, mood: 0 });
      av.root.position.set(x + (d * 0.5 + 0.35) * s, 0.14, z + (d * 0.5 + 0.35) * c);
      av.root.rotation.y = ry;
      ablockActors.push({ av, phase: idx * 1.1, baseYaw: ry });
    }

    block(x, z, Math.abs(c) > 0.5 ? w : d, Math.abs(c) > 0.5 ? d : w);
    points.push({
      x: x + (d * 0.5 + 1.55) * s,
      z: z + (d * 0.5 + 1.55) * c,
      type: 'shop',
      name,
      description: desc,
    });
  }

  const surroundStores = [
    // North Arcade (4 shops facing South +Z onto courtyard 1156, 845)
    { name: 'A-Block Apollo Pharmacy', local: 'অ্যাপোলো ফার্মেসি · ওষুধ', sub: 'PHARMACY · DIAGNOSTICS · FIRST AID', code: 'A-01', x: 1153.8, z: 825.5, ry: 0, w: 7.1, d: 4.0, color: '#16784d', desc: 'Medicines, prescriptions & wellness essentials in A-Block.', idx: 0 },
    { name: 'Mio Dairy & Bakery', local: 'মিয়া আমোরে ও ডেয়ারি', sub: 'MILK · CURD · CAKES · PATTIES', code: 'A-02', x: 1161.2, z: 825.5, ry: 0, w: 7.1, d: 4.0, color: '#9d3852', desc: 'Mother Dairy milk, curd, cakes & evening patties.', idx: 1 },
    { name: 'A-Block Fresh Sabzi Mart', local: 'তাজা সবজি ও ফল ভান্ডার', sub: 'FRESH VEGETABLES & SEASONAL FRUITS', code: 'A-03', x: 1168.6, z: 825.5, ry: 0, w: 7.1, d: 4.0, color: '#b85d1e', desc: 'Daily fresh greens, potatoes, onions & seasonal fruits.', idx: 2 },
    { name: 'Shapoorji Stationery Store', local: 'স্টেশনারি ও ভ্যারাইটি স্টোর', sub: 'BOOKS · PRINT · GIFTS · DAILY MART', code: 'A-04', x: 1176.0, z: 825.5, ry: 0, w: 7.1, d: 4.0, color: '#1f4f7d', desc: 'Notebooks, printing, household items & variety store.', idx: 3 },
    // East Arcade (2 shops facing West -X onto courtyard & Super Mart)
    { name: 'Annapurna Provision Store', local: 'অন্নপূর্ণা মুদি ভাণ্ডার', sub: 'RICE · DAL · SPICES · PROVISION STORE', code: 'A-05', x: 1171.2, z: 847.6, ry: -Math.PI / 2, w: 7.8, d: 4.0, color: '#246337', desc: 'A-Block corner mudi & provision store facing the plaza.', idx: 4 },
    { name: 'A-Block Chai & Fast Food', local: 'চা, কফি ও রোল কর্নার', sub: 'KULHAD CHAI · SINGARA · ROLLS', code: 'A-06', x: 1171.2, z: 855.8, ry: -Math.PI / 2, w: 7.8, d: 4.0, color: '#8c3d1e', desc: 'Hot chai, coffee, egg rolls & snacks overlooking the amphitheatre.', idx: 5 },
  ];
  for (const s of surroundStores) surroundingStore(s);

  // =========================================================================
  // 4. ORNAMENTAL PLAZA WATER POOL (1183.5, 848.5 — matches Master Plan blue pool)
  // =========================================================================
  {
    const px = 1183.5, pz = 848.5, pw = 5.2, pd = 14.8;
    box(px, 0.22, pz, pw + 0.7, 0.30, pd + 0.7, '#cfc7b6');
    box(px, 0.28, pz, pw, 0.14, pd, '#2f5a54');
    // Two sleek stone fountain bowls along pool spine
    for (const fz of [pz - 4.0, pz + 4.0]) {
      cyl(px, 0.42, fz, 1.35, 0.24, 1.35, '#ded8ca');
      cyl(px, 0.64, fz, 0.34, 0.40, 0.34, '#a69e8e');
    }
    block(px, pz, pw + 0.5, pd + 0.5);
  }

  // =========================================================================
  // 5. ENTERTAINMENT TERRACE WITH STAIRS GOING UP & DOWN (1187.5..1212.5, 822..844)
  // Walkable elevated deck (y = 0.98m) + 5-step South stairs + 5-step North stairs + East steps
  // =========================================================================
  {
    const tx = 1199.25, tz = 833.0, tw = 23.5, td = 11.0, topY = TERRACE.y;
    // Elevated solid terrace plinth (walkable!)
    box(tx, topY * 0.5, tz, tw, topY, td, '#cfc7b6');
    box(tx, topY - 0.02, tz, tw - 0.6, 0.06, td - 0.6, '#dcd5c6');
    // South Staircase (Z = 838.5..844.0, going UP North)
    for (let s = 0; s < 5; s++) {
      const h = 0.14 + (s + 1) * ((topY - 0.14) / 5);
      box(1199.75, h * 0.5, 843.45 - s * 1.1, 15.5, h, 1.14, s % 2 ? '#c4bcac' : '#d8d1c2');
    }
    // North Staircase (Z = 822.0..827.5, going DOWN North)
    for (let s = 0; s < 5; s++) {
      const h = 0.14 + (s + 1) * ((topY - 0.14) / 5);
      box(1199.75, h * 0.5, 822.55 + s * 1.1, 15.5, h, 1.14, s % 2 ? '#c4bcac' : '#d8d1c2');
    }
    // East Step Flight connecting terrace down to Ludo & Entertainment Court
    for (let s = 0; s < 4; s++) {
      const h = 0.14 + (s + 1) * ((topY - 0.14) / 4);
      box(1214.15 - s * 0.9, h * 0.5, 833.0, 0.94, h, 7.0, s % 2 ? '#c4bcac' : '#d8d1c2');
    }
    // Stainless steel stair handrails & corner balustrade bollards (non-blocking)
    for (const hx of [1192.0, 1199.75, 1207.5]) {
      box(hx, 1.02, 841.2, 0.06, 0.08, 5.4, '#8d969e');
      box(hx, 1.02, 824.8, 0.06, 0.08, 5.4, '#8d969e');
      cyl(hx, 0.62, 843.7, 0.08, 0.95, 0.08, '#5b636b');
      cyl(hx, 0.62, 822.3, 0.08, 0.95, 0.08, '#5b636b');
    }
    // Overhead Open-Air Timber Pergola Pavilion & seating on top of the raised terrace
    for (const px of [1190.0, 1196.2, 1202.4, 1208.5]) {
      for (const pz of [829.2, 836.8]) {
        box(px, topY + 1.55, pz, 0.34, 3.1, 0.34, '#e6e1d5');
        block(px, pz, 0.38, 0.38);
      }
      box(px, topY + 3.18, tz, 0.24, 0.24, 8.8, '#6e472f');
    }
    for (let b = -3; b <= 3; b++) {
      box(tx, topY + 3.36, tz + b * 1.15, 20.6, 0.14, 0.18, '#8a5d3e');
    }
    if (rich) {
      const entSign = drawStoreSign(
        'A-BLOCK ENTERTAINMENT PLAZA',
        'বিনোদন চত্বর ও মুক্তমঞ্চ · পब्लिक অ্যাম্ফিথিয়েটার',
        'TERRACE STAIRS · AMPHITHEATRE · COURTS · CLUB',
        'ENT',
        '#2c3e48',
        '#fff9ea',
        '#e8b954',
      );
      addPlane(entSign, tx, topY + 3.38, tz + 4.46, 9.6, 0.92, 0, 0.20);
    }
  }

  // =========================================================================
  // 6. ENTERTAINMENT PLAZA STEPPED PUBLIC MINI-AMPHITHEATRE (1200, 859)
  // Semicircular tiered sandstone steps + radial stairs going UP & DOWN + stage
  // =========================================================================
  {
    const ax = AMPHI_PLAZA.ax, az = AMPHI_PLAZA.az;
    // Open circular performance stage platform
    cyl(ax, 0.11, az, 6.8, 0.22, 6.8, '#dcd5c6');
    cyl(ax, 0.20, az, 4.6, 0.04, 4.6, '#b88565');
    // 4 Rising Curved Step Tiers around North/East arc with radial walkable steps
    for (let tier = 0; tier < 4; tier++) {
      const r = 4.0 + tier * 1.25;
      const h = 0.22 + (tier + 1) * 0.26;
      const count = 11 + tier * 2;
      for (let k = 0; k <= count; k++) {
        const ang = -2.30 + (k / count) * 2.60;
        const bx = ax + Math.cos(ang) * r, bz = az + Math.sin(ang) * r;
        box(bx, h * 0.5, bz, 1.32, h, 1.18, tier % 2 ? '#c9c0af' : '#dfd8c8', -ang);
      }
    }
    // Outdoor Badminton / Entertainment Court beside Amphitheatre & Ludo Pavilion (1224, 858)
    box(1224.0, 0.125, 858.0, 12.6, 0.06, 17.6, '#447049');
    box(1224.0, 0.16, 858.0, 11.4, 0.02, 0.14, '#f2eee4');
    for (const cx of [1218.3, 1229.7]) box(cx, 0.16, 858.0, 0.14, 0.02, 16.4, '#f2eee4');
    for (const cz of [849.8, 866.2]) box(1224.0, 0.16, cz, 11.4, 0.02, 0.14, '#f2eee4');
    for (const sx of [1218.3, 1229.7]) cyl(sx, 0.90, 858.0, 0.08, 1.55, 0.08, '#2d3439');
    box(1224.0, 1.48, 858.0, 11.3, 0.58, 0.04, '#e6e2d8');

    points.push({
      x: ax - 1.5, z: az + 3.2, type: 'bench', angle: -Math.PI * 0.25,
      name: 'Plaza Amphitheatre Stage',
      description: 'Public stepped amphitheatre & open-air community stage beside the A-Block Entertainment Terrace.',
    });
  }

  // =========================================================================
  // 7. OPEN-AIR FAN-SHAPED PUBLIC AMPHITHEATRE (Legend 7 at 1008, 793 — south of Minor 22)
  // Full multi-tier curved steps + 3 radial staircases going UP & DOWN + stage
  // =========================================================================
  {
    const ax = AMPHI_WEST.ax, az = AMPHI_WEST.az;
    // Paved approach court + front open stage at X=1005..1008
    cyl(ax, 0.08, az, 13.6, 0.16, 13.6, '#d1c9b8');
    cyl(ax, 0.14, az, 7.0, 0.14, 7.0, '#e2dacb');
    cyl(ax - 1.6, 0.18, az, 4.2, 0.10, 4.2, '#b88565');
    // 5 Rising Concentric Amphitheatre Tiers spanning SE wedge (-0.34 .. +1.54 rad, clear of Minor 22!)
    for (let tier = 0; tier < 5; tier++) {
      const r = 4.15 + tier * 1.22;
      const h = 0.24 + (tier + 1) * 0.27;
      const segs = 12 + tier * 2;
      for (let k = 0; k <= segs; k++) {
        const ang = -0.34 + (k / segs) * 1.88;
        const bx = ax + Math.cos(ang) * r, bz = az + Math.sin(ang) * r;
        box(bx, h * 0.5, bz, 1.26, h, 1.24, tier % 2 ? '#c8bfae' : '#e2dacb', -ang);
      }
    }
    // 3 Radial Walkable Stair Aisles (center + side stairs going UP & DOWN through tiers)
    for (const ang of [-0.02, 0.60, 1.22]) {
      const c = Math.cos(ang), s = Math.sin(ang);
      for (let st = 0; st < 10; st++) {
        const r = 3.60 + st * 0.61;
        const h = 0.24 + (st + 1) * 0.14;
        box(ax + c * r, h * 0.5, az + s * r, 0.66, h, 1.28, '#ebe4d6', -ang);
      }
      box(ax + c * 6.8, 1.38, az + s * 6.8, 6.2, 0.05, 0.05, '#7c858e', -ang);
    }
    // Rear descending steps behind center SE aisle (ang = 0.60)
    {
      const c = Math.cos(0.60), s = Math.sin(0.60);
      for (let st = 0; st < 5; st++) {
        const r = 9.95 + st * 0.44;
        const h = 1.42 - st * 0.26;
        box(ax + c * r, h * 0.5, az + s * r, 0.48, h, 1.7, '#dcd4c4', -0.60);
      }
    }
    // Decorative perimeter stage backdrop piers & garden lamps (kept clear of Minor 22!)
    for (const zOff of [-2.8, 3.4]) {
      box(ax - 3.2, 1.85, az + zOff, 0.65, 3.5, 0.65, '#ece6d8');
      box(ax - 3.2, 3.70, az + zOff, 0.85, 0.18, 0.85, '#8c2e32');
      block(ax - 3.2, az + zOff, 0.7, 0.7);
      lighting?.install(ax - 4.0, az + zOff * 1.25);
    }
    lighting?.install(ax + 9.2, az + 9.6);
    lighting?.install(ax + 10.6, az + 0.5);
  }

  // Clean courtyard benches & shade trees inside open shopping promenade
  bench(1152.5, 835.5, 0);
  points.push({ x: 1152.5, z: 835.5, angle: 0, type: 'bench', name: 'A-Block Plaza Bench', description: 'Sit in front of the A-Block stores.' });
  bench(1162.5, 860.5, Math.PI);
  points.push({ x: 1162.5, z: 860.5, angle: Math.PI, type: 'bench', name: 'A-Block Plaza Bench', description: 'Rest beside the shopping & amphitheatre courtyard.' });
  lighting?.install(1150.5, 855.5);
  lighting?.install(1162.5, 834.5);
  lighting?.install(1190.5, 865.5);
  tree(1150.0, 867.5, 1.08, false);
  tree(1179.0, 868.5, 1.12, true);

  if (rich) {
    scene.userData.ablockUpdate = (t) => {
      for (const a of ablockActors) {
        a.av.root.rotation.y = a.baseYaw + Math.sin(t * 0.55 + a.phase) * 0.14;
        a.av.update(t + a.phase, false, 0, false, false, '', '', 0, false, 0, 0, false);
      }
    };
    scene.userData.ablockUpdate(0);
  }
}
