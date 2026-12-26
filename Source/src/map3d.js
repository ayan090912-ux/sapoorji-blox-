// Real-World 3D OpenStreetMap Extrusion, Newell Triangulation & 2.5D/3D Aerial Engine
// Adapted cleanly from github.com/cartesiancs/map3d (MIT License: buildTile.ts, geo.ts, meshGeometry.ts, contrib/mesh.ts, TileManager.ts)
import * as T from 'three';

export const MAP3D_COLORS = {
  light: { bg: '#eef1f5', wall: '#d8d4ca', accent: '#6b94ad', roof: '#c4bfb4', shadow: 'rgba(15, 22, 28, 0.22)' },
  dark:  { bg: '#131b18', wall: '#cfd3d6', accent: '#6ba0bd', roof: '#38434a', shadow: 'rgba(0, 0, 0, 0.42)' },
};

/** Authentic map3d building height calculation (building:levels -> height -> fallback). */
export function map3dHeight(tags = {}) {
  const edited = parseFloat(tags['map3d:height'] || '');
  if (!Number.isNaN(edited)) return edited;
  let height = parseFloat(String(tags.height || '').replace('m', '').trim());
  const levels = parseFloat(tags['building:levels'] || '');
  if (!Number.isNaN(levels) && levels > 0) return levels * 3.1;
  if (!Number.isNaN(height) && height > 0) return height;
  return 10;
}

/**
 * Newell-normal ear-clipping triangulation from cartesiancs/map3d (meshGeometry.ts)
 * Handles arbitrary 3D non-planar/slanted roof/facade polygons without winding flips.
 */
export function triangulateFace(p, face, out) {
  if (face.length < 3) return;
  if (face.length === 3) { out.push(face[0], face[1], face[2]); return; }
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < face.length; i++) {
    const a = 3 * face[i], b = 3 * face[(i + 1) % face.length];
    nx += (p[a + 1] - p[b + 1]) * (p[a + 2] + p[b + 2]);
    ny += (p[a + 2] - p[b + 2]) * (p[a] + p[b]);
    nz += (p[a] - p[b]) * (p[a + 1] + p[b + 1]);
  }
  const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
  const [u, v, sign] = ax >= ay && ax >= az ? [1, 2, Math.sign(nx)] : ay >= az ? [2, 0, Math.sign(ny)] : [0, 1, Math.sign(nz)];
  const contour = face.map(i => new T.Vector2(p[3 * i + u], p[3 * i + v]));
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, [])) {
    const cross = (contour[b].x - contour[a].x) * (contour[c].y - contour[a].y) - (contour[b].y - contour[a].y) * (contour[c].x - contour[a].x);
    if (cross * (sign || 1) >= 0) out.push(face[a], face[b], face[c]);
    else out.push(face[a], face[c], face[b]);
  }
}

