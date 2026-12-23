// Pure 2D rigid-body impulse & SAT collision math (XZ ground plane)
// Supports:
//  - Circle vs Circle (person-vs-person shoulder bumps)
//  - Circle vs Oriented Bounding Box (person vs car/truck/auto/bike)
//  - OBB vs OBB via 4-axis Separating Axis Theorem (vehicle-vs-vehicle impacts)
//  - Exact Newtonian momentum transfer, Coulomb tangential friction, off-center yaw torque,
//    Baumgarte positional correction, and pooled WebGL collision sparks & dust VFX.
import * as T from 'three';

const SLOP = 0.008;
const POS_CORR = 0.85;

// Build orthonormal right (R) and forward (F) axes matching Three.js rotation.y convention
// where local +Z points along (sin(angle), cos(angle)) and local +X points along (cos(angle), -sin(angle)).
export function obbAxes(angle) {
  const s = Math.sin(angle);
  const c = Math.cos(angle);
  return { fx: s, fz: c, rx: c, rz: -s };
}

function projectRadius(hw, hl, rx, rz, fx, fz, ax, az) {
  return hw * Math.abs(rx * ax + rz * az) + hl * Math.abs(fx * ax + fz * az);
}

// Circle (radius r) vs Circle (radius rB). Normal points from A -> B.
export function testCircleCircle(ax, az, ar, bx, bz, br) {
  const dx = bx - ax;
  const dz = bz - az;
  const distSq = dx * dx + dz * dz;
  const sum = ar + br;
  if (distSq >= sum * sum) return null;
  const dist = Math.sqrt(distSq);
  const nx = dist > 1e-5 ? dx / dist : 1;
  const nz = dist > 1e-5 ? dz / dist : 0;
  const overlap = sum - dist;
  return {
    nx, nz, overlap,
    cx: ax + nx * (ar - overlap * 0.5),
    cz: az + nz * (ar - overlap * 0.5),
  };
}

// Circle (A) vs OBB (B). Normal points from A -> B.
export function testCircleOBB(ax, az, ar, bx, bz, bAngle, bhw, bhl) {
  const { fx, fz, rx, rz } = obbAxes(bAngle);
  const dx = ax - bx;
  const dz = az - bz;
  // Project circle center onto B's local axes
  const localR = dx * rx + dz * rz;
  const localF = dx * fx + dz * fz;
  const clampedR = Math.max(-bhw, Math.min(bhw, localR));
  const clampedF = Math.max(-bhl, Math.min(bhl, localF));
  // Closest point on B in world coordinates
  const cx = bx + clampedR * rx + clampedF * fx;
  const cz = bz + clampedR * rz + clampedF * fz;
  const vx = ax - cx;
  const vz = az - cz;
  const distSq = vx * vx + vz * vz;

  if (distSq > 1e-8) {
    if (distSq >= ar * ar) return null;
    const dist = Math.sqrt(distSq);
    // Normal points A -> B (opposite of B -> A)
    return { nx: -vx / dist, nz: -vz / dist, overlap: ar - dist, cx, cz };
  }

  // Circle center is inside B: push out along nearest face
  const penR = bhw - Math.abs(localR);
  const penF = bhl - Math.abs(localF);
  if (penR < penF) {
    const s = localR >= 0 ? -1 : 1; // A -> B
    return { nx: rx * s, nz: rz * s, overlap: penR + ar, cx, cz };
  }
  const s = localF >= 0 ? -1 : 1;
  return { nx: fx * s, nz: fz * s, overlap: penF + ar, cx, cz };
}

