"""NEURAL NITRO coachwork. Build with Blender --background --factory-startup --python cars.py.
Authoring coordinates are metres, Y up, nose toward -Z as in the game.
"""
import bpy, math, os
from math import sin, cos, pi, sqrt, exp
from mathutils import Vector
from collections import defaultdict

folder = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.engine='CYCLES'
scene.cycles.samples=16

# name, half length, axle offset, tyre radius, belt and roof control stations
models = [
 ('Vektor',2.51,1.49,.364,[-1.04,-.38,.91,1.83],1.46,.705,
  [.89,.984,1,.973,.963,.969,1.01,.997,.902],[.801,.837,.874,.916,.951,.967,.998,.98,.922],0x1967c8),
 ('Stallion',2.407,1.365,.358,[-.88,-.17,.56,1.94],1.342,.675,
  [.884,.982,1.009,.975,.951,.967,1.035,1.012,.931],[.757,.82,.851,.866,.891,.91,.96,.932,.872],0xc52127),
 ('Regent',2.845,1.66,.395,[-1.20,-.61,1.13,2.08],1.585,.773,
  [.924,1.014,1.028,1.009,1.004,1.012,1.044,1.033,.901],[.996,1.035,1.05,1.055,1.065,1.065,1.067,1.032,.943],0x172336),
 ('Apex',2.298,1.235,.357,[-1.083,-.35,.386,1.98],1.281,.635,
  [.804,.986,1.013,.929,.90,.949,1.055,1.07,.952],[.50,.566,.675,.758,.821,.84,.855,.837,.756],0xe8ebe8),
]
materials={}
def material(name,col,metal=.2,rough=.3):
    mat=bpy.data.materials.new(name)
    rgba=tuple(((col>>i & 255)/255)**2.2 for i in (16,8,0))+(1,)
    mat.diffuse_color=rgba
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    for key,value in [('Base Color',rgba),('Roughness',rough),('Metallic',metal),('Coat Weight',.53)]:
        bs.inputs[key].default_value=value
    materials[name]=mat

for args in [('Black',0x090b10,.05,.47),('Carbon',0x232630,.38,.3),('Chrome',0xced4dd,.85,.2),
 ('Glass',0x142233,.56,.12),('LED',0xedfaff),('Brake',0xf3121c),('Lens',0x6a050e),
 ('Orange',0xff9112),('Interior',0x30323b),('Rubber',0x161820,.02,.8),('Caliper',0xff3321)]:
    material(*args)
def mix(a,b,t):return a+(b-a)*t
def sat(t):return min(1,max(0,t))
def bell(v):return exp(-v*v)
def loft(values,t):
    u=sat(t)*(len(values)-1)
    i=min(len(values)-2,int(u));u-=i
    b,c=values[i:i+2]
    d=(c-values[max(0,i-1)])*.5
    e=(values[min(len(values)-1,i+2)]-b)*.5
    return b+u*(d+u*(3*(c-b)-2*d-e+u*(2*(b-c)+d+e)))
def seq(n):return [i/n for i in range(n+1)]
def xyz(p):return (p[0],-p[2],p[1])
def patch(mat,nu,nv,fn,smooth=True):
    vs,fs,sh=bins[mat]
    U=seq(nu) if type(nu)==int else nu
    V=seq(nv) if type(nv)==int else nv
    for j,v in enumerate(V):
        for i,u in enumerate(U):
            k=len(vs)
            vs.append(xyz(fn(u,v)))
            if i and j:
                fs.append((k-len(U)-1,k-len(U),k,k-1))
                sh.append(smooth)
def sweep(mat,points,r,n=6):
    points=list(map(Vector,points))
    rings=[]
    for i,p in enumerate(points):
        axis=(points[min(len(points)-1,i+1)]-points[max(0,i-1)]).normalized()
        if not i:t=axis.orthogonal().normalized()
        b=axis.cross(t).normalized()
        t=b.cross(axis).normalized()
        rings.append((p,t*r,b*r))
    def f(a,i):
        p,t,b=rings[i]
        return p+t*cos(2*pi*a)+b*sin(2*pi*a)
    patch(mat,n,list(range(len(rings))),f)
