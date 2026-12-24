"""Shared look for every model: vertex-coloured, matte, one material per tint strength."""
import bpy

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)

def linear(h):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return [f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)] + [1.0]

def material(name):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.92
    a = m.node_tree.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Col"
    m.node_tree.links.new(a.outputs["Color"], b.inputs["Base Color"])
    return m

def mesh(name, verts, cols, mat):
    seen = {}; idx = [seen.setdefault((tuple(v), c), len(seen)) for v, c in zip(verts, cols)]
    verts, cols = [k[0] for k in seen], [k[1] for k in seen]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], [tuple(idx[i:i + 3]) for i in range(0, len(idx), 3)])
    c = me.color_attributes.new("Col", "BYTE_COLOR", "POINT")
    cache = {h: linear(h) for h in set(cols)}
    c.data.foreach_set("color", [x for h in cols for x in cache[h]])
    me.materials.append(material(mat)); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return o

def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_meshopt_compression_enable=True,
                              export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_yup=True,
                              export_normals=False)  # the app shades flat, so shared corners can be merged