// 4-axis SAT test between two oriented boxes A and B. Normal points from A -> B.
export function testOBBOBB(ax, az, aAngle, ahw, ahl, bx, bz, bAngle, bhw, bhl) {
  const A = obbAxes(aAngle);
  const B = obbAxes(bAngle);
  const dx = bx - ax;
  const dz = bz - az;
  const axes = [
    [A.rx, A.rz],
    [A.fx, A.fz],
    [B.rx, B.rz],
    [B.fx, B.fz],
  ];
  let minOverlap = Infinity;
  let bestNx = 1;
  let bestNz = 0;
  for (let i = 0; i < 4; i++) {
    const [ux, uz] = axes[i];
    const rA = projectRadius(ahw, ahl, A.rx, A.rz, A.fx, A.fz, ux, uz);
    const rB = projectRadius(bhw, bhl, B.rx, B.rz, B.fx, B.fz, ux, uz);
    const dist = dx * ux + dz * uz;
    const overlap = rA + rB - Math.abs(dist);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      const sign = dist >= 0 ? 1 : -1;
      bestNx = ux * sign;
      bestNz = uz * sign;
    }
  }
  // Support point on A along +n and on B along -n -> midpoint gives accurate bumper contact spot
  const sA = projectRadius(ahw, ahl, A.rx, A.rz, A.fx, A.fz, bestNx, bestNz);
  const sB = projectRadius(bhw, bhl, B.rx, B.rz, B.fx, B.fz, bestNx, bestNz);
  const cx = ((ax + bestNx * sA) + (bx - bestNx * sB)) * 0.5;
  const cz = ((az + bestNz * sA) + (bz - bestNz * sB)) * 0.5;
  return { nx: bestNx, nz: bestNz, overlap: minOverlap, cx, cz };
}

// Apply exact Newtonian impulse, Coulomb friction, off-center yaw deflection & positional split.
// Body shape: { x, z, vx, vz, mass, angle?, angVel?, halfW?, halfL?, restitution?, friction?, static? }
export function resolveImpulse(a, b, contact) {
  const { nx, nz, overlap, cx, cz } = contact;
  const invA = a.static ? 0 : 1 / Math.max(1, a.mass || 72);
  const invB = b.static ? 0 : 1 / Math.max(1, b.mass || 72);
  const invSum = invA + invB;
  if (invSum === 0) return null;

  // 1. Baumgarte positional correction (prevents sinking/ghosting)
  const corrMag = (Math.max(0, overlap - SLOP) / invSum) * POS_CORR;
  if (!a.static) { a.x -= corrMag * invA * nx; a.z -= corrMag * invA * nz; }
  if (!b.static) { b.x += corrMag * invB * nx; b.z += corrMag * invB * nz; }

  // 2. Normal relative velocity (closing speed = -vn when approaching)
  const rvx = (b.vx || 0) - (a.vx || 0);
  const rvz = (b.vz || 0) - (a.vz || 0);
  const vn = rvx * nx + rvz * nz;

  if (vn >= 0) {
    return {
      nx, nz, overlap, cx, cz,
      impactSpeed: 0, impulse: 0, energy: 0,
    };
  }

  const e = Math.min(a.restitution ?? 0.25, b.restitution ?? 0.25);
  const j = (-(1 + e) * vn) / invSum;

  // 3. Apply linear normal impulse
  if (!a.static) { a.vx = (a.vx || 0) - j * invA * nx; a.vz = (a.vz || 0) - j * invA * nz; }
  if (!b.static) { b.vx = (b.vx || 0) + j * invB * nx; b.vz = (b.vz || 0) + j * invB * nz; }

  // 4. Coulomb tangential friction impulse (realistic scrape drag & shoulder rub)
  let tx = rvx - vn * nx;
  let tz = rvz - vn * nz;
  const tLen = Math.hypot(tx, tz);
  if (tLen > 1e-4) {
    tx /= tLen; tz /= tLen;
    const jtRaw = -(rvx * tx + rvz * tz) / invSum;
    const mu = Math.sqrt((a.friction ?? 0.32) * (b.friction ?? 0.32));
    const jt = Math.max(-j * mu, Math.min(j * mu, jtRaw));
    if (!a.static) { a.vx -= jt * invA * tx; a.vz -= jt * invA * tz; }
    if (!b.static) { b.vx += jt * invB * tx; b.vz += jt * invB * tz; }
  }

  // 5. Off-center angular torque deflection (2D yaw impulse / moment of inertia)
  if (a.angVel !== undefined && !a.static) {
    const rAx = cx - a.x, rAz = cz - a.z;
    const halfW = a.halfW || 0.8, halfL = a.halfL || 1.6;
    const inertiaA = (a.mass * (halfW * halfW + halfL * halfL)) / 3;
    const crossA = rAx * (-j * nz) - rAz * (-j * nx);
    a.angVel = Math.max(-4.5, Math.min(4.5, (a.angVel || 0) + crossA / Math.max(10, inertiaA) * 0.45));
  }
  if (b.angVel !== undefined && !b.static) {
    const rBx = cx - b.x, rBz = cz - b.z;
    const halfW = b.halfW || 0.8, halfL = b.halfL || 1.6;
    const inertiaB = (b.mass * (halfW * halfW + halfL * halfL)) / 3;
    const crossB = rBx * (j * nz) - rBz * (j * nx);
    b.angVel = Math.max(-4.5, Math.min(4.5, (b.angVel || 0) + crossB / Math.max(10, inertiaB) * 0.45));
  }

  const impactSpeed = -vn;
  const energy = 0.5 * (1 / invSum) * impactSpeed * impactSpeed;
  return { nx, nz, overlap, cx, cz, impactSpeed, impulse: j, energy };
}

