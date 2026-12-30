"""NEURAL NITRO | Blender 5.3, metres, +Y longitudinal, Z up."""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi
root=Path(__file__).resolve().parent
out=root.parent.parent/'central'/'patna'
out.mkdir(parents=True,exist_ok=True)
inventory={}
ink=0x253034
steel=0x72858b
buff=0xe9d9b8
concrete=0xaaa597
ivory=0xf5f1db
glass=0x244353
red=0xb03e2a
ochre=0xe39830
wood=0x804628
green=0x167565
def begin(group):
    global library,mats
    library=group
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    mats={}
    for key,r,m in [('Masonry',.81,0),('Galvanised',.38,.58),('Glass',.16,.32),('Paint',.49,.08)]:
        mat=bpy.data.materials.new(key)
        mat.use_nodes=True
        tree=mat.node_tree
        shader=tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value=r
        shader.inputs['Metallic'].default_value=m
        colors=tree.nodes.new('ShaderNodeVertexColor')
        colors.layer_name='Tint'
        colors.location=(-550,320)
        tree.links.new(colors.outputs['Color'],shader.inputs['Base Color'])
        mats[key]=mat
def start(name):
    global verts,polys,colors,asset,group
    asset=name
    verts=[];polys=[];colors=[]
    group=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
def face(c,points):
    polys.append(tuple(range(len(verts),len(verts)+len(points))))
    verts.extend(points);colors.append(c)
def beam(c,a,b,w,d=None,n=4):
    a,b=Vector(a),Vector(b)
    v=(b-a).normalized()
    x=v.cross(Vector((0,0,1) if abs(v.z)<.96 else (0,1,0))).normalized()
    y=v.cross(x)
    uv=[(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [(cos(2*pi*i/n),sin(2*pi*i/n)) for i in range(n)]
    ring=[x*(w*u/2)+y*((d or w)*t/2) for u,t in uv]
    face(c,[a+k for k in reversed(ring)])
    face(c,[b+k for k in ring])
    for i,k in enumerate(ring):
        j=ring[i-1]
        face(c,[a+j,a+k,b+k,b+j])
def box(c,x,y,z,w,d,h):
    beam(c,(x,y,z-h/2),(x,y,z+h/2),w,d)
def finish(proxy=None):
    mesh=bpy.data.meshes.new(asset)
    mesh.from_pydata(verts,[],polys);mesh.update()
    obj=bpy.data.objects.new(asset,mesh)
    group.objects.link(obj)
    for mat in mats.values():mesh.materials.append(mat)
    tint=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
    uv=mesh.uv_layers.new(name='Metres')
    for p,c in zip(mesh.polygons,colors):
        p.material_index=2 if c==glass else 1 if c in (steel,ink) else 0 if c in (concrete,buff) else 3
        color=tuple(((c>>j&255)/255)**2.2 for j in (16,8,0))+(1,)
        x=(Vector(verts[p.vertices[1]])-Vector(verts[p.vertices[0]])).normalized()
        y=p.normal.cross(x)
        for i in p.loop_indices:
            v=mesh.vertices[mesh.loops[i].vertex_index].co
            uv.data[i].uv=(v.dot(x)/4,v.dot(y)/4)
            tint.data[i].color=color
    if proxy:
        bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,proxy[2]/2))
        body=bpy.context.object
        body.name='COL_'+asset
        body.dimensions=proxy
        body.display_type='WIRE';body.hide_render=True
        bpy.context.scene.collection.objects.unlink(body);group.objects.link(body)
    inventory[asset]=dict(library=library,triangles=sum(len(f)-2 for f in polys),proxy=proxy)
def save():
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.context.scene.objects:
        if not o.name.startswith('COL_'):o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/(library+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_vertex_color='MATERIAL')
    for i,g in enumerate(bpy.data.collections):g.hide_viewport=i>0
    bpy.ops.wm.save_as_mainfile(filepath=str(root/(library+'.blend')),compress=True)

