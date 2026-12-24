"""Place the native level from the exact same building IDs and paths as the web game."""
import unreal as u,random,json,math,os
from pathlib import Path
from assets import a,put,load,base,root,src
V=u.Vector
rot=lambda yaw=0,pitch=0:u.Rotator(roll=0,pitch=pitch,yaw=yaw)
def loc(x,y,h):return V((x-710)*100,(y-540)*100,h*100)
e=u.get_editor_subsystem(u.LevelEditorSubsystem)
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
data=json.loads((src/'plan.json').read_text())
rng=random.Random(700156)
stats={};meshes={}
def spawn(cls,x,y,z,yaw=0,pitch=0):
 obj=actors.spawn_actor_from_class(cls,loc(x,y,z),rot(yaw,pitch))
 if not obj:raise RuntimeError(str(cls))
 return obj
def place(name,x,y,z=0,yaw=0,size=(1,1,1),label=None,group=None,limit=0):
 if name not in meshes:
  meshes[name]=load(root+'Meshes/SM_'+name)
  if not meshes[name]:raise RuntimeError('Missing mesh '+name)
 stats[name]=stats.get(name,0)+1
 o=spawn(u.StaticMeshActor,x,y,z,yaw)
 sm=o.static_mesh_component
 sm.set_static_mesh(meshes[name])
 if limit:put(sm,ld_max_draw_distance=float(limit*100))
 if name in ['Grove','Hedge','Water']:sm.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
 if name in ['Grass','Ground','Water','Streets']:put(sm,cast_shadow=False)
 o.set_actor_scale3d(V(*size))
 if label:o.set_actor_label(label)
 o.set_folder_path('New Town/'+(group or name))
 return o
def tree(x,y,scale=1.55):
 h=rng.uniform(.83,1.15)*scale
 place('Grove',x,y,-.055,rng.randrange(360),(h*1.16,h*1.16,h),limit=154)
def lamps(x,y,yaw,on=True):
 place('Lamp',x,y,.12,yaw,limit=125)
 if on:light(x,y,3.55,3.5,7.2)
def light(x,y,z,intensity,radius):
 o=spawn(u.PointLight,x,y,z);c=o.get_component_by_class(u.PointLightComponent)
 c.set_mobility(u.ComponentMobility.MOVABLE);c.set_intensity(intensity)
 c.set_light_color(u.LinearColor(1,.63,.34,1))
 put(c,attenuation_radius=radius*100,cast_shadows=False,source_radius=12.0)
 o.set_folder_path('Lighting/Practical')
