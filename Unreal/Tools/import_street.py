"""Incremental native import of the new storefronts and rolling chassis."""
from assets import *
def build():
 u.SystemLibrary.execute_console_command(None,'Interchange.FeatureFlags.Import.FBX 0')
 jobs=[]
 names=list(json.loads((src/'bazaar.json').read_text()))+list(json.loads((src/'coupe-parts.json').read_text()))
 for name in names:
  if load(root+'Meshes/'+name):continue
  ui=settings(u.FbxImportUI())
  put(ui,mesh_type_to_import=u.FBXImportType.FBXIT_STATIC_MESH,import_mesh=True,import_as_skeletal=False)
  jobs.append(put(u.AssetImportTask(),filename=str(src/'Meshes'/(name+'.fbx')),destination_path=root+'Meshes',destination_name=name,automated=True,save=True,replace_existing=False,options=ui))
 if jobs:tools.import_asset_tasks(jobs)
 for name in names:
  m=load(root+'Meshes/'+name)
  assert m,name
  for i,slot in enumerate(m.get_editor_property('static_materials')):
   k=str(slot.get_editor_property('material_slot_name'))
   material=load(root+'Materials/M_'+k)
   assert material,k
   m.set_material(i,material)
  if name not in ('SM_Coupe','SM_RimLeft','SM_RimRight'):
   put(m.get_editor_property('body_setup'),collision_trace_flag=u.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
  store(m)
 # Reusable clear-coated paint for parked cars and the custom coupe.
 name='M_Coachwork'
 m=load(root+'Materials/'+name) or tools.create_asset(name,root+'Materials',u.Material,u.MaterialFactoryNew())
 me.delete_all_material_expressions(m)
 def param(field,cls,index,**props):
  p=put(me.create_material_expression(m,cls,-430,index),**props)
  assert me.connect_material_property(p,'',getattr(u.MaterialProperty,'MP_'+field))
 param('BASE_COLOR',u.MaterialExpressionVectorParameter,5,parameter_name='Paint',default_value=u.LinearColor(.025,.205,.31,1))
 param('METALLIC',u.MaterialExpressionConstant,185,r=.61)
 param('ROUGHNESS',u.MaterialExpressionConstant,395,r=.199)
 put(m,used_with_skeletal_mesh=False)
 me.layout_material_expressions(m);store(m)
 u.log('LOCAL SHOP KIT '+str(len(names)))
if __name__=='__main__':build()
