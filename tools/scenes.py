import bpy, bmesh, math, sys, random, time
from mathutils import Vector
def lin(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def mat(col,rough=.32,metal=0,coat=.35,trans=0,ior=1.45,emit=0):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(col);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.08;b.inputs['Transmission Weight'].default_value=trans;b.inputs['IOR'].default_value=ior
    if emit:b.inputs['Emission Color'].default_value=lin(col);b.inputs['Emission Strength'].default_value=emit
    return m
def gold():return mat('#FFC24A',.13,1,0)
def fin(o,m,bev=0,seg=4,smooth=True,sub=0):
    if m:o.data.materials.clear();o.data.materials.append(m)
    if sub:
        s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=sub
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=.6
    if smooth and o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
        if bev:
            w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=False
    return o
def box(loc,size,m,rot=(0,0,0),bev=.06):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot);o=bpy.context.object;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return fin(o,m,bev,5)
def cyl(loc,r,h,m,rot=(0,0,0),bev=.05,v=128):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=loc,rotation=rot,vertices=v);return fin(bpy.context.object,m,bev,5)
def ball(loc,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=64,ring_count=32);return fin(bpy.context.object,m)
def torus(loc,R,r,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=loc,rotation=rot,major_segments=128,minor_segments=32);return fin(bpy.context.object,m)
def lathe(loc,prof,m,rot=(0,0,0),n=128,sub=0):
    me=bpy.data.meshes.new('l');bm=bmesh.new();rings=[]
    for r,z in prof:rings.append([bm.verts.new((r*math.cos(a),r*math.sin(a),z)) for a in [2*math.pi*i/n for i in range(n)]])
    for a,b in zip(rings,rings[1:]):
        for i in range(n):bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);o=bpy.data.objects.new('l',me);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;return fin(o,m,sub=sub)
def tube(pts,r,m,cyc=False,res=24,loc=(0,0,0),rot=(0,0,0),poly=False):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=10;cu.resolution_u=res;cu.use_fill_caps=True
    s=cu.splines.new('POLY' if poly else 'NURBS');s.points.add(len(pts)-1)
    for i,p in enumerate(pts):s.points[i].co=(*p,1)
    s.use_cyclic_u=cyc
    if not poly:s.order_u=4;s.use_endpoint_u=not cyc
    o=bpy.data.objects.new('c',cu);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;cu.materials.append(m);return o