def level():
 target=root+'Shukhobrishti'
 if a.does_asset_exist(target):raise RuntimeError('Existing authored map. Rename it in Content Browser before regenerating.')
 if not e.new_level(target):raise RuntimeError('Could not create map')
 for name in ['Ground','Streets','Water']:place(name,710,540)
 place('Bridge',711,599)
 spawn(u.PlayerStart,1178,586,1.4,-90).set_actor_label('Welcome to C Gate')
 sun=spawn(u.DirectionalLight,710,543,82,-55,-32)
 c=sun.get_component_by_class(u.DirectionalLightComponent)
 c.set_mobility(u.ComponentMobility.MOVABLE)
 put(c,atmosphere_sun_light=True,light_source_angle=1.38)
 c.set_intensity(9);c.set_light_color(u.LinearColor(1,.91,.78,1))
 sky=spawn(u.SkyAtmosphere,710,540,0)
 fill=spawn(u.SkyLight,710,540,20).get_component_by_class(u.SkyLightComponent)
 fill.set_mobility(u.ComponentMobility.MOVABLE);put(fill,real_time_capture=True);fill.set_intensity(1.23)
 fog=spawn(u.ExponentialHeightFog,710,550,2)
 fc=fog.get_component_by_class(u.ExponentialHeightFogComponent)
 put(fc,fog_density=.016,fog_height_falloff=.215,start_distance=2300.)
 pp=spawn(u.PostProcessVolume,718,541,6)
 put(pp,unbound=True);post=pp.get_editor_property('settings')
 for key,val in [('bloom_intensity',.32),('vignette_intensity',.23),('auto_exposure_bias',.25),('motion_blur_amount',.12),('film_grain_intensity',0.)]:
  if hasattr(post,'override_'+key):
   post.set_editor_property('override_'+key,True);post.set_editor_property(key,val)
 put(pp,settings=post)
 for o in [sun,sky,fog,pp]:o.set_folder_path('Lighting')
 for item in data['buildings']:
  t=item['t'];name=['Spandan','Sparsh','Spriha','Club','Club'][t];x,y=item['x'],item['z'];angle=math.degrees(item['a'])
  size=(item['w']/[15.3,30,40,38,38][t],item['d']/[14,22,22,32,32][t],1)
  o=place(name,x,y,.01,angle,size,item['name'],'Blocks/'+name,limit=460)
  if t<3:put(o,tags=[u.Name('Residence'),u.Name(name),u.Name(item['name'])])
  if t==2 and 750<x<872 and y in [317,369]:
   side=1 if y<343 else -1
   for k in [-12,12]:
    place('GT',x+k,y+side*7.31,.166,180 if side<0 else 0,limit=60)
 u.log('TOWN placed footprints '+str(stats))
 # Fully furnished, enclosed room sets above the street. Exterior entrance
 # anchors stay at street level so returning preserves the selected block.
 for i,x in enumerate([600,710,820],1):
  place('Home'+str(i),x,551,80,label=str(i)+' BHK',group='Apartments',limit=38)
  for rm in data['homes'][i-1]['areas']:
   if rm['name'] not in ('Passage','Balcony'):light(x+rm['x'],551+rm['z'],82.96,235,5.2)
 for j in range(2):
  for i,name in enumerate(['Chai','Fresh','Pharmacy']):
   x=1170+8*i;y=571+26*j;place(name,x,y,.105,j*180,label=name+' '+str(j+1),group='C Gate')
   light(x,y,3.53,64,6)
 for i in range(8):
  for side in [-1,1]:
   y=568+i*4.58
   tree(1181+side*18,y,rng.uniform(1.42,2.08))
   if i%2==1:lamps(1181+side*15.5,y,90*side)
   if i in [2,5]:place('Seat',1181+side*14.7,y,.107,90*side)
 for i in range(4):place('GT',1194,574+i*5.6,.125,81+3*i,limit=85)
 for x in range(1169,1186,4):
  for y in (581,589):
   if x not in [1177,1181]:place('Hedge',x,y,.09,rng.choice([0,180]),(1.58,2,1.74),limit=64)
 for x in [1168,1188]:
  for y in [581,589]:lamps(x,y,90)
 for x in range(749,880,8):
  for s in [-1,1]:
   tree(x,343+s*6.39,1.89)
   if (x-749)%16==0:lamps(x+2,343+s*4.5,90*s,(x-749)%32==0)
   if (x-749)%24==0:place('Seat',x+4,343+s*4.1,.164,180 if s>0 else 0)
 for x in range(552,855,9):
  if abs(x-711)<4:continue
  for path,s in [('north',-1),('south',1)]:
   y=min(data[path],key=lambda p:abs(p[0]-x))[1]
   tree(x,y+3.46*s,1.57)
   if (x-552)%18==0:place('Seat',x+2,y+1.51*s,.181,180 if s>0 else 0)
   if (x-552)%27==0:lamps(x-1.76,y+1.53*s,45*s)
 for s in [-1,1]:
  for i in range(6):lamps(711+2.19*s,579+i*8,90*s)
  for j in range(7): tree(711+5*s,554+j*4,1.39)
 for x in range(102,1324,11):
  if min(abs(x-i) for i in data['crossings'])<13:continue
  tree(x,420,1.4)
  for s in [-1,1]:
   if (x-102)%22==0:lamps(x,420+s*20.57,90*s,abs(x-710)<80)
   if 580<x<1030:tree(x,420+s*23.56,2.11)
 for x,y,z,yaw,pitch,title in [(1178,586,2,-90,0,'Market'),(711,570,3,90,-4,'Bridge'),(863,343,1.9,180,0,'Spriha'),(715,439,1.32,-18,0,'Boulevard')]:
  cam=spawn(u.CineCameraActor,x,y,z,yaw,pitch);cam.set_actor_label(title+' camera');cam.set_folder_path('Cinema')
  cam.get_cine_camera_component().set_editor_property('current_focal_length',30.)
 if not e.save_current_level():raise RuntimeError('Map failed to save')
 u.log('TOWN level saved '+json.dumps(stats))
 (base/'Saved'/'counts.json').write_text(json.dumps(stats,indent=1))
if __name__=='__main__':level()
