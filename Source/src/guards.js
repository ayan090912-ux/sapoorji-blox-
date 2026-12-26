// Dedicated Security Guard Stations & Uniformed Guard NPCs
// for EVERY 2 BHK (Sparsh) & 3 BHK (Spriha) residential tower (all 120 towers!).
// - Permanent guard desk area tucked cleanly in the front stilt bay beside the lobby entrance
//   (offset u = +3.35m so it never blocks the lobby doorway or parking drive):
//   floor mat, steel/laminate desk, open visitor register, pen cup, intercom, molded chair,
//   red fire extinguisher, blue/white SECURITY plaque, and warm overhead LED light.
// - Pooled live uniformed guard NPCs (navy uniform, dark trousers, peaked cap, nameplate)
//   stream smoothly to the nearest 12 towers around the player for silky FPS.
import * as T from 'three';
import { homes } from './address.js';
import { makeAvatar, skinTones } from './avatar.js';

export const towerHomes = homes.filter((b) => b.bhk === 2 || b.bhk === 3);

// Compute exact unobstructed front-side guard station position beside each tower's lobby entrance
export const guardStations = towerHomes.map((b, idx) => {
  const c = Math.cos(b.a || 0), s = Math.sin(b.a || 0);
  // Match address.js front-side convention so the guard sits on the primary entrance side!
  const side = (Math.abs(b.z - 366) < 4 || Math.abs(b.z - 509) < 6 || (Math.abs(b.z - 553) < 5 && Math.abs(b.a) < 0.1)) ? -1 : 1;
  const u = 3.95; // clean gap past right lobby pier & notice board (doorstep stays clear at u=0)
  const v = side * (b.d / 2 + 0.95);
  const x = b.x + c * u - s * v;
  const z = b.z + s * u + c * v;
  // Guard faces outward toward approaching visitors
  const facing = Math.atan2(-s * side, c * side);
  return {
    id: `guard-${b.gameName}`,
    building: b,
    name: `Guard · ${b.name}`,
    role: `${b.family} · ${b.bhk} BHK Security`,
    x,
    z,
    u,
    v,
    side,
    facing,
    toneIdx: idx % skinTones.length,
    dialog: `Namaskar! Welcome to ${b.name} (${b.family} · ${b.bhk} BHK). Please sign the visitor register or press E at the lobby door to go up.`,
  };
});

