import bpy,sys
from mathutils import Vector
from pathlib import Path
s=bpy.context.scene;c=s.camera;s.cycles.use_denoising=False
def view(name,o,d,lens,w,h,samples):
 c.location=o;c.rotation_euler=(Vector(d)-Vector(o)).to_track_quat('-Z','Y').to_euler()
 c.data.lens=lens;s.render.resolution_x=w;s.render.resolution_y=h;s.cycles.samples=samples
 s.render.filepath=str(Path(bpy.data.filepath).parent/(name+'.png'))
 bpy.ops.render.render(write_still=True)
mode=sys.argv[-1];fast=mode=='test'
if fast or mode=='aerial':view('Amity',(-111,27,179),(163,75,7),49,840 if fast else 1600,546 if fast else 1040,3 if fast else 48)
if mode in ('walk','street'):view('Courtyard',(114,56,1.8),(153,100,11),21,1440 if mode=='walk' else 800,900 if mode=='walk' else 500,36 if mode=='walk' else 4)
if mode=='top':
 c.data.type='ORTHO';c.data.ortho_scale=250
 view('Ortho',(125,125,400),(125,125,0),40,1152,1152,5)