begin('river')
for name,length,width,color in [('Dinghy',8,1.85,wood),('Launch',13,3.4,green),('Tour',17,4.5,red),('Barge',24,6,ink),('Cruise',34,8,ivory)]:
    start(name)
    L,W=length/2,width/2
    sections=[(-1,.66),(-.83,.96),(-.55,1),(.56,1),(.81,.79),(.94,.42),(1,.025)]
    def hull(y,w):
        k=.35*abs(y)**5
        return [Vector((u*W*w,y*L,z+k)) for u,z in [(-1,.7),(-.96,.38),(-.72,-.48),(.72,-.48),(.96,.38),(1,.7)]]
    rings=[hull(*s) for s in sections]
    for a,b in zip(rings,rings[1:]):
        for j in range(5):face(color if j in [0,4] else 0x572b20,[a[j],a[j+1],b[j+1],b[j]])
        face(0xad7744,[a[0],a[-1],b[-1],b[0]])
        for i in [0,-1]:
            beam(ochre,a[i],b[i],.11)
            if name=='Cruise':
                beam(steel,a[i]+Vector((0,0,1)),b[i]+Vector((0,0,1)),.065)
                beam(steel,a[i],a[i]+Vector((0,0,1)),.065)
    face(wood,rings[0][::-1]);face(wood,rings[-1])
    if name=='Dinghy':
        for y in range(-3,3):box(buff,0,y,.84,1.62,.23,.1)
        beam(wood,(-1.55,-2,.5),(1.52,1.6,1),.09)
    elif name=='Barge':
        for y in range(-6,7,3):box(red if y%2 else green,0,y,1.61,5,2.93,1.8)
        box(buff,0,-9,2,4,2,2.7);box(glass,0,-9,2.75,4.1,2.1,.58)
    else:
        levels=2 if name=='Cruise' else 1
        for j in range(levels):
            h=.75+j*2.56
            box(ivory,0,0,h+.52,width*.81,1.37*L,1.08)
            box(glass,0,0,h+1.64,width*.79,1.35*L,1.2)
            for side in [-1,1]:
                for i in range(-int(L*.66),int(L*.66)+1,2):
                    box(ivory,side*W*.8,i,h+1.62,.13,.13,1.45)
                    box(steel,side*W*.96,i,h+.56,.05,.05,1.1)
                for k in [.52,1.1]:box(steel,side*W*.96,0,h+k,.06,L*1.42,.06)
            box(red if j or levels==1 else ivory,0,0,h+2.35,width*.96,L*1.54,.25)
            box(ochre,0,0,h+.22,width*.84,L*1.38,.14)
        z=levels*2.56+.75
        box(ivory,0,L*.36,z+.31,width*.52,2,.62)
        beam(steel,(0,0,z),(0,0,z+2.1),.1)
        box(ink,0,0,z+1.73,1.55,.14,.22)
        if levels==2:
            for s in [-1,1]:
                for i in [-9,-4,1,6]:beam(ochre,(s*3.85,i,2),(s*4,i,2),.71,n=16)
    finish()
start('Jetty')
for i in range(44):box(wood if i%4 else 0xa16c41,0,i*.36,.05,4,.348,.18)
for s in [-1,1]:
    box(ink,s*1.72,7.7,-.23,.25,16,.41)
    for j in range(6):beam(steel,(s*1.82,j*3,-3),(s*1.82,j*3,1),.19,n=10)
    box(steel,s*1.82,6,1,.09,12,.07)
finish()
save()

begin('setu')
for detail in [True,False]:
    start('Truss' if detail else 'TrussFar')
    step=123/12
    box(concrete,0,0,19.36,13,123,1.12)
    box(ink,0,0,5.37,11,123,.64)
    for s in [-1,1]:
        x=s*5.36
        box(steel,x,0,6,.73,123,.94)
        box(steel,x,0,18.26,.84,123,1.13)
        for i in range(12):
            a=i*step-61.5;b=a+step
            box(steel,x,a,12.2,.51,.54,12.1)
            h,H=(6,18.26) if i<6 else (18.26,6)
            beam(steel,(x,a,h),(x,b,H),.54,.61)
            if detail:
                beam(ink,(x+s*.33,a,h),(x+s*.33,b,H),.32,.095)
                for k in [6.46,17.82]:
                    box(steel,x+s*.3,a,k,.17,1.36,1.2)
                    for j in [-.39,.39]:
                        beam(ink,(x+s*.39,a+j,k),(x+s*.46,a+j,k),.13,n=6)
                beam(ink,(x,a,17.96),(-x,b,17.96),.21)
                beam(steel,(x,a,6),(-x,b,6),.17)
                box(steel,0,a,17.72,10.8,.4,.68)
        if detail:
            box(ink,s*2.34,0,12.4,.041,123,.054)
            box(steel,s*2.34,0,13.5,.043,123,.043)
            for k in [-41,0,41]:
                box(steel,s*2.34,k,15.18,.108,.108,5.46)
                box(ink,s*2.34,k,12.92,.03,.03,1.14)
            for j in range(180):box(0x796b58,s*2.34,(j+.5)*123/180-61.5,5.85,2.79,.24,.28)
        for k in [-.838,.838]:
            box(steel,s*2.34+k,0,6.145,.117,123,.31)
        for k in [-1,1]:
            box(ink,x,k*60.6,4.68,1.37,1.58,.76)
            box(steel,x,k*60.6,4.34,1.54,1.8,.19)
    finish()
