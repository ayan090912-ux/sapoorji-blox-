import bpy
import bmesh
import json
import math
import struct
import base64
from pathlib import Path
from mathutils import Vector, Matrix

BLEND_PATH = Path("/Users/ayaan/Desktop/Neighbourhood 2/Blender/NewTown_Landmarks.blend")
OUT_JSON = Path("/Users/ayaan/Desktop/Neighbourhood 2/Source/src/newtownLandmarks.json")

# Bucket mapping for Source/src/newtown.js decodeHeroBuffer()
MAT_BUCKETS = {
    "M_Paving": "paving",
    "M_DarkRoad": "paving",
    "M_Lawn": "lawn",
    "M_Water": "water",
    "M_GlassBlue": "glass",
    "M_GlassTeal": "glass",
    "M_DeepCobaltGlass": "glass",
    "M_GlowCyan": "glow",
    "M_GlowWarm": "glow",
    "M_GoldCrown": "accent",
    "M_CopperACP": "accent",
}

# Material palette: (name, rgb_srgb_norm, metallic, roughness)
PALETTE = [
    ("M_CreamStone", (0.89, 0.86, 0.80), 0.02, 0.72),
    ("M_WarmSand", (0.84, 0.73, 0.58), 0.02, 0.76),
    ("M_Terracotta", (0.76, 0.42, 0.29), 0.03, 0.72),
    ("M_RedBrick", (0.64, 0.27, 0.21), 0.02, 0.78),
    ("M_RawConcrete", (0.58, 0.57, 0.54), 0.02, 0.85),
    ("M_WhiteSteel", (0.91, 0.93, 0.95), 0.35, 0.34),
    ("M_SilverAlu", (0.72, 0.76, 0.80), 0.55, 0.32),
    ("M_DarkAlu", (0.18, 0.22, 0.25), 0.45, 0.42),
    ("M_CharcoalACP", (0.16, 0.17, 0.20), 0.38, 0.40),
    ("M_SolarBlue", (0.13, 0.23, 0.38), 0.45, 0.18),
    ("M_GlassBlue", (0.28, 0.48, 0.62), 0.30, 0.14),
    ("M_GlassTeal", (0.22, 0.50, 0.49), 0.30, 0.14),
    ("M_DeepCobaltGlass", (0.16, 0.32, 0.58), 0.35, 0.12),
    ("M_GoldCrown", (0.95, 0.76, 0.32), 0.60, 0.28),
    ("M_CopperACP", (0.76, 0.48, 0.30), 0.55, 0.34),
    ("M_Paving", (0.76, 0.73, 0.67), 0.00, 0.86),
    ("M_DarkRoad", (0.24, 0.25, 0.27), 0.00, 0.88),
    ("M_Lawn", (0.36, 0.54, 0.26), 0.00, 0.92),
    ("M_Water", (0.16, 0.36, 0.42), 0.18, 0.18),
    ("M_GlowCyan", (0.32, 0.78, 1.00), 0.00, 0.25),
    ("M_GlowWarm", (1.00, 0.80, 0.44), 0.00, 0.30),
]


def ensure_materials():
    mats = {}
    for name, rgb, met, rgh in PALETTE:
        mat = bpy.data.materials.get(name)
        if not mat:
            mat = bpy.data.materials.new(name)
        mat.diffuse_color = (rgb[0], rgb[1], rgb[2], 1.0)
        # Blender 5.x: new materials already have node trees
        if mat.node_tree:
            bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
                bsdf.inputs["Metallic"].default_value = met
                bsdf.inputs["Roughness"].default_value = rgh
        mats[name] = mat
    return mats


