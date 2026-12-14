# Headless Blender hero render for Receipts.
# Run: /Applications/Blender.app/Contents/MacOS/Blender -b -P docs/render/hero_scene.py
import bpy, bmesh, math, os

OUT = os.path.dirname(os.path.abspath(__file__))
CYAN = (0.37, 0.965, 1.0, 1)
LIME = (0.776, 1.0, 0.239, 1)
MAG = (1.0, 0.2, 0.75, 1)
RED = (1.0, 0.23, 0.36, 1)

def srgb2lin(c):
    return tuple(((x/12.92) if x <= 0.04045 else ((x+0.055)/1.055)**2.4) for x in c[:3]) + (1,)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def emission_mat(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = srgb2lin(color)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], out.inputs[0])
    return m

# ---------- receipt mesh (vertical in XZ plane, facing -Y) ----------
W, H = 1.7, 3.1
nx, ny = 26, 48
bm = bmesh.new()
verts = []
for j in range(ny + 1):
    row = []
    for i in range(nx + 1):
        x = -W/2 + W * i / nx
        z = H * j / ny
        if j == 0:  # torn zig-zag bottom
            z += 0.07 if i % 2 else -0.02
        # curl: paper bows back, top curls toward camera
        t = j / ny
        y = 0.18 * (x / (W/2))**2 - 0.35 * t**3 + 0.05 * math.sin(t * 6.0)
        row.append(bm.verts.new((x, y, z)))
    verts.append(row)
for j in range(ny):
    for i in range(nx):
        bm.faces.new((verts[j][i], verts[j][i+1], verts[j+1][i+1], verts[j+1][i]))
me = bpy.data.meshes.new("Receipt"); bm.to_mesh(me); bm.free()
receipt = bpy.data.objects.new("Receipt", me)
scene.collection.objects.link(receipt)
for p in me.polygons: p.use_smooth = True
receipt.location = (0, 0, 1.25)
receipt.rotation_euler = (math.radians(4), 0, math.radians(-14))
sol = receipt.modifiers.new("thick", "SOLIDIFY"); sol.thickness = 0.008

paper = bpy.data.materials.new("Paper"); paper.use_nodes = True
pn = paper.node_tree.nodes; bsdf = pn["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.92, 0.9, 0.84, 1)
bsdf.inputs["Roughness"].default_value = 0.7
try:
    bsdf.inputs["Emission Color"].default_value = (0.95, 0.93, 0.87, 1)
    bsdf.inputs["Emission Strength"].default_value = 0.35
except Exception as e:
    print("emission input", e)
me.materials.append(paper)

# ---------- text on receipt ----------
def add_text(body, size, z, mat, x=0.0, extrude=0.002, font_bold=False):
    cu = bpy.data.curves.new(body, "FONT"); cu.body = body
    cu.size = size; cu.align_x = "CENTER"; cu.extrude = extrude
    ob = bpy.data.objects.new(body, cu)
    scene.collection.objects.link(ob)
    ob.rotation_euler = (math.radians(90), 0, 0)
    ob.location = (x, -0.03, z)
    ob.data.materials.append(mat)
    ob.parent = receipt
    return ob

ink = bpy.data.materials.new("Ink"); ink.use_nodes = True
ib = ink.node_tree.nodes["Principled BSDF"]
ib.inputs["Base Color"].default_value = (0.02, 0.025, 0.04, 1)
ib.inputs["Roughness"].default_value = 0.9
lime_mat = emission_mat("LimeGlow", LIME, 6.0)
cyan_mat = emission_mat("CyanGlow", CYAN, 5.0)
red_mat = emission_mat("RedGlow", RED, 3.0)

def ty(z):  # follow curl approximately (local coords)
    t = z / H
    return -0.35 * t**3 + 0.05 * math.sin(t * 6.0) - 0.045

texts = [
    ("RECEIPTS", 0.30, 2.62, ink),
    ("PROOF OF CANCELLATION", 0.085, 2.43, ink),
    ("- - - - - - - - - - - - - - - -", 0.09, 2.28, ink),
    ("IRONTEMPLE FITNESS", 0.11, 2.06, ink),
    ("SUMMIT ATHLETIC CLUB", 0.11, 1.88, ink),
    ("STATUS: CANCELLED", 0.14, 1.58, red_mat),
    ("CONF  SA-46229", 0.11, 1.38, ink),
    ("8 STEPS   $0.0053", 0.11, 1.2, ink),
    ("- - - - - - - - - - - - - - - -", 0.09, 1.03, ink),
    ("VERIFIED", 0.30, 0.62, lime_mat),
    ("SHA-256 CHAIN OK", 0.075, 0.42, ink),
]
for body, size, z, mat in texts:
    ob = add_text(body, size, z, mat)
    ob.location = (0, ty(z), z)

# stamp frame around VERIFIED
bpy.ops.mesh.primitive_plane_add(size=1)
fr = bpy.context.active_object
fr.scale = (1.35, 0.42, 1); fr.rotation_euler = (math.radians(90), 0, 0)
fr.location = (0, ty(0.72) - 0.01, 0.72)
wf = fr.modifiers.new("wf", "WIREFRAME"); wf.thickness = 0.025
fr.data.materials.append(lime_mat); fr.parent = receipt

# ---------- holographic rings ----------
def ring(r, minor, mat, z, rot=(90, 0, 0), y=0.6):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=minor,
                                     major_segments=160, minor_segments=12)
    o = bpy.context.active_object
    o.rotation_euler = tuple(math.radians(a) for a in rot)
    o.location = (0, y, z)
    o.data.materials.append(mat)
    return o
