"""Headless Blender worker. Run via tile.py, not in an unsaved interactive session."""

import bpy, sys, json, math
from pathlib import Path

src = Path(sys.argv[-1])
tile = json.loads(src.read_text())
if not bpy.app.background:
    raise RuntimeError("Only run in background mode")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1
scene["epsg"] = 32645
scene["easting"] = tile["e"]
scene["northing"] = tile["n"]
scene["licence"] = "ODbL 1.0; © OpenStreetMap contributors & Overture Maps Foundation"
scene["scope"] = (
    "Game-derived massing only; centre-owned buildings. Local Z=0 is illustrative."
)
scene["tile"] = tile["tile"]
scene.render.image_settings.file_format = "PNG"
mapped = bpy.data.collections.new("Mapped footprints")
filler = bpy.data.collections.new("Illustrative façade details")
for c in (mapped, filler):
    scene.collection.children.link(c)


def material(name, col, roughness=0.82):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*col, 1)
    m.use_nodes = True
    shader = m.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = m.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    return m


plaster = material("Warm render", (0.86, 0.74, 0.57))
roof = material("Roof finish", (0.53, 0.51, 0.45))
glass = material("Blue glass", (0.061, 0.185, 0.22), 0.21)
brick = material("Terracotta", (0.46, 0.17, 0.086))
green = material("Site tint", (0.29, 0.435, 0.17))


def obj(label, v, faces, mats, indices, rec, collection):
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(v, [], faces)
    mesh.update()
    for m in mats:
        mesh.materials.append(m)
    for face, idx in zip(mesh.polygons, indices):
        face.material_index = idx
    assert not mesh.validate(), label
    o = bpy.data.objects.new(label, mesh)
    collection.objects.link(o)
    for k, value in rec.items():
        if k not in ("caps", "loops"):
            o[k] = value
    o["finish_confidence"] = "filler"
    o["tile"] = tile["tile"]
    o["utm_origin"] = [tile["e"], tile["n"]]
    o["attribution"] = scene["licence"]
    return o


def build(rec):
    height = rec.get("height", 0)
    v = []
    faces = []
    indices = []
    index = {}

    def face(corners, slot=0):
        seq = []
        for pt in corners:
            if pt not in index:
                index[pt] = len(v)
                v.append(pt)
            seq.append(index[pt])
        faces.append(seq)
        indices.append(slot)

    for tri in rec["caps"]:
        a, b, c = tri
        if (b[0] - a[0]) * (c[1] - a[1]) < (b[1] - a[1]) * (c[0] - a[0]):
            tri = tri[::-1]
        face([(x, y, height) for x, y in tri], 1 if height else 0)
        if height:
            face([(x, y, 0) for x, y in tri[::-1]])
    if not height:
        obj(rec["label"] + " · grounds", v, faces, [green], indices, rec, mapped)
        return
    for loop in rec["loops"]:
        for a, b in zip(loop, loop[1:] + loop[:1]):
            face([(*a, 0), (*b, 0), (*b, height), (*a, height)])
    obj("Footprint " + rec["source"], v, faces, [plaster, roof], indices, rec, mapped)
    v = []
    faces = []
    indices = []
    index = {}
    loop = rec["loops"][0]
    for (x, y), (u, w) in zip(loop, loop[1:] + loop[:1]):
        length = math.hypot(u - x, w - y)
        if length < 3:
            continue
        a, b = (u - x) / length, (w - y) / length

        def panel(left, right, lo, hi, offset, slot):
            face(
                [
                    (x + a * s + b * offset, y + b * s - a * offset, z)
                    for s, z in ((left, lo), (right, lo), (right, hi), (left, hi))
                ],
                slot,
            )

        count = max(1, round(length / 3.9))
        step = length / count
        story = height / rec["floors"]
        for k in range(rec["floors"]):
            for t in range(count):
                panel(
                    (t + 0.14) * step,
                    (t + 0.86) * step,
                    (k + 0.27) * story,
                    (k + 0.82) * story,
                    0.05,
                    0,
                )
            panel(0, length, (k + 0.91) * story, (k + 0.99) * story, 0.07, 1)
    if faces:
        obj(
            "Illustrative bays",
            v,
            faces,
            [glass, brick],
            indices,
            dict(
                source="procedural",
                source_date=rec["source_date"],
                confidence="filler",
                parent_source=rec["source"],
            ),
            filler,
        )


for entry in tile["grounds"] + tile["items"]:
    build(entry)
if tile.get("study"):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "district"))
    from blender_study import study

    study(tile, scene, obj, material)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        area.spaces.active.region_3d.view_distance = 265
        area.spaces.active.region_3d.view_location = (125, 125, 5)
        area.spaces.active.shading.color_type = "MATERIAL"
scene_count = len(scene.objects)
assert scene_count >= len(tile["items"])
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(src.with_suffix(".blend")), compress=True)
bpy.ops.export_scene.gltf(
    filepath=str(src.with_suffix(".glb")), export_format="GLB", export_extras=True
)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src.with_suffix(".glb")))
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
assert len(meshes) == scene_count and all("confidence" in o for o in meshes)
print(
    "Verified GLB round trip",
    src.stem,
    len(tile["items"]),
    "buildings",
    len(meshes),
    "objects",
)