export function createGuards(scene, software, coarse) {
  const active = [];
  if (software) {
    return {
      stations: guardStations,
      active,
      update() {},
      tick() {},
    };
  }

  // --- Instanced Guard Station Furniture Pool (desk, chair, register, extinguisher, mat, light) ---
  const dummy = new T.Object3D();
  const color = new T.Color();
  const matte = new T.MeshStandardMaterial({ roughness: 0.78, metalness: 0.04 });
  const metal = new T.MeshStandardMaterial({ roughness: 0.36, metalness: 0.45 });
  const bulb = new T.MeshBasicMaterial({ toneMapped: false });
  const batches = [matte, metal, bulb].map((m, i) => {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), m, [1600, 900, 120][i]);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.receiveShadow = i !== 2;
    mesh.castShadow = i === 0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  });

  // Pooled live uniformed guard NPCs (nearest towers only -> zero lag!)
  const poolSize = coarse ? 6 : 12;
  const pool = Array.from({ length: poolSize }, (_, i) => {
    const av = makeAvatar(scene, '#1c3557', skinTones[i % skinTones.length], 2);
    av.root.visible = false;
    av.shadow.visible = false;
    return {
      avatar: av,
      station: null,
      phase: i * 1.13,
      strangerId: `guard-pool-${i}`,
      strangerName: 'Security Guard',
    };
  });

  let lastX = Infinity, lastZ = Infinity;

  function placeFurniture(nearStations) {
    for (const m of batches) m.count = 0;
    for (const st of nearStations) {
      const b = st.building;
      const c = Math.cos(b.a || 0), s = Math.sin(b.a || 0);
      const put = (lu, lv, y, w, h, d, tint, type = 0) => {
        const m = batches[type];
        const idx = m.count;
        if (idx >= m.instanceMatrix.count) return;
        const u = st.u + lu;
        const v = st.side * (b.d / 2 + 0.95 + lv);
        const x = b.x + c * u - s * v;
        const z = b.z + s * u + c * v;
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, -(b.a || 0), 0);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        m.setMatrixAt(idx, dummy.matrix);
        m.setColorAt(idx, color.set(tint));
        m.count++;
      };

      // Anti-skid floor mat & low security station pad
      put(0, -0.05, 0.19, 1.95, 0.04, 1.72, '#62686b', 0);

      // Steel-frame laminate guard desk facing visitors (+lv is outward toward street)
      put(0, 0.42, 0.92, 1.44, 0.06, 0.68, '#7a5a3d', 0); // desk top
      put(0, 0.56, 0.72, 1.38, 0.68, 0.05, '#2c3b47', 1); // front modesty panel
      // Blue/white SECURITY sign plaque mounted on front of desk
      put(0, 0.62, 0.76, 0.92, 0.24, 0.03, '#1a3860', 1);
      put(0, 0.62, 0.78, 0.78, 0.07, 0.02, '#f0eee8', 0);
      // Desk steel legs
      for (const sx of [-0.65, 0.65]) for (const sz of [0.14, 0.70]) {
        put(sx, sz, 0.56, 0.05, 0.72, 0.05, '#2a3036', 1);
      }
      // Open visitor entry register ledger + pen cup + intercom handset
      put(-0.22, 0.44, 0.97, 0.42, 0.04, 0.30, '#f3efe2', 0);
      put(-0.22, 0.44, 0.995, 0.02, 0.01, 0.28, '#2b3238', 0);
      put(0.28, 0.46, 1.00, 0.09, 0.12, 0.09, '#234c82', 1);
      put(0.48, 0.40, 0.98, 0.18, 0.08, 0.14, '#1b2025', 1);

      // Guard's molded plastic chair with steel legs tucked behind desk
      put(0, -0.32, 0.58, 0.48, 0.06, 0.46, '#27476e', 0);
      put(0, -0.53, 0.80, 0.46, 0.42, 0.06, '#27476e', 0);
      for (const sx of [-0.19, 0.19]) for (const sz of [-0.50, -0.14]) {
        put(sx, sz, 0.38, 0.04, 0.38, 0.04, '#363d42', 1);
      }

      // Red fire extinguisher mounted beside guard station + small brass bell
      put(0.92, 0.20, 0.52, 0.19, 0.62, 0.19, '#b82520', 1);
      put(0.92, 0.20, 0.86, 0.08, 0.10, 0.08, '#202428', 1);

      // Overhead warm LED tube light directly above guard desk inside stilt bay
      put(0, 0.05, 3.48, 0.96, 0.04, 0.14, '#dde2e4', 1);
      put(0, 0.05, 3.45, 0.86, 0.03, 0.09, '#fff5d4', 2);
    }
    for (const m of batches) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  function update(p) {
    if ((lastX - p.x) ** 2 + (lastZ - p.z) ** 2 < 25) return;
    lastX = p.x;
    lastZ = p.z;
    const dist2 = (st) => (st.x - p.x) ** 2 + (st.z - p.z) ** 2;
    const nearAll = guardStations
      .filter((st) => dist2(st) < (coarse ? 45 : 72) ** 2)
      .sort((a, b) => dist2(a) - dist2(b));

    placeFurniture(nearAll.slice(0, coarse ? 12 : 24));

    const assigned = nearAll.slice(0, poolSize);
    active.length = 0;
    for (let i = 0; i < pool.length; i++) {
      const slot = pool[i];
      const st = assigned[i] || null;
      slot.station = st;
      if (!st) {
        slot.avatar.root.visible = false;
        slot.avatar.shadow.visible = false;
        continue;
      }
      // Position guard seated cleanly behind their desk using true rotation transform
      const b = st.building;
      const c = Math.cos(b.a || 0), s = Math.sin(b.a || 0);
      const gv = st.side * (b.d / 2 + 0.95 - 0.30);
      const gx = b.x + c * st.u - s * gv;
      const gz = b.z + s * st.u + c * gv;
      slot.avatar.root.position.set(gx, 0, gz);
      slot.avatar.root.rotation.y = st.facing;
      slot.avatar.root.visible = true;
      slot.avatar.shadow.visible = true;
      slot.avatar.dress('#1c3557', 2, skinTones[st.toneIdx], {
        gender: 'male',
        outfit: 0,
        pantColor: '#151c24',
        shoeColor: '#181a1f',
        mood: 0,
        bag: 0,
      });
      slot.avatar.setLabel(st.name, '#4a90d9');
      slot.strangerId = st.id;
      slot.strangerName = st.name;
      active.push({
        id: st.id,
        name: st.name,
        x: gx,
        z: gz,
        color: '#2d68b0',
        type: 'stranger',
        description: st.dialog,
        role: st.role,
      });
    }
  }

  function tick(t) {
    for (const slot of pool) {
      if (!slot.station || !slot.avatar.root.visible) continue;
      // Seated attentively at guard desk with occasional friendly salute/wave!
      const wave = Math.floor((t + slot.phase) % 19) === 0;
      slot.avatar.update(t + slot.phase, false, 0, wave, true);
    }
  }

  return { stations: guardStations, active, update, tick };
}