start('Caisson')
beam(concrete,(0,0,-9),(0,0,-.4),10.2,7.9,24)
beam(concrete,(0,0,-.4),(0,0,3.38),9.6,7,24)
box(concrete,0,0,3.7,13.1,5.2,1.12)
box(0x82796c,0,0,.07,10,6.3,.35)
finish()
for name,c in [('Coach',red),('Cab',ivory),('Metro',0xd4d5cf)]:
    start(name)
    box(ink,0,0,.84,2.93,21.7,.55)
    box(c,0,0,2.31,3.16,21.82,2.66)
    box(steel,0,0,3.71,3.18,21.96,.23)
    box(steel,0,0,3.91,2.64,21.68,.22)
    for s in [-1,1]:
        box(ink,0,s*10.99,2.07,1.22,.42,2.42)
        box(green if name=='Metro' else ochre,s*1.59,0,1.88,.045,21.8,.19)
        for i in range(-7,8):
            if name=='Cab' and abs(i)<6:
                box(steel,s*1.6,i*1.39,2.55,.08,.98,1.12)
                for j in range(5):box(ink,s*1.65,i*1.39,2.15+j*.19,.035,.95,.07)
            else:
                box(ink,s*1.6,i*1.39,2.62,.057,1.13,.94)
                box(glass,s*1.64,i*1.39,2.62,.035,1.01,.78)
        for k in [-1,1]:
            box(steel,s*1.59,k*9,2.25,.11,1.18,2.5)
            box(glass,s*1.65,k*9,2.65,.04,.71,.83)
            box(ink,s*1.22,k*7.52,.52,.32,3.22,.47)
            for d in [-1,1]:beam(ink,(s*.76,k*7.52+d,.46),(s*.93,k*7.52+d,.46),.92,n=12)
        if name!='Coach':
            box(glass,s*.74,10.988,2.65,1.32,.23,1.18)
            box(ochre,s*1.02,11,1.36,.42,.22,.28)
            box(red,0,10.96,1.95,3.1,.27,.32)
    for k in [-5,4]:box(steel,0,k,4.13,1.81,2.2,.38)
    if name=='Cab':
        beam(ink,(0,2,4),(0,4,5.18),.09)
        beam(ink,(0,4,5.18),(0,2,6.08),.09)
        box(steel,0,2,6.08,1.36,.16,.09)
    finish()
save()

begin('districts')
def arcade(x,y,z,r,width,c):
    for i in range(20):
        a=i*pi/20;b=a+pi/20
        beam(c,(x+cos(a)*r,y,z+sin(a)*r),(x+cos(b)*r,y,z+sin(b)*r),width)
def facade(w,h,d,c,floors,bays):
    box(c,0,0,h/2,w,d,h)
    pitch=h/floors
    for j in range(floors):
        y=j*pitch
        for side in [-1,1]:
            box(glass,0,side*d*.5,y+pitch*.53,w-.9,.17,pitch*.56)
            box(buff,0,side*(d*.5+.35),y+pitch*.9,w+.6,.95,.23)
            for i in range(bays+1):
                box(c,w*(i/bays-.5),side*(d*.5+.23),y+pitch*.46,.49,.58,pitch*.9)
        box(glass,0,0,y+pitch*.54,w+.12,d*.72,pitch*.46)
    box(buff,0,0,h+.25,w+1,d+1,.51)
    box(concrete,0,0,h+1.12,w*.48,d*.62,2)
start('Junction')
facade(95,13,18,0xcd733e,3,19)
for i in range(-7,8):
    x=i*6.35
    box(ivory,x,-10,4.2,.87,2.38,8.4)
    if i<7:arcade(x+3.175,-10.45,5.25,3.16,.65,ivory)
box(red,0,-10.94,9.9,98,1.2,2.66)
box(ochre,0,-11.6,11.38,99,1.45,.3)
box(0xc45932,0,0,10.5,16,23.4,21)
box(ivory,0,0,21,17,24,.71)
for s in [-1,1]:
    box(ivory,s*6.83,-11.87,10.2,.96,.85,20.45)
    for j in range(3):box(buff,s*6.83,-11.88,18.6+j*.59,1.6,1,.27)
box(ink,0,-11.9,4.1,10,.25,8)
arcade(0,-12.1,4.52,5.35,.95,buff)
beam(ink,(0,-11.7,15.28),(0,-12.25,15.28),6,n=48)
beam(ivory,(0,-12.25,15.28),(0,-12.38,15.28),5.53,n=48)
for i in range(12):
    a=i*pi/6
    box(ink,2.4*cos(a),-12.43,15.28+2.4*sin(a),.19,.12,.22)