// Compute approximate outward normal from a static obstacle using finite differences of pass(x,z)
export function estimateWallNormal(x, z, pass, eps = 0.45) {
  let nx = 0, nz = 0;
  if (pass(x + eps, z)) nx += 1;
  if (pass(x - eps, z)) nx -= 1;
  if (pass(x, z + eps)) nz += 1;
  if (pass(x, z - eps)) nz -= 1;
  const len = Math.hypot(nx, nz);
  return len > 1e-4 ? { nx: nx / len, nz: nz / len } : null;
}

// Bounce & slide velocity off a static surface normal (nx, nz pointing toward open space)
export function resolveStaticWall(vx, vz, nx, nz, restitution = 0.25, friction = 0.18) {
  const vn = vx * nx + vz * nz;
  if (vn >= 0) return { vx, vz, impactSpeed: 0 };
  const tx = vx - vn * nx;
  const tz = vz - vn * nz;
  const slide = 1 - friction;
  return {
    vx: tx * slide - vn * restitution * nx,
    vz: tz * slide - vn * restitution * nz,
    impactSpeed: -vn,
  };
}

// Pooled WebGL collision VFX: rare high-speed metal sparks + dust/skid plumes + leaf burst for tree crashes
export function createImpactFX(scene, software = false) {
  if (software || typeof document === 'undefined') {
    return { sparks() {}, dust() {}, leaves() {}, tick() {} };
  }
  const MAX_SPARKS = 28;
  const MAX_DUST = 48;
  const MAX_LEAVES = 36;
  const sparkGeo = new T.BoxGeometry(0.036, 0.036, 0.24);
  const sparkMat = new T.MeshBasicMaterial({ color: '#ffb852', transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
  const sparksMesh = new T.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
  sparksMesh.frustumCulled = false; sparksMesh.count = 0; scene.add(sparksMesh);

  const dustGeo = new T.IcosahedronGeometry(0.32, 0);
  const dustMat = new T.MeshBasicMaterial({ color: '#cfc5b2', transparent: true, opacity: 0.36, depthWrite: false });
  const dustMesh = new T.InstancedMesh(dustGeo, dustMat, MAX_DUST);
  dustMesh.frustumCulled = false; dustMesh.count = 0; scene.add(dustMesh);

  const leafGeo = new T.PlaneGeometry(0.24, 0.14);
  const leafMat = new T.MeshBasicMaterial({ color: '#4c7d36', side: T.DoubleSide, transparent: true, opacity: 0.92 });
  const leafMesh = new T.InstancedMesh(leafGeo, leafMat, MAX_LEAVES);
  leafMesh.frustumCulled = false; leafMesh.count = 0; scene.add(leafMesh);

  const sparkList = [], dustList = [], leafList = [];
  const dummy = new T.Object3D();

  function sparks(x, y, z, nx = 0, nz = 1, intensity = 1) {
    const n = Math.min(10, Math.max(3, Math.round(4 * intensity)));
    for (let i = 0; i < n && sparkList.length < MAX_SPARKS; i++) {
      const spread = (Math.random() - 0.5) * 1.9;
      const spd = (3.5 + Math.random() * 6.5) * Math.min(1.4, 0.65 + intensity * 0.35);
      const sx = nx + spread * (-nz), sz = nz + spread * nx;
      const inv = 1 / Math.max(0.01, Math.hypot(sx, sz));
      sparkList.push({ x, y: Math.max(0.25, y), z, vx: sx * inv * spd, vy: 1.4 + Math.random() * 3.0, vz: sz * inv * spd, life: 0.14 + Math.random() * 0.16, max: 0.28 });
    }
  }

  function dust(x, y, z, intensity = 1) {
    const n = Math.min(9, Math.max(2, Math.round(4 * intensity)));
    for (let i = 0; i < n && dustList.length < MAX_DUST; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.7 + Math.random() * 2.2) * Math.min(1.6, 0.6 + intensity * 0.35);
      dustList.push({ x: x + Math.cos(a) * 0.25, y: Math.max(0.16, y), z: z + Math.sin(a) * 0.25, vx: Math.cos(a) * spd, vy: 0.65 + Math.random() * 1.5, vz: Math.sin(a) * spd, scale: 0.6 + Math.random() * 0.55, life: 0.32 + Math.random() * 0.34, max: 0.62 });
    }
  }

  function leaves(x, y, z, intensity = 1) {
    const n = Math.min(16, Math.max(7, Math.round(10 * intensity)));
    for (let i = 0; i < n && leafList.length < MAX_LEAVES; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.1 + Math.random() * 2.8;
      leafList.push({ x: x + Math.cos(a) * 0.6, y: y + Math.random() * 1.4, z: z + Math.sin(a) * 0.6, vx: Math.cos(a) * spd, vy: 0.8 + Math.random() * 2.2, vz: Math.sin(a) * spd, spin: (Math.random() - 0.5) * 9, life: 0.9 + Math.random() * 0.9, max: 1.8 });
    }
  }

  function tick(dt) {
    for (let i = sparkList.length - 1; i >= 0; i--) {
      const p = sparkList[i]; p.life -= dt;
      if (p.life <= 0) { sparkList.splice(i, 1); continue; }
      p.vy -= 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.08) { p.y = 0.08; p.vy *= -0.3; p.vx *= 0.65; p.vz *= 0.65; }
    }
    sparksMesh.count = sparkList.length;
    for (let i = 0; i < sparkList.length; i++) {
      const p = sparkList[i]; dummy.position.set(p.x, p.y, p.z); dummy.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
      const s = Math.max(0.15, p.life / p.max); dummy.scale.set(s, s, 0.7 + s * 1.4); dummy.updateMatrix(); sparksMesh.setMatrixAt(i, dummy.matrix);
    }
    sparksMesh.instanceMatrix.needsUpdate = true;

    for (let i = dustList.length - 1; i >= 0; i--) {
      const d = dustList[i]; d.life -= dt;
      if (d.life <= 0) { dustList.splice(i, 1); continue; }
      d.vx *= Math.exp(-dt * 3.4); d.vz *= Math.exp(-dt * 3.4);
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.scale += dt * 2.1;
    }
    dustMesh.count = dustList.length;
    for (let i = 0; i < dustList.length; i++) {
      const d = dustList[i]; dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(d.life * 1.8, d.life * 1.3, 0);
      dummy.scale.setScalar(d.scale * Math.max(0.05, d.life / d.max)); dummy.updateMatrix(); dustMesh.setMatrixAt(i, dummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;

    for (let i = leafList.length - 1; i >= 0; i--) {
      const l = leafList[i]; l.life -= dt;
      if (l.life <= 0) { leafList.splice(i, 1); continue; }
      l.vy = Math.max(-1.6, l.vy - 4.5 * dt);
      l.x += (l.vx + Math.sin(l.life * 6) * 0.5) * dt; l.y = Math.max(0.1, l.y + l.vy * dt); l.z += (l.vz + Math.cos(l.life * 5) * 0.5) * dt;
      l.vx *= Math.exp(-dt * 1.8); l.vz *= Math.exp(-dt * 1.8);
    }
    leafMesh.count = leafList.length;
    for (let i = 0; i < leafList.length; i++) {
      const l = leafList[i]; dummy.position.set(l.x, l.y, l.z); dummy.rotation.set(l.life * l.spin, l.life * l.spin * 0.7, l.life * 2);
      dummy.scale.setScalar(Math.min(1, l.life * 2.2)); dummy.updateMatrix(); leafMesh.setMatrixAt(i, dummy.matrix);
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  }

  return { sparks, dust, leaves, tick };
}
