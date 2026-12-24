"""Fast offline project and optional in-game smoke-test checks."""
from pathlib import Path
import json,sys,re
root=Path(__file__).resolve().parents[1]
content=root/'Content'/'NewTown'
def require(check,label):
    if not check: raise RuntimeError(label)
data=json.loads((root/'SourceArt/plan.json').read_text())
homes=[b for b in data['buildings'] if b['t']<3]
require(len(homes)==782 and len(data['homes'])==3,'Check the imported layout')
game=content/'Shukhobrishti.umap'
require(game.stat().st_size>1000000,'Missing or empty level')
require((root/'Config/DefaultEngine.ini').read_text().count('/Game/NewTown/Shukhobrishti.Shukhobrishti')==2,'Bad startup map')
for f in (root/'SourceArt/Meshes').glob('SM_*.fbx'):
    obj=content/'Meshes'/(f.stem+'.uasset')
    require(obj.is_file() and b'/Game/NewTown/Materials/M_' in obj.read_bytes(),str(f))
for folder,model in [('People','Resident'),('Neighbours','Neighbour'),('Runner','Runner')]:
    mesh=(content/folder/('SK_'+model+'.uasset')).read_bytes()
    for mat in (content/folder).glob('M_*.uasset'):
        require(('/Game/NewTown/'+folder+'/'+mat.stem).encode() in mesh,mat.name)
    require(len(list((content/folder).glob('M_*.uasset')))==(8 if folder=='Runner' else 7),'Missing material slots')
    require(b'/Game/Characters/Mannequins/Meshes/SK_Mannequin' in mesh,'Invalid skeleton')
for name in ['Nitu','Amrit','CGate','JGate','Plaza','Jahangir','HighStreet']:
    require(('/Game/NewTown/Meshes/SM_'+name).encode() in game.read_bytes(),name)
for name in ['Chai','Fresh','Pharmacy']:
    require(('/Game/NewTown/Meshes/SM_'+name).encode() not in game.read_bytes(),'Retired shop still present')
print('Level, district, static materials and three resident meshes checked')
if len(sys.argv)==2:
    log=Path(sys.argv[1]).read_text(errors='replace')
    require('TOWN ready | homes 782 | Chaos car 1' in log and 'TOWN foot traffic 13' in log,'Level startup')
    require('TOWN possessed BP_ThirdPersonCharacter' in log,'Player possession')
    for key in ['01Market','District','02Avenue','03Flat','04Lake','05Car','06Film','07Shops','08Sprint']:
        require('TOWN audit '+key in log and ('Tracing Screenshot "'+key+'"') in log,key)
    for key in ['3 BHK','Amrit Sudha','GATE 1 / 9','LogExit: Exiting.']:
        require(key in log,key)
    require(not re.search(r'Fatal error|Script Runtime Error|: Error:|Ensure condition failed',log),'Runtime error')
    print('All 9 gameplay captures, interactions and clean exit checked')