/** Decode cartesiancs/map3d EncodedMesh millimeter wire meshes into Three.js BufferGeometry. */
export function decodeMap3DMesh(encoded, material = null) {
  const verts = new Float32Array(encoded.v.length);
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < encoded.v.length; i += 3) {
    x += encoded.v[i]; y += encoded.v[i + 1]; z += encoded.v[i + 2];
    verts[i] = x / 1000; verts[i + 1] = y / 1000; verts[i + 2] = z / 1000;
  }
  const idx = [];
  for (let i = 0; i < encoded.f.length;) {
    const n = encoded.f[i];
    const face = encoded.f.slice(i + 1, i + 1 + n);
    triangulateFace(verts, face, idx);
    i += 1 + n;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(verts, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return material ? new T.Mesh(g, material) : g;
}

/**
 * Extrude real multi-vertex OSM footprints using map3d CCW winding check & ShapeUtils ear-clipping.
 * Adds stilt plinth base, main architectural wall mass, parapet cornice cap, and multi-story glazing strips.
 */
export function extrudeOsmFootprint(pBuf, cBuf, gBuf, rawPts2, bx, bz, y0, y1, wallHex, trimHex) {
  if (!rawPts2 || rawPts2.length < 3) return;
  // Enforce map3d CCW winding check (area > 0 in Shape coords (x, -z)) so outward walls never flip inside-out
  let area = 0;
  for (let i = 0; i < rawPts2.length; i++) {
    const j = (i + 1) % rawPts2.length;
    area += rawPts2[i].x * rawPts2[j].y - rawPts2[j].x * rawPts2[i].y;
  }
  if (Math.abs(area) < 0.25) return;
  const pts2 = area > 0 ? rawPts2 : [...rawPts2].reverse();
  const n = pts2.length;

  const colW = new T.Color(wallHex), colT = new T.Color(trimHex), colD = new T.Color('#34393c');
  const pushTri = (buf, a, b, c, color) => {
    buf.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    buf.nrm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    buf.col.push(color.r, color.g, color.b, color.r, color.g, color.b, color.r, color.g, color.b);
  };
  const pushQuad = (buf, p00, p10, p11, p01, color) => {
    pushTri(buf, p00, p10, p11, color);
    pushTri(buf, p00, p11, p01, color);
  };

  const stiltH = Math.min(3.5, y1 * 0.38);
  for (let i = 0; i < n; i++) {
    const p0 = pts2[i], p1 = pts2[(i + 1) % n];
    const x0 = bx + p0.x, z0 = bz - p0.y;
    const x1 = bx + p1.x, z1 = bz - p1.y;
    const edx = x1 - x0, edz = z1 - z0, L = Math.hypot(edx, edz);
    if (L < 0.25) continue;
    const ux = edx / L, uz = edz / L;
    const nx = edz / L, nz = -edx / L;

    pushQuad(pBuf, [x0, y0, z0], [x1, y0, z1], [x1, stiltH, z1], [x0, stiltH, z0], colD);
    pushQuad(pBuf, [x0, stiltH, z0], [x1, stiltH, z1], [x1, y1, z1], [x0, y1, z0], colW);
    pushQuad(cBuf, [x0 + nx * 0.18, y1, z0 + nz * 0.18], [x1 + nx * 0.18, y1, z1 + nz * 0.18], [x1 + nx * 0.18, y1 + 0.65, z1 + nz * 0.18], [x0 + nx * 0.18, y1 + 0.65, z0 + nz * 0.18], colT);

    if (L >= 3.0 && y1 - stiltH >= 2.8) {
      const mx0 = x0 + ux * 0.55 + nx * 0.11, mz0 = z0 + uz * 0.55 + nz * 0.11;
      const mx1 = x1 - ux * 0.55 + nx * 0.11, mz1 = z1 - uz * 0.55 + nz * 0.11;
      pushQuad(gBuf, [mx0, stiltH + 0.35, mz0], [mx1, stiltH + 0.35, mz1], [mx1, y1 - 0.3, mz1], [mx0, y1 - 0.3, mz0], colT);
    }
  }

  for (const [ia, ib, ic] of T.ShapeUtils.triangulateShape(pts2, [])) {
    const a = pts2[ia], b = pts2[ib], c = pts2[ic];
    const ax = bx + a.x, az = bz - a.y, px = bx + b.x, pz = bz - b.y, qx = bx + c.x, qz = bz - c.y;
    const cross = (px - ax) * (qz - az) - (pz - az) * (qx - ax);
    if (cross <= 0) pushTri(cBuf, [ax, y1 + 0.05, az], [px, y1 + 0.05, pz], [qx, y1 + 0.05, qz], colT);
    else pushTri(cBuf, [ax, y1 + 0.05, az], [qx, y1 + 0.05, qz], [px, y1 + 0.05, pz], colT);
  }
}

/**
 * Draw 2.5D extruded map3d building footprints with directional elevation shadows onto 2D atlas canvas.
 */
export function drawMap3DBuildings2D(g, bList, k, isMini) {
  const bCols = isMini
    ? ['#565a55', '#4c5c66', '#5c544e', '#4d5b54', '#58564e']
    : ['#d6cbb9', '#73a6c2', '#dc9e6b', '#cf9186', '#cdc4ae'];
  const drawShadow = !isMini && k > 0.35;
  for (let i = 0; i < bList.length; i++) {
    const b = bList[i];
    const drop = Math.min(8, Math.max(1.5, b.floors * 0.42));
    if (b.poly) {
      if (drawShadow) {
        g.fillStyle = MAP3D_COLORS.dark.shadow;
        g.beginPath();
        for (let j = 0; j < b.poly.length; j += 2) {
          const px = b.x + b.poly[j] * 0.5 + drop, pz = b.z + b.poly[j + 1] * 0.5 + drop;
          if (j === 0) g.moveTo(px, pz); else g.lineTo(px, pz);
        }
        g.closePath(); g.fill();
      }
      g.fillStyle = bCols[b.bkind] || bCols[0];
      g.beginPath();
      for (let j = 0; j < b.poly.length; j += 2) {
        const px = b.x + b.poly[j] * 0.5, pz = b.z + b.poly[j + 1] * 0.5;
        if (j === 0) g.moveTo(px, pz); else g.lineTo(px, pz);
      }
      g.closePath(); g.fill();
    } else {
      g.save();
      g.translate(b.x, b.z); g.rotate(b.a);
      if (drawShadow) {
        g.fillStyle = MAP3D_COLORS.dark.shadow;
        g.fillRect(-b.w * 0.5 + drop * 0.7, -b.d * 0.5 + drop * 0.7, b.w, b.d);
      }
      g.fillStyle = bCols[b.bkind] || bCols[0];
      g.fillRect(-b.w * 0.5, -b.d * 0.5, b.w, b.d);
      g.restore();
    }
  }
}