def shape(pts,depth,m,loc=(0,0,0),rot=(0,0,0),bev=.1,scale=1):
    cu=bpy.data.curves.new('s','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=depth;cu.bevel_depth=bev;cu.bevel_resolution=8
    s=cu.splines.new('POLY');s.points.add(len(pts)-1)
    for i,p in enumerate(pts):s.points[i].co=(p[0],p[1],0,1)
    s.use_cyclic_u=True;o=bpy.data.objects.new('s',cu);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;o.scale=(scale,)*3;cu.materials.append(m);return o
def look(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def area(loc,t,size,pw,col='#ffffff'):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=pw;l.color=lin(col)[:3];o=bpy.data.objects.new('a',l);bpy.context.collection.objects.link(o);o.location=loc;look(o,t);return o
def stage(bg,wall=None,key=(-5,-6,9),kp=900,cam=(0,-13,3.2),tgt=(0,0,1.6),lens=40,world=.6,back=5.5,rim='#ffffff',floor_rough=.55):
    # cyclorama
    pr=[(-14,0)];R=3.2
    pts=[(-30,0)]+[(back-R+R*math.sin(a),R-R*math.cos(a)) for a in [math.pi/2*i/24 for i in range(25)]]+[(back,26)]
    me=bpy.data.meshes.new('cy');v=[];f=[]
    for y,z in pts:v+=[(-60,y,z),(60,y,z)]
    for i in range(len(pts)-1):f.append((2*i,2*i+1,2*i+3,2*i+2))
    me.from_pydata(v,[],f);o=bpy.data.objects.new('cy',me);bpy.context.collection.objects.link(o);fin(o,mat(bg,.95,0,0))
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=lin('#ffffff');w.node_tree.nodes['Background'].inputs[1].default_value=world
    area(key,(0,0,1),5,kp);area((7,-3,6),(0,0,1.5),3,kp*.28,rim);area((-3,4,10),(0,1,0),4,kp*.4)
    # strip reflector for metals
    area((3.5,-9,4),(0,0,1.5),1.4,kp*.16)
    c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=cam;look(o,tgt);bpy.context.scene.camera=o
    c.dof.use_dof=True;c.dof.focus_distance=(Vector(tgt)-Vector(cam)).length;c.dof.aperture_fstop=2.8;return o
R=random.Random
# ---------- scenes : subject sits right of centre so copy can live on the left
def google():
    stage('#2438E0',cam=(-1.9,-13.4,3.7),tgt=(-.35,0,2.45));rot=(math.pi/2,0,-.42);W=mat('#F4F5FF');B=mat('#1423B8');n=Vector((math.sin(-.42)*1,-math.cos(-.42),0));c=Vector((2.1,.6,2.55))
    for i,(r,m) in enumerate([(2.5,W),(1.98,B),(1.46,W),(.94,mat('#FF4B1F'))]):cyl(c+n*(i*.3),r,.42,m,rot,.07)
    ball(c+n*(1.42),.46,gold())
    box((2.4,1.5,.25),(3.2,1.2,.5),B,(0,0,-.42),.12)
    for i,(x,y,r) in enumerate([(-1.3,-2.2,.34),(-.1,-3.1,.22),(4.9,-1.7,.4),(-3.0,-.4,.2)]):ball((x,y,r),r,gold() if i in(0,2) else W)
def search():
    stage('#0B5D45',cam=(-1.9,-13.4,3.9),tgt=(-.35,0,2.45));G=mat('#0E7A5A');M=mat('#BFF3DD');q=R(4)
    gd=gold()
    for ix in range(11):
        for iz in range(7):
            x=-1.2+ix*.72;z=.42+iz*.72;hit=(ix,iz)==(5,3);ball((x,1.6,z),.27 if not hit else .3,gd if hit else (M if q.random()<.12 else G))
    box((2.4,2.1,2.6),(8.4,.5,5.4),mat('#0A4F3B'),bev=.2)
    c=Vector((2.05,-1.1,2.75));torus(c,1.75,.2,gd,(math.pi/2,0,0))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.66,location=c,segments=96,ring_count=48);o=bpy.context.object;o.scale=(1,.24,1);fin(o,mat('#ffffff',0,0,0,1,1.2))
    d=Vector((.72,0,-.72)).normalized();e=c+d*2.95;h=cyl(e,.22,2.1,mat('#F3FFF9'),(0,math.radians(135),0),.1);cyl(c+d*1.98,.15,.4,gd,(0,math.radians(135),0),.03)
def branding():
    stage('#FF8FB8',cam=(-1.9,-13.4,3.9),tgt=(-.35,0,2.45),world=.5);cols=['#2438E0','#FF4B1F','#FFB400','#0B5D45','#B9A4FF','#FFF4F8']
    for i,c in enumerate(cols):
        a=math.radians(62-i*21);p=Vector((2.6,1.7+i*-.09,.55));L=3.9
        o=box((0,0,L/2),(1.25,.07,L),mat(c,.35),bev=.03);o.data.transform(__import__('mathutils').Matrix.Translation((0,0,0)));o.location=(p.x+math.sin(-a+.17)*0,p.y,p.z);o.rotation_euler=(0,-a+.17,0)
        for v in o.data.vertices:v.co.z+=L/2
    n=40;arc=[(1.45*math.cos(t),1.45*math.sin(t)) for t in [math.radians(48+264*i/n) for i in range(n+1)]]
    tube([(x,0,z) for x,z in arc],.46,mat('#FF4B1F',.18,0,.8),loc=(1.5,-1.1,1.95),poly=False)
    ball((1.62,-1.15,1.95),.52,gold())
    for x,y,r in [(-1.7,-2.0,.3),(4.9,-1.6,.44),(-.5,-3.2,.2)]:ball((x,y,r),r,gold() if r!=.3 else mat('#FFF4F8'))
def funnel():
    stage('#FF4B1F',cam=(-1.9,-13,7.4),tgt=(-.35,0,2.75),world=.5);W=mat('#FFF1EA',.2,0,.7);D=mat('#C92F0A')
    pr=[(2.15,2.55),(2.28,2.62),(2.32,2.5),(1.5,1.55),(.62,.95),(.46,.6),(.44,-.35),(.36,-.38),(.34,.6),(.52,1.02),(1.42,1.66),(2.15,2.55)]
    lathe((2.1,.3,1.75),pr,W,sub=1);q=R(7)
    cs=['#2438E0','#FFB400','#FF8FB8','#0B5D45','#B9A4FF','#FFF1EA']
    for i in range(58):
        a=q.random()*6.28;r=q.random()**.5*1.75;z=4.0+q.random()*.25-(1.75-r)*.12;ball((2.1+r*math.cos(a),.3+r*math.sin(a),z),.24,gold() if i%6==0 else mat(q.choice(cs),.22))
    for i in range(11):ball((2.1+q.uniform(-1.3,1.3),.3+q.uniform(-.6,.6),4.9+q.random()*1.5),.24,mat(q.choice(cs),.22))
    ball((2.1,.3,1.05),.3,gold());cyl((2.1,.3,.2),1.25,.4,D,bev=.1);ball((2.1,.3,.7),.3,gold())
    for x,y,r in [(-.9,-1.9,.36),(4.6,-2,.3),(-2.6,-.6,.22)]:ball((x,y,r),r,gold())
    for a in (.5,2.6,4.7):
        tube([(2.1+2.0*math.cos(a),.3+2.0*math.sin(a),4.05),(2.1+2.3*math.cos(a),.3+2.3*math.sin(a),0)],.07,D,poly=True)
def performance():
    stage('#B9A4FF',cam=(-1.9,-13.4,4.3),tgt=(-.35,0,2.45),world=.5);cs=['#F6F2FF','#D8CBFF','#9A7DFF','#6B45F0','#4A22D4'];hs=[.9,1.5,2.2,3.1,4.2]
    for i,h in enumerate(hs):box((-.9+i*1.35,.6,h/2),(1.12,1.5,h),mat(cs[i],.28),bev=.16)
    x=[-.9+i*1.35 for i in range(5)];g=gold()
    for i in range(4):
        for k in range(1,5):
            t=k/5;X=x[i]+(x[i+1]-x[i])*t;Z=hs[i]+.34+(hs[i+1]-hs[i])*t+math.sin(math.pi*t)*.95;ball((X,.2,Z),.05+.02*k/5,mat('#4A22D4'))
    for i in range(5):ball((x[i],.2,hs[i]+(.16+.045*i)),.16+.045*i,g)
    for X,Y,r in [(-2.6,-1.6,.26),(5.3,-1.8,.42)]:ball((X,Y,r),r,g)
def seo():
    stage('#0E3B2E',cam=(-1.9,-13.4,4.7),tgt=(-.35,0,2.50),world=.4);n=22;M=[mat('#D9FF6A',.3),mat('#1B7A5C',.3)]
    for i in range(n):
        a=i/n*math.pi*3.1-1.0;h=.35+i*.2;r=1.65;o=box((2.1+r*math.cos(a)*.62,.4+r*math.sin(a)*.62,h/2),(1.75,.62,h),mat(['#125A44','#1B7A5C','#2FA06F','#77C96C','#B9EB68'][min(4,i*5//n)],.28),(0,0,a),.05)
    cyl((2.1,.4,2.35),.42,4.7,mat('#D9FF6A',.25),bev=.1);ball((2.1,.4,5.08),.42,gold())
    for i in (4,9,14,19):
        a=i/n*math.pi*3.1-1.0;h=.35+i*.2;ball((2.1+1.5*math.cos(a),.4+1.5*math.sin(a),h+.2),.2,gold())
    for X,Y,r in [(-1.5,-1.8,.34),(5.2,-1.2,.26)]:ball((X,Y,r),r,gold())
def paid():
    stage('#FFB400',cam=(-1.9,-13.4,3.9),tgt=(-.35,0,2.45),world=.5);W=mat('#FFFBEF',.2,0,.7);Rr=mat('#FF4B1F',.22,0,.7);d=(0,math.radians(-68),math.radians(14))
    pr=[(.42,-1.5),(.5,-1.42),(.55,-.6),(.85,.4),(1.75,1.7),(1.86,1.74),(1.84,1.62),(.9,.25),(.45,-.6),(.0,-.7)]
    o=lathe((2.9,.3,2.6),pr,W,d,sub=1);from mathutils import Euler
    ax=Euler(d).to_matrix()@Vector((0,0,1));b=Vector((2.9,.3,2.6));cyl(b-ax*1.6,.62,.75,Rr,d,.12);torus(b+ax*1.72,1.82,.13,Rr,d)
    tube([tuple(b-ax*.9),tuple(b-ax*.95+Vector((.1,0,-1.5)))],.2,mat('#2438E0'),poly=True)
    q=R(3);cs=['#2438E0','#FF8FB8','#0B5D45','#FFFBEF']
    for i in range(30):
        t=1.5+q.random()*4.6;s=.12+q.random()*.2;p=b+ax*t+Vector((q.uniform(-1,1),q.uniform(-1,1),q.uniform(-1,1)))*(.35+t*.19);ball(p,s,gold() if i%2 else mat(q.choice(cs),.2))
def web():
    stage('#4A22D4',cam=(-1.9,-13.4,4.1),tgt=(-.35,0,2.45),world=.45);W=mat('#F6F2FF',.3);L=mat('#B9A4FF',.3);rz=-.3
    def win(c,w,h,bar,body,blocks):
        import mathutils;M=mathutils.Euler((0,0,rz)).to_matrix();C=Vector(c)
        def P(x,y,z):return C+M@Vector((x,y,z))
        box(C,(w,.2,h),body,(0,0,rz),.09);box(P(0,-.1,h/2-.26),(w,.24,.52),bar,(0,0,rz),.09)
        for i,k in enumerate(('#FF4B1F','#FFB400','#0B9D6E')):ball(P(-w/2+.32+i*.3,-.24,h/2-.26),.095,mat(k,.2))
        for x,z,bw,bh,m,dp in blocks:box(P(x,-.18,z),(bw,dp,bh),m,(0,0,rz),.05)
    win((3.0,1.6,3.0),4.3,3.5,mat('#FF8FB8'),mat('#FFD3E4'),[(-.9,.2,1.8,1.3,mat('#FF4B1F'),.2),(1.05,.2,1.6,1.3,mat('#FFF4F8'),.2)])
    win((1.7,-.2,2.15),4.4,3.3,L,W,[(-1.0,.25,1.75,1.25,mat('#2438E0',.25),.26),(1.0,.6,1.75,.22,L,.2),(1.0,.25,1.75,.22,L,.2),(.65,-.18,1.05,.22,L,.2),(-1.35,-1.05,1.1,.5,mat('#FFB400'),.3),(.1,-1.05,1.1,.5,L,.22),(1.5,-1.05,.9,.5,L,.22)])
    ball((-.3,-1.6,.42),.42,gold());ball((4.7,-1.6,.3),.3,gold());ball((-2.2,-.8,.22),.22,gold())
    pts=[(0,0),(0,-1.5),(.38,-1.15),(.66,-1.75),(.92,-1.62),(.66,-1.05),(1.15,-1.02)];shape(pts,.09,mat('#FF4B1F',.2,0,.8),(2.9,-1.5,1.55),(math.pi/2,0,-.2),.06,.95)
def social():
    stage('#FF5C93',cam=(-1.9,-13.4,4.1),tgt=(-.35,0,2.45),world=.5);W=mat('#FFF1F6',.18,0,.8);V=mat('#FF4B1F',.15,0,.9)
    def bubble(c,w,h,m,tail=-1,d=.42):
        n=14;r=min(w,h)*.42;pts=[]
        for (cx,cy,a0) in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
            pts+=[(cx+r*math.cos(math.radians(a0+90*i/n)),cy+r*math.sin(math.radians(a0+90*i/n))) for i in range(n+1)]
        shape(pts,d*.3,m,c,(math.pi/2,0,-.12*tail),.17)
        x=c[0]+tail*w*.27;o=lathe((x,c[1],c[2]-h/2+.12),[(.0,-.78),(.07,-.76),(.13,-.68),(.4,.25),(0,.3)],m,(0,math.radians(26*-tail),0),48);o.scale=(1,.62,1)
    def heart(c,s,m,rz=0):
        P=[(16*math.sin(t)**3/15,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/15) for t in [2*math.pi*i/80 for i in range(80)]]
        me=bpy.data.meshes.new('h');bm=bmesh.new();f=bm.faces.new([bm.verts.new((x,-.34,z)) for x,z in P]);r=bmesh.ops.extrude_face_region(bm,geom=[f]);bmesh.ops.translate(bm,vec=(0,.68,0),verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me)
        o=bpy.data.objects.new('h',me);bpy.context.collection.objects.link(o);o.location=c;o.rotation_euler=(0,rz,0);o.scale=(s,)*3;k=o.modifiers.new('r','REMESH');k.mode='VOXEL';k.voxel_size=.045;k.use_smooth_shade=True;q=o.modifiers.new('m','SMOOTH');q.factor=.6;q.iterations=34;fin(o,m)
    bubble((1.3,-.3,3.3),3.5,2.1,W,-1);heart((1.3,-.7,3.3),.8,V)
    bubble((3.7,.9,2.0),2.9,1.8,mat('#2438E0',.18,0,.8),1)
    for i in range(3):ball((2.95+i*.7,.35,2.05),.2,gold())
    heart((4.2,.2,4.5),.75,mat('#FFB400',.15,0,.9),.3);heart((-1.1,-.9,1.0),.6,V,-.3)
    for x,y,r in [(-2.3,-1.8,.24),(.9,-2.2,.38),(5.1,-1.6,.46)]:ball((x,y,r),r,gold())
def curious():
    stage('#15131F',cam=(-1.9,-13.4,4.1),tgt=(-.35,0,2.50),world=.5,kp=1100,rim='#8C7BFF');n=30
    pts=[(1.25*math.cos(t),0,1.25*math.sin(t)) for t in [math.radians(178-232*i/n) for i in range(n+1)]]+[(.28,0,-1.55),(.0,0,-1.95),(0,0,-2.5)]
    tube(pts,.44,mat('#F4F3FA',.16,0,.8),loc=(2.1,.2,4.15));ball((2.1,.2,.62),.62,gold())
    q=R(11)
    for i in range(26):
        a=q.random()*6.28;d=1.6+q.random()*3.4;s=.08+q.random()*.16;ball((2.1+d*math.cos(a),.2+d*math.sin(a)*.7,s),s,gold() if i%3 else mat('#F4F3FA',.2))
def contact():
    stage('#2438E0',cam=(-1.9,-13.4,4.3),tgt=(-.35,0,2.60),world=.5);W=mat('#F6F7FF',.4,0,.1);me=bpy.data.meshes.new('p')
    v=[(0,3,0),(-1.9,-2,.35),(-.28,-2,.2),(0,-1.75,-.95),(.28,-2,.2),(1.9,-2,.35)];f=[(0,1,2),(0,2,3),(0,3,4),(0,4,5)];me.from_pydata(v,[],f);o=bpy.data.objects.new('p',me);bpy.context.collection.objects.link(o);o.location=(2.5,.2,3.3);o.rotation_euler=(math.radians(24),math.radians(-20),math.radians(-52));o.data.materials.append(W);s=o.modifiers.new('s','SOLIDIFY');s.thickness=.035
    for i in range(20):
        t=i/19;ball((1.2-5.6*t,-.2-1.2*t,2.7-2.5*t+math.sin(t*7)*.45),.2-.13*t,gold())
    for x,y,r in [(4.8,-1.6,.42),(.3,-2.2,.28)]:ball((x,y,r),r,gold())
def blog():
    stage('#FFB400',cam=(-1.9,-13.4,4.1),tgt=(-.35,0,2.45),world=.5);cs=[('#FF4B1F',4.2,.7,.1),('#2438E0',3.8,.55,-.14),('#FFFBEF',4.0,.8,.06),('#0B5D45',3.3,.5,-.22),('#FF8FB8',3.0,.62,.12)];z=0
    for c,w,h,r in cs:
        m=mat(c,.4);P=mat('#FFFDF6',.8,0,0);box((2.1,.4,z+h/2),(w-.14,2.5,h-.16),P,(0,0,r),.02);box((2.1,.4,z+.05),(w,2.7,.1),m,(0,0,r),.03);box((2.1,.4,z+h-.05),(w,2.7,.1),m,(0,0,r),.03)
        from mathutils import Euler;p=Vector((2.1,.4,z+h/2))+Euler((0,0,r)).to_matrix()@Vector((0,-1.32,0));box(p,(w,.1,h),m,(0,0,r),.04);z+=h
    ball((2.0,.2,z+.55),.55,gold())
    for x,y,r in [(-1.3,-1.6,.34),(4.9,-1.6,.26)]:ball((x,y,r),r,gold())
def track():
    stage('#15131F',cam=(0,-14,5.4),tgt=(0,0,2.6),world=.5,kp=1200,lens=36,rim='#8C7BFF');P=mat('#F4F3FA',.2,0,.7);n=150;q=R(2)
    def pt(t):return Vector(((-8+16*t)+1.5*math.cos(t*22),1.2+1.7*math.sin(t*22),6.2-5.6*t))
    for s in(-.2,.2):tube([tuple(pt(i/n)+Vector((0,s*1.0,abs(0)))) for i in range(n+1)],.055,P)
    for i in range(22):
        p=pt((i+.5)/22);ball(p+Vector((0,0,.24)),.23,gold())
    for i in range(0,16):
        p=pt((i+.5)/16);tube([tuple(p),(p.x,p.y,0)],.035,mat('#4A4660',.4),poly=True)
S={k:v for k,v in dict(google=google,search=search,branding=branding,funnel=funnel,performance=performance,seo=seo,paid=paid,web=web,social=social,curious=curious,contact=contact,blog=blog,track=track).items()}
def run(name,w,h,spp,out,dev):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;S[name]();sc.render.engine='CYCLES';sc.cycles.samples=spp;sc.cycles.use_denoising=True;sc.cycles.denoiser='OPENIMAGEDENOISE';sc.cycles.max_bounces=8;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.02
    if dev=='gpu':
        p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='HIP';p.get_devices()
        for d in p.devices:d.use=d.type=='HIP'
        sc.cycles.device='GPU'
    else:sc.render.threads_mode='FIXED';sc.render.threads=5
    sc.render.resolution_x=w;sc.render.resolution_y=h;sc.view_settings.view_transform='Khronos PBR Neutral';sc.render.image_settings.file_format='PNG';sc.render.filepath=out;t=time.time();bpy.ops.render.render(write_still=True);print('DONE',name,round(time.time()-t,1),'s',flush=True)
if __name__=='__main__':
    a=sys.argv[1:];w,h,spp,dev,suf=int(a[0]),int(a[1]),int(a[2]),a[3],a[4]
    for n in (a[5:] or S):
        try:run(n,w,h,spp,f'{__import__("os").getcwd()}/out/{n}{suf}.png',dev)
        except Exception as e:print('FAIL',n,repr(e)[:300],flush=True)
