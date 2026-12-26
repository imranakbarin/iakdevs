# Tower Bridge and the Tower of London: what is only there. Seen from bake.py, whose names it uses (it is given them before each call). Heights are metres above the street at the camera, which is 11.2 m above the sea.
import math, numpy as np
from shapely.geometry import Polygon, LineString, Point, box, shape
from shapely.ops import unary_union
from shapely import contains_xy, prepare
ASH,SASH,BRICK,GOTH,GLASS,PORT,RUST,SHOP,RAG,KEEP,LOFTY,RIBBON,SLATE,RIBS,FLAT,PANEL,PLAIN=range(17); SIZES={KEEP:(6.4,7.4),RAG:(5.,6.),LOFTY:(4.6,11.3)}   # (facades.py draws those three in the place of tiles that are not used here)
AT=(51.5090,-.07368); NEAR=(-.0835,51.5018,-.0685,51.5110); WIDE=(-.0960,51.4940,-.0550,51.5190); BRIDGE='Tower Bridge'; DATUM=11.2; WATER=-10.7; SPAN=-2.2
KNOWN={'Tower Bridge House':31,'International House':25,'London Fenchurch Street':19,'All Hallows-by-the-Tower':15,'Butlers Wharf West':24,'Butlers and Colonial':22,'Anchor Brewhouse':27,'New Concordia':22,'Ticket Office':6,'The Pommelers':14,'Saffron Wharf':20,'Horace Jones':26,'Conran':20,'Vanilla':21,'Spice Quay':27,'Landmark Place':32,'Hilton London':27,'The Lalit':15,'Tower Gateway':8}
# the road over the river, from the junction to where it comes down on the south side: east, north, height
AXIS=[(-21,-20,None),(-24,-40,10.15),(-29,-80,9.95),(-34,-119,9.75),(-39,-159,9.85),(-43,-199,10.25),(-47.5,-220,10.7),(-54,-237,11.05),(-62.5,-257,11.4),(-101,-349,12.45),(-117,-387,12.95),(-132.5,-425,12.45),(-170.5,-516,10.9),(-178,-532,10.4),(-186,-550,9.75),(-194,-569,9.05),(-201,-587,8.5),(-208,-606,8.0),(-215,-625,7.5),(-221,-640,None)]
MOATED=[(-338,-65.6),(-314.7,-75.5),(-284.1,-.7),(-276.7,19.2),(-273,23.6),(-268.3,26),(-133.9,45),(-31.4,2),(-32.7,-5.6),(-31.2,-9.2),(-28.4,-11.6),(-32.3,-46.6),(-32.7,-50.2),(-39.4,-92.5),(-44.7,-131.8),(-49.5,-170),(-53.8,-209.6),(-58.1,-213.1),(-60.9,-218.5),(-115.2,-213),(-141.9,-210.6),(-145.3,-210.1),(-191.5,-192.9),(-209.5,-185.7),(-211.6,-191.1),(-231.1,-183.8),(-248,-177.5),(-245.3,-170.3),(-289.7,-152.9),(-306.2,-148.5),(-331.2,-140.5),(-332.8,-129.8),(-329.6,-120.9),(-335,-108),(-342.5,-105),(-346.7,-90.2)]
TOL=Polygon(MOATED); prepare(TOL); WEST=[(-28.4,-11.6),(-32.3,-46.6),(-32.7,-50.2),(-39.4,-92.5),(-44.7,-131.8),(-49.5,-170),(-53.8,-209.6),(-60.9,-233)]; EAST=[(-45,-240.8),(-36.1,-222.4),(-11.7,-34),(-10.2,-20)]
def islands(P_): return [P_(q) for q in([(18.3,1.1),(17.6,1.5),(16.4,2.9),(14.5,5.3),(12.8,7.2),(12.7,8.2),(15.1,9.5),(15.6,9.4),(16.4,8),(17.7,5.6),(18.6,3.2),(19.1,1.5)],[(22.4,9.2),(23.6,6.8),(24.4,4.2),(27.1,1.1),(28.3,.4),(30.5,2.1),(33.1,2.4),(36.2,1),(41.8,1.9),(41,6.3),(35.3,8.7)])]   # (the crossing island and the pavement opposite, as the street camera sees them)
def zebra(x,y): return True
def zigzag(e,x,y): return False
def width(s): n=name(s[0]); return 10. if n in('Tower Bridge',) else 11. if n=='Tower Bridge Approach' and not s[4] else 15.4 if n=='East Smithfield' and not s[4] else 0
RIVERWAY=LineString([(-57,-246),(-101,-349),(-133,-425),(-176,-529)])
def skip(x,q,part,own,nm): return nm.startswith(('Tower Bridge North','Tower Bridge South','Northern Gate','Southern Gate','Bridgemaster')) or RIVERWAY.distance(m(shape(x['geometry'])).centroid)<3
def ground():
    global OVER,YARD,DOCKS,DITCH,PIERS
    PIERS=[max(polys(m(shape(x['geometry'])).buffer(0)),key=lambda g:g.area) for x in B.values() if name(x) in('Tower Bridge North Tower','Tower Bridge South Tower')]
    deck=next(g for g in (m(shape(x['geometry'])).buffer(0) for x in L('infrastructure') if cls(x)=='bridge' and name(x)==BRIDGE and x['geometry']['type']=='Polygon')); south=LineString([a[:2] for a in AXIS[-9:]]).buffer(10.4,cap_style=2); start=Polygon([(-29,-18),*WEST,*EAST,(-10,-18)])
    OVER=unary_union([start.buffer(.05),deck.buffer(.05),south,LineString([(-49,-225),(-62,-256)]).buffer(9.3,cap_style=2),*[p.buffer(.1) for p in PIERS]]).buffer(0); OVER=max(polys(OVER),key=lambda p:p.area)
    inside=[t[5] for t in todo if TOL.contains(t[5].centroid)]; ditch=max(polys(m(shape(next(x for x in L('land_use') if name(x)=='The Ditch')['geometry'])).buffer(0)),key=lambda p:p.area)
    YARD=unary_union([g for g in inside if g.distance(Point(-165,-100))<150]).buffer(9).buffer(-9.2); YARD=Polygon(max(polys(YARD),key=lambda p:p.area).exterior).buffer(0); prepare(YARD); DITCH=max(polys(TOL.difference(YARD).difference(OVER).buffer(-.4).buffer(.4)),key=lambda p:p.area)
    DOCKS=[(p,-10.7 if 'Saviour' in name(x) else -9.4) for x in L('water') if cls(x) in('dock','water') and 'Polygon' in x['geometry']['type'] for p in polys(m(shape(x['geometry'])).buffer(0).intersection(AREA)) if p.area>300]; wet=[m(shape(x['geometry'])).buffer(0).intersection(box(-1500,-1500,1500,1500)) for f in('water','wide/water') for x in L(f) if cls(x) in('river','sea','dock','water') and 'Polygon' in x['geometry']['type']]
    homes=[m(shape(x['geometry'])).buffer(3) for f in('building','wide/building') for x in L(f)]; ramp=LineString([a[:2] for a in AXIS]).buffer(27,cap_style=2); unsure=unary_union([unary_union(wet).buffer(9),*homes,ramp.difference(box(-60,-22,60,60)),DITCH.buffer(7)]); prepare(unsure)
    near,far=grids(Survey('dem'),unsure,AREA,(-1320,-1320,1320,1320),lambda x,y:(LON0+x/KX,LAT0+y/KY),DATUM,3.4); base=Ground(near,far,AREA); ax=[(x,y,round(base.h(x,y),2) if z is None else z-DATUM) for x,y,z in AXIS]
    return Ground(near,far,AREA,[Ramp(OVER,ax),Level(DITCH,-8.2)])