ring(2.05, 0.028, lime_mat, 2.75)
ring(2.28, 0.008, emission_mat("LimeSoft", LIME, 3.0), 2.75)
ring(2.6, 0.006, cyan_mat, 2.75, rot=(90, 0, 0), y=0.9)
# tick marks around the halo
tick_mat = emission_mat("Tick", LIME, 4.0)
for k in range(48):
    a = 2 * math.pi * k / 48
    bpy.ops.mesh.primitive_cube_add(size=1)
    c = bpy.context.active_object
    L = 0.14 if k % 4 == 0 else 0.06
    c.scale = (0.012, 0.012, L)
    c.location = (math.sin(a) * 2.42, 0.62, 2.75 + math.cos(a) * 2.42)
    c.rotation_euler = (0, a, 0)
    c.data.materials.append(tick_mat)

# ---------- floor with emissive grid ----------
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 10, 0))
floor = bpy.context.active_object
fm = bpy.data.materials.new("Floor"); fm.use_nodes = True
nt = fm.node_tree; N = nt.nodes; L = nt.links
N.clear()
out = N.new("ShaderNodeOutputMaterial")
pb = N.new("ShaderNodeBsdfPrincipled")
pb.inputs["Base Color"].default_value = (0.004, 0.006, 0.012, 1)
pb.inputs["Metallic"].default_value = 0.6
pb.inputs["Roughness"].default_value = 0.12
tc = N.new("ShaderNodeTexCoord")
sep = N.new("ShaderNodeSeparateXYZ")
L.new(tc.outputs["Object"], sep.inputs[0])
def gridline(sock):
    m = N.new("ShaderNodeMath"); m.operation = "MULTIPLY"; m.inputs[1].default_value = 1.0
    L.new(sock, m.inputs[0])
    f = N.new("ShaderNodeMath"); f.operation = "FRACT"; L.new(m.outputs[0], f.inputs[0])
    s = N.new("ShaderNodeMath"); s.operation = "SUBTRACT"; s.inputs[1].default_value = 0.5
    L.new(f.outputs[0], s.inputs[0])
    a = N.new("ShaderNodeMath"); a.operation = "ABSOLUTE"; L.new(s.outputs[0], a.inputs[0])
    g = N.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; g.inputs[1].default_value = 0.485
    L.new(a.outputs[0], g.inputs[0])
    return g.outputs[0]
mx = N.new("ShaderNodeMath"); mx.operation = "MAXIMUM"
L.new(gridline(sep.outputs[0]), mx.inputs[0]); L.new(gridline(sep.outputs[1]), mx.inputs[1])
# fade with distance from center
ln = N.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"; L.new(tc.outputs["Object"], ln.inputs[0])
fade = N.new("ShaderNodeMapRange"); fade.inputs["From Min"].default_value = 4; fade.inputs["From Max"].default_value = 30
fade.inputs["To Min"].default_value = 1; fade.inputs["To Max"].default_value = 0
L.new(ln.outputs["Value"], fade.inputs["Value"])
mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
L.new(mx.outputs[0], mul.inputs[0]); L.new(fade.outputs[0], mul.inputs[1])
mul2 = N.new("ShaderNodeMath"); mul2.operation = "MULTIPLY"; mul2.inputs[1].default_value = 5.0
L.new(mul.outputs[0], mul2.inputs[0])
em = N.new("ShaderNodeEmission"); em.inputs["Color"].default_value = srgb2lin(CYAN)
L.new(mul2.outputs[0], em.inputs["Strength"])
add = N.new("ShaderNodeAddShader")
L.new(pb.outputs[0], add.inputs[0]); L.new(em.outputs[0], add.inputs[1])
L.new(add.outputs[0], out.inputs[0])
floor.data.materials.append(fm)