def get_or_replace_collection(name):
    col = bpy.data.collections.get(name)
    if col:
        for obj in list(col.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
    else:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
    return col


class MeshBuilder:
    """Clean multi-material bmesh builder avoiding coplanar z-fighting and floating islands."""

    def __init__(self, col_name, slot_xy, mats):
        self.col_name = col_name
        self.sx, self.sy = slot_xy
        self.mats = mats
        self.col = get_or_replace_collection(col_name)
        self.bms = {}  # mat_name -> bmesh
        self._seq = 0

    def _eps(self):
        self._seq += 1
        return ((self._seq % 23) + 1) * 0.006

    def bm(self, mat_name):
        if mat_name not in self.bms:
            self.bms[mat_name] = bmesh.new()
        return self.bms[mat_name]

    def _xform(self, bm, verts, tx=0, ty=0, tz=0, rz=0):
        if rz:
            rot = Matrix.Rotation(rz, 4, "Z")
            t = Matrix.Translation((tx, ty, tz)) @ rot
        elif tx or ty or tz:
            t = Matrix.Translation((tx, ty, tz))
        else:
            return
        bmesh.ops.transform(bm, matrix=t, verts=verts)

    def add_box(self, mat, cx, cy, z0, sx, sy, sz, rz=0, bevel=0.0, taper_top=1.0, tilt_x=0.0, tilt_y=0.0, shear_y=0.0, exact_z0=False):
        """Build a solid prism in temp bmesh with deterministic non-coplanar seam staggering."""
        tb = bmesh.new()
        bmesh.ops.create_cube(tb, size=1.0)
        ep = 0.0 if exact_z0 else self._eps()
        sz_eff = max(0.05, sz + (0.0 if exact_z0 else ep * 0.45))
        z0_eff = 0.0 if (exact_z0 or z0 == 0.0) else z0 - ep
        sx_eff = sx + (0.0 if exact_z0 else (ep * 0.18 if self._seq % 2 else -ep * 0.18))
        sy_eff = sy + (0.0 if exact_z0 else (ep * 0.18 if self._seq % 3 else -ep * 0.18))
        for v in tb.verts:
            sc = taper_top if v.co.z > 0 else 1.0
            v.co.x *= sx_eff * sc
            v.co.y = v.co.y * sy_eff * sc + (shear_y if v.co.z > 0 else 0.0)
            v.co.z = (v.co.z + 0.5) * sz_eff
        if bevel > 0 and min(sx_eff, sy_eff, sz_eff) > bevel * 2.5:
            bmesh.ops.bevel(tb, geom=list(tb.edges), offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
        m = Matrix.Translation((cx, cy, z0_eff))
        if rz:
            m = m @ Matrix.Rotation(rz, 4, "Z")
        if tilt_x:
            m = m @ Matrix.Rotation(tilt_x, 4, "X")
        if tilt_y:
            m = m @ Matrix.Rotation(tilt_y, 4, "Y")
        bmesh.ops.transform(tb, matrix=m, verts=list(tb.verts))
        self._merge_temp(mat, tb)

    def add_chamfer_box(self, mat, cx, cy, z0, sx, sy, sz, ch=2.5, rz=0, exact_z0=False):
        """Octagonal chamfered plan box (classic high-rise profile)."""
        ep = 0.0 if (exact_z0 or z0 == 0.0) else self._eps()
        z0_eff = 0.0 if (exact_z0 or z0 == 0.0) else z0 - ep
        sz_eff = max(0.05, sz + (0.0 if exact_z0 else ep * 0.4))
        hx, hy = (sx + ep * 0.15) * 0.5, (sy + ep * 0.15) * 0.5
        c = min(ch, hx * 0.45, hy * 0.45)
        pts = [
            (hx - c, -hy), (hx, -hy + c),
            (hx, hy - c), (hx - c, hy),
            (-hx + c, hy), (-hx, hy - c),
            (-hx, -hy + c), (-hx + c, -hy),
        ]
        self.add_poly_prism(mat, pts, z0_eff, sz_eff, cx, cy, rz)

    def add_poly_prism(self, mat, pts, z0, sz, cx=0, cy=0, rz=0):
        tb = bmesh.new()
        bot = [tb.verts.new((x, y, 0.0)) for x, y in pts]
        top = [tb.verts.new((x, y, sz)) for x, y in pts]
        tb.faces.new(list(reversed(bot)))
        tb.faces.new(top)
        n = len(pts)
        for i in range(n):
            j = (i + 1) % n
            tb.faces.new([bot[i], bot[j], top[j], top[i]])
        bmesh.ops.recalc_face_normals(tb, faces=list(tb.faces))
        m = Matrix.Translation((cx, cy, z0)) @ (Matrix.Rotation(rz, 4, "Z") if rz else Matrix.Identity(4))
        bmesh.ops.transform(tb, matrix=m, verts=list(tb.verts))
        self._merge_temp(mat, tb)

    def add_cyl(self, mat, cx, cy, z0, r1, r2, sz, segs=24, rz=0, cap_ends=True):
        tb = bmesh.new()
        ep = 0.0 if z0 == 0.0 else self._eps()
        sz_eff = max(0.05, sz + (0.0 if z0 == 0.0 else ep * 0.35))
        z0_eff = 0.0 if z0 == 0.0 else z0 - ep
        bmesh.ops.create_cone(tb, cap_ends=cap_ends, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=sz_eff)
        for v in tb.verts:
            v.co.z += sz_eff * 0.5
        m = Matrix.Translation((cx, cy, z0_eff)) @ (Matrix.Rotation(rz, 4, "Z") if rz else Matrix.Identity(4))
        bmesh.ops.transform(tb, matrix=m, verts=list(tb.verts))
        self._merge_temp(mat, tb)

    def add_dome(self, mat, cx, cy, z0, radius, height, segs=20, rings=6):
        tb = bmesh.new()
        bmesh.ops.create_uvsphere(tb, u_segments=segs, v_segments=rings * 2, radius=radius)
        # Flatten bottom hemisphere cleanly at z = 0 without creating pinched duplicate verts
        for v in tb.verts:
            if v.co.z < 0:
                v.co.z = 0
            else:
                v.co.z = v.co.z * (height / max(radius, 0.01))
        bmesh.ops.remove_doubles(tb, verts=list(tb.verts), dist=0.002)
        bmesh.ops.recalc_face_normals(tb, faces=list(tb.faces))
        bmesh.ops.transform(tb, matrix=Matrix.Translation((cx, cy, z0 - 0.15)), verts=list(tb.verts))
        self._merge_temp(mat, tb)

    def add_arched_vault(self, mat, cx, cy, z0, span_x, len_y, height, thickness=0.45, segs=12, rz=0):
        """Half-cylinder barrel vault spanning X, running along Y."""
        tb = bmesh.new()
        ep = self._eps() * 0.25
        rx = (span_x + ep) * 0.5
        ro = rx
        ri = max(0.2, rx - thickness)
        half_y = (len_y + ep) * 0.5
        outer_f, outer_b, inner_f, inner_b = [], [], [], []
        for i in range(segs + 1):
            ang = math.pi * i / segs
            ca, sa = math.cos(ang), math.sin(ang)
            xo, zo = -ro * ca, height * sa
            xi, zi = -ri * ca, max(0.0, (height - thickness) * sa)
            outer_f.append(tb.verts.new((xo, -half_y, zo)))
            outer_b.append(tb.verts.new((xo, half_y, zo)))
            inner_f.append(tb.verts.new((xi, -half_y, zi)))
            inner_b.append(tb.verts.new((xi, half_y, zi)))
        for i in range(segs):
            tb.faces.new([outer_f[i], outer_f[i + 1], outer_b[i + 1], outer_b[i]])
            tb.faces.new([inner_b[i], inner_b[i + 1], inner_f[i + 1], inner_f[i]])
            tb.faces.new([outer_f[i], inner_f[i], inner_f[i + 1], outer_f[i + 1]])
            tb.faces.new([outer_b[i + 1], inner_b[i + 1], inner_b[i], outer_b[i]])
        tb.faces.new([outer_f[0], outer_b[0], inner_b[0], inner_f[0]])
        tb.faces.new([outer_b[-1], outer_f[-1], inner_f[-1], inner_b[-1]])
        bmesh.ops.recalc_face_normals(tb, faces=list(tb.faces))
        m = Matrix.Translation((cx, cy, z0)) @ (Matrix.Rotation(rz, 4, "Z") if rz else Matrix.Identity(4))
        bmesh.ops.transform(tb, matrix=m, verts=list(tb.verts))
        self._merge_temp(mat, tb)

    def add_pitched_roof(self, mat, cx, cy, z0, sx, sy, ridge_h, over=1.0, rz=0):
        hx, hy = sx * 0.5 + over, sy * 0.5 + over
        rx = max(0.0, hx - hy * 0.7)
        pts_bot = [(-hx, -hy, 0), (hx, -hy, 0), (hx, hy, 0), (-hx, hy, 0)]
        tb = bmesh.new()
        vb = [tb.verts.new(p) for p in pts_bot]
        tb.faces.new([vb[3], vb[2], vb[1], vb[0]])
        if rx > 0.2:
            vt = [tb.verts.new(p) for p in [(-rx, 0, ridge_h), (rx, 0, ridge_h)]]
            tb.faces.new([vb[0], vb[1], vt[1], vt[0]])
            tb.faces.new([vb[1], vb[2], vt[1]])
            tb.faces.new([vb[2], vb[3], vt[0], vt[1]])
            tb.faces.new([vb[3], vb[0], vt[0]])
        else:
            vx = tb.verts.new((0, 0, ridge_h))
            for i in range(4):
                tb.faces.new([vb[i], vb[(i + 1) % 4], vx])
        bmesh.ops.recalc_face_normals(tb, faces=list(tb.faces))
        m = Matrix.Translation((cx, cy, z0 - 0.12)) @ (Matrix.Rotation(rz, 4, "Z") if rz else Matrix.Identity(4))
        bmesh.ops.transform(tb, matrix=m, verts=list(tb.verts))
        self._merge_temp(mat, tb)

    def add_curtain_tower(self, frame_mat, glass_mat, cx, cy, z0, sx, sy, sz, floors=10, fin_cols=5, rz=0, ch=0.0):
        """Detailed office/hotel curtain tower with non-coplanar spandrels, base/crown collars, and exterior fins."""
        base_h = min(3.8, sz * 0.14)
        # Base & crown solid collars (embed bottom slightly into plinth/podium)
        self.add_box(frame_mat, cx, cy, z0, sx, sy, base_h, rz=rz, bevel=0.2)
        # Core glass mass strictly inside collar bounds (offset z & xy so zero coplanar faces!)
        if ch > 0.3:
            self.add_chamfer_box(glass_mat, cx, cy, z0 + base_h - 0.35, sx - 0.7, sy - 0.7, sz - base_h - 0.7, ch=ch, rz=rz)
        else:
            self.add_box(glass_mat, cx, cy, z0 + base_h - 0.35, sx - 0.7, sy - 0.7, sz - base_h - 0.7, rz=rz)
        self.add_box(frame_mat, cx, cy, z0 + sz - 1.5, sx + 0.75, sy + 0.75, 1.5, rz=rz, bevel=0.15)
        # Horizontal floor spandrel bands proudly stepping outside glass
        step_z = (sz - base_h - 1.7) / max(1, floors)
        every = 1 if floors <= 14 else 2
        for f in range(1, floors):
            if f % every != 0:
                continue
            fz = z0 + base_h + f * step_z
            if ch > 0.3:
                self.add_chamfer_box(frame_mat, cx, cy, fz, sx + 0.45, sy + 0.45, 0.56, ch=ch, rz=rz)
            else:
                self.add_box(frame_mat, cx, cy, fz, sx + 0.45, sy + 0.45, 0.56, rz=rz)
        # Vertical mullion fin piers proud outside horizontal spandrels (+0.36m deeper than spandrels) so zero coplanar intersection
        if fin_cols >= 2:
            ca, sa = math.cos(rz), math.sin(rz)
            for i in range(fin_cols):
                fx = -sx * 0.42 + (sx * 0.84) * i / (fin_cols - 1)
                for sgn in (-1, 1):
                    fy = sgn * (sy * 0.5 + 0.22)
                    wx = cx + fx * ca - fy * sa
                    wy = cy + fx * sa + fy * ca
                    self.add_box(frame_mat, wx, wy, z0 + base_h * 0.6, 0.52, 0.88, sz - base_h * 0.6 - 0.3, rz=rz)

    def _merge_temp(self, mat_name, tb):
        bm = self.bm(mat_name)
        tmp_me = bpy.data.meshes.new("_tmp_merge")
        tb.to_mesh(tmp_me)
        tb.free()
        bm.from_mesh(tmp_me)
        bpy.data.meshes.remove(tmp_me)

    def finalize(self):
        created = []
        for mat_name, bm in self.bms.items():
            if len(bm.faces) == 0:
                bm.free()
                continue
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
            obj_name = f"{self.col_name}_{mat_name[2:]}"
            me = bpy.data.meshes.new(obj_name + "_Mesh")
            bm.to_mesh(me)
            bm.free()
            me.materials.append(self.mats[mat_name])
            obj = bpy.data.objects.new(obj_name, me)
            obj.location = (self.sx, self.sy, 0.0)
            self.col.objects.link(obj)
            created.append(obj)
        return created


# --- Architectural Builders ---

def build_convention_centre(mb):
    # Biswa Bangla Convention Centre: expansive stepped podium + sweeping conch-shell auditorium + curved hotel wing
    mb.add_box("M_Paving", 0, 0, 0.0, 96, 86, 1.4, bevel=0.2)
    mb.add_box("M_Water", -24, -26, 1.32, 34, 18, 0.25)
    mb.add_box("M_Lawn", 24, -28, 1.32, 32, 16, 0.25)
    # Monumental entry stair plinth
    for s in range(4):
        mb.add_box("M_CreamStone", -6, -24 + s * 2.4, 1.3 + s * 0.45, 38, 10 - s * 1.2, 0.65)
    # Conch-shell tiered curved auditorium vault (3 flaring cantilevered tiers)
    mb.add_box("M_GlassBlue", -10, 6, 1.3, 56, 36, 16, bevel=0.4)
    mb.add_box("M_DarkAlu", -10, 6, 16.5, 58, 38, 1.2)
    for k, (dy, rx, rz_h, a) in enumerate([(-6, 62, 18, -0.05), (4, 68, 25, 0.0), (14, 72, 31, 0.06)]):
        mb.add_arched_vault("M_WhiteSteel", -10, dy, 12.0 + k * 2.8, rx, 15.0, rz_h - k * 2.5, thickness=1.4, segs=16, rz=a)
        mb.add_box("M_SilverAlu", -10, dy, 1.3, rx * 0.92, 2.2, 14.0 + k * 2.5)
    # Front cantilevered canopy blades over glass lobby
    for i in range(-3, 4):
        mb.add_box("M_WhiteSteel", -10 + i * 7.5, -13, 1.3, 1.4, 6.0, 14.0)
    mb.add_box("M_WhiteSteel", -10, -14, 14.5, 54, 11, 1.2, bevel=0.25)
    # Connected 8-story Convention Hotel ribbon wing on East side
    mb.add_curtain_tower("M_WarmSand", "M_GlassTeal", 30, 14, 1.3, 24, 52, 29.0, floors=8, fin_cols=4, ch=2.5)
    mb.add_box("M_DarkAlu", 30, 14, 30.2, 16, 38, 2.4)


def build_westin(mb):
    # The Westin Kolkata Rajarhat: Travertine 3-floor podium + twin V-chamfered 35-story towers + cantilevered circular helipad
    mb.add_box("M_Paving", 0, 0, 0.0, 82, 58, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", -28, -18, 0.65, 20, 14, 0.25)
    mb.add_box("M_Water", 26, -18, 0.65, 22, 14, 0.25)
    # Sculpted stone 3-floor podium + front porte-cochere
    mb.add_box("M_CreamStone", 0, 4, 0.65, 74, 34, 10.5, bevel=0.35)
    mb.add_box("M_GlassBlue", 0, -12, 0.65, 42, 6, 8.2)
    mb.add_box("M_WhiteSteel", 0, -16.5, 8.0, 32, 12, 1.1, bevel=0.2)
    mb.add_cyl("M_WhiteSteel", -12, -20.5, 0.65, 0.65, 0.55, 7.6, segs=12)
    mb.add_cyl("M_WhiteSteel", 12, -20.5, 0.65, 0.65, 0.55, 7.6, segs=12)
    # West Skyscraper Tower (27 floors ~ 108m, angled slightly -8 deg)
    mb.add_curtain_tower("M_SilverAlu", "M_GlassBlue", -18, 4, 11.0, 26, 22, 98.0, floors=26, fin_cols=5, rz=-0.12, ch=3.8)
    mb.add_box("M_WhiteSteel", -18, 4, 108.5, 27, 23, 2.2, rz=-0.12, bevel=0.25)
    mb.add_cyl("M_DarkAlu", -18, 4, 110.5, 2.2, 2.2, 4.5, segs=12)
    # Main Flagship East Skyscraper Tower (35 floors ~ 142m, angled +8 deg)
    mb.add_curtain_tower("M_WhiteSteel", "M_DeepCobaltGlass", 16, 4, 11.0, 28, 24, 131.0, floors=34, fin_cols=6, rz=0.12, ch=4.0)
    mb.add_box("M_SilverAlu", 16, 4, 141.8, 29, 25, 2.4, rz=0.12, bevel=0.3)
    # Dramatic Cantilevered Circular Rooftop Helipad + Glow Ring
    mb.add_box("M_DarkAlu", 16, 12, 139.0, 12, 14, 4.5, rz=0.12)
    mb.add_cyl("M_DarkAlu", 16, 15, 143.2, 10.5, 11.2, 1.4, segs=24)
    mb.add_cyl("M_GoldCrown", 16, 15, 144.5, 9.4, 9.4, 0.25, segs=24)
    mb.add_box("M_GlowWarm", 16, 15, 144.65, 1.6, 8.2, 0.25)
    mb.add_box("M_GlowWarm", 16, 15, 144.65, 6.2, 1.6, 0.25)
    # Infinity Sky-Pool Deck on podium connecting towers
    mb.add_box("M_Water", 0, 10, 10.9, 18, 12, 0.45)


def build_wax_museum(mb):
    # HIDCO Finance Centre & Mother's Wax Museum (verified from mother_wax_museum.jpg)
    mb.add_box("M_Paving", 0, 0, 0.0, 96, 52, 0.7, bevel=0.15)
    mb.add_box("M_Water", -24, -18, 0.65, 28, 9, 0.25)
    mb.add_box("M_Lawn", 24, -18, 0.65, 28, 9, 0.25)
    # Long crisp white Modernist horizontal building + recessed colonnade
    mb.add_box("M_GlassBlue", 0, 4, 0.65, 84, 30, 23.0)
    mb.add_box("M_WhiteSteel", 0, 4, 23.2, 88, 34, 2.2, bevel=0.25)
    # Ground colonnade + 4 deep white horizontal floor spandrel bands + end core towers
    for f in range(1, 5):
        fz = 0.65 + 4.5 + f * 4.2
        mb.add_box("M_WhiteSteel", 0, 4, fz, 65.0, 31.4, 1.15)
    for px in (-28, -14, 0, 14, 28):
        for py in (-11.6, 19.6):
            mb.add_box("M_WhiteSteel", px, py, 0.65, 1.8, 1.8, 23.0)
    mb.add_box("M_CreamStone", -38, 4, 0.65, 10, 32.6, 25.8, bevel=0.2)
    mb.add_box("M_CreamStone", 38, 4, 0.65, 10, 32.6, 25.8, bevel=0.2)
    # Signature arched barrel-vault glass portico canopy projecting toward road
    mb.add_arched_vault("M_GlassBlue", 0, -16, 1.1, 24.4, 11.4, 10.6, thickness=0.32, segs=12)
    for iy in (-21.8, -17.6, -13.4, -10.2):
        mb.add_arched_vault("M_WhiteSteel", 0, iy, 0.8, 27.6, 0.65, 12.8, thickness=1.1, segs=12)
    for sx in (-13.1, 13.1):
        for sy in (-21.5, -17.5, -13.5, -10.0):
            mb.add_cyl("M_WhiteSteel", sx, sy, 0.65, 0.45, 0.45, 1.2, segs=10)
    mb.add_box("M_GlowWarm", 0, -11.5, 5.2, 18, 0.5, 2.2)


def build_axis_mall(mb):
    # Axis Mall: 3 stepped chamfered terracotta & charcoal-glass commercial blocks
    mb.add_box("M_Paving", 0, 0, 0.0, 92, 66, 0.7, bevel=0.15)
    # Main Block A + B + C joined retail spine
    mb.add_curtain_tower("M_Terracotta", "M_GlassBlue", -22, 6, 0.65, 36, 40, 25.0, floors=6, fin_cols=5, rz=0.06, ch=4.0)
    mb.add_curtain_tower("M_CreamStone", "M_GlassTeal", 10, 4, 0.65, 38, 42, 27.5, floors=6, fin_cols=5, ch=3.5)
    mb.add_curtain_tower("M_DarkAlu", "M_GlassBlue", 34, 8, 0.65, 22, 34, 22.0, floors=5, fin_cols=3, rz=-0.08, ch=2.5)
    # Cantilevered cinema glass box & bold red/gold curved canopy over front plaza
    mb.add_box("M_GlowWarm", 10, -17.4, 12.0, 22, 3.6, 8.5, bevel=0.2)
    mb.add_box("M_Terracotta", 10, -17.6, 16.5, 24, 4.4, 2.0)
    mb.add_box("M_WhiteSteel", -4, -18, 6.2, 46, 10, 1.0, bevel=0.2)
    for px in (-22, -4, 14):
        mb.add_cyl("M_SilverAlu", px, -21, 0.65, 0.55, 0.55, 5.8, segs=10)
    mb.add_box("M_GlowCyan", -22, -14.2, 23.5, 16, 1.2, 3.2)


def build_city_centre_2(mb):
    # City Centre 2 (verified from cc2.jpg): U-shaped warm terracotta/sand Kund + soaring curved space-frame canopy
    mb.add_box("M_Paving", 0, 0, 0.0, 118, 86, 0.8, bevel=0.2)
    # Central sunken outdoor Kund steps & fountain pool
    mb.add_box("M_Water", 0, -2, 0.68, 22, 16, 0.25)
    for k in range(3):
        mb.add_box("M_WarmSand", 0, -22 + k * 2.5, 0.75 + k * 0.4, 34 - k * 4, 4.0, 0.45)
    # Three enveloping commercial mall wings framing the Kund
    mb.add_curtain_tower("M_Terracotta", "M_GlassBlue", -38, 4, 0.75, 28, 68, 23.0, floors=5, fin_cols=6, ch=3.0)
    mb.add_curtain_tower("M_WarmSand", "M_GlassBlue", 0, 28, 0.75, 62, 24, 24.5, floors=5, fin_cols=7, ch=2.5)
    mb.add_curtain_tower("M_Terracotta", "M_GlassTeal", 38, 4, 0.75, 28, 68, 23.0, floors=5, fin_cols=6, ch=3.0)
    # Iconic sweeping white steel diagrid / skylight canopy spanning clear across central plaza
    mb.add_arched_vault("M_GlassBlue", 0, -4, 18.6, 41.5, 33, 13.0, thickness=0.35, segs=16, rz=0.14)
    for i in range(-3, 4):
        mb.add_arched_vault("M_WhiteSteel", 0, -4 + i * 5.0, 17.8, 45.0, 0.85, 14.8, thickness=1.2, segs=16, rz=0.14)
    # Tall V-columns carrying the Kund canopy in open courtyard clear of side walls & lift shaft
    for sx in (-20.4, 20.4):
        for sy in (-15, -2, 11):
            mb.add_cyl("M_WhiteSteel", sx, sy, 0.75, 0.75, 0.65, 17.8, segs=12)
    # Panoramic external Glass Lift Drum by Kund steps (cleanly separated from arch & wing walls)
    mb.add_cyl("M_GlassBlue", -14, -24, 0.75, 3.4, 3.4, 24.5, segs=16)
    mb.add_box("M_GlowWarm", 0, 16, 25.2, 26, 1.5, 4.2)


def build_nazrul_tirtha(mb):
    # Nazrul Tirtha (verified from nazrul_tirtha.jpg): Abin Design Studio cantilevered tilted concrete cubes + zig-zag light channels
    mb.add_box("M_Paving", 0, 0, 0.0, 62, 54, 0.7, bevel=0.15)
    # Stepped granite amphitheater courtyard base
    mb.add_box("M_Terracotta", 0, 2, 0.65, 48, 38, 1.8, bevel=0.2)
    mb.add_box("M_WarmSand", 0, -18, 0.65, 36, 10, 0.9)
    # Stacked tilted brutalist exposed concrete cubes cantilevering past one another
    cubes = [
        ("M_RawConcrete", -11, -3, 2.2, 20, 20, 11.5, 0.24, 0.05, -0.04),
        ("M_RawConcrete", 10, 2, 2.2, 21, 19, 13.0, -0.22, -0.04, 0.05),
        ("M_CreamStone", -2, 8, 9.5, 22, 18, 10.5, 0.36, 0.06, 0.04),
        ("M_RawConcrete", 8, -4, 12.8, 19, 18, 11.2, -0.35, -0.05, -0.04),
        ("M_RawConcrete", -8, 1, 17.0, 17, 15, 8.8, 0.16, 0.03, -0.03),
    ]
    for mat, x, y, z, sx, sy, sz, rz, tx, ty in cubes:
        mb.add_box(mat, x, y, z, sx, sy, sz, rz=rz, bevel=0.25, tilt_x=tx, tilt_y=ty)
    # Signature glowing warm zig-zag / ribbon light channels slicing between cubes + recessed lobby court glass
    mb.add_box("M_GlassBlue", 0, 0, 2.2, 28, 22, 14.0)
    mb.add_box("M_GlowWarm", -11, -13.1, 7.5, 14, 0.6, 1.4, rz=0.24)
    mb.add_box("M_GlowWarm", 10, -7.8, 8.8, 14, 0.6, 1.4, rz=-0.22)
    mb.add_box("M_GlowWarm", 8, -13.2, 18.0, 13, 0.6, 1.4, rz=-0.35)
    mb.add_box("M_WhiteSteel", 0, -14.5, 2.2, 16, 5, 4.2)  # box office portal


def build_rabindra_tirtha(mb):
    # Rabindra Tirtha (verified from rabindra_tirtha.jpg): circular central auditorium drum + cupola + pitched terracotta flanking wings
    mb.add_box("M_Paving", 0, 0, 0.0, 68, 56, 0.65, bevel=0.15)
    mb.add_box("M_Lawn", -22, -20, 0.6, 18, 10, 0.25)
    mb.add_box("M_Lawn", 22, -20, 0.6, 18, 10, 0.25)
    mb.add_box("M_CreamStone", 0, 2, 0.6, 58, 38, 1.4, bevel=0.2)
    # Central circular Tagore Auditorium Drum + Bengal ribbed shallow dome + golden finial cupola
    mb.add_cyl("M_CreamStone", 0, 2, 1.9, 14.5, 14.2, 11.5, segs=28)
    mb.add_cyl("M_GlassBlue", 0, 2, 13.0, 13.8, 13.8, 2.6, segs=28)
    mb.add_cyl("M_Terracotta", 0, 2, 15.4, 15.2, 14.8, 1.4, segs=28)
    mb.add_dome("M_CreamStone", 0, 2, 16.6, 12.8, 5.8, segs=24, rings=6)
    mb.add_cyl("M_GoldCrown", 0, 2, 22.0, 1.8, 0.4, 3.2, segs=12)
    # Projecting monumental colonnaded front portico with arched pediment canopy
    mb.add_box("M_CreamStone", 0, -14, 11.2, 20, 9, 1.8, bevel=0.2)
    mb.add_pitched_roof("M_Terracotta", 0, -14, 12.9, 19, 8.5, 2.8, over=0.8)
    for cx in (-8.5, -3.0, 3.0, 8.5):
        mb.add_cyl("M_CreamStone", cx, -17.5, 1.9, 0.65, 0.58, 9.5, segs=12)
    # Flanking symmetric terracotta pitched-roof cultural pavilion wings
    for sx in (-20, 20):
        mb.add_box("M_Terracotta", sx, 2, 1.9, 16, 26, 9.2, bevel=0.2)
        mb.add_box("M_GlassBlue", sx, 2, 4.2, 16.3, 18, 4.2)
        mb.add_pitched_roof("M_Terracotta", sx, 2, 11.0, 16, 26, 4.2, over=0.9)
        for ay in (-8, 0, 8):
            mb.add_box("M_CreamStone", sx + (8.1 if sx > 0 else -8.1), ay, 1.9, 0.8, 1.4, 9.2)


def build_tcs_ecospace(mb):
    # TCS Gitanjali Park / Ecospace: 3 curved ribbon wave-roof buildings around oval courtyard lake
    mb.add_box("M_Paving", 0, 0, 0.0, 106, 84, 0.7, bevel=0.15)
    mb.add_cyl("M_Water", 0, -4, 0.65, 16, 16, 0.25, segs=24)
    mb.add_box("M_Lawn", 0, 22, 0.65, 42, 18, 0.25)
    # 3 Curved/angled wave wings
    for x, y, a, s_l in [(-32, 0, 0.22, 62), (0, 28, 0.0, 68), (32, 0, -0.22, 62)]:
        w, d = (22, s_l) if x != 0 else (s_l, 22)
        mb.add_curtain_tower("M_WhiteSteel", "M_GlassBlue", x, y, 0.65, w, d, 29.0, floors=7, fin_cols=5, rz=a, ch=3.2)
        # Signature aerodynamic undulating silver wing roof shell
        mb.add_box("M_SilverAlu", x, y, 29.5, w + 5.0, d + 5.0, 2.2, rz=a, bevel=0.6)
        mb.add_box("M_SolarBlue", x, y, 31.5, w * 0.7, d * 0.7, 0.6, rz=a)
    # Elevated 3rd/4th floor glass skybridges connecting wings into courtyard
    mb.add_box("M_GlassTeal", -16, 16, 13.0, 24, 5.5, 5.0, rz=-0.65)
    mb.add_box("M_WhiteSteel", -16, 16, 12.6, 24.4, 6.0, 0.7, rz=-0.65)
    mb.add_box("M_GlassTeal", 16, 16, 13.0, 24, 5.5, 5.0, rz=0.65)
    mb.add_box("M_WhiteSteel", 16, 16, 12.6, 24.4, 6.0, 0.7, rz=0.65)


def build_dlf1(mb):
    # DLF IT Park 1 (verified from dlf1.jpg): signature cylindrical curved turquoise central drum + swept grey ACP wings
    mb.add_box("M_Paving", 0, 0, 0.0, 102, 74, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", -30, -24, 0.65, 24, 12, 0.25)
    # Podium sweeping ribbon base
    mb.add_box("M_CreamStone", 0, 2, 0.65, 86, 44, 5.5, bevel=0.4)
    # Iconic central turquoise glass rotunda drum + external horizontal white aluminium louver rings
    mb.add_cyl("M_GlassTeal", 0, 0, 0.65, 19.5, 19.5, 44.0, segs=32)
    for rz in range(6, 43, 4):
        mb.add_cyl("M_SilverAlu", 0, 0, rz, 20.1, 20.1, 0.65, segs=32)
    mb.add_cyl("M_DarkAlu", 0, 0, 44.4, 17.5, 15.0, 3.8, segs=32)
    # Swept dark grey & sapphire left/right wing towers
    mb.add_curtain_tower("M_DarkAlu", "M_GlassBlue", -31, 6, 5.8, 30, 38, 34.0, floors=9, fin_cols=5, rz=0.22, ch=3.0)
    mb.add_curtain_tower("M_DarkAlu", "M_GlassBlue", 31, 6, 5.8, 30, 38, 34.0, floors=9, fin_cols=5, rz=-0.22, ch=3.0)
    # Curved entry canopy portico
    mb.add_cyl("M_WhiteSteel", 0, -18, 6.2, 13.0, 13.0, 1.1, segs=20)
    for cx in (-9, 9):
        mb.add_cyl("M_SilverAlu", cx, -24, 0.65, 0.6, 0.6, 5.8, segs=12)


def build_technopolis(mb):
    # Technopolis: Sector V LEED chamfered parallelogram prism + diagonal exo-ribs + solar roof
    mb.add_box("M_Paving", 0, 0, 0.0, 74, 62, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", -20, -20, 0.65, 18, 12, 0.25)
    mb.add_box("M_CreamStone", 0, 2, 0.65, 58, 36, 4.5, bevel=0.3)
    # 15-story chamfered green/sapphire crystal shaft
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassTeal", 0, 2, 5.0, 50, 28, 46.0, floors=14, fin_cols=7, rz=0.14, ch=4.2)
    # Stepped green terrace roof setback + solar pergola fins
    mb.add_box("M_Lawn", -14, 2, 50.8, 14, 18, 0.4, rz=0.14)
    mb.add_box("M_SilverAlu", 8, 2, 50.8, 22, 20, 3.2, rz=0.14, bevel=0.25)
    mb.add_box("M_SolarBlue", 8, 2, 54.0, 20, 16, 0.5, rz=0.14, tilt_x=0.18)
    # Double-height V-strut portico entrance
    mb.add_box("M_WhiteSteel", 0, -16, 9.5, 24, 9, 1.0, rz=0.14, bevel=0.2)
    for px in (-8, 8):
        mb.add_cyl("M_WhiteSteel", px, -19, 0.65, 0.55, 0.45, 9.1, segs=12)


def build_candor(mb):
    # Unitech Candor TechSpace: 3 brick & silver glass SEZ blocks + glass atrium bridges + amphitheater
    mb.add_box("M_Paving", 0, 0, 0.0, 98, 76, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", 0, -16, 0.65, 36, 22, 0.25)
    mb.add_curtain_tower("M_RedBrick", "M_GlassBlue", -28, 4, 0.65, 24, 52, 42.0, floors=11, fin_cols=5, ch=2.5)
    mb.add_curtain_tower("M_RedBrick", "M_GlassBlue", 28, 4, 0.65, 24, 52, 42.4, floors=11, fin_cols=5, ch=2.5)
    mb.add_curtain_tower("M_SilverAlu", "M_GlassTeal", 0, 20, 0.65, 31, 24, 48.0, floors=12, fin_cols=6, ch=2.5)
    # Central glazed skylight hub connecting all 3 blocks (cleanly clear of side shafts)
    mb.add_box("M_GlassBlue", 0, 2, 0.72, 31, 14, 18.0)
    mb.add_box("M_WhiteSteel", 0, 2, 18.4, 32, 15, 1.4, bevel=0.2)


def build_tata_medical(mb):
    # Tata Medical Center: serene cream sandstone & terracotta-louver courtyard oncology campus
    mb.add_box("M_Paving", 0, 0, 0.0, 92, 72, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", 0, 0, 0.65, 34, 24, 0.25)
    mb.add_cyl("M_Water", 0, 0, 0.85, 6.5, 6.5, 0.25, segs=20)
    # 4 courtyard-enclosing 6-story hospital wings with non-coplanar terracotta/stone heights
    mb.add_curtain_tower("M_CreamStone", "M_GlassTeal", 0, -20, 0.65, 76, 15, 22.0, floors=6, fin_cols=9)
    mb.add_curtain_tower("M_CreamStone", "M_GlassTeal", 0, 20, 0.65, 76, 15, 24.0, floors=6, fin_cols=9)
    mb.add_curtain_tower("M_Terracotta", "M_GlassBlue", -30, 0, 0.65, 15, 24.5, 20.5, floors=5, fin_cols=5)
    mb.add_curtain_tower("M_Terracotta", "M_GlassBlue", 30, 0, 0.65, 15, 24.5, 20.5, floors=5, fin_cols=5)
    # Hospital ambulance arrival porte-cochere & glowing red-cross clinical sign
    mb.add_box("M_WhiteSteel", 0, -30.5, 5.2, 22, 8.5, 0.9, bevel=0.2)
    for px in (-8, 8):
        mb.add_cyl("M_WhiteSteel", px, -33.5, 0.65, 0.48, 0.48, 4.8, segs=10)
    mb.add_box("M_GlowWarm", 0, -28.2, 16.0, 8.0, 0.6, 2.4)


def build_novotel(mb):
    # Novotel Kolkata: crisp white U-wing 6-story hotel around central palm lagoon swimming pool + rotunda atrium
    mb.add_box("M_Paving", 0, 0, 0.0, 96, 62, 0.7, bevel=0.15)
    mb.add_box("M_Water", 0, -10, 0.65, 36, 18, 0.3, bevel=0.1)
    mb.add_box("M_Lawn", -28, -14, 0.65, 16, 12, 0.25)
    mb.add_box("M_Lawn", 28, -14, 0.65, 16, 12, 0.25)
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassBlue", 0, 14, 0.65, 76, 18, 25.0, floors=6, fin_cols=9, ch=2.0)
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassBlue", -32, 0, 0.65, 18, 34, 24.0, floors=6, fin_cols=4, rz=-0.12)
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassBlue", 32, 0, 0.65, 18, 34, 24.0, floors=6, fin_cols=4, rz=0.12)
    # Central 12-story glazed banquet rotunda tower + sweeping overhang
    mb.add_cyl("M_GlassTeal", 0, 16, 0.65, 11.5, 11.5, 42.0, segs=24)
    mb.add_cyl("M_WhiteSteel", 0, 16, 42.2, 13.0, 11.0, 2.2, segs=24)
    mb.add_box("M_WhiteSteel", 0, -3, 5.4, 22, 10, 0.9, bevel=0.2)


def build_rosedale(mb):
    # Rosedale Garden Complex: 6 octagonal 25-story sky-villa towers arranged around central Clubhouse & pool
    mb.add_box("M_Paving", 0, 0, 0.0, 96, 92, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", 0, 0, 0.74, 58, 52, 0.22)
    # Central Rosedale Club house pavilion
    mb.add_cyl("M_Terracotta", 0, 0, 0.65, 11.0, 11.0, 6.5, segs=16)
    mb.add_dome("M_CreamStone", 0, 0, 7.0, 9.5, 3.8, segs=16, rings=5)
    mb.add_box("M_Water", 0, -15, 0.65, 18, 9, 0.3)
    # Six octagonal stepped 66m towers
    ring_pts = [(-32, -24), (32, -24), (-36, 4), (36, 4), (-26, 30), (26, 30)]
    for i, (tx, ty) in enumerate(ring_pts):
        ang = i * 0.45
        mb.add_curtain_tower("M_CreamStone" if i % 2 == 0 else "M_WarmSand", "M_GlassBlue", tx, ty, 0.65, 18, 18, 62.0, floors=18, fin_cols=4, rz=ang, ch=4.0)
        mb.add_box("M_Terracotta", tx, ty, 61.5, 14, 14, 5.2, rz=ang, bevel=0.3)


def build_uniworld(mb):
    # Uniworld City Air (40-story Twin Skyscraper Crown ~ 128m) + Downtown Mall podium
    mb.add_box("M_Paving", 0, 0, 0.0, 92, 68, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", -28, -22, 0.65, 22, 12, 0.25)
    mb.add_box("M_WarmSand", 0, 4, 0.65, 76, 36, 12.0, bevel=0.35)  # Downtown Mall retail podium
    mb.add_box("M_GlassBlue", 0, -14.2, 2.5, 48, 0.8, 7.5)
    # Twin stepped 40-story residential skyscrapers with deep balcony fins & setback crowns
    for sx, h_top in ((-20, 122.0), (20, 114.0)):
        mb.add_curtain_tower("M_WarmSand", "M_GlassBlue", sx, 4, 12.2, 24, 24, h_top * 0.72, floors=24, fin_cols=5, ch=3.5)
        mb.add_curtain_tower("M_CreamStone", "M_GlassTeal", sx, 4, 12.2 + h_top * 0.70, 18, 18, h_top * 0.28, floors=10, fin_cols=4, ch=3.0)
        mb.add_box("M_GoldCrown", sx, 4, 12.2 + h_top * 0.98, 12, 12, 4.0, bevel=0.3)
        mb.add_cyl("M_SilverAlu", sx, 4, 12.2 + h_top * 0.98 + 3.8, 0.45, 0.12, 12.0, segs=8)
    # Dramatic 26th-floor Sky-Club Bridge uniting the twin Air towers
    mb.add_box("M_GlassTeal", 0, 4, 76.0, 22, 9, 6.5)
    mb.add_box("M_WarmSand", 0, 4, 75.4, 24, 10, 1.0)
    mb.add_box("M_WarmSand", 0, 4, 82.2, 24, 10, 1.0)


def build_mani_casadona(mb):
    # Mani Casadona East + West (Twin 16fl LEED Gold skyscrapers + iconic elevated Cortile Sky-Bridge)
    mb.add_box("M_Paving", 0, 0, 0.0, 118, 66, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", 0, -18, 0.65, 38, 16, 0.25)
    mb.add_box("M_Water", 0, 16, 0.65, 32, 14, 0.25)
    # Wide Cortile landscaped podium
    mb.add_box("M_CreamStone", 0, 0, 0.65, 104, 38, 5.2, bevel=0.35)
    # East & West oblique chamfered 16-story towers (Copper/Gold ACP fins + Teal Curtain Glass)
    for sx, ang in ((-34, 0.18), (34, -0.18)):
        mb.add_curtain_tower("M_CopperACP", "M_GlassTeal", sx, 0, 5.6, 32, 34, 52.0, floors=15, fin_cols=6, rz=ang, ch=4.2)
        mb.add_box("M_DarkAlu", sx, 0, 57.4, 24, 26, 3.2, rz=ang, bevel=0.25)
    # Signature Dramatic Elevated Sky-Bridge (Floors 11-13) with structural truss & glowing soffit
    mb.add_box("M_GlassBlue", 0, 0, 36.5, 42, 12, 8.2)
    mb.add_box("M_SilverAlu", 0, 0, 35.8, 44, 13, 1.2, bevel=0.2)
    mb.add_box("M_SilverAlu", 0, 0, 44.5, 44, 13, 1.2, bevel=0.2)
    mb.add_box("M_GlowWarm", 0, 0, 35.5, 34, 8, 0.4)


def build_coal_india(mb):
    # Coal India HQ (Coal Bhawan by Raj Rewal): sandstone & red gritstone dual courtyard egg-crate louvers + PV pergolas
    mb.add_box("M_Paving", 0, 0, 0.0, 92, 74, 0.7, bevel=0.15)
    # Base plinth + inner dual courtyards
    mb.add_box("M_Terracotta", 0, 0, 0.65, 82, 62, 2.2, bevel=0.2)
    mb.add_box("M_Water", -18, 0, 2.65, 18, 22, 0.3)
    mb.add_box("M_Lawn", 18, 0, 2.65, 18, 22, 0.3)
    # Perimeter & central spine sandstone + terracotta gritstone grid wings (4 stories)
    mb.add_curtain_tower("M_WarmSand", "M_GlassTeal", 0, -24, 2.65, 80, 12, 22.0, floors=5, fin_cols=11)
    mb.add_curtain_tower("M_WarmSand", "M_GlassTeal", 0, 24, 2.65, 80, 12, 22.4, floors=5, fin_cols=11)
    mb.add_curtain_tower("M_Terracotta", "M_GlassBlue", -34, 0, 2.65, 12.6, 37, 22.8, floors=5, fin_cols=6)
    mb.add_curtain_tower("M_Terracotta", "M_GlassBlue", 34, 0, 2.65, 12.6, 37, 23.1, floors=5, fin_cols=6)
    mb.add_curtain_tower("M_Terracotta", "M_GlassBlue", 0, 0, 2.65, 14, 38, 25.4, floors=6, fin_cols=5)
    # Iconic deep egg-crate solar pergola frame & rooftop Solar PV array
    mb.add_box("M_WarmSand", 0, -24, 24.5, 82, 14, 1.4)
    mb.add_box("M_SolarBlue", 0, -24, 25.8, 72, 9, 0.4, tilt_x=0.15)
    mb.add_box("M_SolarBlue", 0, 24, 25.8, 72, 9, 0.4, tilt_x=-0.15)
    mb.add_box("M_GlowWarm", 0, -30.2, 12.0, 16, 0.6, 2.5)


def build_hidco_bhawan(mb):
    # HIDCO Bhawan: crisp 12-story chamfered cyan-glass hexagon/octagon prism inside radial white fin blades
    mb.add_box("M_Paving", 0, 0, 0.0, 68, 62, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", -20, -18, 0.65, 16, 14, 0.25)
    mb.add_box("M_CreamStone", 0, 0, 0.65, 48, 42, 4.2, bevel=0.35)
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassTeal", 0, 0, 4.6, 36, 32, 34.0, floors=10, fin_cols=6, ch=5.5)
    mb.add_cyl("M_WhiteSteel", 0, 0, 38.4, 17.5, 16.0, 2.0, segs=24)
    mb.add_box("M_SolarBlue", 0, 0, 40.3, 18, 16, 1.6, bevel=0.2)


def build_godrej_waterside(mb):
    # Godrej Waterside (verified from waterside_secv.jpg): twin stepped ship-prow crisp white & cobalt glass waterfront towers
    mb.add_box("M_Paving", 0, 0, 0.0, 124, 52, 0.7, bevel=0.15)
    mb.add_box("M_Water", 0, 20, 0.65, 110, 10, 0.25)
    # Podium raised deck on crisp white V-struts
    mb.add_box("M_CreamStone", 0, 0, 0.65, 112, 34, 4.8, bevel=0.3)
    # Tower I (16fl West) + Tower II (12fl East) stepped ship-prow masses
    mb.add_curtain_tower("M_WhiteSteel", "M_DeepCobaltGlass", -30, 0, 5.2, 44, 24, 48.0, floors=14, fin_cols=6, ch=4.0)
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassBlue", 30, 0, 5.2, 46, 24, 38.0, floors=11, fin_cols=6, ch=4.0)
    # Elevated horizontal glass connector sky-gallery
    mb.add_box("M_GlassBlue", 0, 0, 22.0, 24, 10, 8.6)
    mb.add_box("M_WhiteSteel", 0, 0, 21.1, 25.4, 11.4, 1.2)
    mb.add_box("M_WhiteSteel", 0, 0, 30.2, 25.4, 11.4, 1.2)


def build_adventz_infinity(mb):
    # Adventz Infinity @5 (verified from omega_infinity.jpg): 18fl chamfered cobalt glass tower with cantilevered protruding sky-boxes
    mb.add_box("M_Paving", 0, 0, 0.0, 74, 58, 0.7, bevel=0.15)
    mb.add_box("M_DarkAlu", 0, 0, 0.65, 58, 42, 4.8, bevel=0.3)
    mb.add_curtain_tower("M_DarkAlu", "M_DeepCobaltGlass", 0, 0, 5.2, 40, 30, 62.0, floors=17, fin_cols=6, ch=3.5)
    # Signature cantilevered protruding blue sky-box bays at floors 7 & 13
    mb.add_box("M_GlassBlue", -18, -8, 24.0, 18, 20, 11.0, bevel=0.25)
    mb.add_box("M_SilverAlu", -18, -8, 34.8, 18.8, 20.8, 1.0)
    mb.add_box("M_GlassBlue", 18, 6, 44.0, 18, 20, 12.0, bevel=0.25)
    mb.add_box("M_SilverAlu", 18, 6, 55.8, 18.8, 20.8, 1.0)
    mb.add_box("M_WhiteSteel", 0, 0, 67.0, 42, 26, 3.2, bevel=0.3)


def build_central_mall(mb):
    # Central Mall (Centro): crisp long 6-story dark charcoal & terracotta-fin retail block with sweeping awning
    mb.add_box("M_Paving", 0, 0, 0.0, 94, 56, 0.7, bevel=0.15)
    mb.add_curtain_tower("M_CharcoalACP", "M_GlassBlue", 0, 2, 0.65, 78, 36, 25.0, floors=5, fin_cols=9, ch=2.5)
    # Signature vertical orange-terracotta accent blade fins along front facade
    for fx in (-30, -15, 0, 15, 30):
        mb.add_box("M_Terracotta", fx, -17.2, 0.65, 2.2, 2.6, 26.8, bevel=0.15)
    # Cantilevered front atrium truss canopy & signage wall
    mb.add_box("M_WhiteSteel", 0, -20.5, 6.2, 34, 8, 0.9, bevel=0.2)
    mb.add_box("M_GlowWarm", 0, -17.5, 19.5, 28, 0.8, 4.2)


def build_cognizant(mb):
    # Cognizant ITP: twin sleek curved silver & cobalt IT buildings linked by suspended lobby atrium
    mb.add_box("M_Paving", 0, 0, 0.0, 114, 72, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", 0, -18, 0.65, 36, 14, 0.25)
    mb.add_curtain_tower("M_SilverAlu", "M_DeepCobaltGlass", -28, 2, 0.65, 42, 34, 34.0, floors=9, fin_cols=6, rz=0.25, ch=3.5)
    mb.add_curtain_tower("M_SilverAlu", "M_DeepCobaltGlass", 28, 2, 0.65, 42, 34, 34.0, floors=9, fin_cols=6, rz=-0.25, ch=3.5)
    mb.add_box("M_GlassTeal", 0, 6, 8.0, 26, 14, 16.0)
    mb.add_box("M_WhiteSteel", 0, 6, 23.8, 28, 15, 1.4, bevel=0.2)
    for sx in (-9, 9):
        mb.add_cyl("M_WhiteSteel", sx, 6, 0.65, 0.8, 0.7, 7.6, segs=12)


def build_dlf2(mb):
    # DLF IT Park II: massive 3-wing E/Y corporate campus with central entrance rotunda
    mb.add_box("M_Paving", 0, 0, 0.0, 116, 98, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", 0, -24, 0.65, 42, 16, 0.25)
    mb.add_curtain_tower("M_WarmSand", "M_GlassBlue", -34, 4, 0.65, 28, 66, 42.0, floors=11, fin_cols=6, rz=-0.12, ch=3.0)
    mb.add_curtain_tower("M_WarmSand", "M_GlassBlue", 34, 4, 0.65, 28, 66, 42.5, floors=11, fin_cols=6, rz=0.12, ch=3.0)
    mb.add_curtain_tower("M_CreamStone", "M_GlassTeal", 0, 22, 0.65, 42, 26, 46.2, floors=12, fin_cols=7, ch=2.5)
    mb.add_cyl("M_GlassBlue", 0, 0, 0.65, 13.0, 13.0, 22.0, segs=24)
    mb.add_cyl("M_SilverAlu", 0, 0, 22.4, 14.5, 12.0, 2.0, segs=24)


def build_st_xaviers(mb):
    # St. Xavier's University (verified from st_xaviers_newtown.jpg): grand Neo-Classical red-brick & cream-stone quadrangle + Baroque bell tower
    mb.add_box("M_Paving", 0, 0, 0.0, 118, 86, 0.7, bevel=0.15)
    mb.add_box("M_Lawn", 0, 2, 0.65, 54, 34, 0.25)
    mb.add_box("M_CreamStone", 0, 2, 0.65, 106, 70, 1.4, bevel=0.2)
    # Four collegiate wings forming quadrangle (clean corner hierarchy)
    mb.add_curtain_tower("M_RedBrick", "M_GlassBlue", 0, -24, 1.9, 98, 15, 20.5, floors=5, fin_cols=11)
    mb.add_curtain_tower("M_RedBrick", "M_GlassBlue", 0, 26, 1.9, 98, 15, 20.5, floors=5, fin_cols=11)
    mb.add_curtain_tower("M_RedBrick", "M_GlassBlue", -42, 1, 1.9, 15, 34, 19.2, floors=5, fin_cols=5)
    mb.add_curtain_tower("M_RedBrick", "M_GlassBlue", 42, 1, 1.9, 15, 34, 19.2, floors=5, fin_cols=5)
    # Monumental Classical white-pillared front portico + triangular pediment
    mb.add_box("M_CreamStone", 0, -34.2, 1.9, 24, 7.2, 1.5)
    mb.add_box("M_CreamStone", 0, -34.2, 14.5, 23, 7.0, 1.6)
    mb.add_pitched_roof("M_CreamStone", 0, -34.2, 16.0, 22, 6.8, 3.8, over=0.5)
    for cx in (-9, -3, 3, 9):
        mb.add_cyl("M_CreamStone", cx, -36.8, 3.2, 0.68, 0.58, 11.5, segs=12)
    # Central Jesuit Clock/Bell Tower + Domed Lantern Cupola
    mb.add_box("M_RedBrick", 0, -23.5, 21.4, 13.5, 13.5, 11.0, bevel=0.2)
    mb.add_box("M_CreamStone", 0, -24, 31.8, 15, 15, 1.4)
    mb.add_cyl("M_CreamStone", 0, -24, 33.0, 5.6, 5.2, 4.5, segs=16)
    mb.add_dome("M_CopperACP", 0, -24, 37.3, 5.0, 4.8, segs=16, rings=6)
    mb.add_cyl("M_GoldCrown", 0, -24, 41.8, 0.28, 0.1, 3.5, segs=8)


def build_taal_kutir(mb):
    # Taj Taal Kutir by Studio Lotus: interlocking Bengal terracotta-brick & khorkhori louvre courtyard wings + pitched tiled roofs
    mb.add_box("M_Paving", 0, 0, 0.0, 84, 68, 0.7, bevel=0.15)
    mb.add_box("M_Water", 0, -14, 0.65, 36, 16, 0.25)  # reflecting lakefront deck pool
    mb.add_box("M_Lawn", 0, 6, 0.65, 30, 20, 0.25)
    for wx, wy, sx, sy, rz in [(-24, 2, 18, 42, 0.1), (24, 2, 18, 42, -0.1), (0, 22, 32, 16, 0.0)]:
        mb.add_curtain_tower("M_Terracotta", "M_GlassTeal", wx, wy, 0.65, sx, sy, 12.5, floors=3, fin_cols=6, rz=rz)
        mb.add_pitched_roof("M_Terracotta", wx, wy, 13.0, sx, sy, 3.8, over=1.4, rz=rz)
        # Signature white wooden louver balustrade bands (khorkhori shutters)
        mb.add_box("M_CreamStone", wx, wy, 7.2, sx + 0.8, sy + 0.8, 0.8, rz=rz)
    # Central waterfront timber arrival Pavilion
    mb.add_box("M_WarmSand", 0, -25, 0.65, 18, 10, 6.2)
    mb.add_pitched_roof("M_Terracotta", 0, -25, 6.6, 18, 10, 2.8, over=1.2)


def build_martin_burn(mb):
    # Martin Burn Business Park: 18-story corner-chamfered teal glass tower + white architectural edge fins
    mb.add_box("M_Paving", 0, 0, 0.0, 56, 56, 0.7, bevel=0.15)
    mb.add_box("M_DarkAlu", 0, 0, 0.65, 46, 44, 6.5, bevel=0.3)
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassTeal", 0, 0, 6.9, 34, 34, 54.0, floors=15, fin_cols=5, rz=0.25, ch=6.5)
    mb.add_box("M_WhiteSteel", 0, 0, 60.6, 30, 26, 3.5, rz=0.25, bevel=0.3)
    mb.add_box("M_GlowCyan", 0, -16.8, 59.0, 14, 0.8, 2.0, rz=0.25)


def build_fairfield(mb):
    # Fairfield by Marriott: sleek 14-story cream-stone & cobalt glass hotel tower + canopy drive
    mb.add_box("M_Paving", 0, 0, 0.0, 66, 52, 0.7, bevel=0.15)
    mb.add_box("M_WarmSand", 0, 2, 0.65, 52, 28, 7.2, bevel=0.3)
    mb.add_curtain_tower("M_CreamStone", "M_GlassBlue", 0, 4, 7.6, 46, 20, 42.0, floors=12, fin_cols=8, rz=-0.12, ch=2.0)
    mb.add_box("M_SilverAlu", 0, 4, 49.4, 40, 18, 2.8, rz=-0.12, bevel=0.2)
    mb.add_box("M_WhiteSteel", 0, -13.5, 5.2, 20, 7.5, 0.9, bevel=0.2)
    for cx in (-7.5, 7.5):
        mb.add_cyl("M_WhiteSteel", cx, -16.2, 0.65, 0.48, 0.48, 4.8, segs=10)


def build_pride_plaza(mb):
    # Pride Plaza Hotel (verified from pride_plaza.jpg): bold sloped trapezoidal grey tower + sandstone podium + angled front glass prism
    mb.add_box("M_Paving", 0, 0, 0.0, 74, 58, 0.7, bevel=0.15)
    mb.add_box("M_CreamStone", 0, 4, 0.65, 60, 34, 8.8, bevel=0.3)
    # Iconic raked / sloped charcoal-silver high-rise slab
    mb.add_box("M_GlassBlue", 0, 4, 9.2, 48, 22, 31.0, shear_y=5.5)
    mb.add_box("M_SilverAlu", 0, 4, 9.2, 50.4, 23.6, 1.4)
    mb.add_box("M_CharcoalACP", 0, 6.8, 39.2, 50, 24.5, 3.2)
    for f in range(1, 9):
        sh = 5.5 * (f / 9.0)
        mb.add_box("M_SilverAlu", 0, 4 + sh, 9.2 + f * 3.4, 49.2, 22.8, 0.6)
    # Projecting glass conservatory pavilion out front
    mb.add_box("M_GlassTeal", 0, -15, 0.65, 26, 12, 9.5, taper_top=0.82)
    mb.add_box("M_WhiteSteel", 0, -15, 9.8, 22, 10, 1.0)


def build_taj_city_centre(mb):
    # Swissotel / Taj City Centre: curved L-wing crisp white hotel + glass balcony grid + infinity roof deck
    mb.add_box("M_Paving", 0, 0, 0.0, 72, 62, 0.7, bevel=0.15)
    mb.add_box("M_WhiteSteel", 0, 4, 0.65, 58, 44, 5.2, bevel=0.3)
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassBlue", -10, 10, 5.6, 38, 22, 34.0, floors=9, fin_cols=6, rz=0.18, ch=3.0)
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassBlue", 20, -6, 5.6, 20, 32, 28.0, floors=7, fin_cols=4, rz=-0.12, ch=3.0)
    mb.add_box("M_Water", -8, 10, 39.4, 24, 10, 0.4, rz=0.18)
    mb.add_box("M_WhiteSteel", -14, -14, 5.0, 18, 8, 0.8)


def build_omega_tower(mb):
    # NEW Sector V Hero: OMEGA Tower (verified from omega_infinity.jpg) — twin silver-and-cobalt wings with open sky-portal
    mb.add_box("M_Paving", 0, 0, 0.0, 88, 72, 0.7, bevel=0.15)
    mb.add_box("M_DarkAlu", 0, 0, 0.65, 72, 48, 5.2, bevel=0.3)
    mb.add_curtain_tower("M_SilverAlu", "M_DeepCobaltGlass", -18, 0, 5.6, 26, 38, 46.0, floors=13, fin_cols=5, rz=0.12, ch=3.2)
    mb.add_curtain_tower("M_SilverAlu", "M_DeepCobaltGlass", 18, 0, 5.6, 26, 38, 46.0, floors=13, fin_cols=5, rz=-0.12, ch=3.2)
    # Dramatic spanning crown truss creating the iconic top sky-portal void
    mb.add_box("M_WhiteSteel", 0, 0, 48.0, 62, 24, 4.5, bevel=0.3)
    mb.add_box("M_GlowCyan", 0, -12.1, 49.5, 22, 0.8, 2.2)


def build_infinity_benchmark(mb):
    # NEW Sector V Hero: Infinity Benchmark (verified from omega_infinity.jpg) — horizontal white louver tower + diagonal crown sail
    mb.add_box("M_Paving", 0, 0, 0.0, 68, 66, 0.7, bevel=0.15)
    mb.add_box("M_CreamStone", 0, 0, 0.65, 52, 48, 4.8, bevel=0.3)
    mb.add_curtain_tower("M_WhiteSteel", "M_GlassTeal", 0, 0, 5.2, 40, 38, 56.0, floors=16, fin_cols=6, ch=5.0)
    mb.add_box("M_SilverAlu", 0, 0, 60.2, 34, 24, 6.4, tilt_x=0.18, bevel=0.3)
    mb.add_box("M_SolarBlue", 0, 1.0, 63.0, 26, 16, 4.2, tilt_x=0.18)


BUILDERS = [
    ("Hero_ConventionCentre", (140, 0), build_convention_centre),
    ("Hero_Westin", (280, 0), build_westin),
    ("Hero_WaxMuseum", (420, 0), build_wax_museum),
    ("Hero_AxisMall", (0, 140), build_axis_mall),
    ("Hero_CityCentre2", (140, 140), build_city_centre_2),
    ("Hero_NazrulTirtha", (280, 140), build_nazrul_tirtha),
    ("Hero_RabindraTirtha", (420, 140), build_rabindra_tirtha),
    ("Hero_TCSEcospace", (0, 280), build_tcs_ecospace),
    ("Hero_DLF1", (140, 280), build_dlf1),
    ("Hero_Technopolis", (280, 280), build_technopolis),
    ("Hero_UnitechCandor", (420, 280), build_candor),
    ("Hero_TataMedical", (0, 420), build_tata_medical),
    ("Hero_Novotel", (140, 420), build_novotel),
    ("Hero_Rosedale", (280, 420), build_rosedale),
    ("Hero_Uniworld", (420, 420), build_uniworld),
    ("Hero_ManiCasadona", (0, 840), build_mani_casadona),
    ("Hero_CoalIndia", (140, 840), build_coal_india),
    ("Hero_HIDCOBhawan", (280, 840), build_hidco_bhawan),
    ("Hero_GodrejWaterside", (420, 840), build_godrej_waterside),
    ("Hero_AdventzInfinity", (0, 980), build_adventz_infinity),
    ("Hero_CentralMall", (140, 980), build_central_mall),
    ("Hero_Cognizant", (280, 980), build_cognizant),
    ("Hero_DLF2", (420, 980), build_dlf2),
    ("Hero_StXaviers", (140, 1120), build_st_xaviers),
    ("Hero_TaalKutir", (280, 1120), build_taal_kutir),
    ("Hero_MartinBurn", (420, 1120), build_martin_burn),
    ("Hero_Fairfield", (0, 1260), build_fairfield),
    ("Hero_PridePlaza", (140, 1260), build_pride_plaza),
    ("Hero_TajCityCentre", (280, 1260), build_taj_city_centre),
    ("Hero_OmegaTower", (0, 1400), build_omega_tower),
    ("Hero_InfinityBenchmark", (140, 1400), build_infinity_benchmark),
]


def export_all_heroes_to_json():
    """Export every Hero_* collection from active .blend to newtownLandmarks.json."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    out = {}
    total_tris = 0
    for col in sorted(bpy.data.collections, key=lambda c: c.name):
        if not col.name.startswith("Hero_"):
            continue
        mesh_objs = [o for o in col.objects if o.type == "MESH" and len(o.data.polygons) > 0]
        if not mesh_objs:
            continue
        # Compute slot origin (x, y) anchored at Z=0 so local export matches Three.js center
        xs, ys = [], []
        for o in mesh_objs:
            for v in o.data.vertices:
                w = o.matrix_world @ v.co
                xs.append(w.x)
                ys.append(w.y)
        cx = round((min(xs) + max(xs)) * 0.5 / 140.0) * 140.0
        cy = round((min(ys) + max(ys)) * 0.5 / 140.0) * 140.0
        # For rebuilt HERO collections we placed exact slot centers on multiples of 140
        buckets = {}  # bucket_name -> bytearray
        for o in mesh_objs:
            eo = o.evaluated_get(depsgraph)
            me = eo.to_mesh()
            me.calc_loop_triangles()
            mw = o.matrix_world
            nm_mat = mw.to_3x3().inverted().transposed()
            mats = me.materials
            for tri in me.loop_triangles:
                mat = mats[tri.material_index] if tri.material_index < len(mats) else None
                mname = mat.name if mat else "M_CreamStone"
                bkt = MAT_BUCKETS.get(mname, "plaster")
                bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if (mat and mat.node_tree) else None
                if bsdf:
                    bc = bsdf.inputs["Base Color"].default_value
                    r = max(0, min(255, round(bc[0] * 255)))
                    g = max(0, min(255, round(bc[1] * 255)))
                    b = max(0, min(255, round(bc[2] * 255)))
                else:
                    r, g, b = 225, 220, 210
                buf = buckets.setdefault(bkt, bytearray())
                # Three.js coords: (bx - cx, bz, -(by - cy))
                fn = (nm_mat @ tri.normal).normalized()
                nx = max(-127, min(127, round(fn.x * 127)))
                ny = max(-127, min(127, round(fn.z * 127)))
                nz = max(-127, min(127, round(-fn.y * 127)))
                for vi in tri.vertices:
                    w = mw @ me.vertices[vi].co
                    px = max(-32767, min(32767, round((w.x - cx) * 50.0)))
                    py = max(-32767, min(32767, round(w.z * 50.0)))
                    pz = max(-32767, min(32767, round(-(w.y - cy) * 50.0)))
                    buf.extend(struct.pack("<hhhbbbBBB", px, py, pz, nx, ny, nz, r, g, b))
                total_tris += 1
            eo.to_mesh_clear()
        out[col.name] = {bkt: base64.b64encode(bytes(buf)).decode("ascii") for bkt, buf in buckets.items() if buf}
    OUT_JSON.write_text(json.dumps(out, separators=(",", ":")))
    return len(out), total_tris, OUT_JSON.stat().st_size


def main():
    mats = ensure_materials()
    for name, slot, fn in BUILDERS:
        mb = MeshBuilder(name, slot, mats)
        fn(mb)
        objs = mb.finalize()
        tris = sum(len(o.data.polygons) for o in objs)
        print(f"Built {name}: {len(objs)} meshes, {tris} polys/quads")
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH))
    n_col, n_tris, size = export_all_heroes_to_json()
    print(f"Exported {n_col} Heroes, {n_tris} total tris -> {OUT_JSON} ({size/1024:.1f} KB)")


if __name__ == "__main__":
    main()
