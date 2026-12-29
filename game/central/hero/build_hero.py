"""Build the Central Patna landmark kit in Blender. Run with blender -b -t 4 -P build_hero.py."""
import bpy, math, pathlib, random
from math import sin,cos,pi,sqrt
from mathutils import Vector
from collections import defaultdict

root=pathlib.Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(461)
tau=2*pi
# Blender Z up. North is +Y. Units in metres.
def material(name,hexcolor,rough=.8,metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*[((hexcolor>>i&255)/255)**2.2 for i in [16,8,0]],1)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    return m
lime=material('Ochre lime',0xd2946e)
dome=material('Weathered shell',0xb89072)
belt=material('Coping',0x927357)
stone=material('Sandstone',0xc0a177)
shadow=material('Deep reveals',0x291d19)
iron=material('Forged iron',0x423c36,.55,.47)
brass=material('Bronze',0x70604d,.48,.61)
patina=material('Oxide',0x474c42,.6,.47)
buff=material('Gate marble',0xdbc6ac)
red=material('Gate brick',0x954731)
paint=material('Painted sill',0xaf7563)
data=defaultdict(lambda:[[],[],[]])

def face(m,pts,smooth=False):
    v,f,s=data[m]
    n=len(v)
    v.extend(pts);f.append(tuple(range(n,n+len(pts))));s.append(smooth)

def box(m,p,size,a=0):
    x,y,z=p
    v=[(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z+w) for w in [-size[2]/2,size[2]/2] for u,v in [(k*size[0]/2,l*size[1]/2) for k,l in [(-1,-1),(1,-1),(1,1),(-1,1)]]]
    for ids in [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]:
        face(m,[v[i] for i in ids])

