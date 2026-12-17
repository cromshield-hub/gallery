"""Create a poseable Blender file from the unchanged illustrated GLB and its new pivots."""
from pathlib import Path
import sys
import bpy
from mathutils import Vector
out=Path(sys.argv[-1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/'lee.glb'),merge_vertices=False)
scene=bpy.context.scene
objs=scene.objects
bpy.context.view_layer.update()
names=['hips','spine','chest','neck','head']
parent={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck'}
for side in '01':
 for base,chain in [('chest',['clavicle','shoulder','upperTwist','elbow','forearmRoll','hand']),('hips',['thigh','calf','ankle','toe'])]:
  for part in chain:
   name=part+side
   names.append(name);parent[name]=base;base=name
 for f in ['thumb','index','middle','ring','little']:
  names.append(f+side);parent[f+side]='hand'+side
assert all(name in objs for name in names),[name for name in names if name not in objs]
bones=bpy.data.armatures.new('Rose • ink rig')
rig=bpy.data.objects.new('Rose v1 + Lee',bones)
scene.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
for name in names:
 b=bones.edit_bones.new(name)
 matrix=objs[name].matrix_world.copy()
 q=matrix.to_quaternion()
 b.head=matrix.translation
 length=.094
 if name.startswith(('thumb','index','middle','ring','little')):length=.024
 if name.startswith(('clavicle','upperTwist','forearmRoll')):length=.05
 b.tail=b.head+q@Vector((0,length,0))
 b.align_roll(q@Vector((0,0,1)))
 if parent[name]:b.parent=bones.edit_bones[parent[name]]
bpy.ops.object.mode_set(mode='OBJECT')
bones.display_type='STICK'
saved={}
for o in list(objs):
 if o.type!='MESH':continue
 p=o.parent
 while p and p.name not in names:p=p.parent
 assert p,o.name
 saved[o.name]=o.matrix_world.copy()
 o.parent=rig
 o.parent_type='BONE'
 o.parent_bone=p.name
bpy.context.view_layer.update()
for name,matrix in saved.items():objs[name].matrix_world=matrix
bpy.context.view_layer.update()
def diff(a,b):return max(abs(x-y) for v,w in zip(a,b) for x,y in zip(v,w))
assert max(diff(m,objs[n].matrix_world) for n,m in saved.items())<1e-5
for o in list(objs):
 if o.type=='EMPTY':bpy.data.objects.remove(o,do_unlink=True)
bpy.context.view_layer.update()
for name in names:
 if not name.startswith(('clavicle','upperTwist','forearmRoll','thumb','index','middle','ring','little')):continue
 b=rig.pose.bones[name]
 b.rotation_mode='XYZ'
 b.rotation_euler.x=.18
 bpy.context.view_layer.update()
 assert any(diff(m,objs[n].matrix_world)>.0001 for n,m in saved.items()),name
 b.rotation_euler.x=0
 bpy.context.view_layer.update()
assert max(diff(m,objs[n].matrix_world) for n,m in saved.items())<1e-5
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   sp=area.spaces.active
   sp.overlay.show_overlays=False
   sp.shading.type='MATERIAL'
   sp.region_3d.view_distance=3
   sp.region_3d.view_location=Vector((0,0,.86))
   sp.region_3d.view_rotation=(.70710678,.70710678,0,0)
   sp.region_3d.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Rose-Lee.blend'),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(out/'Rose-Lee.blend'),load_ui=False)
assert len(bpy.data.armatures[0].bones)==len(names)
print('ARMATURE OK',len(names),'bones,',len(saved),'meshes, verified 16 new controls and rest pose.',flush=True)
