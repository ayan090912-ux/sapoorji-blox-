"""Build native materials, texture maps and collision-enabled static meshes."""
import unreal as u,json,os
from pathlib import Path
a=u.EditorAssetLibrary
base=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir())).resolve()
src=base/'SourceArt'
root='/Game/NewTown/'
tools=u.AssetToolsHelpers.get_asset_tools()
me=u.MaterialEditingLibrary
def put(o,**params):
 for k,v in params.items():o.set_editor_property(k,v)
 return o
def store(obj):
 if not a.save_loaded_asset(obj,False):raise RuntimeError(obj.get_path_name())
def load(path):
 return a.load_asset(path) if a.does_asset_exist(path) else None
def settings(ui,combine=True):
 put(ui,import_textures=False,import_materials=False,automated_import_should_detect_type=False)
 put(ui.static_mesh_import_data,convert_scene=False,combine_meshes=combine,auto_generate_collision=False,generate_lightmap_u_vs=False,build_nanite=False)
 return ui
def run():
 u.SystemLibrary.execute_console_command(None,'Interchange.FeatureFlags.Import.FBX 0')
 u.SystemLibrary.execute_console_command(None,'Interchange.FeatureFlags.Import.Texture 0')
 jobs=[]
 for group,mask in [('Textures','*.*'),('Meshes','SM_*.fbx')]:
  for p in sorted((src/group).glob(mask)):
   if p.suffix not in ['.fbx','.jpg','.png','.tga']:continue
   if load(root+group+'/'+p.stem):continue
   job=put(u.AssetImportTask(),filename=str(p),destination_path=root+group,destination_name=p.stem,automated=True,save=True,replace_existing=False)
   if group=='Meshes':
    ui=settings(u.FbxImportUI());put(ui,mesh_type_to_import=u.FBXImportType.FBXIT_STATIC_MESH,import_mesh=True,import_as_skeletal=False)
    job.set_editor_property('options',ui)
   jobs.append(job)
 if jobs:tools.import_asset_tasks(jobs)
 for j in jobs:
  if not j.get_editor_property('imported_object_paths'):raise RuntimeError(j.get_editor_property('filename'))
 textures={}
 for p in sorted((src/'Textures').glob('*.*')):
  t=load(root+'Textures/'+p.stem)
  if not t:raise RuntimeError('Missing '+str(p))
  if '_nor_' in p.stem:
   put(t,srgb=False,compression_settings=u.TextureCompressionSettings.TC_NORMALMAP,flip_green_channel='_gl' in p.stem)
   store(t)
  if '_arm' in p.stem:
   put(t,srgb=False,compression_settings=u.TextureCompressionSettings.TC_MASKS);store(t)
  textures[p.stem.replace('_1k','')]=t
 palette=json.loads((src/'materials.json').read_text())
 mats={}
 for key,opt in palette.items():
  name='M_'+key;path=root+'Materials';m=load(path+'/'+name)
  if not m:m=tools.create_asset(name,path,u.Material,u.MaterialFactoryNew())
  me.delete_all_material_expressions(m)
  def node(cls,x,y,**props):return put(me.create_material_expression(m,cls,x,y),**props)
  def rgb(value,y):
   r,g,b=[(c/255)**2.2 for c in bytes.fromhex(value)]
   return node(u.MaterialExpressionConstant3Vector,-760,y,constant=u.LinearColor(r,g,b,1))
  def number(v,y):return node(u.MaterialExpressionConstant,-480,y,r=float(v))
  def wire(n,k,output=''):
   if not me.connect_material_property(n,output,getattr(u.MaterialProperty,'MP_'+k)):raise RuntimeError(key+' '+k)
  def product(l,r,y):
   result=node(u.MaterialExpressionMultiply,-275,y)
   me.connect_material_expressions(l,'',result,'A');me.connect_material_expressions(r,'',result,'B');return result
  c,rough,metal,image,emission=opt+[0]*(5-len(opt))
  color=rgb(c,-290)
  if image:
   def sample(s,i,st='COLOR'):
    return node(u.MaterialExpressionTextureSample,-820,i,texture=textures[image+s],sampler_type=getattr(u.MaterialSamplerType,'SAMPLERTYPE_'+st))
   diff=sample('_diff',-640)
   if image in ['grey_plaster','asphalt_02','grass_ground','wood_table_001','marble_01','anti_skid_tiles']:
    color=product(diff,product(color,number({'grey_plaster':3.02,'asphalt_02':12.2,'grass_ground':6.7,'wood_table_001':11.8,'marble_01':1.8,'anti_skid_tiles':3.78}[image],-100),-410),-220)
   else:color=diff
   for suffix in ['_nor_dx','_nor_gl']:
    if image+suffix in textures:wire(sample(suffix,490,'NORMAL'),'NORMAL')
   if image+'_arm' in textures:
    mask=sample('_arm',138,'MASKS');wire(mask,'AMBIENT_OCCLUSION','R');wire(mask,'ROUGHNESS','G')
   else:wire(number(rough,210),'ROUGHNESS')
  else:wire(number(rough,210),'ROUGHNESS')
  if key in ['tree_small_02_leaves','shrub_01','tree_small_02_branches','Hair','Brow']:put(m,two_sided=True)
  wire(color,'BASE_COLOR');wire(number(metal,80),'METALLIC')
  if emission:wire(product(rgb(c,734),number(emission,832),680),'EMISSIVE_COLOR')
  me.recompile_material(m);store(m);mats[key]=m
 static=u.get_editor_subsystem(u.StaticMeshEditorSubsystem)
 for p in (src/'Meshes').glob('SM_*.fbx'):
  m=load(root+'Meshes/'+p.stem)
  if not m:raise RuntimeError('Missing '+str(p))
  for i,slot in enumerate(m.get_editor_property('static_materials')):
   k=str(slot.get_editor_property('material_slot_name'))
   m.set_material(i,mats[k])
  if p.stem not in ['SM_Grove','SM_Hedge','SM_Water','SM_Lines']:
   put(m.get_editor_property('body_setup'),collision_trace_flag=u.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
  store(m)
  u.log('TOWN mesh '+p.stem+' '+str(m.get_bounds().box_extent))
 u.log('TOWN materials '+str(len(mats))+' textures '+str(len(textures)))
if __name__=='__main__':run()
