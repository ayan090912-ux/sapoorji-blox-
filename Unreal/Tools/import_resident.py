"""Import the fitted mesh onto the project's local third-person skeleton."""
from assets import *
def resident(variant='Resident'):
 path=root+('Runner' if variant=='Runner' else 'Neighbours' if variant=='Neighbour' else 'People')
 u.SystemLibrary.execute_console_command(None,'Interchange.FeatureFlags.Import.FBX 0')
 u.SystemLibrary.execute_console_command(None,'Interchange.FeatureFlags.Import.Texture 0')
 jobs=[];folder=src/variant
 for p in [*folder.glob('*.png'),folder/('SK_'+variant+'.fbx')]:
  if load(path+'/'+p.stem):continue
  task=put(u.AssetImportTask(),filename=str(p),destination_path=path,destination_name=p.stem,automated=True,save=True,replace_existing=False)
  if p.suffix=='.fbx':
   sk=load('/Game/Characters/Mannequins/Meshes/SK_Mannequin')
   ui=put(u.FbxImportUI(),import_materials=False,import_textures=False,automated_import_should_detect_type=False,mesh_type_to_import=u.FBXImportType.FBXIT_SKELETAL_MESH,import_as_skeletal=True,import_mesh=True,import_animations=False,create_physics_asset=False,skeleton=sk)
   put(ui.skeletal_mesh_import_data,convert_scene=False,update_skeleton_reference_pose=False,use_t0_as_ref_pose=False)
   put(task,options=ui)
  jobs.append(task)
 if jobs:tools.import_asset_tasks(jobs)
 for j in jobs:u.log('RESIDENT '+str(j.get_editor_property('imported_object_paths')))
 model=load(path+'/SK_'+variant)
 if not model:raise RuntimeError('No skeletal mesh')
 tints=json.loads((folder/'tints.json').read_text())
 slots=list(model.get_editor_property('materials'))
 for i,slot in enumerate(slots):
  key=str(slot.get_editor_property('material_slot_name'));tex,tint=tints[key]
  name='M_'+key
  m=load(path+'/'+name) or tools.create_asset(name,path,u.Material,u.MaterialFactoryNew())
  me.delete_all_material_expressions(m)
  put(m,two_sided=True,used_with_skeletal_mesh=True)
  def node(cls,x,y,**p):return put(me.create_material_expression(m,cls,x,y),**p)
  t=node(u.MaterialExpressionTextureSample,-840,-320,texture=load(path+'/T_'+tex))
  scalar={'short02':3.6,'shirt6':.95,'ponytail01':4.8,'skinfemale':1.36,'shirt3':4.2,'shirt5':3.3,'skinmale':1.48,'shirt2':4.9,'short01':3.8,'shoes':3.65}.get(tex,1)
  if variant=='Runner':scalar={'skinmale':1.28,'shirt2':1.62,'shoes':1.06}.get(tex,scalar)
  color=u.LinearColor(*[(c/255)**2.2*scalar for c in bytes.fromhex(tint)],1)
  if tex in ['shirt3','shirt5','shirt6']:
   rgb=node(u.MaterialExpressionVectorParameter,-768,185,parameter_name='Fabric',default_value=color)
  else:rgb=node(u.MaterialExpressionConstant3Vector,-768,185,constant=color)
  mult=node(u.MaterialExpressionMultiply,-325,70)
  me.connect_material_expressions(t,'',mult,'A');me.connect_material_expressions(rgb,'',mult,'B')
  me.connect_material_property(mult,'',u.MaterialProperty.MP_BASE_COLOR)
  rf=node(u.MaterialExpressionConstant,-325,288,r=.36 if tex=='eyes' else .78);me.connect_material_property(rf,'',u.MaterialProperty.MP_ROUGHNESS)
  if tex in ['brow','short01','short02','ponytail01']:
   put(m,blend_mode=u.BlendMode.BLEND_MASKED,opacity_mask_clip_value=.34)
   me.connect_material_property(t,'A',u.MaterialProperty.MP_OPACITY_MASK)
  me.layout_material_expressions(m);store(m)
  slots[i]=put(slot,material_interface=m)
 put(model,materials=slots);store(model)
 u.log('TOWN resident '+str(model.get_editor_property('skeleton'))+' slots '+str(len(slots)))
if __name__=='__main__':resident()
