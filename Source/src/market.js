// Walled Shukhobrishti C-Gate Society Market Complex & perimeter small shops
// Inspired by Shapoorji Pallonji Shukhobrishti C-Gate / J-Gate commercial pockets
import * as T from 'three';

function addSignBoard(scene, text, sub, x, y, z, w, h, ry, bg = '#183f35', fg = '#fff4d6', accent = '#f0c250') {
  if (!scene || typeof document === 'undefined') return;
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = accent;
  g.lineWidth = 6;
  g.strokeRect(5, 5, 502, 118);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = sub ? 'bold 46px -apple-system, system-ui, sans-serif' : 'bold 54px -apple-system, system-ui, sans-serif';
  g.fillText(text, 256, sub ? 52 : 66, 470);
  if (sub) {
    g.fillStyle = accent;
    g.font = 'bold 26px -apple-system, system-ui, sans-serif';
    g.fillText(sub, 256, 98, 460);
  }
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: T.DoubleSide });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  scene.add(m);
}

export function buildMarketComplex(scene, { software, box, cyl, ball, block, bench, points, lighting }) {
  // Exact verified clear plot (40x40m, zero road/building overlap)
  const CX = 1182, CZ = 584, HW = 19, HD = 19;

  // Paved courtyard floor with subtle concrete grid + raised plinth
  box(CX, 0.08, CZ, HW * 2 + 1.2, 0.16, HD * 2 + 1.2, '#cfc5b2');
  box(CX, 0.17, CZ, HW * 2 - 0.6, 0.04, HD * 2 - 0.6, '#d8ceb9');
  // Cross courtyard tile walkway spine leading from West C-Gate & South Gate
  box(CX, 0.195, CZ, HW * 2 - 2, 0.02, 4.4, '#c39778');
  box(CX, 0.195, CZ, 4.4, 0.02, HD * 2 - 2, '#c39778');

  // Helper to build plastered compound wall segments with coping cap + iron rail
  function wallSeg(x, z, w, d, solid = true) {
    box(x, 1.15, z, w, 2.3, d, '#ebe3d3');
    box(x, 0.25, z, w + 0.08, 0.42, d + 0.08, '#9f9484');
    box(x, 2.35, z, w + 0.16, 0.14, d + 0.16, '#b8ab96');
    // Iron top grille band
    box(x, 2.68, z, w > d ? w : 0.08, 0.55, d > w ? d : 0.08, '#2b3835');
    box(x, 2.96, z, w > d ? w + 0.06 : 0.12, 0.06, d > w ? d + 0.06 : 0.12, '#1f2826');
    if (solid) block(x, z, w, d);
  }
  function pillar(x, z, h = 3.2) {
    box(x, h / 2, z, 0.92, h, 0.92, '#d8cab4');
    box(x, h + 0.1, z, 1.12, 0.2, 1.12, '#8b533b');
  }

  // North compound wall (full length)
  wallSeg(CX, CZ - HD, HW * 2, 0.55);
  // East compound wall (full length)
  wallSeg(CX + HW, CZ, 0.55, HD * 2);
  // South compound wall with 7m pedestrian entry gate gap at CX
  wallSeg(CX - 11.2, CZ + HD, 15.6, 0.55);
  wallSeg(CX + 11.2, CZ + HD, 15.6, 0.55);
  // West compound wall (main road facing) with 9m Grand C-Gate arch gap at CZ
  wallSeg(CX - HW, CZ - 11.8, 0.55, 14.4);
  wallSeg(CX - HW, CZ + 11.8, 0.55, 14.4);

  // Corner & mid-wall pillars
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pillar(CX + sx * HW, CZ + sz * HD, 3.25);
  for (const ox of [-9.5, 0, 9.5]) pillar(CX + ox, CZ - HD, 3.05);
  for (const oz of [-9.5, 0, 9.5]) pillar(CX + HW, CZ + oz, 3.05);

  // Grand Entry Gate Arch (West Side facing Road 4 — C-Gate Entrance)
  const gx = CX - HW, gz = CZ;
  pillar(gx, gz - 4.7, 5.4);
  pillar(gx, gz + 4.7, 5.4);
  // Overhead beam & pitched terracotta cap
  box(gx, 5.2, gz, 1.35, 1.45, 10.6, '#1a4238');
  box(gx, 6.02, gz, 1.75, 0.28, 11.2, '#b96444');
  // Gate warm lanterns
  ball(gx - 0.55, 4.35, gz - 4.7, 0.42, 0.48, 0.42, '#ffe5a2');
  ball(gx - 0.55, 4.35, gz + 4.7, 0.42, 0.48, 0.42, '#ffe5a2');
  if (lighting) {
    lighting.install(gx - 1.6, gz - 5.4);
    lighting.install(gx - 1.6, gz + 5.4);
  }
  addSignBoard(scene, 'SHUKHOBRISHTI MARKET', 'C-GATE  ·  SOCIETY BAZAAR', gx - 0.72, 5.22, gz, 8.8, 1.3, -Math.PI / 2, '#173d34', '#fff5dc', '#f2c55c');
  addSignBoard(scene, 'SHUKHOBRISHTI MARKET', 'WELCOME BACK', gx + 0.72, 5.22, gz, 8.8, 1.3, Math.PI / 2, '#173d34', '#fff5dc', '#f2c55c');

  // South pedestrian arch
  pillar(CX - 3.6, CZ + HD, 4.3);
  pillar(CX + 3.6, CZ + HD, 4.3);
  box(CX, 4.2, CZ + HD, 8.2, 0.95, 1.0, '#1a4238');
  addSignBoard(scene, 'MARKET GATE', 'SOUTH ENTRY', CX, 4.22, CZ + HD + 0.55, 6.2, 0.86, 0, '#173d34', '#fff5dc', '#f2c55c');

  // Small Security Guard Cabin just inside West C-Gate
  box(gx + 2.3, 1.4, gz - 7.1, 2.3, 2.5, 2.2, '#e6e0d4');
  box(gx + 2.3, 2.75, gz - 7.1, 2.65, 0.24, 2.55, '#3b5c54');
  box(gx + 1.15, 1.6, gz - 7.1, 0.12, 0.85, 1.35, '#72929c');
  block(gx + 2.3, gz - 7.1, 2.3, 2.2);

  // Reusable small shop builder (counter, back wall, striped awning, shelves, props & E prompt)
  function shopUnit({ name, sub, x, z, ry = 0, w = 5.4, d = 3.6, color = '#246b5c', stripe = '#f5f0e6', kind = 'grocery', desc = 'Daily society shop.' }) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const local = (lx, ly, lz, sw, sh, sd, col) =>
      box(x + lx * c + lz * s, ly, z - lx * s + lz * c, sw, sh, sd, col, ry);

    // Floor lip
    local(0, 0.22, 0, w + 0.3, 0.18, d + 0.3, '#bfb4a2');
    // Back & side masonry walls
    local(0, 1.65, -d / 2 + 0.16, w, 2.9, 0.32, '#f2ece1');
    local(-w / 2 + 0.14, 1.65, 0, 0.28, 2.9, d, color);
    local(w / 2 - 0.14, 1.65, 0, 0.28, 2.9, d, color);
    // Roof slab
    local(0, 3.16, 0.12, w + 0.25, 0.26, d + 0.55, '#d9d2c4');
    // Front counter
    local(0, 0.72, d / 2 - 0.5, w - 0.56, 0.98, 0.78, color);
    local(0, 1.24, d / 2 - 0.46, w - 0.42, 0.11, 0.94, '#e3cfa9');
    // Striped sloping awning
    const nStripes = Math.max(4, Math.round(w / 0.75));
    const sw = (w + 0.18) / nStripes;
    for (let i = 0; i < nStripes; i++) {
      const lx = -((nStripes - 1) / 2) * sw + i * sw;
      local(lx, 2.52, d / 2 + 0.42, sw - 0.02, 0.18, 1.38, i % 2 ? stripe : color);
    }
    // Signboard above shop front
    local(0, 3.55, d / 2 + 0.18, w - 0.15, 0.72, 0.16, color);
    const sgnX = x + (d / 2 + 0.28) * s, sgnZ = z + (d / 2 + 0.28) * c;
    addSignBoard(scene, name, sub, sgnX, 3.56, sgnZ, w - 0.3, 0.66, ry, color, '#fff9ee', '#f5cb5c');

    // Interior shelves & stock tailored by shop type
    local(0, 1.85, -d / 2 + 0.5, w - 0.9, 0.1, 0.46, '#b58d60');
    local(0, 2.38, -d / 2 + 0.5, w - 0.9, 0.1, 0.46, '#b58d60');

    if (kind === 'veg') {
      // Angled wooden produce crates heaped with fresh colourful sabzi
      const produce = ['#3d8e40', '#d9483b', '#f29c38', '#8a4c9e', '#65b34c', '#e6c543'];
      for (let i = -2; i <= 2; i++) {
        local(i * 0.9, 0.52, d / 2 + 0.45, 0.78, 0.46, 0.72, '#8b6239');
        for (let k = 0; k < 2; k++) {
          const px = x + (i * 0.9 + (k - 0.5) * 0.24) * c + (d / 2 + 0.45) * s;
          const pz = z - (i * 0.9 + (k - 0.5) * 0.24) * s + (d / 2 + 0.45) * c;
          ball(px, 0.84, pz, 0.36, 0.32, 0.36, produce[(i + 3 + k) % produce.length]);
        }
      }
    } else if (kind === 'fruit') {
      const fruits = ['#e03c31', '#f5b82e', '#f27f1b', '#6ab04c', '#ffd32a'];
      for (let i = -2; i <= 2; i++) {
        local(i * 0.88, 1.44, d / 2 - 0.46, 0.7, 0.28, 0.62, '#a37144');
        const px = x + i * 0.88 * c + (d / 2 - 0.46) * s;
        const pz = z - i * 0.88 * s + (d / 2 - 0.46) * c;
        ball(px, 1.66, pz, 0.42, 0.34, 0.42, fruits[(i + 4) % fruits.length]);
      }
    } else if (kind === 'pharmacy') {
      // Glowing clean white/green medical boxes & cross sign
      for (let i = -2; i <= 2; i++) local(i * 0.82, 2.02, -d / 2 + 0.5, 0.55, 0.3, 0.34, i % 2 ? '#e6f7ef' : '#27ae60');
      local(w / 2 - 0.55, 3.55, d / 2 + 0.3, 0.48, 0.14, 0.08, '#00c87e');
      local(w / 2 - 0.55, 3.55, d / 2 + 0.3, 0.14, 0.48, 0.08, '#00c87e');
    } else if (kind === 'bakery') {
      // Glass cake showcase on counter
      local(-0.5, 1.56, d / 2 - 0.45, 2.0, 0.56, 0.62, '#d5edf0');
      local(-1.0, 1.45, d / 2 - 0.45, 0.52, 0.22, 0.44, '#7d3e24');
      local(0.0, 1.45, d / 2 - 0.45, 0.52, 0.22, 0.44, '#f0a2b8');
    } else {
      // Grocery/biryani/chai boxes, jars & rice sacks
      for (let i = -2; i <= 2; i++) {
        local(i * 0.82, 2.04, -d / 2 + 0.5, 0.54, 0.32, 0.34, ['#d4a44d', '#cf5a3c', '#3c7a96', '#e8dfce'][Math.abs(i) % 4]);
        local(i * 0.82, 2.57, -d / 2 + 0.5, 0.48, 0.3, 0.32, ['#6ea862', '#ebe4d5', '#c96f43'][Math.abs(i + 1) % 3]);
      }
      if (kind === 'chai') {
        const px = x - 1.1 * c + (d / 2 - 0.46) * s, pz = z + 1.1 * s + (d / 2 - 0.46) * c;
        cyl(px, 1.54, pz, 0.62, 0.65, 0.62, '#b8b8b2'); // metal kettle/urn
      }
    }

    block(x, z, Math.abs(c) > 0.5 ? w : d, Math.abs(c) > 0.5 ? d : w);
    points.push({
      x: x + (d / 2 + 1.55) * s,
      z: z + (d / 2 + 1.55) * c,
      type: 'shop',
      name,
      description: desc,
    });
  }

  // --- North Row inside Walled Market (facing south into courtyard) ---
  shopUnit({ name: 'Sabzi Mandi', sub: 'FRESH VEGETABLES', x: CX - 11.2, z: CZ - HD + 2.6, ry: 0, w: 6.4, d: 3.4, color: '#2b7040', kind: 'veg', desc: 'Daily fresh potatoes, tomatoes, onions, greens & seasonal vegetables.' });
  shopUnit({ name: 'Fresh Fruits', sub: 'MANGO · APPLE · BANANA', x: CX - 3.8, z: CZ - HD + 2.6, ry: 0, w: 6.2, d: 3.4, color: '#d47a28', kind: 'fruit', desc: 'Fresh fruit baskets and seasonal produce.' });
  shopUnit({ name: 'Khushi Grocery', sub: 'MUDI BHANDAR · DAILY', x: CX + 3.8, z: CZ - HD + 2.6, ry: 0, w: 6.2, d: 3.4, color: '#24588a', kind: 'grocery', desc: 'Rice, dal, oil, biscuits, dairy & daily household staples.' });
  shopUnit({ name: 'Dairy & Paneer', sub: 'MILK · CURD · BREAD', x: CX + 11.2, z: CZ - HD + 2.6, ry: 0, w: 6.0, d: 3.4, color: '#3b82a6', kind: 'grocery', desc: 'Fresh milk packets, paneer, dahi & morning bread.' });

  // --- East Row inside Walled Market (facing west into courtyard) ---
  shopUnit({ name: 'C-Gate Pharmacy', sub: 'MEDICINES · 24×7', x: CX + HW - 2.6, z: CZ - 10.6, ry: -Math.PI / 2, w: 6.0, d: 3.4, color: '#1b8a5a', kind: 'pharmacy', desc: 'Medicines, OTC essentials, baby care & first aid.' });
  shopUnit({ name: 'Mio Bakery', sub: 'CAKES & SWEETS', x: CX + HW - 2.6, z: CZ - 3.4, ry: -Math.PI / 2, w: 6.0, d: 3.4, color: '#b53f64', kind: 'bakery', desc: 'Pastries, patties, puffs, cakes & Bengali sweets.' });
  shopUnit({ name: 'Stationery & Xerox', sub: 'PRINT · RECHARGE', x: CX + HW - 2.6, z: CZ + 3.8, ry: -Math.PI / 2, w: 6.0, d: 3.4, color: '#3c5a6e', kind: 'grocery', desc: 'Notebooks, pens, photocopying & mobile top-up.' });
  shopUnit({ name: 'Fish & Chicken', sub: 'FRESH CUTS', x: CX + HW - 2.6, z: CZ + 11.0, ry: -Math.PI / 2, w: 5.8, d: 3.4, color: '#5c4b43', kind: 'grocery', desc: 'Fresh fish, chicken & eggs every morning.' });

  // --- South Row inside Walled Market (flanking south gate, facing north) ---
  shopUnit({ name: 'Bela Biryani', sub: 'ROLLS & KEBABS', x: CX - 10.4, z: CZ + HD - 2.6, ry: Math.PI, w: 6.6, d: 3.4, color: '#a82c2c', kind: 'chai', desc: 'Hot Kolkata biryani, egg rolls, chowmein & momos.' });
  shopUnit({ name: 'C-Gate Chai', sub: 'TEA · SINGARA · TOAST', x: CX + 10.4, z: CZ + HD - 2.6, ry: Math.PI, w: 6.6, d: 3.4, color: '#9e4726', kind: 'chai', desc: 'Hot masala chai, singara & evening adda spot.' });

  // --- Central Open Bazaar Canopy (2 back-to-back covered flower/sabzi tables!) ---
  const midX = CX, midZ = CZ;
  for (const dz of [-4.6, 4.6]) {
    const tz = midZ + dz;
    // Wooden canopy posts
    for (const px of [-3.4, 3.4]) for (const pz of [-1.4, 1.4]) box(midX + px, 1.65, tz + pz, 0.16, 3.0, 0.16, '#5c422c');
    // Striped tarp roof
    for (let i = 0; i < 8; i++) {
      box(midX - 3.5 + i * 1.0, 3.2, tz, 0.98, 0.14, 3.4, i % 2 ? '#f5efe1' : (dz < 0 ? '#2f8246' : '#d96c2b'));
    }
    // Display table + fresh vegetables/flowers
    box(midX, 0.78, tz, 6.2, 0.85, 2.0, '#7d5b3c');
    const items = dz < 0 ? ['#3f9c46', '#e04f3d', '#f0bf3e', '#5cb85c', '#9b59b6'] : ['#ff6b81', '#ffa502', '#ff4757', '#ffeaa7', '#fd79a8'];
    for (let i = -2; i <= 2; i++) ball(midX + i * 1.1, 1.38, tz, 0.65, 0.42, 0.75, items[i + 2]);
    // Warm hanging bulb string under canopy
    for (const lx of [-2.4, 0, 2.4]) ball(midX + lx, 2.95, tz, 0.22, 0.22, 0.22, '#ffe5a2');
    block(midX, tz, 6.4, 2.2);
    points.push({
      x: midX,
      z: tz + (dz < 0 ? -2.2 : 2.2),
      type: 'shop',
      name: dz < 0 ? 'Sabzi Stall' : 'Flower & Garland Stall',
      description: dz < 0 ? 'Handpicked local vegetables straight from the mandi.' : 'Marigold garlands, puja flowers & fresh greens.',
    });
  }

  // Seating benches inside market courtyard
  bench(CX - 7.5, CZ, Math.PI / 2);
  bench(CX + 7.5, CZ, -Math.PI / 2);

  // =========================================================================
  // Perimeter Small Shops across Shukhobrishti (C-Gate Blvd, J-Gate, Main Rd)
  // =========================================================================
  // 1. C-Gate Boulevard Frontage (facing Boulevard Road 0, z = 456)
  const blvdShops = [
    { name: 'Gas & Hardware', sub: 'LPG · REPAIRS', x: 1136, color: '#3b5c7a', kind: 'grocery', desc: 'LPG accessories, electricals & plumbing fixes.' },
    { name: 'Arambagh Mini-Mart', sub: 'SUPERMARKET', x: 1152, color: '#1b6b5c', kind: 'grocery', desc: 'Packaged groceries, frozen items & daily supplies.' },
    { name: 'Salon & Tailor', sub: 'GROOMING', x: 1168, color: '#6b4770', kind: 'grocery', desc: 'Haircuts, grooming & garment alterations.' },
    { name: 'Dryclean & Iron', sub: 'LAUNDRY', x: 1184, color: '#2b6f8c', kind: 'grocery', desc: 'Steam pressing, laundry & dry cleaning.' },
    { name: 'Auto & Toto Stand', sub: 'C-GATE PICKUP', x: 1200, color: '#b87a24', kind: 'chai', desc: 'Quick auto, toto & cab pickup hub right at C-Gate.' },
  ];
  for (const s of blvdShops) {
    shopUnit({ ...s, z: 456, ry: Math.PI, w: 6.2, d: 3.4 });
  }

  // 2. J-Gate / West Perimeter Shops (x = 205, facing east/west along entry)
  const jGateShops = [
    { name: 'J-Gate Tea & Pan', sub: 'CHAI · SNACKS', z: 465, color: '#9e4726', kind: 'chai', desc: 'Morning tea & snacks by J-Gate.' },
    { name: 'J-Gate Sabzi', sub: 'VEGETABLES', z: 485, color: '#2b7040', kind: 'veg', desc: 'Fresh daily veggies right outside the west blocks.' },
    { name: 'J-Gate Grocery', sub: 'ESSENTIALS', z: 505, color: '#24588a', kind: 'grocery', desc: 'Neighbourhood grocery store near J-Gate.' },
  ];
  for (const s of jGateShops) {
    shopUnit({ ...s, x: 205, ry: Math.PI / 2, w: 6.0, d: 3.4 });
  }

  // 3. SP Sukhobrishti Main Road Row (near Cake counter, z = 738)
  const mainRdShops = [
    { name: 'Main Rd Pharmacy', sub: 'MEDICAL', x: 690, color: '#1b8a5a', kind: 'pharmacy', desc: 'Medicines & healthcare supplies.' },
    { name: 'Sweet & Mishti', sub: 'ROSHOGOLLA · DOI', x: 720, color: '#c45b3b', kind: 'bakery', desc: 'Classic Bengali sweets & mishti doi.' },
    { name: 'Fruit Cart', sub: 'FRESH FRUITS', x: 735, color: '#d47a28', kind: 'fruit', desc: 'Seasonal fruit vendor on Main Road.' },
    { name: 'Mobile & Recharge', sub: 'ACCESSORIES', x: 780, color: '#384e69', kind: 'grocery', desc: 'SIM cards, cables, chargers & repairs.' },
  ];
  for (const s of mainRdShops) {
    shopUnit({ ...s, z: 738, ry: Math.PI, w: 6.0, d: 3.4 });
  }
}