def ball(mat,x,y,z,a,b,c,tilt=0):
    def f(u,v):
        t,h=2*pi*u,pi*(v-.5)
        dy=b*sin(h);dz=c*cos(h)*cos(t)
        return x+a*cos(h)*sin(t), y+dy*cos(tilt)+dz*sin(tilt),z-dy*sin(tilt)+dz*cos(tilt)
    patch(mat,18,10,f)
def plate(mat,outline,fn,bevel=.008):
    # Rounded perimeter and raised bezel, in local panel coordinates.
    poly=[]
    for i,p in enumerate(outline):
        p=Vector(p)
        a=p+(Vector(outline[i-1])-p).normalized()*bevel
        b=p+(Vector(outline[(i+1)%len(outline)])-p).normalized()*bevel
        for t in [0,.5,1]:poly.append(a*(1-t)**2+p*(2*t*(1-t))+b*t*t)
    center=sum(poly,Vector((0,0)))/len(poly)
    def f(i,v):
        a=poly[i%len(poly)].lerp(center,v[0])
        return fn(*a,v[1])
    patch(mat,list(range(len(poly)+1)),[(0,-.012),(.017,0),(.18,.001),(.55,.002),(1,.002)],f)
def rect(mat,fn,x,y,w,h,r=.008):
    plate(mat,[(x-w/2,y-h/2),(x+w/2,y-h/2),(x+w/2,y+h/2),(x-w/2,y+h/2)],fn,min(r,w*.42,h*.42))
def flush(parent,export):
    for part,(verts,faces,smooth) in bins.items():
        mesh=bpy.data.meshes.new(part)
        mesh.from_pydata(verts,[],faces)
        mesh.polygons.foreach_set('use_smooth',smooth)
        mesh.update()
        obj=bpy.data.objects.new(name+'_'+part,mesh)
        scene.collection.objects.link(obj)
        obj.parent=parent
        obj.data.materials.append(materials[part])
        if export:exported.append(obj)
    bins.clear()