def pipe(m,p,q,r,n=8,r2=None):
    a,b=Vector(p),Vector(q)
    d=(b-a).normalized()
    u=d.orthogonal().normalized();v=d.cross(u)
    t=[u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
    lo=[tuple(a+e*r) for e in t];hi=[tuple(b+e*(r if r2 is None else r2)) for e in t]
    for j in range(n):face(m,[lo[j-1],lo[j],hi[j],hi[j-1]],True)
    face(m,hi);face(m,lo[::-1])

def save(name):
    import bmesh
    for m,(v,f,s) in data.items():
        mesh=bpy.data.meshes.new(name+' '+m.name)
        mesh.from_pydata(v,[],f)
        for poly,sm in zip(mesh.polygons,s):poly.use_smooth=sm
        bm=bmesh.new();bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00005)
        bm.to_mesh(mesh);bm.free()
        mesh.update()
        obj=bpy.data.objects.new(mesh.name,mesh);bpy.context.collection.objects.link(obj)
        obj.data.materials.append(m)
        uv=mesh.uv_layers.new(name='Surface')
        for poly in mesh.polygons:
            a,b,c=poly.normal
            for k in poly.loop_indices:
                x,y,z=mesh.vertices[mesh.loops[k].vertex_index].co
                if m in (lime,dome,belt):
                    angle=math.atan2(x,y)
                    if poly.center.x>0 and angle<-3:angle+=tau
                    if poly.center.x<0 and angle>3:angle-=tau
                    coord=(angle*2.54,z*.18)
                else:coord=(x/3,y/3) if abs(c)>.74 else ((y if abs(a)>abs(b) else x)/3,z/3)
                uv.data[k].uv=coord
    bpy.ops.export_scene.gltf(filepath=str(root/(name+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_normals=True)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
    data.clear()

def polar(a,r,h):return (r*sin(a),r*cos(a),h)
def radius(h):return 17.75*sqrt(max(.02,1-(max(0,h-.48)/27.25)**2))
def course(m,r,z,h,top=None):
    pipe(m,(0,0,z),(0,0,z+h),r,128,top)
# Granary shell, plinth, projecting landing and parapet
for i in range(48):
    h=.52+i*.555
    for j in range(128):
        a=j*tau/128;b=a+tau/128
        face(dome,[polar(b,radius(h),h),polar(a,radius(h),h),polar(a,radius(h+.555),h+.555),polar(b,radius(h+.555),h+.555)],True)
course(stone,20.45,0,.21)
course(belt,20.23,.21,.39)
course(belt,5.96,27.06,.25)
course(lime,5.8,27.31,1.36,5.65)
course(belt,5.79,28.67,.16)
course(stone,5.43,28.83,.055)
for j in range(28):
    a=j*tau/28
    pipe(iron,polar(a,5.7,27.76),polar(a,5.7,28.57),.025)
    pipe(iron,polar(a,5.7,28.57),polar(a+tau/28,5.7,28.57),.027)
pipe(iron,(0,0,28.8),(0,0,31.2),.04)
# Paired flights, buttressed lime-rendered outer wall, stone coping, spouts
for turn in [0,pi]:
    def angle(t):return turn+.83-3.12*t
    def wall(t,y,delta=0):return polar(angle(t),radius(y)+2.17+delta,y)
    for i in range(145):
        t=i/145;u=(i+1)/145;h=.59+26.55*u
        p=[polar(angle(j),radius(h)+d,h) for j,d in [(t,-.24),(t,2.06),(u,2.06),(u,-.24)]]
        face(stone,p)
        face(belt,[p[1],p[0],(*p[0][:2],h-.21),(*p[1][:2],h-.21)])
        H=h+.87;L=H-26.55/145
        for k in range(9):
            def surf(a,v,s):return wall(a,.56+(v-.56)*s/9)
            face(lime,[surf(t,L,k),surf(u,H,k),surf(u,H,k+1),surf(t,L,k+1)],True)
        face(lime,[wall(u,H,-.35),wall(t,L,-.35),wall(t,L-1.25,-.35),wall(u,H-1.25,-.35)])
        face(belt,[wall(t,L,-.39),wall(t,L,.09),wall(u,H,.09),wall(u,H,-.39)])
        face(belt,[wall(t,L,.09),wall(t,L-.125,.09),wall(u,H-.125,.09),wall(u,H,.09)])
        if i%9==6:
            box(belt,wall(t,h-.24,.24),(.42,.68,.15),-angle(t))
            box(shadow,wall(t,h-.23,.585),(.26,.018,.071),-angle(t))
        if i%4==0:pipe(iron,polar(angle(t),radius(h)+.4,h-.24),polar(angle(t),radius(h)+.4,h+.65),.026)
        pipe(iron,polar(angle(t),radius(h)+.4,h+.65),polar(angle(u),radius(h+.18)+.4,h+.83),.035)
    for i in range(4):
        a=turn-.19-i*.58
        if i in [1,3]:
            box(shadow,polar(a,radius(9.2)+2.18,9.2),(.27,.13,.34),-a)
    # A deep arched grille, individual radial voussoirs and projecting jambs
    for a in [turn-.14,turn-1.82]:
        r=radius(2)+2.21
        def door(x,y,z):return (sin(a)*y+cos(a)*x,cos(a)*y-sin(a)*x,z)
        box(shadow,door(0,r,1.62),(1.76,.45,2.29),-a)
        for k in [-1,1]:box(belt,door(k*.96,r+.1,1.62),(.18,.45,2.3),-a)
        for i in range(24):
            def arch(j,w):return door(w*cos(pi*j/24),r+.22,2.76+w*sin(pi*j/24))
            face(shadow,[door(0,r+.22,2.76),arch(i,.88),arch(i+1,.88)])
            face(belt,[arch(i,.88),arch(i,1.06),arch(i+1,1.06),arch(i+1,.88)])
        for i in range(-7,8):
            box(iron,door(i*.108,r+.255,1.67),(.033,.04,2.23),-a)
        for z in [.74,1.64,2.57]:box(iron,door(0,r+.28,z),(1.76,.055,.058),-a)
save('golghar')

# Gandhi Maidan memorial group, four inset relief panels and dressed-stone plinth.
def ellipse(m,p,extent,n=16,rings=9):
    def vertex(i,j):
        u=tau*i/n;v=pi*(j/rings-.5)
        return tuple(a+b*c for a,b,c in zip(p,extent,[cos(u)*cos(v),sin(u)*cos(v),sin(v)]))
    for i in range(n):
        for j in range(rings):
            face(m,[vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1)],True)
for i in range(5):box(stone,(0,0,i*.23+.12),(15-i*.8,15-i*.8,.24))
for i in range(12):
    d=9.6-i*.125
    box(buff if i%2 else stone,(0,0,1.44+i*.59),(d,d,.59))
for i in range(3):box(stone,(0,0,8.37+i*.24),(8.6+i*.38,8.6+i*.38,.24))
for a in [0,pi/2,pi,3*pi/2]:
    for y,w,h,m in [(4.53,6.1,3.72,stone),(4.78,5.66,3.31,brass),(4.82,5.25,3,patina)]:
        box(m,polar(a,y,5.56),(w,.15,h),-a)
    for i in range(11):
        u=(i-5)*.46;h=5.6+random.random()*.56
        p=Vector(polar(a,4.93,h))+Vector((cos(a)*u,-sin(a)*u,0))
        ellipse(brass,p,(.17,.16,.21),8,5)
        pipe(brass,p-Vector((0,0,.24)),p-Vector((0,0,1.17)),.17,8,.225)
    box(buff,polar(a,4.82,2.85),(5.41,.12,1.3),-a)
def figure(x,y,S,kid):
    def pt(a,b,c):return x+a*S,y+b*S,9.12+c*S
    def oval(p,extent,m=brass):ellipse(m,pt(*p),[e*S for e in extent])
    def limb(a,b,w,w2):pipe(brass,pt(*a),pt(*b),w*S,12,w2*S)
    for k in [-1,1]:
        oval((.19*k,.13+.17*k,.08),(.113,.224,.081))
        limb((.19*k,.17*k,.13),(.17*k,.09*k,.79),.066,.128)
        limb((.17*k,.09*k,.79),(.17*k,0,1.39),.128,.18)
    sections=[(.61,.41,.29),(.72,.42,.28),(1.15,.35,.22),(1.42,.365,.236),(1.74,.315,.215),(2.11,.398,.25),(2.21,.34,.218),(2.3,.16,.15)]
    def robe(i,j):
        z,r,d=sections[j];a=tau*i/56
        fold=1+.058*sin(a*12+z*2)+.025*cos(a*19-z*4)
        return pt(r*cos(a)*fold,d*sin(a)*fold,z+.037*sin(a*4))
    for j in range(len(sections)-1):
        for i in range(56):face(brass,[robe(i,j),robe(i+1,j),robe(i+1,j+1),robe(i,j+1)],True)
    for i in range(6):
        last=None
        for j in range(18):
            t=j/17;cur=pt(-.34+t*.68,.13+.144*sin(t*pi),2.14-.063*i-.21*t-.056*sin(t*pi))
            if last:pipe(brass,last,cur,.026*S,5)
            last=cur
    limb((0,.025,2.2),(0,.086,2.46),.136,.13)
    oval((0,.086,2.535),(.209,.201,.262))
    oval((0,.15,2.396),(.142,.134,.11))
    oval((0,.281,2.486),(.044,.067,.067))
    for k in [-1,1]:
        oval((k*.207,.057,2.492),(.048,.04,.077))
        oval((k*.083,.27,2.549),(.034,.013,.014),patina)
        if not kid:
            for i in range(16):
                def lens(j):return pt(k*.087+.074*cos(tau*j/16),.293,2.54+.069*sin(tau*j/16))
                pipe(patina,lens(i),lens(i+1),.008*S,5)
        elbow=(k*.42,.121,1.73)
        hand=(k*.52,.2,1.37) if kid else (k*.57,.315,1.36)
        limb((k*.302,0,2.1),elbow,.126,.089);limb(elbow,hand,.09,.059);oval(hand,(.072,.083,.112))
figure(0,0,2.87,False)
for k in [-1,1]:figure(k*1.65,1,1.39,True)
save('memorial')
# Walk-through gate with recessed stone frames, iron leaves and a masonry wing wall.
for k in (-1,1):
    box(red,(k*9.8,0,1.08),(6.4,.46,2.16))
    box(buff,(k*9.8,0,2.21),(6.59,.62,.14))
    for d in [6.4,13]:
        x=d*k
        box(red,(x,0,2.85),(1.45,1.33,5.7))
        for y in [-.76,.76]:
            box(buff,(x,y,2.9),(1.34,.18,5.12))
            box(patina,(x,y*1.15,2.92),(1.02,.13,4.72))
        for i in range(4):
            box(stone if i%2 else red,(x,0,5.61+i*.16),(1.41+i*.13,1.6+i*.11,.164))
    for i in range(28):
        a=k*(7.12+i*.19)
        pipe(iron,(a,0,2.22),(a,0,4.76),.029,6)
        pipe(iron,(a,0,4.76),(a,0,5.12),.088,6,0)
    for z in [2.32,4.38,4.67]:box(iron,(k*9.8,0,z),(5.7,.08,.077))
    for i in range(3):
        box(iron,(k*5.53,-i*2.45,2.15),(.124,.124,4.3))
    for z in [.19,2.07,3.95,4.2]:box(iron,(k*5.53,-2.45,z),(.11,4.9,.1))
    for i in range(28):box(iron,(k*5.53,-i*.178,2.1),(.033,.033,3.95))
    for i in range(2):
        for j in range(2):
            for d in [-1,1]:
                pipe(iron,(k*5.53,-i*2.45,1.13+1.88*j+d*.94),(k*5.53,-(i+1)*2.45,1.13+1.88*j-d*.94),.051)
save('gateway')

