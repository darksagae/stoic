import bpy, math
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def mat(name,color):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); return m
red=mat("Myocardium",(.48,.045,.07)); blue=mat("Right heart",(.12,.23,.48)); gold=mat("Conduction", (1,.65,.06))
def ellipsoid(name,loc,scale,material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale; o.data.materials.append(material)
    for p in o.data.polygons:p.use_smooth=True
    return o
ellipsoid("Left ventricular schematic",(.48,0,-.45),(.85,.65,1.25),red)
ellipsoid("Right ventricular schematic",(-.48,.1,-.3),(.8,.62,.96),blue)
ellipsoid("Right atrial schematic",(-.72,0,.85),(.62,.53,.65),blue)
ellipsoid("Left atrial schematic",(.65,0,.85),(.62,.53,.58),red)
def path(name,points):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=.035
    s=c.splines.new('POLY'); s.points.add(len(points)-1)
    for p,v in zip(s.points,points):p.co=(*v,1)
    o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); c.materials.append(gold); return o
sa=(-1,-.53,1.12); av=(-.15,-.64,.32)
ellipsoid("SA node",sa,(.09,.09,.09),gold); ellipsoid("AV node",av,(.09,.09,.09),gold)
path("Atrial conduction",[sa,(-.7,-.61,.85),av])
path("His bundle",[av,(0,-.7,-.1),(.05,-.65,-1.2)])
path("Right bundle branch",[(0,-.7,-.1),(-.45,-.68,-.7),(-.7,-.45,-.95)])
path("Left bundle branch",[(0,-.7,-.1),(.5,-.7,-.8),(.85,-.48,-.95)])
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3,-8,2.5)); cam=bpy.context.object; aim(cam,(0,0,0)); cam.data.type='ORTHO'; cam.data.ortho_scale=4.8
s=bpy.context.scene; s.camera=cam
for loc,power,size in [((3,-4,5),650,5),((-4,-2,2),400,4),((1,3,4),500,3)]:
    bpy.ops.object.light_add(type='AREA',location=loc); o=bpy.context.object; o.data.energy=power; o.data.shape='DISK'; o.data.size=size; aim(o,(0,0,0))
s.world.color=(.12,.12,.12); s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.use_denoising=False; s.cycles.samples=32
s.render.resolution_x=1280; s.render.resolution_y=720; s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'; s.render.filepath='/out/heart.png'
bpy.ops.wm.save_as_mainfile(filepath='/out/heart.blend')
bpy.ops.render.render(write_still=True)