exported=[]
parents=[]
for model,(name,L,axle,r,stations,H,rw,widths,decks,paint) in enumerate(models):
    sedan,muscle,limo,rs=[model==i for i in range(4)]
    four=sedan or limo
    A,B,C,D=stations
    bins=defaultdict(lambda:([],[],[]))
    material('Enamel',paint,.42,.235)
    material('Accent',[0x222634,0x191c20,0xc5bec1,0xdf161d][model],.51,.24)
    for part in ('Wing','Skirts','FrontLip','RearLip'):materials[part]=materials['Carbon']
    materials['Bands']=materials['WingStripe']=materials['Accent']
    materials['Vinyl']=materials['Enamel']
    parent=bpy.data.objects.new(name,None)
    scene.collection.objects.link(parent)
    parents.append(parent);exported.append(parent)
    def width(z):return loft(widths,(z+L)/(2*L))
    def deck(z):return loft(decks,(z+L)/(2*L))
    def flare(z):return bell((abs(z)-axle)/.51)
    def cap(x,z):
        u=abs(x/width(z))
        ridge=bell((u-.736)/.204)
        edge=sat((abs(z)-L+.139)/.139)
        val=deck(z)-.045*u**5+(.027+.034*flare(z))*ridge+.015*bell((u-.45)/.065)
        if rs:val+=.174*flare(z)*bell((u-.879)/.239)
        else:val+=.033*flare(z)*u**4
        return val-(.024 if limo else .042)*edge**3-.012*u**14
    def end(x,k):
        u=abs(x/width(k*L))
        return k*(L-(.124 if k<0 else .10)*u**3-.057*u**10)
    def remap(z,u):
        return z-((.124 if z<0 else .1)*u**3+.057*u**10)*sat((abs(z)-L+.43)/.43)**2*(1 if z>0 else -1)
    def skin(u,z):
        x=u*width(z)
        return (x,cap(x,z),remap(z,abs(u)))
    def flank(side,z,y,pad=0):
        top=cap(width(z),z)
        t=sat((top-y)/max(.4,top-.137))
        x=width(z)+loft([0,.03,.035,.024,.014,.007,-.016,-.022,-.017],t)+flare(z)*.023*sin(t*pi)-.032*sat((abs(z)-L+.22)/.22)**3*sin(t*pi)
        return side*(x+pad),y,remap(z,1)
    # Crown, hood and rear quarters. Leave the passenger cell open below the glass.
    for lo,hi in [(-L,A+.03),(A+.03,D-.03),(D-.03,L)]:
        for u1,u2 in ([(-1,-.77),(.77,1)] if lo==A+.03 else [(-1,1)]):
            patch('Enamel',max(6,round((u2-u1)*21)),max(10,round((hi-lo)*22)),lambda u,v:skin(mix(u1,u2,u),mix(lo,hi,v)))
    for s in [-1,1]:
        R=r+.052
        Z=[-L,-axle-R,-axle+R,axle-R,axle+R,L]
        for j,(lo,hi) in enumerate(zip(Z,Z[1:])):
            arch=j in (1,3)
            def span(t):return mix(lo,hi,(1-cos(pi*t))/2 if arch else t)
            def edge(t):
                z=span(t)
                return r-.019+R*sin(pi*t) if arch else .136
            patch('Enamel',36 if arch else 34,19,lambda t,v:flank(s,span(t),mix(edge(t),cap(width(span(t)),span(t)),v)))
            if arch:
                lip=[flank(s,span(t),edge(t),.009) for t in seq(40)]
                for i,t in [(0,0),(-1,1)]:lip.insert(i if i==0 else len(lip),flank(s,span(t),.135,.009))
                sweep('Carbon' if rs else 'Enamel',lip,.014)
                patch('Black',list(range(len(lip))),1,lambda i,v:(lip[i][0]-s*.35*v,*lip[i][1:]))
        # Decal follows the same parameterisation as the door, with a 4 mm stand-off.
        patch('Vinyl',14,8,lambda u,v:flank(s,s*(u-.5)*.65-.292,.36+v*.245,.004))
        # Door shut lines and rolled sill.
        for z0 in ([-axle+.53,.06,axle-.33] if four else [-axle+.49,.59]):
            def seam(t):
                z=z0-(.27*(1-t)**2 if z0>.75 else .042*sin(t*pi))
                return flank(s,z,mix(.165,cap(width(z),z),t),.003)
            sweep('Black',[seam(t) for t in seq(21)],.004)
        for z in ([-.1,axle-.53] if four else [.428]):
            x,y,z=flank(s,z,deck(z)-.181,.018)
            ball('Black',x,y,z,.021,.028,.122)
            ball('Chrome' if limo else 'Enamel',x+s*.012,y+.008,z,.024,.019,.112)
        spanZ=axle-R-.008
        patch('Skirts',24,6,lambda t,v:flank(s,(t*2-1)*spanZ,.097+v*.112,.044*sin(pi*v)+.018))
        sweep('Chrome' if limo else 'Accent',[flank(s,(t*2-1)*spanZ,.145,.065) for t in seq(20)],.009)
        if not rs:
            sweep('Chrome' if limo else 'Enamel',[flank(s,z,deck(z)-.067+.07*flare(z),.005) for z in [mix(-L+.23,L-.22,t) for t in seq(48)]],.005)
        else:
            # Recessed inlet on the leading edge of each rear quarter.
            def duct(z,y,d):return flank(s,z,y,.021+d)
            plate('Black',[(.47,.326),(.738,.271),(.759,.572),(.581,.54)],duct,.024)
            for h in [.355,.429,.505]:
                sweep('Carbon',[flank(s,z,h,.034) for z in [.548,.647,.743]],.011)
        for fraction in [.43,.79]:
            sweep('Enamel',[skin(s*fraction,z) for z in [mix(-L+.13,A-.04,t) for t in seq(25)]],.006)
        if muscle:
            patch('Bands',4,30,lambda u,t:tuple(a+b for a,b in zip(skin(s*(.028+u*.154),mix(-L+.014,A,t)),(0,.005,0))))
    patch('Black',1,1,lambda u,v:((u-.5)*1.65,.134,(v-.5)*(2*L-.28)))

    # Glasshouse, curved windscreens, pillars, drip rails and quarter windows.
    def roof(z,u):
        t=(z-B)/(C-B)
        return H-.043*u*u-.045*(2*t-1)**2
    def window(k,u,v):
        base=A if k<0 else D
        top=B if k<0 else C
        x=u*mix(width(base)*.854,rw,v)
        z=mix(base,top,v)-k*(.115*u*u*(1-v)+.058*sin(pi*v))
        y=mix(cap(x,base)-.012,roof(top,u),v)+(.05 if k>0 and not four else .029)*sin(pi*v)
        return x,y,z
    def sideglass(s,t,v):
        a,b=window(-1,s,v),window(1,s,v)
        return (mix(a[0],b[0],t)+s*.024*sin(pi*t),mix(a[1],b[1],t)+.045*sin(pi*t)*v,mix(a[2],b[2],t))
    patch('Accent' if limo else 'Enamel',24,24,lambda u,t:((2*u-1)*(rw+.024*sin(pi*t)),roof(mix(B,C,t),2*u-1),mix(B,C,t)))
    for k in [-1,1]:
        patch('Glass',32,16,lambda u,v:window(k,u*2-1,v))
        patch('Enamel',30,5,lambda u,v:tuple(mix(a,b,v) for a,b in zip(window(k,2*u-1,0),skin((2*u-1)*.854,A-.02 if k<0 else D+.02))))
        for v in [0,1]:
            sweep('Black',[window(k,2*t-1,v) for t in seq(24)],.014)
    for s in [-1,1]:
        patch('Glass',24,12,lambda t,v:sideglass(s,t,v))
        def sill(t,v):
            p=sideglass(s,t,0)
            return tuple(mix(a,b,v) for a,b in zip(p,skin(s*.79,p[2])))
        patch('Enamel',36,5,sill)
        for t in [0,1]:
            sweep('Accent' if limo else 'Enamel',[sideglass(s,t,v) for v in seq(22)],.035 if t==0 else .049,10)
        for v in [0,1]:
            sweep('Chrome' if limo else 'Black',[sideglass(s,t,v) for t in seq(34)],.018)
        # The C-pillar wraps onto the rear quarter. A forward-swept divider separates doors.
        def pillar(u,v):
            t=1-u*mix(.22 if four else .32,.083,v)
            x,y,z=sideglass(s,t,v)
            return x+s*.012,y,z
        patch('Accent' if limo else 'Enamel',9,16,pillar)
        def divider(v):return (.08 if four else .38) - .13*v
        def post(v):
            left=window(-1,s,v)[2]
            right=window(1,s,v)[2]
            x,y,z=sideglass(s,(divider(v)-left)/(right-left),v)
            return x+s*.009,y,z
        sweep('Black',[post(v) for v in seq(14)],.036 if four else .018)
        if four:sweep('Chrome' if limo else 'Black',[sideglass(s,.717,v) for v in seq(12)],.013)
        # Mirrors with stalks, turn repeaters and silver backing.
        x,y,z=sideglass(s,.096,.18)
        sweep('Carbon',[(x,y-.03,z),(s*.961,y,z),(s*1.023,y+.023,z)],.029)
        ball('Enamel',s*1.03,y+.053,z,.134,.071,.092)
        ball('Carbon',s*1.03,y+.025,z,.136,.049,.09)
        ball('Chrome',s*1.03,y+.045,z+.065,.108,.049,.028)
        ball('LED',s*1.068,y+.037,z-.072,.078,.007,.013)
        ball('Interior',s*.41,.81,.15,.293,.33,.156)
        ball('Black',s*.41,1.043,.15,.161,.129,.095)
    # Closed, cambered bumpers. Offset all separate light and trim layers along the surface.
    def face(k,x,y,d=0):
        return x,y,end(x,k)+k*(d+.022*sin(pi*sat((y-.135)/(deck(k*L)-.135))))
    for k in [-1,1]:
        w=width(k*L)
        def fascia(u,v):
            x=(2*u-1)*w
            y=mix(.136,cap(x,L*k),v)
            return face(k,x,y)
        patch('Enamel',50,16,fascia)
        patch('FrontLip' if k==-1 else 'RearLip',46,8,lambda u,v:face(k,(2*u-1)*(w+.02),.087+.092*v,.012+.053*sin(v*pi)))
        for s in [-1,1]:
            patch('Enamel',4,12,lambda u,v:tuple(mix(a,b,u) for a,b in zip(fascia((s+1)/2,v),flank(s,L*k,mix(.136,cap(w,L*k),v)))))
    def front(x,y,d):return face(-1,x,y,.016+d)
    def rear(x,y,d):return face(1,x,y,.021+d)
    def trim(k,coords,mat='Chrome',r=.008,pad=.033):
        pts=[]
        for a,b in zip(coords,coords[1:]):
            pts.extend(face(k,mix(a[0],b[0],i/6),mix(a[1],b[1],i/6),pad) for i in range(6))
        sweep(mat,pts+[face(k,*coords[-1],pad)],r)
    def intake(poly,detail=True):
        plate('Black',poly,front,.032)
        trim(-1,poly+[poly[0]],'Carbon',.012)
        if detail:
            for i in range(1,6):
                t=i/6
                a,b,c,d=poly
                trim(-1,[(mix(a[0],d[0],t),mix(a[1],d[1],t)),(mix(b[0],c[0],t),mix(b[1],c[1],t))],'Carbon',.005)
    if muscle:
        intake([(-.442,.411),(.442,.411),(.568,.701),(-.568,.701)])
        for i in range(-12,13):
            trim(-1,[(i*.033,.42),(i*.041,.695)],'Carbon',.004)
        trim(-1,[(-.084,.567),(-.01,.54),(.09,.585)],'Chrome',.017,.048)
    if limo:
        rect('Black',front,0,.62,.82,.708)
        for i in range(-14,15):trim(-1,[(i*.026,.285),(i*.026,.952)],'Chrome',.007)
        for a,b in [((-.41,.271),(-.41,.968)),((.41,.271),(.41,.968)),((-.42,.969),(.42,.969)),((-.41,.27),(.41,.27))]:
            trim(-1,[a,b],'Chrome',.023)
        ball('Chrome',0,1.043,-L+.055,.012,.056,.025)
        ball('Chrome',0,1.005,-L+.055,.035,.013,.036)
    else:
        intake([(-.453,.19),(.453,.19),(.368,.345 if not rs else .317),(-.368,.345 if not rs else .317)])
    for s in [-1,1]:
        if sedan:
            grille=[(s*.052,.417),(s*.324,.451),(s*.402,.675),(s*.032,.705)]
            intake(grille,False)
            trim(-1,grille+[grille[0]],'Chrome',.012,.039)
            for i in range(1,10):
                t=i/10
                trim(-1,[(s*(.052+.27*t),.423+.036*t),(s*(.032+.363*t),.694-.027*t)],'Carbon',.009)
        if not limo:
            intake([(s*.542,.175),(s*.858,.205),(s*.824,.456 if not rs else .402),(s*.641,.412 if not rs else .367)])
        else:
            rect('Black',front,s*.66,.339,.368,.113,.032)
            trim(-1,[(s*.46,.309),(s*.863,.309)],'Chrome',.012)
        if rs:
            # Projector bowls set into the crowns of the front wings.
            x,z=s*.714,-1.905
            y=cap(x,z)
            ball('Enamel',x,y-.094,z,.201,.151,.279,.33)
            ball('Black',x,y+.002,z,.17,.071,.222,.34)
            ball('Glass',x,y+.022,z,.15,.063,.21,.34)
            def lens(t,scale):
                return x+.143*cos(t)*scale,y+.076+.065*sin(t)*scale,z+.182*sin(t)*scale
            sweep('LED',[lens(t*2*pi,1) for t in seq(32)],.009)
            for a in range(4):ball('LED',*lens(a*pi/2+pi/4,.53),.019,.015,.024)
            for i in range(6):
                z0=-1.38+i*.06
                sweep('Carbon',[(s*x,cap(x,z0)+.008,z0) for x in [.791,.862,.925]],.021)
            patch('Carbon',8,14,lambda u,v:tuple(a+b for a,b in zip(skin(s*(.096+.315*u+.072*v),-1.746+.557*v-.095*u),(0,.016,0))))
            for j in range(3):
                sweep('Black',[tuple(a+b for a,b in zip(skin(s*(.14+.286*u),-1.58+j*.123-.095*u),(0,.028,0))) for u in seq(10)],.012)
            trim(-1,[(s*.584,.437),(s*.798,.459)],'LED',.012,.038)

        else:
            x0=[.407,.526,.477][model]
            y0=[.618,.607,.781][model]
            length=.878-x0
            plate('Black',[(s*x0,y0-.058),(s*.864,y0-.034),(s*.876,y0+.092),(s*(x0+.036),y0+.069)],front,.022)
            for i in range(3 if muscle else 2):
                x=s*(x0+length*(i+.5)/(3 if muscle else 2))
                ball('Chrome',*face(-1,x,y0+.021,.019),.042,.034,.018)
                ball('Glass',*face(-1,x,y0+.021,.031),.032,.027,.013)
                if sedan:trim(-1,[(x-.071,y0+.003),(x-.036,y0-.022),(x+.042,y0-.022),(x+.074,y0+.018)],'LED',.012,.063)
                if muscle:trim(-1,[(x-.026,y0-.018),(x+.009,y0+.052)],'LED',.014,.064)
            trim(-1,[(s*(x0+.021),y0+.043),(s*.833,y0+.053)],'LED',.012,.041)
            if limo:trim(-1,[(s*.5,y0-.028),(s*.852,y0-.012)],'LED',.009,.045)
            ball('Orange',*face(-1,s*.848,y0,.027),.012,.033,.015)

        # Tail clusters, diffuser, exhausts and aero.
        if muscle:
            rect('Black',rear,s*.446,.658,.88,.26,.039)
            for j in range(3):
                x=s*(.5+.136*j)
                for d,mat,radius in [(.043,'Lens',.042),(.081,'Brake',.023)]:
                    trim(1,[(x,.564),(x-s*.027,.657),(x,.754)],mat,radius,d)
        elif limo:
            rect('Chrome',rear,s*.738,.653,.193,.417,.073)
            rect('Lens',lambda x,y,d:rear(x,y,d+.014),s*.738,.653,.17,.39,.06)
            sweep('Brake',[face(1,s*.738+.061*cos(t*2*pi),.65+.158*sin(t*2*pi),.053) for t in seq(35)],.012)
        else:
            y=.632 if rs else .731
            x0=.01 if rs else .275
            rect('Lens',rear,s*(.891+x0)/2,y,.891-x0,.083 if rs else .145,.031)
            trim(1,[(s*x0,y+.017),(s*.812,y+.023),(s*.856,y+.009)],'Brake',.014,.041)
            if sedan:trim(1,[(s*.371,y-.021),(s*.755,y-.035),(s*.827,y-.012)],'Brake',.011,.04)
        trim(1,[(s*.651,.305),(s*.84,.313)],'Brake',.009)
        if rs:
            sweep('Wing',[(s*.415,.719,2.076),(s*.415,1.29,1.828),(s*.415,1.343,2.006)],.035,9)
            plate('Wing',[(1.656,1.28),(2.169,1.409),(2.173,1.19),(1.741,1.151)],lambda z,y,d:(s*(1.015+d),y,z),.026)
            for v in [0,.102]:
                patch('Wing',22,10,lambda u,t:((u*2-1)*1.024,1.198+v+.055*t*t-.018*sin(pi*u),1.692+v+(.35-v)*t))
                sweep('WingStripe' if v else 'Wing',[(s*t*1.012,1.253+v-.018*sin(pi*t*.5),2.042) for t in seq(15)],.012)
        else:
            def spoiler(u,v):
                x=s*u*.838
                z=L-.127+.066*v
                return x,cap(x,z)-.011+v*(.031 if limo else .069),remap(z,abs(x/width(z)))
            patch('Wing',24,5,spoiler)
            sweep('Wing',[spoiler(t,1) for t in seq(24)],.015)
        # Trunk shut lines, inset reverse lights and wrapping bumper corners.
        seam=[(s*.547,.333),(s*.567,.48),(s*.596,.561),(s*.596,deck(L)-.076)]
        trim(1,seam,'Black',.0035,.007)
        trim(1,[(0,.331),(s*.55,.331)],'Black',.0035,.007)
        if not limo and not rs:
            trim(1,[(s*.533,.574),(s*.711,.586)],'Chrome',.012,.021)
        if not limo:
            plate('Black',[(s*.76,.193),(s*.861,.19),(s*.862,.465),(s*.826,.431)],rear,.013)
        for z in [-axle,axle]:
            # Fixed calipers sit behind the spokes and rotate with neither the rim nor tyre.
            ball('Caliper',s*(width(z)+.004),r,.148+z,.025,.093,.045)
    rect('Carbon',rear,0,.202,1.64,.181,.062)
    for j in range(-4,5):
        if rs and abs(j)==1:continue
        plate('RearLip',[(L-.33,.09),(L+.079,.082),(L+.044,.224),(L-.08,.18)],lambda z,y,d:(j*.121+d,y,z))
    for x in ([-.09,.09] if rs else [-.697,.697] if limo else [-.766,-.614,.614,.766]):
        def exhaust(u,v):
            rad,depth=v
            return x+rad*cos(u*2*pi),.221+rad*sin(u*2*pi),L+depth
        patch('Chrome',20,[(.063,-.115),(.067,.028),(.064,.036),(.054,.036)],exhaust)
        patch('Black',20,[(.054,.036),(0,.002)],exhaust)
    # Closed underbody and the licence recess.
    rect('Black',rear,0,.445,.527,.147,.02)
    # A small crest on the trunk, and a pair of recessed registration lamps.
    if not rs:
        ball('Chrome',0,.627,L+.028,.044,.041,.009)
        ball('Black',0,.627,L+.037,.032,.032,.005)
    for side in [-1,1]:
        trim(1,[(side*.168,.517),(side*.212,.517)],'LED',.004,.041)
    if rs:
        for i in range(-8,9):
            z=2.052
            x=i*.049
            sweep('Carbon',[(x,cap(x,t)+.009,t) for t in [z,z+.05,z+.10]],.011)
    trim(1,[(-.258,.524),(.258,.524)],'Chrome',.009)
    flush(parent,True)

    # The .blend includes preview wheels. The game replaces them with its animated wheel assemblies.
    for s in [-1,1]:
        for z in [-axle,axle]:
            x=s*(width(z)-.12)
            hub=bpy.data.objects.new(name+('_Front' if z<0 else '_Rear')+('_L' if s<0 else '_R'),None)
            scene.collection.objects.link(hub);hub.parent=parent;hub.location=xyz((x,r-.019,z))
            exported.append(hub)
            def radial(u,v):
                rad,dx=v
                return (x+s*dx,r-.019+rad*cos(2*pi*u),z+rad*sin(2*pi*u))
            patch('Rubber',56,[(r*.72,-.129),(r*.94,-.124),(r,-.096),(r,.096),(r*.94,.123),(r*.72,.129)],radial)
            patch('Chrome',48,[(r*.72,.13),(r*.66,.131),(r*.64,.088)],radial)
            patch('Black',48,[(r*.67,.085),(0,.085)],radial)
            for k in range([10,5,16,12][model]):
                a=2*pi*k/[10,5,16,12][model]
                sweep('Chrome',[radial((a+u*.18)/(2*pi),(.027+u*r*.63,.126)) for u in seq(5)],.015)
            ball('Carbon',x+s*.126,r-.019,z,.02,.052,.052)
    flush(parent,False)

bpy.ops.object.select_all(action='DESELECT')
for obj in exported:obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(folder,'coachwork.glb'),export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT',export_normals=True,export_texcoords=False)
for i,obj in enumerate(parents):
    obj.location.x=(i-1.5)*3.35
    for part in obj.children:
        if part.name.endswith('_Vinyl'):part.hide_render=True;part.hide_set(True)
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.32,.34,.4)
for x,y,z,power,size in [(-5,3,7,1800,6),(5,-3,5,1600,5),(0,7,3,900,6)]:
    bpy.ops.object.light_add(type='AREA',location=(x,y,z))
    light=bpy.context.object
    light.data.energy=power;light.data.shape='RECTANGLE';light.data.size=size;light.data.size_y=2
    light.rotation_euler=(-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(7,16,6))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=38
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder,'Neural-Nitro.blend'),compress=True)
