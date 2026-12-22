"""Моделирует все объекты сайта в Blender (bpy), запекает цвет+AO в Cycles, экспортирует GLB.
python build.py <can|pancake|glass|bread|spoon|nut> ; единица = радиус банки. Ось вверх Z (в glTF станет Y)."""
import bpy, bmesh, math, sys, os, random, numpy as np
from mathutils import Vector, noise
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets'); what=sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=24
sc.world=bpy.data.worlds.new('w')
def link(name,me,mat=None):
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def mat(name,col,metal=0,rough=.5):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    return m
def smooth(o,ang=40):
    for p in o.data.polygons: p.use_smooth=True
    bpy.context.view_layer.objects.active=o
    m=o.modifiers.new('es','EDGE_SPLIT'); m.split_angle=math.radians(ang)
def lathe(name,prof,seg,m,ang=40,wob=None):
    bm=bmesh.new(); rows=[]
    for j,(r,z) in enumerate(prof):
        if r<1e-5: rows.append([bm.verts.new((0,0,z))]); continue
        rows.append([bm.verts.new(((r+(wob(j,i/seg*2*math.pi) if wob else 0))*math.cos(i/seg*2*math.pi),(r+(wob(j,i/seg*2*math.pi) if wob else 0))*math.sin(i/seg*2*math.pi),z)) for i in range(seg)])
    for a,b in zip(rows,rows[1:]):
        for i in range(seg):
            k=(i+1)%seg
            vs=[a[i%len(a)],a[k%len(a)],b[k%len(b)],b[i%len(b)]]
            u=[]; [u.append(v) for v in vs if v not in u]
            if len(u)>2: bm.faces.new(u)
    me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); o=link(name,me,m); smooth(o,ang); return o
