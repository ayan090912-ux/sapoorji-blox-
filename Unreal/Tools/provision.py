"""Use the Unreal third-person controls installed locally with the editor."""
import os,shutil,pathlib
P=pathlib.Path(__file__).resolve().parents[1]
T=pathlib.Path(os.environ.get('UE','/Users/Shared/Epic Games/UE_5.9'))/'Templates'
for group in ['Characters','Input','LevelPrototyping','ThirdPerson']:
    src=(T/'TP_ThirdPersonBP/Content/ThirdPerson/Blueprints' if group=='ThirdPerson' else T/'TemplateResources/High'/group/'Content')
    dst=P/'Content'/group
    if group=='ThirdPerson':dst=dst/'Blueprints'
    if not src.is_dir(): raise SystemExit(f'Missing UE template {src}')
    for file in src.rglob('*.uasset'):
        target=dst/file.relative_to(src)
        if not target.exists():
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(file,target)
vehicle=T/'TP_VehicleAdvBP/Content/VehicleTemplate'
for src,group in [(vehicle,'VehicleTemplate'),(T/'TemplateResources/Standard/Vehicles/Content','Vehicles')]:
    if not src.is_dir(): raise SystemExit(f'Missing UE template {src}')
    for file in src.rglob('*.uasset'):
        target=P/'Content'/group/file.relative_to(src)
        if not target.exists():
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(file,target)
