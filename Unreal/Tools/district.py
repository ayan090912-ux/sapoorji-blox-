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
 if on:light(x,y,3.55,.42,6.9)
def light(x,y,z,intensity,radius):
 o=spawn(u.PointLight,x,y,z);c=o.get_component_by_class(u.PointLightComponent)
 c.set_mobility(u.ComponentMobility.MOVABLE);c.set_intensity(intensity)
 c.set_light_color(u.LinearColor(1,.63,.34,1))
 put(c,attenuation_radius=radius*100,cast_shadows=False,source_radius=12.0)
 o.set_folder_path('Lighting/Practical')
def approach():
 # Separate stalls from the gardens using trees, bike rails, seats and small parking bays.
 local=random.Random(135)
 for x in [1228,1209]:
  for i in range(10):
   y=851+i*6.42+local.uniform(-1.8,1.8)
   tree(x+local.uniform(-2.5,2.5),y,local.uniform(1.69,2.41))
 for x,y,yaw in [(1230,877,-75),(1230,891,-86),(1254,861,77),(1347,870,3),(1354,869,-16),(1281,884,175)]:
  place('GT',x,y,.167 if 1340<x<1364 else .04,yaw,limit=101,group='Street parking')
 for y in [873,888]:
  place('Seat',1241,y,.16,90,group='Tea garden')
  lamps(1243,y,45)
  place('Cart',1247,y,.16,90 if y<881 else -90,group='Tea garden')
 for i in range(8):
  tree(1338,861+5*i,1.7) if i not in [4,6,7] else None
  tree(1398,862+6*i,1.96)
 for x in [1201,1223,1246,1271,1322,1352,1381]:
  for s in range(3):tree(x+6*s,925+local.uniform(-3,3),2.27)
 for i in range(12):
  for y in [850,928]:tree(1236+12*i,y,2.09)
 for x in [1169,1187]:
  tree(x,593,1.88)
  place('Seat',x,589,.12,180,group='C Gate')
 for x,y,yaw in [(1169,582,24),(1186,591,134),(1251,886,15),(1357,872,87),(610,542,180)]:
  place('Cart',x,y,.16,yaw,group='Street traders')
 for x,y,z,val,r in [(1173.5,573,2.38,8,4.4),(1182.5,573,2.38,9,4.4),(1246,881,2.06,6,3.4),(602,553,4.17,8,5.3)]:
  light(x,y,z,val,r)
 for y in [876,881,886]:
  for x in [1364.7,1370.7]:
   light(x,y,2.77,35,5.24)
 for x,y,h in [(1178,584,2),(1351,881,2),(1252,881,2),(602,544,1.9)]:
  c=spawn(u.CineCameraActor,x,y,h,-90 if x==1178 else 90 if x==602 else 180 if x==1252 else 0)
  c.set_folder_path('Cinema/Tea run')
  c.get_cine_camera_component().set_editor_property('current_focal_length',22.)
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
 put(c,atmosphere_sun_light=True,light_source_angle=2.2)
 c.set_intensity(6.4);c.set_light_color(u.LinearColor(1,.96,.896,1))
 sky=spawn(u.SkyAtmosphere,710,540,0)
 fill=spawn(u.SkyLight,710,540,20).get_component_by_class(u.SkyLightComponent)
 fill.set_mobility(u.ComponentMobility.MOVABLE);put(fill,real_time_capture=True);fill.set_intensity(1.84)
 fog=spawn(u.ExponentialHeightFog,710,550,2)
 fc=fog.get_component_by_class(u.ExponentialHeightFogComponent)
 put(fc,fog_density=.0075,fog_height_falloff=.215,start_distance=2300.)
 pp=spawn(u.PostProcessVolume,718,541,6)
 put(pp,unbound=True);post=pp.get_editor_property('settings')
 for key,val in [('bloom_intensity',.086),('vignette_intensity',.095),('auto_exposure_bias',-.49),('motion_blur_amount',0.),
                  ('auto_exposure_speed_up',2.7),('auto_exposure_speed_down',2.2),('auto_exposure_low_percent',55.),('auto_exposure_high_percent',91.),
                  ('local_exposure_highlight_contrast_scale',.70),('local_exposure_shadow_contrast_scale',.69),('local_exposure_detail_strength',.88),('local_exposure_blurred_luminance_blend',.65),('film_grain_intensity',0.)]:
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
   if rm['name'] not in ('Passage','Balcony'):light(x+rm['x'],551+rm['z'],82.9,69,5.5)
 # Shop names and plaza references are documented in the project guide.
 place('Nitu',1173.47,571,.103,label='Nitu Grocery',group='C Gate')
 place('Amrit',1182.5,571,.103,label='Amrit Sudha',group='C Gate')
 place('CGate',1178,596,.097,180,group='C Gate')
 for x in [1173.47,1182.5]:
  light(x,572,2.96,16,4.8)
  light(x,575,2.51,5,4.4)
 for i in range(8):
  for side in [-1,1]:
   y=568+i*4.58
   tree(1178+side*17,y,rng.uniform(1.44,2.2))
   if i%2==1:lamps(1178+side*14.5,y,90*side)
   if i in [2,5]:place('Seat',1178+side*13.4,y,.107,90*side)
 for i in range(3):place('GT',1190,575+i*6,.118,81+3*i,limit=108)
 place('Cart',1168,577,.113,-25,group='C Gate')
 place('Cart',1186,578,.113,25,group='C Gate')
 # The public J Block pin is by the row facing the pond. Keep the path open at x=602.
 place('JGate',602,555,.148,180,(.91,1,1),label='J Gate',group='J Gate')
 place('Forecourt',602,547,.025,0,(1,.703,1),group='J Gate')
 for x in [587,617]:
  for y in [543,547,551]:tree(x,y,1.63)
  lamps(x+(1 if x==587 else -1)*2,550,0)
  place('Seat',x+(1 if x==587 else -1)*3,544,.16,90,group='J Gate')
 place('Cart',612,551,.169,180,group='J Gate')
 # DLF plaza on the outer road. Approximate alignment in the plan coordinate system.
 place('Plaza',1373,881,.021,90,label="Spencer's at DLF New Town Heights",group='New Town Heights')
 place('HighStreet',1315,894,0,group='New Town Heights')
 place('HighStreet',1293,827,0,90,(1.09,1,1),group='New Town Heights')
 for x in [1246,1352]:place('Forecourt',x,881,.028,90,group='New Town Heights')
 place('Jahangir',1244,881,.162,-90,label='Jahangir Tea Stall',group='New Town Heights')
 light(1245.8,881,2.25,6.4,3.78)
 for y in [868,874,881,888,894]:
  for x in [1367,1374]:light(x,y,3.81,24,6.78)
 for x in [1246,1352]:
  for xx in [x-5,x,x+5]:tree(xx,866,1.95)
  for y in [869,889]:lamps(x+7,y,0)
 for x in range(1277,1372,9):
  tree(x,906,2.19)
  if x%2:lamps(x,902,90)
 for x in (1284,1322,1360):place('GT',x,900.95,.206,90,limit=115)
 for y in [873,887]:place('Seat',1344,y,.167,90)
 for y in range(777,883,12):
  tree(1281,y,1.84);lamps(1300,y,90)
 for x in [1276,1309,1324,1337]:
  place('Seat',x,885,.016,0)
  tree(x-1,873,2.02);tree(x+4,873,1.8)
 for x in [1167,1187]:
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
 approach()
 if not e.save_current_level():raise RuntimeError('Map failed to save')
 u.log('TOWN level saved '+json.dumps(stats))
 (base/'Saved'/'counts.json').write_text(json.dumps(stats,indent=1))
if __name__=='__main__':level()