# ---------- world ----------
world = bpy.data.worlds.new("World"); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.0015, 0.0025, 0.007, 1)
bg.inputs["Strength"].default_value = 1.0
try:
    vol = world.node_tree.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Density"].default_value = 0.0035
    vol.inputs["Color"].default_value = (0.6, 0.8, 1.0, 1)
    wo = world.node_tree.nodes["World Output"]
    world.node_tree.links.new(vol.outputs[0], wo.inputs["Volume"])
except Exception as e:
    print("world volume", e)

# stars: small emissive spheres far behind
import random; random.seed(7)
star_mat = emission_mat("Star", (0.8, 0.9, 1.0, 1), 6.0)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.03, location=(0, 40, 10))
star = bpy.context.active_object; star.data.materials.append(star_mat)
for _ in range(220):
    s = star.copy(); s.data = star.data
    s.location = (random.uniform(-45, 45), random.uniform(30, 45), random.uniform(3, 30))
    sc = random.uniform(0.5, 2.5); s.scale = (sc, sc, sc)
    scene.collection.objects.link(s)

# ---------- lights ----------
def area(name, color, energy, loc, rot, size=3):
    ld = bpy.data.lights.new(name, "AREA"); ld.color = color[:3]; ld.energy = energy; ld.size = size
    o = bpy.data.objects.new(name, ld); scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = tuple(math.radians(a) for a in rot)
area("RimCyan", CYAN, 900, (-4.5, 2.5, 3.5), (70, 0, -120))
area("RimMagenta", MAG, 900, (4.5, 2.5, 3.0), (70, 0, 120))
area("Key", (0.85, 0.9, 1.0), 220, (1.5, -6, 4.5), (60, 0, 15), size=4)

# ---------- camera ----------
cd = bpy.data.cameras.new("Cam"); cd.lens = 42
cam = bpy.data.objects.new("Cam", cd); scene.collection.objects.link(cam)
cam.location = (0.9, -9.6, 1.5)
tgt = bpy.data.objects.new("Target", None); scene.collection.objects.link(tgt); tgt.location = (0, 0, 2.6)
tr = cam.constraints.new("TRACK_TO"); tr.target = tgt
scene.camera = cam

# ---------- render settings ----------
engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"
ee = scene.eevee
for attr, val in [("taa_render_samples", 32), ("use_raytracing", True), ("use_bloom", True),
                  ("bloom_intensity", 0.08), ("volumetric_tile_size", "8"), ("use_volumetric_shadows", False)]:
    try: setattr(ee, attr, val)
    except Exception as e: print("skip", attr, e)
try:
    ee.ray_tracing_options.resolution_scale = "2"
except Exception as e: print("rt opts", e)
try:
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy"
except Exception as e:
    print("view", e)

# bloom via compositor glare (5.x node-group compositor, fallback to legacy)
def setup_glare():
    try:
        ng = bpy.data.node_groups.new("Comp", "CompositorNodeTree")
        ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        scene.compositing_node_group = ng
        n = ng.nodes
        rl = n.new("CompositorNodeRLayers")
        gl = n.new("CompositorNodeGlare")
        go = n.new("NodeGroupOutput")
        for k, v in [("Type", "Bloom"), ("Quality", "High")]:
            try: gl.inputs[k].default_value = v
            except Exception:
                try: setattr(gl, k.lower().replace(" ", "_"), v.upper())
                except Exception as e: print("glare", k, e)
        for k, v in [("Threshold", 0.8), ("Strength", 0.55), ("Size", 0.7)]:
            try: gl.inputs[k].default_value = v
            except Exception as e: print("glare input", k, e)
        ng.links.new(rl.outputs["Image"], gl.inputs["Image"])
        ng.links.new(gl.outputs[0], go.inputs[0])
        print("glare ok (node group)")
    except Exception as e:
        print("glare setup failed", e)
setup_glare()

def render(path, w, h):
    scene.render.resolution_x = w; scene.render.resolution_y = h
    scene.render.resolution_percentage = 100
    scene.render.filepath = path
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)
    print("wrote", path)

render(os.path.join(OUT, "hero-3d.png"), 1920, 1080)
if os.environ.get("ONLY_HERO") != "1":
    render(os.path.join(OUT, "social-preview.png"), 1280, 640)