def arc(cx,cz,r,a0,a1,n=6): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def grid(name,f,nu,nv,m,closed=False):
    bm=bmesh.new(); V=[[bm.verts.new(f(i/nu,j/nv)) for j in range(nv+(0 if closed else 1))] for i in range(nu+1)]
    n=len(V[0])
    for i in range(nu):
        for j in range(n if closed else n-1): bm.faces.new((V[i][j],V[i+1][j],V[i+1][(j+1)%n],V[i][(j+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); o=link(name,me,m); smooth(o,180); return o
def bake(o,build,size=1024,ao=.55):
    """build(nodes,links,bsdf) строит процедурный материал; печём COLOR и AO, перемножаем."""
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers): o.modifiers.remove(m)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.01); bpy.ops.object.mode_set(mode='OBJECT')
    m=bpy.data.materials.new(o.name+'_src'); m.use_nodes=True; nt=m.node_tree; build(nt.nodes,nt.links,nt.nodes['Principled BSDF'])
    o.data.materials.clear(); o.data.materials.append(m)
    img=bpy.data.images.new(o.name+'_c',size,size); n=nt.nodes.new('ShaderNodeTexImage'); n.image=img; nt.nodes.active=n
    sc.render.bake.margin=8
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'}); c=np.array(img.pixels[:]).reshape(-1,4)
    bpy.ops.object.bake(type='AO'); a=np.array(img.pixels[:]).reshape(-1,4)[:,:1]
    c[:,:3]*=(1-ao)+ao*a; c[:,3]=1; img.pixels=c.ravel().tolist(); img.pack()
    f=mat(o.name,(1,1,1),0,.62); t=f.node_tree.nodes.new('ShaderNodeTexImage'); t.image=img; f.node_tree.links.new(t.outputs['Color'],f.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    o.data.materials.clear(); o.data.materials.append(f)
def ramp(N,stops):
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for x,(p,c) in zip(e,stops): x.position=p; x.color=(*c,1)
    return r
def tex(N,L,kind,scale,**k):
    c=N.new('ShaderNodeTexCoord'); t=N.new('ShaderNodeTex'+kind); t.inputs['Scale'].default_value=scale
    for a,b in k.items(): t.inputs[a].default_value=b
    L.new(c.outputs['Object'],t.inputs['Vector']); return t

if what=='can':
    tin=mat('Tin',(.80,.82,.84),1,.24); inner=mat('TinInner',(.72,.70,.64),1,.38)
    H=2.18
    def seam(z,up):  # закатанный край: двойной шов
        s=1 if up else -1; p=arc(1.02,z-s*.035,.028,-90*s,90*s,8); return p
    # наружная стенка снизу вверх: дно, нижний шов, стенка с зигами, верхний шов
    out=[(0,.055),(.55,.055),(.6,.075),(.78,.075),(.83,.05),(.94,.05),(.965,.012)]+arc(1.012,.03,.03,-100,90,9)+[(1.012,.1),(1.0,.112),(.997,.13),(.997,2.05),(1.0,2.068),(1.012,2.08)]+arc(1.012,2.15,.03,-90,170,10)+[(.972,2.11)]
    lathe('Body',out,160,tin,50)
    lathe('Inner',[(.972,2.11),(.968,2.02),(.968,.09),(.0,.09)],96,inner,50)
    # крышка в утопленной позиции, концентрические зиги; начало координат — петля сзади
    r=.965; pr=[(0,0)]+[(x,0) for x in(.15,.3,.45)]
    for c,h in((.56,.012),(.70,-.014),(.83,.016)): pr+=[(c-.035,0),(c-.018,h*.6),(c,h),(c+.018,h*.6),(c+.035,0)]
    pr+=[(.9,0),(.93,-.012),(r,-.012)]
    top=pr+[(x,z-.012) for x,z in pr[::-1]]
    # радиально частая сетка, чтобы красиво гнулась
    dens=[]
    for a,b in zip(top,top[1:]):
        k=max(1,int(abs(b[0]-a[0])/.05)); dens+=[(a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k) for i in range(k)]
    lid=lathe('Lid',dens+[top[-1]],128,mat('Lid',(.82,.84,.86),1,.2),40)
    lid.location=(0,0,2.085)
elif what=='pancake':
    random.seed(4); bm=bmesh.new(); z=0
    for k in range(7):
        R=1.18+random.uniform(-.06,.06); th=.105; ox,oy=random.uniform(-.05,.05),random.uniform(-.05,.05); sd=k*7.3; n=96
        prof=[(0,0)]+[(R*t,0) for t in(.2,.4,.6,.8,.9)]+[(R+math.sin(a)*.05,th/2-math.cos(a)*th/2) for a in np.linspace(0,math.pi,8)]+[(R*t,th) for t in(.92,.8,.65,.5,.35,.2,.1)]+[(0,th)]
        rows=[]
        for r_,h in prof:
            row=[]
            for i in range(1 if r_<1e-6 else n):
                a=i/n*2*math.pi; q=1+.045*noise.noise(Vector((math.cos(a)*1.3,math.sin(a)*1.3,sd)))
                x,y=r_*q*math.cos(a)+ox,r_*q*math.sin(a)+oy
                sag=-.05*max(0,(r_/R-.7))*(1+2*noise.noise(Vector((math.cos(a)*2,math.sin(a)*2,sd+3)))) *k*.6
                row.append(bm.verts.new((x,y,z+h+sag+.018*noise.noise(Vector((x*3,y*3,sd))))))
            rows.append(row)
        for a_,b_ in zip(rows,rows[1:]):
            for i in range(n):
                j=(i+1)%n; u=[]
                for v in(a_[i%len(a_)],a_[j%len(a_)],b_[j%len(b_)],b_[i%len(b_)]):
                    if v not in u:u.append(v)
                if len(u)>2: bm.faces.new(u)
        z+=th*.97
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('Pancakes'); bm.to_mesh(me); o=link('Pancakes',me); smooth(o,180); top=z
    def b(N,L,B):
        g=N.new('ShaderNodeNewGeometry'); s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'],s.inputs[0])
        t=tex(N,L,'Noise',2.6,Detail=9,Roughness=.68); r=ramp(N,[(.32,(.80,.46,.13)),(.5,(.60,.24,.045)),(.68,(.33,.10,.018))]); L.new(t.outputs[0],r.inputs[0])
        v=tex(N,L,'Voronoi',11); r2=ramp(N,[(0,(.55,.4,.3)),(.22,(1,1,1))]); L.new(v.outputs['Distance'],r2.inputs[0])
        m=N.new('ShaderNodeMix'); m.data_type='RGBA'; m.blend_type='MULTIPLY'; m.inputs[0].default_value=.55; L.new(r.outputs[0],m.inputs[6]); L.new(r2.outputs[0],m.inputs[7])
        e=N.new('ShaderNodeMix'); e.data_type='RGBA'; ab=N.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; L.new(s.outputs['Z'],ab.inputs[0]); r3=ramp(N,[(.35,(0,0,0)),(.85,(1,1,1))]); L.new(ab.outputs[0],r3.inputs[0])
        L.new(r3.outputs[0],e.inputs[0]); e.inputs[6].default_value=(.93,.69,.33,1); L.new(m.outputs[2],e.inputs[7]); L.new(e.outputs[2],B.inputs['Base Color'])
    bake(o,b,1536)
    white=mat('Plate',(.93,.94,.95),0,.18); blue=mat('PlateRim',(.012,.21,.62),0,.18)
    lathe('Plate',[(0,-.05),(1.2,-.05),(1.38,-.01),(1.72,.09)]+arc(1.725,.075,.016,90,-60,4)+[(1.35,-.07),(1.0,-.12),(.95,-.16),(.85,-.16),(.8,-.12),(0,-.12)],128,white,60)
    lathe('PlateRim',[(1.55,.049),(1.66,.0765)],128,blue)
    # голубика
    bl=mat('Berry',(.035,.05,.19),0,.5)
    for i,(a,rr) in enumerate([(3.9,1.36),(4.15,1.45),(4.05,1.25),(5.6,1.42),(5.8,1.33),(.4,1.42)]):
        q=.115+.02*random.random(); c=arc(0,0,q,-90,66,12); o=lathe('Berry%d'%i,c+[(q*.3,q*.80),(q*.24,q*.72),(0,q*.7)],24,bl,50)
        o.location=(rr*math.cos(a),rr*math.sin(a),q+.0); o.rotation_euler=(random.uniform(-.7,.7),random.uniform(-.7,.7),0)
elif what=='glass':
    g=mat('Glass',(1,1,1),0,.04); seg=160
    H=2.1
    def wob(j,a): return 0
    # гранёный стакан: 16 граней до гладкого пояска
    def R(z): return .66+.20*z/H
    def outer(u,v):
        z=v*H; a=u*2*math.pi; r=R(z); f=2*math.pi/16; k=max(0,min(1,(1.68-z)/.12))*max(0,min(1,(z-.06)/.1))
        loc=(a%f)-f/2; rf=r*math.cos(f/2)/math.cos(loc)*1.012
        r=r*(1-k)+rf*k; return (r*math.cos(a),r*math.sin(a),z)
    o=grid('GlassOut',outer,192,48,g); 
    for m in list(o.modifiers): o.modifiers.remove(m)
    smooth(o,14)
    lathe('GlassIn',[(R(H)+0,H)]+[(R(H)-.02,H+.014),(R(H)-.05,H),(R(1.6)-.055,1.6),(R(.2)-.06,.2),(.5,.16),(0,.15)],96,g,50)
    lathe('GlassBase',[(0,0),(R(0),0)],96,g)
    lathe('Coffee',[(R(.62)-.07,.62),(R(1.72)-.065,1.72),(R(1.72)-.075,1.735),(0,1.73)],96,mat('Coffee',(.10,.035,.012),0,.12),60)
    lathe('MilkLayer',[(0,.16),(.48,.17),(R(.22)-.07,.22),(R(.64)-.069,.64),(0,.64)],96,mat('MilkLayer',(.95,.86,.70),0,.3),60)
    lathe('Saucer',[(0,-.02),(.75,-.02),(1.0,.0),(1.28,.12)]+arc(1.283,.105,.015,90,-60,4)+[(.95,-.07),(.7,-.12),(0,-.12)],128,mat('Plate',(.93,.94,.95),0,.18),60)
    lathe('SaucerRim',[(1.12,.057),(1.22,.099)],128,mat('PlateRim',(.012,.21,.62),0,.18))
elif what=='bread':
    # ломоть батона: контур + скруглённая кромка
    def rad(a):
        x,y=math.cos(a),math.sin(a); b=1.0/((abs(x)/1.5)**2.6+(abs(y)/1.02)**2.6)**(1/2.6); return b*(1+.03*math.sin(3*a+1)+.02*noise.noise(Vector((x*2,y*2,5))))
    prof=[(0,0)]+[(t,0) for t in np.linspace(.1,.93,12)]+[(1-.06*(1-math.sin(a)),.17-.17*math.cos(a)) for a in np.linspace(.4,math.pi-.4,9)]+[(t,.34) for t in np.linspace(.93,.1,14)]+[(0,.34)]
    bm=bmesh.new(); n=160; rows=[]
    for t,z in prof:
        row=[]
        for i in range(1 if t==0 else n):
            a=i/n*2*math.pi; r=rad(a)*t; x,y=r*math.cos(a),r*math.sin(a); d=(.02*noise.noise(Vector((x*6,y*6,z*3)))+.022*noise.noise(Vector((x*13,y*13,1)))) if t<.94 else 0
            row.append(bm.verts.new((x,y,z+d)))
        rows.append(row)
    for a_,b_ in zip(rows,rows[1:]):
        for i in range(n):
            j=(i+1)%n; u=[]
            for v in(a_[i%len(a_)],a_[j%len(a_)],b_[j%len(b_)],b_[i%len(b_)]):
                if v not in u:u.append(v)
            if len(u)>2: bm.faces.new(u)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('Bread'); bm.to_mesh(me); o=link('Bread',me); smooth(o,180)
    def b(N,L,B):
        c=N.new('ShaderNodeTexCoord'); s=N.new('ShaderNodeSeparateXYZ'); g=N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Normal'],s.inputs[0])
        ab=N.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; L.new(s.outputs['Z'],ab.inputs[0]); k=ramp(N,[(.45,(0,0,0)),(.8,(1,1,1))]); L.new(ab.outputs[0],k.inputs[0])
        v=tex(N,L,'Voronoi',15); r=ramp(N,[(0,(.62,.44,.22)),(.2,(.88,.74,.50)),(.45,(.95,.85,.66))]); L.new(v.outputs['Distance'],r.inputs[0])
        t=tex(N,L,'Noise',5,Detail=8); r2=ramp(N,[(.35,(.55,.23,.05)),(.7,(.30,.10,.02))]); L.new(t.outputs[0],r2.inputs[0])
        m=N.new('ShaderNodeMix'); m.data_type='RGBA'; L.new(k.outputs[0],m.inputs[0]); L.new(r2.outputs[0],m.inputs[6]); L.new(r.outputs[0],m.inputs[7]); L.new(m.outputs[2],B.inputs['Base Color'])
    bake(o,b,1024)
elif what=='spoon':
    # чаша смотрит вверх, черенок уходит по +X
    st=mat('Steel',(.84,.85,.87),1,.13); L_=5.4
    def ss(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
    def f(u,v,th=0):
        x=u*L_
        if x<1.75: q=(x-.875)/.875; w=.60*max(0,1-abs(q)**2.25)**.5*(1-.10*q); w=max(w,.10*ss(1.2,1.75,x))
        else: w=.10+.17*ss(2.6,5.1,x)*max(0,1-max(0,(x-4.95)/.45)**2)**.5
        d=.34*max(0,1-abs((x-.82)/.9)**2.2) if x<1.72 else 0
        zc=.42*ss(1.45,2.3,x)+.12*ss(2.2,3.6,x)-.30*ss(3.6,5.4,x)
        s=(v-.5)*2; crown=.03*(1-s*s)*ss(1.8,2.4,x)
        return (x,s*w,zc-d*(1-abs(s)**2.2)+crown+th*(.045))
    def shell(u,v):
        k=v*2
        return f(u,min(k,1),1) if k<=1 else f(u,2-k,0)
    uu=lambda u:u
    grid('Spoon',lambda u,v:shell(u,v),180,56,st,closed=True)
elif what=='nut':
    # «орешек»: скорлупка из песочного теста
    def nut(u,v,s=1):
        a=u*2*math.pi; b=v*math.pi/2; x,y,z=math.cos(a)*math.cos(b)*.92,math.sin(a)*math.cos(b)*.78,math.sin(b)*.62
        p=Vector((x,y,z)); w=abs(noise.noise(p*3.1))*.0
        rid=1-abs(noise.noise(p*2.0+Vector((3,1,s)))) ; rid2=1-abs(noise.noise(p*3.6))
        k=1+(rid**4*.15+rid2**4*.035-.12)*min(1,v*3.2); seam=.05*math.exp(-(y/.05)**2)*min(1,v*4)
        return p*(k+seam)
    o=grid('Nut',lambda u,v:nut(u,v),160,60,None) ; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    for p in o.data.polygons:p.use_smooth=True
    def b(N,L,B):
        g=N.new('ShaderNodeNewGeometry'); t=tex(N,L,'Noise',3,Detail=8); m=N.new('ShaderNodeMath'); m.inputs[1].default_value=.0
        pt=ramp(N,[(.46,(.40,.15,.03)),(.505,(.72,.36,.10)),(.56,(.88,.55,.20))]); L.new(g.outputs['Pointiness'],pt.inputs[0]); L.new(pt.outputs[0],B.inputs['Base Color'])
    bake(o,b,1024)
if '--render' not in sys.argv:
    p=os.path.join(OUT,what+'.glb')
    bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',export_apply=True,export_image_format='JPEG',export_image_quality=86)
    print(what,os.path.getsize(p)//1024,'KB',sum(len(o.data.polygons) for o in sc.objects if o.type=='MESH'),'faces')
# контрольный рендер Cycles
bpy.ops.object.select_all(action='DESELECT')
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam
T,D={'can':((0,0,1.05),7.5),'pancake':((0,0,.3),7),'glass':((0,0,1),7),'bread':((0,0,0),6),'spoon':((2.6,0,0),10),'nut':((0,0,.2),4)}[what]
e=math.radians(24 if what in('can','glass') else 38); cam.location=Vector(T)+Vector((0,-math.cos(e),math.sin(e)))*D; cam.rotation_euler=(Vector(T)-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.lens=50
for loc,s,en in(((-5,-3,6),4,700),((6,-2,3),2,350),((0,5,5),4,500)):
    l=bpy.data.lights.new('l','AREA'); l.size=s; l.energy=en; lo=bpy.data.objects.new('l',l); lo.location=loc; lo.rotation_euler=(Vector(T)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(lo)
sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.35,.55,.8,1); sc.world.node_tree.nodes['Background'].inputs[1].default_value=.6
sc.render.resolution_x=560; sc.render.resolution_y=560; sc.cycles.samples=32; sc.render.filepath=os.environ.get('SHOT','/tmp')+'/'+what+'.png'; bpy.ops.render.render(write_still=True)
