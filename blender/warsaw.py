"""blender -b -P blender/warsaw.py -- <name> [preview.png]   (after pipeline/warsaw.py)"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, style
from mathutils import Vector

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[sys.argv.index("--") + 1:]
data = json.load(open(f"{root}/pipeline/cache/warsaw_mesh.json"))
style.reset()
def add(name):
    for part, (v, c) in data[name].items():
        if v: style.mesh(f"{name}_{part}", v, c, part)
add(args[0]); style.export(f"{root}/public/models/{args[0]}.glb")
if len(args) > 1:
    if args[0] != "old_town": add("old_town")
    s = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=3000, location=(0, 0, -0.05))
    g = bpy.data.materials.new("g"); g.use_nodes = True; g.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.72, .7, .62, 1)
    bpy.context.object.data.materials.append(g)
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(48), 0, math.radians(-35))); bpy.context.object.data.energy = 3.4; bpy.context.object.data.angle = 0.05
    w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.62, .76, .9, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .8; s.world = w
    eye, look = Vector((-190, -190, 135)), Vector((-12, 5, 10))
    bpy.ops.object.camera_add(location=eye, rotation=(look - eye).to_track_quat("-Z", "Y").to_euler()); s.camera = bpy.context.object; s.camera.data.lens = 40; s.camera.data.clip_end = 5000
    s.render.engine = "CYCLES"; s.cycles.samples = 24; s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = 1100, 720; s.view_settings.view_transform = "Standard"
    s.render.filepath = args[1]; bpy.ops.render.render(write_still=True)