beam(ink,(0,-12.51,15.28),(.93,-12.51,16.1),.2)
beam(ink,(0,-12.51,15.28),(-1.76,-12.51,16.03),.14)
for j in range(9):
    beam(red,(0,0,21.36+j*.43),(0,0,21.82+j*.43),12*cos(j*.16),n=32)
finish([95,24,21])
start('Ward')
facade(44,26,17,0xe3d6bc,7,10)
for s in [-1,1]:
    box(0xa44732,s*16,-8.88,13,5,2,26)
    for i in range(7): box(glass,s*16,-9.98,i*3.7+1.7,3.96,.19,1.81)
box(glass,0,-9.25,13,9,2,26)
for s in [-1,1]:box(buff,s*4.65,-10.32,13,.64,.62,26)
box(ivory,0,-13,5.21,19,8,.65)
for s in [-1,1]:box(concrete,s*8,-16,2.6,.72,.72,5.2)
box(red,0,-10.57,22,1.04,.24,4.6);box(red,0,-10.57,22,4.6,.24,1.04)
finish([44,20,26])
start('Pavilion')
facade(58,14,22,0xb05f48,3,11)
for j in range(7):
    x=(j-3)*8.2
    box(buff,x,-12,5.5,1.39,2,11)
    if j<6:arcade(x+4.1,-12.64,5.2,4.06,.78,buff)
box(buff,0,-12.9,11.38,58,2,.74)
finish([58,25,14])
start('MetroStation')
for side in [-1,1]:
    box(concrete,side*6.1,9,9.9,4.4,115,1.4)
    for j in range(-6,9):
        box(steel,side*7.5,j*8,13.22,.39,.58,6.6)
    box(glass,side*7.86,8,13.38,.19,115,4.1)
    box(green,side*8,8,11.79,.2,115,1.15)
    for i in range(9):
        a=i*pi/18;b=(i+1)*pi/18
        beam(ivory,(side*9*cos(a),8,15+sin(a)*4),(side*9*cos(b),8,15+sin(b)*4),117,.24)
    for j in [-30,41]:
        box(concrete,side*5.76,j,4.7,2.4,3.1,9.5)
finish()
start('ParkGate')
for s in [-1,1]:
    box(0x824731,s*8,0,3.72,3.5,4,7.44)
    box(buff,s*8,0,7.58,4.5,4.6,.52)
    box(green,s*13,0,2.2,6.9,3.6,4.4)
    box(wood,s*13,0,4.6,7.4,4,.42)
    box(glass,s*13,-1.86,2.45,5.95,.15,1.62)
arcade(0,0,1,7.56,1.3,wood)
box(green,0,-1,6.5,15.1,1.13,2.23)
finish()
start('Market')
for s in [-1,1]:
    for d in [-1,1]:box(steel,s*1.87,d*1.29,1.58,.08,.08,3.16)
box(green,0,0,.62,4,2.7,1.24)
box(wood,0,0,1.29,4.1,2.86,.14)
for j in range(11):
    x=j*.42-2.1
    for s in [-1,1]:
        beam(ochre if j%2 else ivory,(x,s*1.74,2.78),(x,0,3.35),.43,.14)
    beam(red if j%3 else ochre,(x*.83,-.73,1.38),(x*.83,-.73,1.7),.31,n=10)
finish([4,2.7,3])
start('Bench')
for k in range(4):box(wood,0,k*.15-.23,.55,2.3,.12,.095)
for k in range(3):box(wood,0,.25,.71+k*.15,2.3,.09,.12)
for s in [-1,1]:box(ink,.87*s,0,.26,.12,.63,.52)
finish([2.3,.63,1])
start('Banyan')
for j in range(10):
    a=j*2.4
    x,y=cos(a)*2.38,sin(a)*2.38
    z=5+.36*j
    beam(0x634834,(0,0,2),(x,y,z),.26,n=6)
    for k in range(4):
        r=4.8*math.sin((k+1)*pi/5)
        beam([0x344a26,0x445b2c,0x557033,0x758347][k],(x,y,z+k*.83),(x,y,z+(k+1)*.83),r,r*.93,n=9)
beam(0x604632,(0,0,0),(0,0,5),.81,n=12)
finish([.82,.82,5])
start('Shophouse')
facade(14,17,14,0xc28c66,5,4)
box(green,0,-8.2,3.15,14,2.8,.26)
for j in range(4):
    box(ink,0,-8.12,6+j*3.4,14,.15,.095)
    for k in range(10):box(ink,-6.7+k*1.48,-8.12,5.62+j*3.4,.06,.08,.84)
beam(ink,(3,0,17),(3,0,19.4),2.12,n=16)
finish([14,15,17])
save()
(root/'inventory.json').write_text(json.dumps(inventory,indent=2))
