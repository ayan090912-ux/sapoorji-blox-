"""Export the local template reference pose for Blender. Never distribute this file."""
import unreal as u
from pathlib import Path
out=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_saved_dir()))/'Art'
out.mkdir(parents=True,exist_ok=True)
model=u.EditorAssetLibrary.load_asset('/Game/Characters/Mannequins/Meshes/SKM_Manny_Simple')
if not model: raise RuntimeError('Run Tools/provision.py before authoring.')
task=u.AssetExportTask()
for k,v in dict(object=model,filename=str(out/'Rig.fbx'),automated=True,prompt=False,replace_identical=True).items():
    task.set_editor_property(k,v)
task.options=u.FbxExportOption()
task.options.set_editor_property('level_of_detail',False)
if not u.Exporter.run_asset_export_task(task): raise RuntimeError('Could not export reference pose.')