def pools(): return DOCKS
def level(nm,p,own):   # the height a building stands at, where the middle of the ground round it will not do
    if nm=='HMS Belfast': return WATER
    if not TOL.contains(p.centroid): return None
    q=m(shape(own['geometry'])).buffer(0) if own else p; z=sorted(LAND.plain(*c) for g in polys(q) for c in g.buffer(.6).exterior.segmentize(6).coords if contains_xy(YARD,*c)); return z[len(z)//2] if z else LAND.plain(p.centroid.x,p.centroid.y)
def border(a,b,l,r,z):
    lo=min(l[0],r[0]),min(l[1],r[1]); hi=max(l[0],r[0]),max(l[1],r[1]); mid=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
    if roadp.distance(mid)<.3: return   # (no wall across a street)
    if max(hi[0]-lo[0],hi[1]-lo[1])<.25 or water.distance(mid)<.5 or YARD.distance(mid)<1.2: return
    if l[0]+l[1]>r[0]+r[1]: a,b,lo,hi=b,a,lo[::-1],hi[::-1]   # (the wall looks to the left: that side is lower)
    if z.z if isinstance(z,Level) else 0: c=(150,140,118)
    else: c=(168,160,144)
    n=math.dist(a,b)/3.2; uv=lambda z0,z1,z2,z3:[(0,z0/3.2),(n,z1/3.2),(n,z2/3.2),(0,z3/3.2)]; d=math.dist(a,b); nx,ny=(b[1]-a[1])/d*.4,-(b[0]-a[0])/d*.4; a2,b2=(a[0]+nx,a[1]+ny),(b[0]+nx,b[1]+ny); T=1.1
    C.quad((*b,lo[1]-.3),(*a,lo[0]-.3),(*a,hi[0]+T),(*b,hi[1]+T),uv=uv(lo[1]-.3,lo[0]-.3,hi[0]+T,hi[1]+T),c=c,t=ASH,sd=9); C.quad((*a2,hi[0]-.1),(*b2,hi[1]-.1),(*b2,hi[1]+T),(*a2,hi[0]+T),uv=uv(0,0,1.2,1.2),c=c,t=ASH,sd=9); C.quad((*b,hi[1]+T),(*a,hi[0]+T),(*a2,hi[0]+T),(*b2,hi[1]+T),c=c,t=PLAIN,sd=9)
FORT=(172,161,136); PALE=(208,200,180); WARSHIP=(118,130,146)
def fort(nm,p): return TOL.contains(p.centroid) and not nm.startswith(('White','Waterloo','New Arm','Royal Reg'))
def tall(nm,p,q):   # heights the map does not have
    if not TOL.contains(p.centroid): return None
    if nm.startswith(('Byward','Beauchamp','Devereux','Middle')): return 13.5
    if nm.startswith(('Bell','Bloody','Lanthorne','Salt','St. Thomas','Well','Cradle')): return 12
    if nm.startswith(('New Arm','Royal Reg')): return 13
    return 8.2 if p.area>250 else 7 if p.area>60 else 6
def style(nm,q,part,p,H,z0,a,k,fc,rs,rh,mat):
    if TOL.contains(p.centroid):
        if nm=='White Tower': return dict(c=(214,206,184),t=KEEP if a>200 and z0<1 else ASH,rc=(92,100,104) if rs in('dome','pyramidal') else (120,124,122),rt=PLAIN if rs=='dome' else RIBS,sd=3,plain=True)
        if nm=='Waterloo Block': return dict(c=(188,176,146),t=GOTH if a>60 else ASH,rc=(92,98,104),rt=SLATE,sd=k%250+5,plain=True,merlon=rs in(None,'flat') and a>15)
        if nm.startswith('New Arm'): return dict(c=(138,84,62),t=BRICK,rc=(96,92,88),rt=SLATE,plain=True)
        if nm.startswith(('Royal Reg','Queen')): return dict(c=(190,180,158),t=SASH,rc=(92,98,104),plain=True)
        big=a>40; return dict(c=tuple(int(v*(.94+.03*(k%5))) for v in FORT),t=RAG if big and H-z0>4 else ASH,rc=(132,126,112) if rs in(None,'flat') else (104,84,70),rt=SLATE,sd=k%250+5,plain=True,merlon=rs in(None,'flat') and H-z0>4.5)
    if nm=='HMS Belfast': return dict(c=WARSHIP if fc is None or rough(fc) or True else fc,t=PLAIN,rc=(104,112,120),rt=PLAIN,plain=True)
    if nm=='City Hall': return dict(c=(96,110,118),t=GLASS if a>60 else PLAIN,rc=(120,130,134),rt=RIBS,plain=True)
    if nm=='Sky Garden': return dict(c=(150,162,170),t=GLASS,rc=(140,150,156),rt=PLAIN,plain=True)
    if nm=='The Tower Hotel': return dict(c=(158,148,132),t=RIBBON if a>60 else ASH,rc=(120,116,108),rt=PLAIN,plain=a<400)
    if nm.startswith(('Custom House','Corporation of Trinity')): return dict(c=(204,198,184),t=SASH,base=RUST,rc=(110,112,112))
    if nm=='London Bridge': return dict(c=(150,156,158),t=RIBBON,rc=(168,172,172),rt=RIBS,plain=True)
    if nm.startswith(('Butlers','Anchor','New Conc','Saffron','Spice','Cinnamon',"Hay's",'The Lalit','Devon','International','Vanilla','Tea Trade')): return dict(c=((150,116,82),(138,86,62),(158,128,90))[k%3],t=BRICK,base=SHOP if a>300 else None,rc=(92,92,94))
    if nm.startswith(('Tower Bridge House','PwC','Ernst','Landmark','Hilton','Soci','Southwark Council')) or mat=='glass': return dict(c=(150,158,162),t=GLASS,rc=(128,132,132))
    if part and nm=='' and 150<a: return dict(c=(200,194,180),t=PORT,rc=(120,122,120))
# ---- the bridge. s runs along it from the middle of the north tower, t across it (to the east), z is up; the deck follows AXIS
N0=np.array([-100.85,-349.25]); S0=np.array([-132.8,-425.4]); LEN=float(np.hypot(*(S0-N0))); U=(S0-N0)/LEN; V=np.array([-U[1],U[0]]); GATES=(-96.9,LEN+97.3); HALF=9.2
at_=lambda s,t:(float(N0[0]+U[0]*s+V[0]*t),float(N0[1]+U[1]*s+V[1]*t)); X=lambda q:(*at_(q[0],q[1]),q[2])
STONE_=(203,193,170); GRAN=(160,154,142); ROOF=(98,108,118); BLUE=(74,132,170); LIGHT=(222,227,228); GOLD_=(196,156,70)
def dz(s): return LAND.zones[0].h(*at_(s,0))
def q4(a,b,c_,d,out,c,t=PLAIN,uv=None,sd=2):   # a four-cornered face that looks the way of out (all in s, t, z)
    n=np.cross(np.subtract(b,a),np.subtract(c_,a)); Q=[a,b,c_,d]; uv=uv or [(0,0),(1,0),(1,1),(0,1)]
    if np.dot(n,out)*(1 if np.cross([1,0,0],[0,1,0])[2]*(U[0]*V[1]-U[1]*V[0])>0 else -1)<0: Q=Q[::-1]; uv=uv[::-1]
    # (s, t, z) may be a left-handed frame: what counts is the way round on the ground
    if U[0]*V[1]-U[1]*V[0]<0: Q=Q[::-1]; uv=uv[::-1]
    C.quad(*map(X,Q),uv=uv,c=c,t=t,sd=sd)
def beam(a,b,w,h,c,sd=2):
    a,b=np.array(a,float),np.array(b,float); d=b-a; d/=np.linalg.norm(d) or 1; e=np.array([0,1.,0]) if abs(d[1])<.7 else np.array([1.,0,0]); f=np.cross(d,e); f/=np.linalg.norm(f); e=np.cross(f,d); e*=w/2; f*=h/2
    for p,q in((e,f),(f,-e),(-e,-f),(-f,e)): q4(a+p-q,b+p-q,b+p+q,a+p+q,p,c,sd=sd)
def bx(s0,s1,t0,t1,z0,z1,c,t=ASH,cap=True,sd=2,base=False):
    f=lambda A,B,o: q4((*A,z0),(*B,z0),(*B,z1),(*A,z1),o,c,t,[(0,z0/SIZE[t][1]),(max(1,round(math.dist(A,B)/SIZE[t][0])) if t not in(ASH,PLAIN) else math.dist(A,B)/3.2,z0/SIZE[t][1]),(max(1,round(math.dist(A,B)/SIZE[t][0])) if t not in(ASH,PLAIN) else math.dist(A,B)/3.2,z1/SIZE[t][1]),(0,z1/SIZE[t][1])],sd)
    f((s0,t0),(s0,t1),(-1,0,0)); f((s1,t0),(s1,t1),(1,0,0)); f((s0,t0),(s1,t0),(0,-1,0)); f((s0,t1),(s1,t1),(0,1,0))
    if cap: q4((s0,t0,z1),(s1,t0,z1),(s1,t1,z1),(s0,t1,z1),(0,0,1),c,PLAIN,sd=sd)
    if base: q4((s0,t0,z0),(s1,t0,z0),(s1,t1,z0),(s0,t1,z0),(0,0,-1),c,PLAIN,sd=sd)
def storeys(A,B,z0,z1,n,o,c,t,sd=2): q4((*A,z0),(*B,z0),(*B,z1),(*A,z1),o,c,t,[(0,0),(max(1,round(math.dist(A,B)/SIZE[t][0])),0),(max(1,round(math.dist(A,B)/SIZE[t][0])),n),(0,n)],sd)
def sheet_(poly,put,o,c,t=ASH,sd=2):   # a flat shape stood up: put turns its (across, up) into (s, t, z)
    for g in polys(poly):
        for a,b,d in tris(g):
            Q=[put(a),put(b),put(d)]; uv=[(q[0]/3.2,q[1]/3.2) for q in(a,b,d)]; W=[np.array(X(q)) for q in Q]; nn_=np.cross(W[1]-W[0],W[2]-W[0]); O=np.array([*(U*o[0]+V*o[1]),o[2]])
            if np.dot(nn_,O)<0: W=W[::-1]; uv=uv[::-1]
            C.tri(*[tuple(map(float,w)) for w in W],uv=uv,c=c,t=t,sd=sd)
def pointed(hw,spring,apex,n=7):   # a pointed arch, from its left foot over the top to its right foot
    r=apex-spring; L_=[(-hw+hw*(1-math.cos(i/n*math.pi/2))**1.0,spring+r*math.sin(i/n*math.pi/2)**.92) for i in range(n+1)]; L_[-1]=(0,apex); return [(-hw,0)]+L_+[(-x,z) for x,z in L_[::-1][1:]]+[(hw,0)]
def octagon(s,t,r,z0,z1,c,tile=PANEL,n=1,r1=None,sd=2):
    r1=r if r1 is None else r1; P_=lambda k,q:(s+q*math.cos((k+.5)*math.pi/4),t+q*math.sin((k+.5)*math.pi/4))
    for k in range(8): m_=(k+1)*math.pi/4; o=(math.cos(m_),math.sin(m_),.01); q4((*P_(k,r),z0),(*P_(k+1,r),z0),(*P_(k+1,r1),z1),(*P_(k,r1),z1),o,c,tile,[(0,0),(1,0),(1,n),(0,n)] if tile not in(PLAIN,ASH) else [(0,z0/3.2),(r*.24,z0/3.2),(r*.24,z1/3.2),(0,z1/3.2)],sd)
def ring_course(s0,s1,t0,t1,z,h_=.7,o=.4,c=STONE_): bx(s0-o,s1+o,t0-o,t1+o,z,z+h_,c,PLAIN,True,base=True)
def passage(s,hs,ht,hw,spring,apex,z,top_):   # the lower part of a tower with the road through it
    arch=pointed(hw,spring,apex); wall=box(-ht,0,ht,top_).difference(Polygon(arch))
    for o in(-1,1): sheet_(wall,lambda q,o=o:(s+o*hs,q[0],z+q[1]),(o,0,0),STONE_); [beam((s+o*(hs+.12),a[0]*1.03,z+a[1]+.1),(s+o*(hs+.12),b[0]*1.03,z+b[1]+.1),.5,.35,STONE_) for a,b in zip(arch[1:-1],arch[2:-1])]
    for a,b in zip(arch,arch[1:]): mid=((a[0]+b[0])/2,(a[1]+b[1])/2); q4((s-hs,a[0],z+a[1]),(s+hs,a[0],z+a[1]),(s+hs,b[0],z+b[1]),(s-hs,b[0],z+b[1]),(0,-mid[0]*.6,spring*.6-mid[1]) if mid[1]>spring else (0,-mid[0],0),GRAN,ASH,[(0,a[1]/3),(3,a[1]/3),(3,b[1]/3),(0,b[1]/3)])
    for o in(-1,1): storeys((s-hs,o*ht),(s+hs,o*ht),z,z+top_,1,(0,o,0),STONE_,LOFTY)
def gable(s,t,o,along,w,z0,z1,z2,deep):   # a stone gable with a window, and its little roof running back; o: the way it looks, along: 0 = s, 1 = t
    f=Polygon([(-w/2,z0),(w/2,z0),(w/2,z1),(0,z2),(-w/2,z1)]); put=(lambda q:(s,t+q[0],q[1])) if along==0 else (lambda q:(s+q[0],t,q[1])); O=(o,0,0) if along==0 else (0,o,0); sheet_(f,put,O,STONE_)
    e=.06*o; g=lambda x,z:((s+e,t+x,z) if along==0 else (s+x,t+e,z)); q4(g(-w*.24,z0+.6),g(w*.24,z0+.6),g(w*.24,z1+(z2-z1)*.35),g(-w*.24,z1+(z2-z1)*.35),O,STONE_,GOTH)
    for k in(-1,1):
        b=(lambda x,z,d:(s-o*d,t+x,z) if along==0 else (s+x,t-o*d,z)); q4(b(k*w/2,z1,0),b(0,z2,0),b(0,z2,deep),b(k*w/2,z1,deep),(0,k,1) if along==0 else (k,0,1),ROOF,SLATE,[(0,0),(1.5,0),(1.5,1),(0,1)]); q4(b(k*w/2,z0,0),b(k*w/2,z1,0),b(k*w/2,z1,deep),b(k*w/2,z0,deep),(0,k,0) if along==0 else (k,0,0),STONE_,ASH)
        beam(g(k*w/2,z1),g(0,z2),.5,.4,STONE_)
    a=g(0,z2); octagon(a[0],a[1],.22,z2-.2,z2+1.6,GOLD_,PLAIN,r1=.02)
def hip(s,t,hs,ht,rs_,rt,z0,z1,c=ROOF):   # a steep roof from one rectangle to a small one
    A=[(-hs,-ht),(hs,-ht),(hs,ht),(-hs,ht)]; B_=[(-rs_,-rt),(rs_,-rt),(rs_,rt),(-rs_,rt)]
    for i in range(4): a,b,d,e=A[i],A[(i+1)%4],B_[(i+1)%4],B_[i]; o=((0,-1,.3),(1,0,.3),(0,1,.3),(-1,0,.3))[i]; l=math.dist(a,b)/3; r=math.dist(d,e)/3; q4((s+a[0],t+a[1],z0),(s+b[0],t+b[1],z0),(s+d[0],t+d[1],z1),(s+e[0],t+e[1],z1),o,c,SLATE,[(0,0),(l,0),((l+r)/2,(z1-z0)/3),((l-r)/2,(z1-z0)/3)])
    q4(*[(s+x,t+y,z1) for x,y in B_],(0,0,1),c)
def main_tower(s):
    z=dz(s); hs,ht=5.,9.65; TR=2.05; lv=[12.,23.3,34.6,45.9]
    passage(s,hs,ht,4.95,5.4,10.1,z,12.)
    for a,b in zip(lv,lv[1:]):
        for o in(-1,1): storeys((s+o*hs,-ht),(s+o*hs,ht),z+a,z+b,1,(o,0,0),STONE_,LOFTY); storeys((s-hs,o*ht),(s+hs,o*ht),z+a,z+b,1,(0,o,0),STONE_,LOFTY)
    for h_ in lv: ring_course(s-hs,s+hs,-ht,ht,z+h_-.35)
    for o in(-1,1):   # balconies over the road, bays over the river
        bx(*sorted((s+o*hs,s+o*(hs+1.0))),-4.2,4.2,z+12.3,z+13.5,STONE_,PLAIN,base=True); bx(s-1.9,s+1.9,*sorted((o*ht,o*(ht+1.1))),z+13,z+33.4,STONE_,PANEL,base=True)
        gable(s+o*(hs+.35),0,o,0,7.4,z+46.2,z+50.4,z+56,hs+.35); gable(s,o*(ht+.35),o,1,5.2,z+46.2,z+50,z+55,5.5)
        for w in(-1,1):
            octagon(s+o*hs,w*ht,TR,z-1.5,z+49.4,STONE_,PANEL,8); [octagon(s+o*hs,w*ht,TR+.28,z+h_,z+h_+.7,STONE_,PLAIN) for h_ in(*[v-.35 for v in lv],48.9)]; octagon(s+o*hs,w*ht,TR+.28,z+49.6,z+49.61,STONE_,PLAIN,r1=.1); octagon(s+o*hs,w*ht,TR*.86,z+49.6,z+58.6,ROOF,PLAIN,r1=.12); octagon(s+o*hs,w*ht,.16,z+58.4,z+60.6,GOLD_,PLAIN,r1=.02)
            for k in range(8): a=(k+.5)*math.pi/4; spike(C,*at_(s+o*hs+math.cos(a)*(TR+.1),w*ht+math.sin(a)*(TR+.1)),z+49.5,.17,2.0,STONE_,2)
    q4((s-hs,-ht,z+46.2),(s+hs,-ht,z+46.2),(s+hs,ht,z+46.2),(s-hs,ht,z+46.2),(0,0,1),GRAN); hip(s,0,hs-.4,ht-.6,.5,3.2,z+46.2,z+63.5)
    beam((s,-3.4,z+63.9),(s,3.4,z+63.9),.25,.8,GOLD_); [octagon(s,w*3.2,.24,z+63.5,z+68,GOLD_,PLAIN,r1=.02) for w in(-1,1)]
def gate(s,o):   # the smaller towers on the banks; o: which way the river is
    z=dz(s); hs,ht=4.2,10.4; TR=1.55; passage(s,hs,ht,5.2,4.6,8.6,z,10.4)
    for k in(-1,1): storeys((s+k*hs,-ht),(s+k*hs,ht),z+10.4,z+15.6,1,(k,0,0),STONE_,GOTH); storeys((s-hs,k*ht),(s+hs,k*ht),z+10.4,z+15.6,1,(0,k,0),STONE_,GOTH); bx(s-hs,s+hs,*sorted((k*5.6,k*ht)),-12.5,z+.02,GRAN)
    for h_ in(10.1,15.4): ring_course(s-hs,s+hs,-ht,ht,z+h_)
    for a in(-1,1):
        for w in(-1,1): octagon(s+a*hs,w*ht,TR,-12.5,z+17.4,STONE_,PANEL,5); octagon(s+a*hs,w*ht,TR+.22,z+17.2,z+17.9,STONE_,PLAIN); octagon(s+a*hs,w*ht,TR*.95,z+17.9,z+23,ROOF,PLAIN,r1=.1); octagon(s+a*hs,w*ht,.13,z+22.8,z+24.4,GOLD_,PLAIN,r1=.02)
        gable(s+a*(hs+.25),0,a,0,6,z+16,z+18.4,z+22,hs)
    q4((s-hs,-ht,z+16.1),(s+hs,-ht,z+16.1),(s+hs,ht,z+16.1),(s-hs,ht,z+16.1),(0,0,1),GRAN); hip(s,0,hs-.3,ht-.8,.4,5.4,z+16.1,z+23.6); [octagon(s,w*5.4,.2,z+23.4,z+27,GOLD_,PLAIN,r1=.02) for w in(-1,1)]
def parapet(s0,s1,t,o,low):   # the side of the deck: girder below, blue and white panels above; low(s): how deep the girder is
    n=max(1,round(abs(s1-s0)/2.75)); S_=[s0+(s1-s0)*i/n for i in range(n+1)]
    for a,b in zip(S_,S_[1:]):
        za,zb=dz(a),dz(b)
        for k,w in((o,t+o*.12),(-o,t-o*.12)): q4((a,w,za-.05),(b,w,zb-.05),(b,w,zb+1.15),(a,w,za+1.15),(0,k,0),BLUE)
        beam((a,t,za+1.2),(b,t,zb+1.2),.36,.14,LIGHT); beam((a,t,za),(a,t,za+1.45),.34,.34,LIGHT); e=t+o*.17; beam((a+.25,e,za+.2),(b-.25,e,zb+1.0),.06,.1,LIGHT); beam((a+.25,e,za+1.0),(b-.25,e,zb+.2),.06,.1,LIGHT)
        w=t+o*.2; q4((a,w,za-low(a)),(b,w,zb-low(b)),(b,w,zb-.05),(a,w,za-.05),(0,o,0),BLUE); beam((a,w,za-low(a)),(b,w,zb-low(b)),.5,.3,LIGHT); beam((a,w+o*.03,za-low(a)),(a,w+o*.03,za-.05),.1,.22,LIGHT)
def under(s0,s1,low):
    n=max(1,round(abs(s1-s0)/4)); S_=[s0+(s1-s0)*i/n for i in range(n+1)]
    for a,b in zip(S_,S_[1:]): q4((a,-HALF,dz(a)-low(a)),(b,-HALF,dz(b)-low(b)),(b,HALF,dz(b)-low(b)),(a,HALF,dz(a)-low(a)),(0,0,-1),(64,84,98))
def chain(sa,za,sb,zb,t,deep,sag,rods):   # one stiffened chain: two curved chords with lattice between them, from the higher end to the lower
    n=max(6,round(abs(sb-sa)/3.4)); up_=[]; dn=[]
    for i in range(n+1): k=i/n; s=sa+(sb-sa)*k; z=za+(zb-za)*k-sag*4*k*(1-k); w=deep*(4*k*(1-k))**.8/2+.35; up_.append((s,t,z+w)); dn.append((s,t,z-w))
    for i in range(n): beam(up_[i],up_[i+1],.62,.5,BLUE); beam(dn[i],dn[i+1],.62,.5,BLUE); beam(up_[i],dn[i+1],.22,.2,LIGHT); beam(dn[i],up_[i+1],.22,.2,LIGHT); beam(up_[i],dn[i],.3,.24,BLUE)
    if rods:
        for i in range(1,n,2): s,_,z=dn[i]; z1=dz(s)+1.2; (beam((s,t,z1),(s,t,z),.16,.16,LIGHT) if z-z1>.4 else None)
def walkway(t):   # up between the towers
    s0,s1=5.,LEN-5.; z0=dz(0)+33.6; z1=z0+4.7; n=20; S_=[s0+(s1-s0)*i/n for i in range(n+1)]
    for w,o in((t-1.9,-1),(t+1.9,1)):
        q4((s0,w-o*.2,z0+.5),(s1,w-o*.2,z0+.5),(s1,w-o*.2,z1-.4),(s0,w-o*.2,z1-.4),(0,o,0),(150,170,178),GLASS,[(0,0),(48,0),(48,1),(0,1)])
        for z,h_ in((z0+.1,.7),(z1-.1,.6),((z0+z1)/2,.2)): beam((s0,w,z),(s1,w,z),.4,h_,BLUE if h_>.3 else LIGHT)
        for a,b in zip(S_,S_[1:]): beam((a,w,z0+.3),(b,w,z1-.3),.22,.26,LIGHT); beam((a,w,z1-.3),(b,w,z0+.3),.22,.26,LIGHT); beam((a,w,z0),(a,w,z1),.34,.3,LIGHT)
        for k in range(8):   # brackets that curve down to the towers
            f=lambda i:(i/8*9.,z0-3.6*(1-math.sin(i/8*math.pi/2)))
            for e,g in((s0,1),(s1,-1)): a,b=f(k),f(k+1); beam((e+g*a[0],w,a[1]),(e+g*b[0],w,b[1]),.35,.35,BLUE)
    q4((s0,t-1.9,z0),(s1,t-1.9,z0),(s1,t+1.9,z0),(s0,t+1.9,z0),(0,0,-1),(120,146,160)); [q4((s0,t+k*2.1,z1+.2),(s1,t+k*2.1,z1+.2),(s1,t,z1+1.1),(s0,t,z1+1.1),(0,k,1),(150,160,164),RIBS,[(0,0),(30,0),(30,.7),(0,.7)]) for k in(-1,1)]
def deck(wb):   # the piers belong to what you can walk on
    global WB0; WB0=wb; return unary_union([wb,*PIERS]).buffer(.05)
def bridge():
    flat=lambda s:1.5; leaf=lambda s:1.3+4.0*min(1,abs(s-LEN/2)/31)**2; C.lift=0; d=wb.intersection(box(-400,-600,100,0))
    for p in PIERS:
        q=p.buffer(.05); z=dz(np.dot(np.array(p.centroid.coords[0])-N0,U)); foot=Polygon(q.exterior); walls(C,foot,-15,z+.05,GRAN,ASH,2); [walls(C,foot.buffer(o,quad_segs=3),a,b,GRAN,ASH,2) for o,a,b in((.7,-15,-8.6),(.35,z-1.2,z-.6))]; [top(C,g,b,GRAN,PLAIN,2) for o,b in((.7,-8.6),(.35,z-.6)) for g in polys(foot.buffer(o,quad_segs=3).difference(foot))]
        rim=foot.exterior.difference(WB0.buffer(.4))
        for l in lines_of(rim):
            for g in polys(l.buffer(.25,cap_style=2,join_style=2)): walls(C,g,z,z+1.2,STONE_,ASH,2); top(C,g,z+1.2,STONE_,PLAIN,2)
    main_tower(0); main_tower(LEN); gate(GATES[0],1); gate(GATES[1],-1)
    for t,o in((HALF,1),(-HALF,-1)):
        parapet(GATES[0]+4.4,-10.4,t,o,flat); parapet(LEN+10.4,GATES[1]-4.4,t,o,flat); parapet(10.4,LEN-10.4,t,o,leaf)
        for a,b,g in((-5.,-62.,GATES[0]+3.4),(LEN+5.,LEN+62.5,GATES[1]-3.4)): z=dz(b); chain(a,dz(a)+34.5,b,z+3.1,t,5.4,6.2,True); chain(g,dz(g)+14.2,b,z+3.1,t,2.8,1.6,True); octagon(b,t,.55,z+1.2,z+3.9,LIGHT,PLAIN)
        walkway(o*7.5)
    under(GATES[0]+4,-9,flat); under(LEN+9,GATES[1]-4,flat); under(9,LEN-9,leaf)
def landmarks(): pass
def bridge_lamps(): return [[round(q[0],2),round(-q[1],2),2,0] for s in(-78,-52,-26,26,LEN-26,LEN+26,LEN+52,LEN+78) for t in(-HALF+.35,HALF-.35) for q in[at_(s,t)]]
def raised(): return [(Polygon([at_(s+a*6.5,b*11) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]),z) for s,z in((0,46),(LEN,46),(GATES[0],16),(GATES[1],16))]
# ---- the skyline: the towers of the City and the Shard, in the parts the map has them in
def skyline():
    P_={}; done=set(); reach=m(box(*WIDE)).intersection(box(-1290,-1290,1290,1290))
    for x in L('wide/building_part'): P_.setdefault(x['properties']['building_id'],[]).append(x)
    for x in L('wide/building'):
        q=x['properties']; ps=P_.get(q['id'],[]); g=m(shape(x['geometry'])).buffer(0); nm=name(x); top_=max([num(q)[1] or 0]+[num(y['properties'])[1] or 0 for y in ps])
        if AREA.contains(g.centroid) or not reach.contains(g) or (not ps and nm not in('The Shard',)) or top_<52: continue
        done.add(q['id']); base=polys(g); z=lift(g.centroid.x,g.centroid.y); FAR.lift=z; k=h(q['id']); cx,cy=g.centroid.x,g.centroid.y
        if nm=='The Shard': shard(max(base,key=lambda p:p.area)); continue
        if nm.startswith('30 St Mary'): gherkin(cx,cy); continue
        c=((132,146,156),(150,160,166),(118,134,146),(164,170,170))[k%4]
        for y in ps:
            r=y['properties']; z0,z1=num(r); fc=hexc(r['facade_color']) if r.get('facade_color') else None; cc=fc if fc and rough(fc) else c
            for p in polys(m(shape(y['geometry'])).buffer(0).simplify(.5)):
                if p.area>25: H=z1 or top_; roof(FAR,p,max(H,z0+.5),r.get('roof_height') or (min(6,H*.2) if r.get('roof_shape') not in(None,'flat') else 0),r.get('roof_shape'),r.get('roof_direction'),cc,(120,130,134),GLASS if H>40 or k%3 else PORT,GLASS if r.get('roof_shape')=='skillion' else RIBS,k%250+5,z0)
    FAR.lift=0; return done
def loft(rings,c,t,sd,bay=1.5,fl=3.6):   # skins a stack of outlines, each (points, height)
    for (a,za),(b,zb) in zip(rings,rings[1:]):
        for i in range(len(a)): j=(i+1)%len(a); n=max(1,round(math.dist(a[i],a[j])/bay)); FAR.quad((*a[i],za),(*a[j],za),(*b[j],zb),(*b[i],zb),uv=[(0,za/fl),(n,za/fl),(n,zb/fl),(0,zb/fl)],c=c,t=t,sd=sd)
def shard(p):   # eight sloping sheets of glass that do not quite meet at the top
    r=ring(p.minimum_rotated_rectangle); cx,cy=p.centroid.x,p.centroid.y; a=math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0]); P8=lambda w,cut:[(cx+math.cos(a)*x-math.sin(a)*y,cy+math.sin(a)*x+math.cos(a)*y) for x,y in((-w,-w*cut),(-w*cut,-w),(w*cut,-w),(w,-w*cut),(w,w*cut),(w*cut,w),(-w*cut,w),(-w,w*cut))]
    loft([(P8(29*(1-z/335),.62+.2*z/310),z) for z in(0,40,90,150,210,260,290)],(150,166,176),GLASS,7)
    for i in range(8): A,B_=P8(29*(1-290/335),.8),P8(29*(1-(306 if i%2 else 299)/335),.8); j=(i+1)%8; FAR.quad((*A[i],290),(*A[j],290),(*B_[j],306 if i%2 else 299),(*B_[i],306 if i%2 else 299),c=(150,166,176),t=PLAIN,sd=7); FAR.quad((*A[j],290),(*A[i],290),(*B_[i],306 if i%2 else 299),(*B_[j],306 if i%2 else 299),c=(150,166,176),t=PLAIN,sd=7)
