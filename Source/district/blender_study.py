"""Append the photo-estimated geometry from the game to the massing file."""

import bpy, mathutils, bmesh


def study(tile, scene, obj, material):
    data = tile.get("study")
    if not data:
        return
    collection = bpy.data.collections.new(
        tile.get("study_label", "Academic block · provisional study")
    )
    scene.collection.children.link(collection)
    palette = {}
    origin, dx, dz = tile["transform"]
    for batch in data:
        shape = batch["shape"]
        bm = bmesh.new()
        if shape == "post":
            bmesh.ops.create_cone(
                bm,
                cap_ends=True,
                cap_tris=False,
                segments=14,
                radius1=0.5,
                radius2=0.5,
                depth=1,
            )
        elif shape == "leaf":
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.5)
        else:
            bmesh.ops.create_cube(bm, size=1)
        bm.verts.index_update()
        pts = [(v.co.x, v.co.z, -v.co.y) for v in bm.verts]
        faces = [[v.index for v in f.verts] for f in bm.faces]
        bm.free()
        verts = []
        fs = []
        slots = []
        mats = []
        for matrix, rgb in batch["instances"]:
            key = (shape, tuple(rgb))
            if key not in palette:
                palette[key] = material(shape, rgb, 0.23 if shape == "glass" else 0.82)
            mat = palette[key]
            if mat not in mats:
                mats.append(mat)
            start = len(verts)
            m = mathutils.Matrix([matrix[i::4] for i in range(4)])
            for pt in pts:
                x, y, z = m @ mathutils.Vector(pt)
                verts.append(
                    (
                        origin[0] + dx[0] * x + dz[0] * z,
                        origin[1] + dx[1] * x + dz[1] * z,
                        y,
                    )
                )
            fs.extend([[start + i for i in face] for face in faces])
            slots.extend([mats.index(mat)] * len(faces))
        obj(
            batch.get("id", "Academic block") + " · " + shape,
            verts,
            fs,
            mats,
            slots,
            batch.get("meta")
            or dict(
                source="https://sxuk.edu.in/academic_block",
                source_date="unknown",
                reference_accessed="2026-12-27",
                confidence="photo-estimated",
                placement="provisional",
            ),
            collection,
        )
