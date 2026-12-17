"""Re-open the saved master independently, check its editable parts and render the profile."""
import bpy, sys, os
from pathlib import Path
from mathutils import Vector

out=Path(sys.argv[-1]).resolve()
for name in ['rose','ruby']:
 bpy.ops.wm.open_mainfile(filepath=str(out/(name+'.blend')),load_ui=False)
 scene=bpy.context.scene
 assert all(scene.objects.get(k) for k in ['Spine','Head','Grip.L','Grip.R','Hand.L','Hand.R'])
 curves=[o for o in scene.objects if o.type=='CURVE']
 assert len(curves)>15
 if name=='rose':
  assert len([o for o in scene.objects if o.name.startswith('Lee • rectangular')])==2
  assert len([o for o in curves if o.name.startswith('Lee • engraving')])>=10
 print(name,len(scene.objects),'objects',len(curves),'editable strokes',flush=True)
 cam=scene.camera
 cam.location=(-4,0,.91)
 cam.rotation_quaternion=(Vector((0,0,.88))-cam.location).to_track_quat('-Z','Y')
 scene.render.resolution_x=720;scene.render.resolution_y=960
 scene.render.filepath=str(out/(name+'-side.png'))
 bpy.ops.render.render(write_still=True)
 if name=='ruby':
  cam.location=(0,-4,1.24)
  cam.rotation_quaternion=(Vector((0,0,.872))-cam.location).to_track_quat('-Z','Y')
  cam.data.ortho_scale=.92
  scene.render.filepath=str(out/'ruby-coat.png')
  bpy.ops.render.render(write_still=True)
print('Masters verified',flush=True)