def gherkin(cx,cy):
    prof=[(0,24.5),(20,26.5),(45,28),(70,28.2),(95,26.6),(120,22.8),(140,17.8),(155,12.4),(168,6.6),(176,2.6),(180,.3)]
    for k in range(len(prof)-1):   # dark bands wind round it
        (z0,r0),(z1,r1)=prof[k],prof[k+1]
        for i in range(24): f=lambda r,z,e:(cx+r*math.cos((e+z*.018)/24*6*math.pi/3+z*.012),cy+r*math.sin((e+z*.018)/24*6*math.pi/3+z*.012),z); FAR.quad(f(r0,z0,i),f(r0,z0,i+1),f(r1,z1,i+1),f(r1,z1,i),uv=[(i*4,z0/3.6),(i*4+4,z0/3.6),(i*4+4,z1/3.6),(i*4,z1/3.6)],c=(70,92,100) if i%4==0 else (142,160,168),t=GLASS,sd=9)
def meta(): return {'bridge':{'a':[-62.5,257],'b':[-170.5,516]},'lampYaw':1.17,'lampColour':'#4a7fa4','pools':[{'p':[[round(a,1),round(-b,1)] for a,b in p.simplify(.3).exterior.coords[:-1]],'y':z} for p,z in DOCKS if z>WATER+.1]}
