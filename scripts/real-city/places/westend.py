# Piccadilly Circus and Trafalgar Square, with the streets between them: what is only there. Seen from bake.py, whose names it uses (it is given them before each call). Heights are metres above the street at the Piccadilly camera, which is 19.3 m above the sea.
import math, importlib, numpy as np
from shapely.geometry import Polygon, LineString, Point, box, shape
from shapely.ops import unary_union, substring
from shapely import contains_xy, prepare, affinity
ASH,SASH,BRICK,GOTH,GLASS,PORT,RUST,SHOP,REGENT,GALL,ORDER,RIBBON,SLATE,RIBS,FLAT,PANEL,PLAIN=range(17); SIZES={REGENT:(3.6,4.1),GALL:(5.2,9.4),ORDER:(4.4,8.8)}   # (facades.py draws those three in the place of tiles that are not used here)
AT=(51.5096,-.13484); NEAR=(-.1385,51.5055,-.1242,51.5125); WIDE=(-.1535,51.4980,-.1160,51.5212); BRIDGE=None; DATUM=19.3; WATER=-18.6; SPAN=-13; OVER=Polygon()
KNOWN={'London Pavillion':23.5,'Hotel Caf':27,'AirW1':27,'The Quadrant':27,'Quadrant 4':27,'Criterion':23,'Lillywhites':25,'London Trocadero':25,'The Dilly':32,'Waterstones':30,'Burlington House':18,'Royal Automobile':25,'The Londoner':32,'Odeon Luxe':30,'His Majesty':27,'Theatre Royal':17,'W London':36,'London Hippodrome':25,'South Africa House':23,'Grand Buildings':28,'Northumberland House':29,'Norfolk House':28,'Kinnaird House':28,'Old Admiralty':24,'Ripley':17,'Admiralty Citadel':14,'Carlton House':20,'The Athen':18,'The Trafalgar St':27,'British Council':28,'London Coliseum':27,"St James's Church":14,'Swan':27,'National Portrait Gallery':20,'St Martins Lane':24,'Empire':27,'Royal Bank':22,'The Horse':20}
yx=lambda q:(q[0],-q[1]); P2=lambda *q:Polygon([yx(v) for v in q])
SCREENED=Point(12,85); NG=P2((372,50),(516,50),(522,92),(506,105),(398,132),(384,120)); prepare(NG)
FIX=[(SCREENED,27.5)]   # (heights the map has wrong)
# the sunken square in front of the terrace, and the wide stairs down to it
STAIRS=P2((448.6,138.9),(473.1,132.5),(475.6,142.3),(451,148.7)); PLAZA=P2((417.2,158),(425.8,155.6),(451,148.7),(475.6,142.3),(501.8,135),(509.4,139.6),(514.8,134),(525.4,178),(526,184),(492,192),(425,199)).difference(STAIRS.buffer(1e-6)); LOW=9.4-DATUM
def islands(P_):
    out=[]
    for x in L('land_use'):
        if cls(x) in('pedestrian','plaza') and 'Polygon' in x['geometry']['type']:
            g=m(shape(x['geometry'])).buffer(0)
            if name(x) in('Piccadilly Circus','Leicester Square') or g.distance(Point(470,-180))<5 or g.distance(Point(497,-250))<3 or g.distance(Point(490,-290))<9: out+=polys(g)
    for x in L('infrastructure'):
        if cls(x)=='kerb' and x['geometry']['type']=='LineString':
            g=m(shape(x['geometry']))
            if g.is_ring and 8<Polygon(g).area<4000: out.append(Polygon(g).buffer(0))
    return out
def zebra(x,y): return True
def zigzag(e,x,y): return False
def width(s):
    g=s[3]; c=g.interpolate(.5,normalized=True); d=math.hypot(c.x-497,c.y+247)
    if s[4] and d<45: return 15
    if s[4] and d<120 and s[2] in('primary','secondary'): return 12
    if math.hypot(c.x-10,c.y-45)<45 and s[4]: return 9
    return 0
def skip(x,q,part,own,nm):
    g=m(shape(x['geometry'])); c=g.centroid
    for p,z in FIX:
        if not part and g.contains(p): q['height']=z
    if nm.startswith(("Nelson","St Martin-in")): return True
    if NG.contains(c) and part and g.area<1.5: COLS.append((c.x,c.y,q.get('height') or 13)); return True   # (the gallery's columns, made round further down)
    if not part and nm!='Shaftesbury Memorial Fountain' and (cls(x)=='roof' or g.area<30) and c.distance(Point(25,30))<75: return True   # (roofs over the stairs of the subway)
    if not part and g.area<30 and any(math.hypot(c.x-a,c.y+b)<4 for a,b in((24.5,-32.9),(498,252),(487.6,133.5),(436.5,147),(190.9,321.5),(215,365.7))): return True
    return False
COLS=[]
def tall(nm,p,q):
    if q.get('num_floors'): return None
    a=p.area; k=h(q['id']); return None if a<70 or q.get('building_id') else (13.5+k%4*1.7 if a<180 else 17.5+k%5*2.1 if a<900 else 21+k%4*2.1)
def ground():
    homes=[m(shape(x['geometry'])).buffer(3) for f in('building','wide/building') for x in L(f)]; wet=[m(shape(x['geometry'])).buffer(0).intersection(box(-1500,-1500,1500,1500)) for x in L('wide/water') if cls(x) in('river','sea','dock','water') and 'Polygon' in x['geometry']['type']]
    global GREAT; GREAT=unary_union([m(shape(x['geometry'])) for x in L('segment') if name(x) in('Regent Street','Regent Street Saint James\'s','Haymarket','Pall Mall','Pall Mall East','Cockspur Street','Whitehall','Strand','Northumberland Avenue','Piccadilly','Waterloo Place','Charing Cross Road','Coventry Street',"Duncannon Street","St Martin's Place")]).buffer(8); prepare(GREAT)
    unsure=unary_union([unary_union(wet).buffer(9),*homes,PLAZA.buffer(6),STAIRS.buffer(3)]); prepare(unsure); near,far=grids(Survey('dem'),unsure,AREA,(-1320,-1320,1320,1320),lambda x,y:(LON0+x/KX,LAT0+y/KY),DATUM,2.6,pit=1); base=Ground(near,far,AREA)
    a,b=(460.8,-135.7),(463.3,-145.5); hi=round(base.h(a[0]-.3,a[1]+1.2),2); f=lambda t:(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
    global STEPS; STEPS=[(*f(0),hi),(*f(.42),(hi+LOW)/2),(*f(.58),(hi+LOW)/2),(*f(1),LOW)]
    return Ground(near,far,AREA,[Ramp(STAIRS,STEPS,reach=30),Level(PLAZA,LOW)])
def pools(): return []
def deck(wb): return wb
def level(nm,p,own): return None
GREAT=Polygon()
PORTLAND=(204,198,184); GRANITE=(158,154,146); BRONZE=(62,66,58); DARK=(44,46,44)
def border(a,b,l,r,z):   # the walls round the sunken square: a face as high as the step in the ground, with a balustrade on it where it is a real drop
    d=[r[i]-l[i] for i in(0,1)]
    if max(map(abs,d))<.03 or STAIRS.buffer(.4).contains(LineString([a,b])): return
    if d[0]+d[1]<0: a,b,l,r=b,a,(r[1],r[0]),(l[1],l[0]); 
    n=math.dist(a,b)/3.2; T=1.0 if max(abs(v) for v in d)>.7 else 0; uv=[(0,0),(n,0),(n,1),(0,1)]; q=math.dist(a,b) or 1; nx,ny=(b[1]-a[1])/q*.45,-(b[0]-a[0])/q*.45; a2,b2=(a[0]+nx,a[1]+ny),(b[0]+nx,b[1]+ny)
    C.quad((*b,l[1]-.2),(*a,l[0]-.2),(*a,r[0]+.13+T),(*b,r[1]+.13+T),uv=uv,c=GRANITE,t=ASH,sd=9)
    if T: C.quad((*a2,r[0]-.1),(*b2,r[1]-.1),(*b2,r[1]+.13+T),(*a2,r[0]+.13+T),uv=uv,c=GRANITE,t=ASH,sd=9); C.quad((*b,r[1]+.13+T),(*a,r[0]+.13+T),(*a2,r[0]+.13+T),(*b2,r[1]+.13+T),c=GRANITE,t=PLAIN,sd=9)
def nowall(g): return g.distance(PLAZA)<4 or g.distance(STAIRS)<3   # (low walls of the map that are built here by hand)
def style(nm,q,part,p,H,z0,a,k,fc,rs,rh,mat):
    c=p.centroid; tone=lambda v:tuple(int(x*(.95+.025*(k%5))) for x in v)
    if NG.contains(c):
        if z0>1 or a<60: return dict(c=(206,196,172),t=PLAIN if rs in('dome','gabled') or a<60 else ASH,rc=(112,122,122) if rs=='dome' else (150,146,134),rt=RIBS if rs=='dome' else PLAIN,sd=3,plain=True)
        return dict(c=(206,196,172),t=GALL if H>10 else ASH,base=RUST if H>10 else None,rc=(126,130,130),rt=SLATE,sd=3,plain=True)
    if nm.startswith('Sainsbury'): return dict(c=(206,196,172),t=ASH if a>400 else PLAIN,rc=(120,124,124),sd=3,plain=True)
    if nm.startswith('Admiralty Arch'): return dict(c=(212,206,190),t=REGENT if a>60 else ASH,base=RUST if z0<1 and a>60 else None,rc=(118,120,116),sd=3,plain=True)
    if nm.startswith('High Commission of Can'): return dict(c=(208,202,184),t=ORDER if a>200 else ASH,base=RUST if z0<1 else None,rc=(124,124,118),sd=4,plain=True)
    if nm.startswith('South Africa'): return dict(c=(210,204,188),t=ORDER,base=RUST,rc=(120,120,114),sd=4,rs='mans',rh=4)
    if nm=='London Pavillion': return dict(c=(212,205,190),t=ORDER,base=SHOP,rc=(116,118,116),sd=4)
    if nm=='Criterion': return dict(c=(206,196,176),t=ORDER,base=SHOP,rc=SL[0],rs='mans',rh=5.5,sd=4)
    if p.contains(SCREENED): return dict(c=(70,72,76),t=RIBBON,base=SHOP,rc=(96,96,96))
    if nm.startswith(('Hotel Caf','AirW1','The Quadrant','Quadrant','Uniqlo','Victory','Mango','Zara','Regency','Hammersley','Chesham','Sony','Lillywhites','Puma','Boots')): return dict(c=tone(PORTLAND),t=REGENT,base=SHOP,rc=SL[k%3],rs='mans',rh=5.2)
    if nm.startswith(('Grand Build','Northumberland','Norfolk','Kinnaird','The Trafalgar St','British Council','Corinthia','Royal Auto','Anglo','Institute','High Commission of New','The Athen','The Reform','Carlton','Old Adm','The OWO','Royal Bank','BP','Citadines','Oceanic')): return dict(c=tone(PORTLAND),t=REGENT if k%3 else SASH,base=RUST,rc=SL[k%3],rs='mans' if k%2 or 'Grand' in nm else rs,rh=4.6)
    if nm.startswith(('Odeon','The Londoner','W London','The Dilly','Empire')): return dict(c=(52,56,62) if nm.startswith(('Odeon','W London')) else (120,136,148) if 'Londoner' in nm else (178,172,158),t=GLASS if nm.startswith(('W ','The Lond')) else RIBBON,base=SHOP,rc=(110,112,112))
    if 'Theatre' in nm or nm in('Criterion','London Coliseum','London Hippodrome',"Wyndham's",'Garrick'): return dict(c=tone((196,186,166)),t=ORDER,base=SHOP,rc=SL[k%3],rs='mans',rh=4)
    if c.distance(Point(553,-60))<14 and a<160: return dict(c=(150,164,168),t=GLASS,rc=(170,174,172),plain=True)
    if nm=='Admiralty Citadel': return dict(c=(108,112,82),t=ASH,rc=(88,92,70),plain=True)
    if a>60 and z0<1 and H>9 and (c.distance(Point(478,-190))<290 or c.distance(Point(5,45))<150 or GREAT.distance(p)<16) and nm!='Shaftesbury Memorial Fountain': return dict(c=tone(PORTLAND if k%4 else (190,178,156)),t=(REGENT,ORDER,SASH,REGENT)[k%4],base=SHOP if p.distance(roadside)<22 else RUST,rc=SL[k%3],rs='mans' if k%3 and a>150 else rs,rh=4.2)
    if a>120 and z0<1 and k%5 in(1,2) and H>14: return dict(c=tone(PORTLAND),t=REGENT if k%2 else ORDER,base=SHOP if p.distance(roadside)<22 else RUST,rc=SL[k%3],rs='mans' if k%3 else rs,rh=4.2)
# ---- shapes to build monuments with; (x, y) are east and north, z is up
def slab(M,x,y,w,d,an,z0,z1,c,t,sd):   # a block that can also be seen from below
    block(M,x,y,w,d,an,z0,z1,c,t,sd); ca,sa=math.cos(an),math.sin(an); f=lambda a,b:(x+a*ca-b*sa,y+a*sa+b*ca,z0); w/=2; d/=2; M.quad(f(-w,d),f(w,d),f(w,-d),f(-w,-d),c=c,t=PLAIN,sd=sd)
def turned(x,y,prof,c,t=PLAIN,sd=3,n=16,M=None,turn=0):   # a profile [(radius, height)...] turned round an upright axis
    M=M or C; f=lambda r,k:(x+r*math.cos(turn+k/n*2*math.pi),y+r*math.sin(turn+k/n*2*math.pi))
    for (r0,z0),(r1,z1) in zip(prof,prof[1:]):
        for k in range(n):
            a,b,d,e=f(r0,k),f(r0,k+1),f(r1,k+1),f(r1,k); u=r0*2*math.pi/n/SIZE[t][0]; uv=[(k*u,z0/SIZE[t][1]),(k*u+u,z0/SIZE[t][1]),(k*u+u,z1/SIZE[t][1]),(k*u,z1/SIZE[t][1])]
            if r1<.004: M.tri((*a,z0),(*b,z0),(*d,z1),uv=uv[:3],c=c,t=t,sd=sd)
            elif r0<.004: M.tri((*a,z0),(*d,z1),(*e,z1),uv=[uv[0],uv[2],uv[3]],c=c,t=t,sd=sd)
            else: M.quad((*a,z0),(*b,z0),(*d,z1),(*e,z1),uv=uv,c=c,t=t,sd=sd)
def pillar(x,y,r,z0,z1,c,sd=3,n=14): H=z1-z0; turned(x,y,[(r*1.42,z0),(r*1.42,z0+r*.4),(r*1.22,z0+r*.5),(r*1.18,z0+r*.8),(r,z0+r*.95),(r*.97,z0+H*.4),(r*.86,z1-r*2.3),(r*.98,z1-r*2.2),(r*.94,z1-r*1.9),(r*1.38,z1-r*.4)],c,PLAIN,sd,n); slab(C,x,y,r*2.7,r*2.7,PILLAR[0],z1-r*.42,z1,c,PLAIN,sd)
PILLAR=[0]
class Figure:   # a sculpture made of rounded pieces, in its own frame: f forward, s to its left, u up; put down at a spot, turned and scaled
    def __init__(s,x,y,z,yaw,k,c,sd=3,M=None,fine=1): s.fine=fine; s.o=(x,y,z); s.ca,s.sa=math.cos(yaw),math.sin(yaw); s.k=k; s.c=c; s.sd=sd; s.M=M or C
    def at(s,p): f,l,u=(v*s.k for v in p); return (s.o[0]+f*s.ca-l*s.sa,s.o[1]+f*s.sa+l*s.ca,s.o[2]+u)
    def skin(s,rings,c=None):
        n=len(rings[0])
        for a,b in zip(rings,rings[1:]):
            for i in range(n): j=(i+1)%n; q=[s.at(v) for v in(a[i],a[j],b[j],b[i])]; s.M.quad(*q,c=c or s.c,t=PLAIN,sd=s.sd)
        for r,flip in((rings[0],1),(rings[-1],0)):
            o=tuple(sum(v[i] for v in r)/n for i in range(3))
            for i in range(n): a,b=r[i],r[(i+1)%n]; q=[s.at(v) for v in((b,a,o) if flip else (a,b,o))]; s.M.tri(*q,c=c or s.c,t=PLAIN,sd=s.sd)
    def limb(s,pts,rad,n=8,c=None,flat=1.):   # a tube through points with a radius at each; flat squeezes it sideways
        rad=[r if isinstance(r,tuple) else (r,r*flat) for r in rad]; P_=[np.array(p,float) for p in pts]; R=[]
        if s.fine>1:   # rounder: more sides, and a smooth curve through the points
            n=int(n*1.6); A=np.array([[*p,*r] for p,r in zip(P_,rad)]); A=np.vstack([2*A[0]-A[1],A,2*A[-1]-A[-2]]); Q=[]
            for i in range(1,len(A)-2):
                a,b,c_,d=A[i-1:i+3]
                for u in np.arange(s.fine)/s.fine: Q.append(.5*(2*b+(c_-a)*u+(2*a-5*b+4*c_-d)*u*u+(3*b-a-3*c_+d)*u**3))
            Q.append(A[-2]); P_=[q[:3] for q in Q]; rad=[tuple(np.maximum(q[3:],.004)) for q in Q]
        for i,p in enumerate(P_):
            d=P_[min(i+1,len(P_)-1)]-P_[max(i-1,0)]; d/=np.linalg.norm(d) or 1; e=np.cross(d,[0,1.,0]); e=e if np.linalg.norm(e)>.25 else np.cross(d,[1.,0,0]); e/=np.linalg.norm(e); g=np.cross(d,e); r=rad[i]; R.append([tuple(p+e*math.cos(a)*r[0]+g*math.sin(a)*r[1]) for a in(np.arange(n)/n*2*math.pi)])
        s.skin(R,c)
    def ball(s,p,r,n=9,m_=6,c=None): n,m_=(int(n*1.5),int(m_*1.7)) if s.fine>1 else (n,m_); r=r if isinstance(r,tuple) else (r,r,r); s.skin([[(p[0]+r[0]*math.cos(a)*math.cos(b),p[1]+r[1]*math.sin(a)*math.cos(b),p[2]+r[2]*math.sin(b)) for a in np.arange(n)/n*2*math.pi] for b in np.linspace(-1.45,1.45,m_)],c)
    def sheet(s,pts,c=None,th=.03):   # a thin plate, seen from both sides
        o=pts[0]
        for a,b in zip(pts[1:],pts[2:]): q=[s.at(v) for v in(o,a,b)]; s.M.tri(*q,c=c or s.c,t=PLAIN,sd=s.sd); s.M.tri(*q[::-1],c=c or s.c,t=PLAIN,sd=s.sd)
def man(F,hat=None,coat=True,arm=0):   # 1.8 high in its own frame
    for w in(-1,1): F.limb([(.02,w*.11,0),(.0,w*.11,.45),(0,w*.10,.9)],[.075,.085,.12]); F.ball((.07,w*.11,.04),(.15,.06,.05))
    F.limb([(0,0,.82),(0,0,1.0),(.02,0,1.25),(.01,0,1.45),(0,0,1.54)],[(.19,.16),(.18,.15),(.23,.17),(.22,.14),(.08,.08)],10); F.limb([(0,0,1.5),(0,0,1.62)],[.07,.065]); F.ball((.01,0,1.70),(.10,.085,.125))
    if coat: F.limb([(-.05,0,.38),(-.04,0,.85),(-.01,0,1.1)],[(.25,.13),(.21,.15),(.2,.16)],10)
    F.limb([(0,.23,1.42),(-.03,.31,1.15),(.12,.27,.95)],[.075,.06,.05]); F.limb([(0,-.23,1.42),(.02,-.33,1.14),(.16,-.24,.98)] if not arm else [(0,-.23,1.42),(.22,-.34,1.25),(.45,-.32,1.35)],[.075,.06,.05])
    if hat=='bicorne': F.limb([(0,-.24,1.80),(0,-.1,1.90),(0,.1,1.90),(0,.24,1.80)],[.03,.10,.10,.03])
    elif hat: F.ball((0,0,1.83),(.17,.17,.05)); F.ball((0,0,1.88),(.1,.1,.08))
def horse(F,rider=True):   # 2.4 to the ears, 2.6 long
    F.limb([(-.95,0,1.30),(-.6,0,1.34),(0,0,1.28),(.5,0,1.36),(.78,0,1.5)],[.2,.33,.33,.34,.2],10); F.limb([(.62,0,1.45),(.88,0,1.85),(1.02,0,2.12)],[.25,.16,.12],8,flat=1.); F.limb([(.95,0,2.2),(1.18,0,2.02),(1.38,0,1.78)],[.10,.10,.06]); [F.limb([(.95,w*.06,2.24),(.93,w*.07,2.38)],[.035,.01],5) for w in(-1,1)]
    F.limb([(-.98,0,1.4),(-1.22,0,1.2),(-1.24,0,.7)],[.05,.09,.03],6); F.limb([(.66,0,1.75),(.82,0,2.05),(.9,0,2.25)],[(.05,.12),(.05,.10),(.03,.05)],6)
    for (f,w,p) in((.6,.17,0),(.6,-.17,1),(-.72,.18,0),(-.72,-.18,0)): F.limb([(f,w,1.15),(f+.32,w,.95),(f+.22,w,.55),(f+.3,w,.45)] if p else [(f,w,1.15),(f+(.05 if f>0 else -.12),w,.65),(f-.02,w,.08),(f+.05,w,0)],[.13,.075,.05,.07],6)
    if rider:
        F.limb([(-.08,0,1.55),(-.06,0,1.85),(-.05,0,2.15),(-.05,0,2.28)],[(.17,.2),(.15,.19),(.16,.23),(.07,.07)],9); F.ball((-.03,0,2.44),(.11,.1,.14)); [F.limb([(-.05,w*.12,1.6),(.22,w*.34,1.42),(.1,w*.36,1.0),(.2,w*.36,.96)],[.12,.1,.06,.05],6) for w in(-1,1)]; F.limb([(-.05,.24,2.12),(.08,.34,1.85),(.34,.12,1.75)],[.07,.055,.045],6); F.limb([(-.05,-.24,2.12),(.05,-.36,1.86),(.3,-.3,1.72)],[.07,.055,.045],6)
def lion(F):   # lies with its paws before it: 6.1 long, 3.4 high
    F.limb([(-2.75,0,1.0),(-2.3,0,1.15),(-1.2,0,1.12),(0,0,1.18),(.9,0,1.45),(1.35,0,1.6)],[(.5,.6),(.98,.95),(.85,.85),(.92,.9),(1.12,.95),(.8,.75)],12); F.limb([(.55,0,1.75),(1.15,0,2.25),(1.5,0,2.6),(1.75,0,2.75)],[(1.05,1.05),(1.12,1.12),(.98,.98),(.62,.66)],12)
    F.ball((1.72,0,2.72),(.62,.55,.6),12,8); F.limb([(2.0,0,2.68),(2.35,0,2.55),(2.55,0,2.5)],[(.36,.36),(.31,.33),(.18,.24)],10); [F.ball((1.45,w*.55,3.18),(.14,.17,.2),7,5) for w in(-1,1)]; F.ball((1.2,0,3.0),(.55,.7,.42),10,6)
    for w in(-1,1): F.limb([(.9,w*.72,.95),(1.3,w*.75,.42),(2.3,w*.72,.30),(3.05,w*.70,.26)],[.5,.40,.31,.34],9); F.ball((3.1,w*.70,.27),(.42,.36,.27),9,5); F.limb([(-2.1,w*.75,1.05),(-1.5,w*1.1,.75),(-1.0,w*1.12,.36),(-.35,w*1.1,.24)],[.72,.62,.34,.24],9)
    F.limb([(-3.05,.2,.55),(-3.1,.9,.25),(-2.5,1.45,.2),(-1.7,1.5,.2)],[.14,.12,.12,.2],7)
def plinth(x,y,ang,w,d,z,hgt,c=GRANITE,sd=3): slab(C,x,y,w+1.0,d+1.0,ang,z-.6,z+.35,c,ASH,sd); slab(C,x,y,w+.4,d+.4,ang,z+.35,z+.8,c,PLAIN,sd); slab(C,x,y,w,d,ang,z+.8,z+hgt-.4,c,ASH,sd); slab(C,x,y,w+.45,d+.45,ang,z+hgt-.4,z+hgt,c,PLAIN,sd)
def base(x,y): return lift(x,y)+.13
def nelson():
    G_=[(m(shape(x['geometry'])).buffer(0),x['properties']) for x in L('building_part') if name(B.get(x['properties']['building_id']))=="Nelson's Column"]; z=LOW+.13; cx,cy=G_[0][0].centroid.x,G_[0][0].centroid.y; r=ring(max((g for g,q in G_ if 100<g.area<110),key=lambda g:g.area).minimum_rotated_rectangle); an=math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0])
    for g,q in G_:
        z1=q.get('height'); z0=q.get('min_height') or 0
        if g.area>40 and z1<6:
            for p in polys(g): walls(C,p,z+(z0 or -.8),z+z1,GRANITE,ASH,3); top(C,p,z+z1,GRANITE,PLAIN,3)
    sq=lambda w,a,b,c=GRANITE,t=PLAIN: slab(C,cx,cy,w,w,an,z+a,z+b,c,t,3)
    sq(6.1,4.7,5.5); sq(5.4,5.5,11.6,GRANITE,ASH); sq(6.0,11.6,12.1); sq(6.7,12.1,12.8); sq(5.2,12.8,13.4); sq(4.6,13.4,14.0)
    for k in range(4):   # the bronze reliefs
        a=an+k*math.pi/2; ux,uy=math.cos(a),math.sin(a); nx,ny=uy,-ux; f=lambda s,o:(cx+nx*o+ux*s,cy+ny*o+uy*s); panel(C,f(-2.25,2.76),f(2.25,2.76),z+6.1,z+10.6,(58,54,44),PLAIN,3)
        rr=np.random.default_rng(k+3)
        for _ in range(9): s=rr.uniform(-1.8,1.8); b=f(s,2.72); Figure(b[0],b[1],z+6.3+rr.uniform(0,1.2),a-math.pi/2,1.0,(64,59,48)).limb([(0,0,0),(.05,0,.8),(.08,0,1.4),(.06,0,1.6),(.05,0,1.8)],[.12,.2,.2,.08,.12],6)
    n=24; f=lambda r_,k:(cx+r_*math.cos(k/n*2*math.pi),cy+r_*math.sin(k/n*2*math.pi)); prof=[(1.62,14.6),(1.60,24),(1.50,34),(1.36,42.6)]; turned(cx,cy,[(2.15,z+14),(2.15,z+14.25),(1.85,z+14.4),(1.8,z+14.6),(1.62,z+14.6)],GRANITE,n=24)
    for (r0,z0),(r1,z1) in zip(prof,prof[1:]):   # the fluted shaft
        for k in range(n):
            for u0,u1,e0,e1 in((k,k+.5,1,.93),(k+.5,k+1,.93,1)): C.quad((*f(r0*e0,u0),z+z0),(*f(r0*e1,u1),z+z0),(*f(r1*e1,u1),z+z1),(*f(r1*e0,u0),z+z1),c=(172,167,156),t=PLAIN,sd=3)
    turned(cx,cy,[(1.36,z+42.6),(1.5,z+42.7),(1.4,z+42.9),(1.55,z+43.5),(1.85,z+44.1),(1.6,z+44.15),(1.75,z+44.7),(2.25,z+45.3)],(74,78,68),n=16)
    for k in range(8): a=an+math.pi/8+k*math.pi/4; Figure(cx,cy,z+43,a,1,(74,78,68)).limb([(1.4,0,0),(1.7,0,.9),(2.2,0,1.7),(2.5,0,1.9),(2.35,0,1.6)],[.3,.28,.22,.16,.05],6)
    sq(4.1,45.3,45.9,(74,78,68)); turned(cx,cy,[(1.5,z+45.9),(1.5,z+46.4),(1.3,z+46.5),(1.3,z+46.6),(0,z+46.6)],(150,146,136)); F=Figure(cx,cy,z+46.6,-math.pi/2-.15,5.0/1.9,(150,146,134)); man(F,'bicorne'); F.limb([(-.28,.12,0),(-.26,.12,.35),(-.24,.1,.55)],[.12,.13,.10]); F.limb([(.16,.27,.95),(.28,.34,.4),(.34,.36,.02)],[.025,.02,.015],5)
    for x,y in((472,-216.4),(467.1,-198.2),(485.3,-193.3),(490.2,-211.4)):   # the four lions, on the arms of the base
        a=math.atan2(y-cy,x-cx); d=11.0; X,Y=cx+math.cos(a)*d,cy+math.sin(a)*d; slab(C,X,Y,7.0,3.3,a,z-.6,z+2.5,GRANITE,ASH,3); slab(C,X,Y,7.4,3.7,a,z+2.5,z+2.85,GRANITE,PLAIN,3); lion(Figure(X-math.cos(a)*.1,Y-math.sin(a)*.1,z+2.85,a,.98,(56,60,52),fine=3))
def shaftesbury():
    x,y=24.5,32.9; z=base(x,y); BR=(74,82,70); AL=(196,199,200)
    for i,r in enumerate((5.9,5.3,4.7)): turned(x,y,[(r,z-.5),(r,z+.17*(i+1)),(0,z+.17*(i+1))],(150,146,138),ASH,4,8,turn=math.pi/8)
    z+=.51; turned(x,y,[(2.7,z),(2.75,z+.3),(2.45,z+.5),(2.35,z+1.2),(2.75,z+1.5),(2.8,z+1.75),(2.3,z+1.8),(1.75,z+1.9),(1.35,z+2.5),(1.15,z+3.1),(1.6,z+3.5),(1.75,z+3.75),(1.3,z+3.8),(.75,z+4.1),(.55,z+4.8),(.8,z+5.2),(.9,z+5.45),(.45,z+5.55),(.36,z+5.9),(.5,z+6.1),(0,z+6.15)],BR,PLAIN,6,24)
    for k in range(8): a=k*math.pi/4; F=Figure(x,y,z,a,1,BR,6); F.limb([(2.3,0,1.3),(2.75,0,1.9),(2.6,0,2.4),(2.1,0,2.5)],[.2,.16,.12,.08],7); F.limb([(1.2,0,3.2),(1.65,0,3.9),(1.45,0,4.3)],[.12,.1,.04],6)
    F=Figure(x,y,z+6.12,math.radians(205),1.32,AL,4,fine=2)   # he stands on one foot and leans into the shot
    F.limb([(0,0,0),(.02,0,.42),(.0,.03,.85)],[.06,.075,.11]); F.ball((.05,0,.04),(.13,.05,.05)); F.limb([(.0,-.05,.86),(-.38,-.08,.78),(-.78,-.08,.98),(-.95,-.08,1.06)],[.11,.08,.05,.05]); F.limb([(-.02,0,.84),(.08,0,1.05),(.24,0,1.3),(.3,0,1.42)],[(.15,.13),(.13,.11),(.17,.12),(.07,.07)],9); F.ball((.40,0,1.55),(.115,.09,.125)); F.limb([(.26,.17,1.34),(.55,.26,1.38),(.88,.2,1.42)],[.06,.045,.04],6); F.limb([(.24,-.17,1.34),(.02,-.4,1.42),(.32,-.3,1.44)],[.06,.045,.04],6)
    F.limb([(.70,.2,.82),(.9,.2,1.1),(.92,.2,1.42),(.9,.2,1.74),(.70,.2,2.0)],[.012,.022,.03,.022,.012],5)
    for w in(-1,1): F.sheet([(.12,w*.08,1.3),(-.1,w*.42,1.85),(-.45,w*.85,2.12),(-.85,w*1.05,1.95),(-.75,w*.85,1.65),(-.6,w*.6,1.4),(-.35,w*.3,1.2)]); F.sheet([(.10,w*.06,1.24),(-.35,w*.3,1.2),(-.6,w*.6,1.4),(-.72,w*.55,1.12),(-.45,w*.25,1.0)])
    F.limb([(.0,.14,.9),(.05,.0,.98),(-.02,-.15,.9),(-.3,-.2,.62)],[.05,.07,.06,.03],6)
def stmartin():
    g=max(polys(m(shape(next(x for x in B.values() if name(x).startswith('St Martin-in-the'))['geometry']))),key=lambda p:p.area); r=ring(g.minimum_rotated_rectangle); e=max(zip(r,r[1:]),key=lambda e:math.dist(*e)); an=math.atan2(e[1][1]-e[0][1],e[1][0]-e[0][0]); an=an if math.cos(an)>0 else an+math.pi; c=g.minimum_rotated_rectangle.centroid; u=(math.cos(an),math.sin(an)); LN=max(math.dist(*e) for e in zip(r,r[1:])); WD=min(math.dist(*e) for e in zip(r,r[1:]))
    W=lambda s,t:(c.x+u[0]*(s-LN/2)-u[1]*t,c.y+u[1]*(s-LN/2)+u[0]*t); z=base(*W(-1.5,0)); S_=(212,205,188); bl=lambda s0,s1,t0,t1,a,b,cc=S_,t=ASH: slab(C,*W((s0+s1)/2,(t0+t1)/2),s1-s0,t1-t0,an,z+a,z+b,cc,t,3); PILLAR[0]=an; hw=WD/2
    for i in range(6): bl(-3.0+i*.4,9,-hw+.4,hw-.4,-1.2,.19*(i+1),(176,170,156))
    for i in range(6): pillar(*W(1.2,-hw+1.6+i*(2*hw-3.2)/5),.68,z+1.14,z+11.6,S_)
    for t in(-hw+1.6,hw-1.6): pillar(*W(4.6,t),.68,z+1.14,z+11.6,S_)
    bl(0,8.5,-hw+.2,hw-.2,11.6,13.4,S_,PLAIN); bl(-.4,8.6,-hw-.2,hw+.2,13.4,13.9,S_,PLAIN)
    for s0,s1,c0 in((-.4,LN,S_),):   # the long roof with its gable over the porch
        A=[W(s0,-hw-.2),W(s0,hw+.2),W(s1,hw),W(s1,-hw)]; T=[W(s0,0),W(s1,0)]; zt=z+18.4; zb=z+13.9; C.tri((*A[1],zb),(*A[0],zb),(*T[0],zt),c=S_,t=PLAIN,sd=3); C.tri((*A[3],zb),(*A[2],zb),(*T[1],zt),c=S_,t=PLAIN,sd=3)
        C.quad((*A[0],zb),(*A[3],zb),(*T[1],zt),(*T[0],zt),uv=[(0,0),(16,0),(16,3),(0,3)],c=LEAD,t=SLATE,sd=3); C.quad((*A[2],zb),(*A[1],zb),(*T[0],zt),(*T[1],zt),uv=[(0,0),(16,0),(16,3),(0,3)],c=LEAD,t=SLATE,sd=3)
        for t0,t1 in((A[0],T[0]),(T[0],A[1])): Figure(0,0,0,0,1,S_).limb([(*t0,zb if t0 is A[0] else zt),(*t1,zt if t1 is T[0] else zb)],[.35,.35],4)
    body=Polygon([W(8,-hw),W(LN,-hw),W(LN,hw),W(8,hw)]); body=body if body.exterior.is_ccw else Polygon(body.exterior.coords[::-1]); walls(C,body,z-1.5,z+1.1,(176,170,156),ASH,3); walls(C,body,z+1.1,z+13.2,S_,ORDER,3); walls(C,body.buffer(.35,join_style=2),z+13.2,z+14.0,S_,PLAIN,3); [top(C,p,z+14.0,S_,PLAIN,3) for p in polys(body.buffer(.35,join_style=2))]
    s=11.5; q=lambda w,a,b,cc=S_,t=ASH: slab(C,*W(s,0),w,w,an,z+a,z+b,cc,t,3); q(7.6,13,27,S_,ASH); q(8.2,27,27.7,S_,PLAIN); q(6.8,27.7,34.5,S_,ASH); q(7.6,34.5,35.2,S_,PLAIN); q(6.2,35.2,39.6); q(6.8,39.6,40.2,S_,PLAIN)
    for k in range(4):
        a=an+k*math.pi/2; o=W(s,0); f=lambda s_,d:(o[0]+math.sin(a)*d+math.cos(a)*s_,o[1]-math.cos(a)*d+math.sin(a)*s_); panel(C,f(-1.05,3.84),f(1.05,3.84),z+20.5,z+25.4,(40,40,40),PLAIN,3); panel(C,f(-1.2,3.44),f(1.2,3.44),z+28.4,z+33.6,(44,44,42),PLAIN,3)
        for d in(-2.6,-1.9,1.9,2.6): b=f(d,3.6); pillar(*b,.27,z+27.7,z+34.5,S_,n=8)
        F=Figure(*f(0,3.12),z+37.5,a-math.pi/2,1,(30,52,92)); F.skin([[(.0,1.15*math.cos(t),1.15*math.sin(t)) for t in np.arange(16)/16*2*math.pi],[(.12,1.15*math.cos(t),1.15*math.sin(t)) for t in np.arange(16)/16*2*math.pi]]); [F.limb([(.16,0,0),(.16,*v)],[.05,.03],4,(214,176,84)) for v in((.5,.35),(-.25,.8))]; F.limb([(.14,1.05*math.cos(t),1.05*math.sin(t)) for t in np.linspace(0,2*math.pi,17)],[.05]*17,4,(214,176,84))
        t=W(s,0); [turned(t[0]+2.9*math.cos(a+math.pi/4)*1.25,t[1]+2.9*math.sin(a+math.pi/4)*1.25,[(.35,z+40.2),(.4,z+41),(.12,z+41.6),(.0,z+42)],S_,n=8)]
    o=W(s,0)
    for k in range(8): a=an+(k+.5)*math.pi/4; pillar(o[0]+2.35*math.cos(a),o[1]+2.35*math.sin(a),.26,z+40.2,z+45.2,S_,n=8)
    turned(*o,[(1.7,z+40.2),(1.7,z+45.2)],(120,116,108),n=8); turned(*o,[(2.8,z+45.2),(2.8,z+45.8),(2.1,z+46.2),(1.75,z+48),(1.2,z+51),(.7,z+54.5),(.25,z+57),(.1,z+57.6),(0,z+57.7)],(196,190,176),n=8); turned(*o,[(.05,z+57.4),(.32,z+57.9),(.05,z+58.3),(.03,z+59.6),(0,z+59.7)],(206,168,80),n=8)
def gallery():
    for x,y,top_ in COLS: b=lifts_of(x,y); pillar(x,y,.56,b+2.6,b+top_,(206,196,172))
    b=lifts_of(452,-103); turned(452,-103,[(1.5,b+26.6),(1.5,b+29.2),(1.8,b+29.3),(1.2,b+30),(.3,b+30.8),(.08,b+31.4),(0,b+32.4)],(196,188,168),n=10)
    for x,y in((401,-114),(501,-87)): turned(x,y,[(.7,b+22.8),(.7,b+24.2),(.3,b+25),(.06,b+25.4),(0,b+26.4)],(196,188,168),n=8)
def lifts_of(x,y):   # what the building that stands here was raised by
    p=Point(x,y); i=next((k for k,g in((x_['properties']['id'],m(shape(x_['geometry']))) for x_ in B.values()) if g.distance(p)<1.5 and k in lifts),None); return lifts[i] if i else base(x,y)
BASINS=[]
def fountains():
    for x in L('infrastructure'):
        if cls(x)!='fountain' or 'Polygon' not in x['geometry']['type']: continue
        g=max(polys(m(shape(x['geometry'])).buffer(0)),key=lambda p:p.area)
        if g.area<300: continue
        z=LOW+.13; e=Polygon(g.exterior).simplify(.05); inn=e.buffer(-.55,join_style=2); walls(C,e,z-.3,z+.62,GRANITE,ASH,4); [top(C,p,z+.62,GRANITE,PLAIN,4) for p in polys(e.difference(inn))]; r=ring(max(polys(inn),key=lambda p:p.area)); [panel(C,b,a,z-.3,z+.62,GRANITE,ASH,4) for a,b in zip(r,r[1:])]
        c=e.centroid; BASINS.append(([[round(a,2),round(-b,2)] for a,b in r[:-1]],round(z+.38,2),(c.x,c.y))); ST=(168,164,154); turned(c.x,c.y,[(2.0,z-.2),(2.0,z+.7),(1.5,z+.9),(1.1,z+1.5),(1.0,z+2.2),(1.6,z+2.7),(3.1,z+3.1),(3.2,z+3.35),(2.9,z+3.3),(1.0,z+3.0),(.55,z+3.5),(.45,z+4.3),(.8,z+4.6),(1.35,z+4.8),(1.35,z+4.95),(.3,z+4.8),(.18,z+5.2),(0,z+5.2)],ST,PLAIN,4,20)
        for k in range(4):   # sea folk and dolphins in the corners
            a=math.radians(14+45+90*k); X,Y=c.x+math.cos(a)*6.6,c.y+math.sin(a)*6.6; turned(X,Y,[(1.1,z-.2),(1.0,z+.7),(.7,z+.8),(0,z+.8)],ST,ASH,4,9); F=Figure(X,Y,z+.75,a,1.25,(70,86,78),4); F.limb([(-.7,0,.1),(-.3,0,.35),(.1,0,.6),(.1,0,1.1),(.12,0,1.35)],[.06,.2,.26,.24,.08],8); F.ball((.15,0,1.52),(.13,.11,.15)); F.limb([(.1,.24,1.2),(.4,.3,1.0),(.6,.1,1.05)],[.08,.06,.05],6); F.limb([(.45,0,.2),(.75,0,.6),(1.0,0,1.05),(1.1,0,1.2)],[.1,.2,.14,.05],7)
def arch():   # the three arches under the middle of Admiralty Arch
    g=[m(shape(x['geometry'])).buffer(0) for x in L('building_part') if name(B.get(x['properties']['building_id']))=='Admiralty Arch' and x['properties'].get('min_floor')]; p=max(polys(g[0]),key=lambda p:p.area); i=next(x['properties']['id'] for x in B.values() if name(x)=='Admiralty Arch'); z=lifts[i]; S_=(212,206,190); r=list(p.minimum_rotated_rectangle.exterior.coords); e=sorted([(r[k],r[k+1]) for k in range(4)],key=lambda e:-math.dist(*e)); an=math.atan2(e[0][1][1]-e[0][0][1],e[0][1][0]-e[0][0][0]); ln=math.dist(*e[0]); dp=math.dist(*e[2]); c=p.minimum_rotated_rectangle.centroid
    f=Polygon([(-ln/2,-1.5),(ln/2,-1.5),(ln/2,10.55),(-ln/2,10.55)]); w=ln/3
    for k in(-1,0,1): hw_=w*.36 if k else w*.40; f=f.difference(Polygon([(k*w-hw_,-2),(k*w+hw_,-2)]+[(k*w+hw_*math.cos(t),6.2+hw_*.95*math.sin(t)) for t in np.linspace(0,math.pi,15)]))
    W=lambda s,t:(c.x+math.cos(an)*s-math.sin(an)*t,c.y+math.sin(an)*s+math.cos(an)*t)
    for o in(-1,1):
        for q in polys(f):
            for t in tris(q): v=[(*W(a[0],o*(dp/2-.1)),z+a[1]) for a in t]; uv=[(a[0]/3.2,a[1]/3.2) for a in t]; C.tri(*(v if o<0 else v[::-1]),uv=uv if o<0 else uv[::-1],c=S_,t=ASH,sd=3)
    for k in(-1,0,1):   # the vaults
        hw_=w*.36 if k else w*.40; L_=[(k*w-hw_,-1.5)]+[(k*w-hw_*math.cos(t),6.2+hw_*.95*math.sin(t)) for t in np.linspace(0,math.pi,15)]+[(k*w+hw_,-1.5)]
        for a,b in zip(L_,L_[1:]): C.quad((*W(a[0],-dp/2+.1),z+a[1]),(*W(a[0],dp/2-.1),z+a[1]),(*W(b[0],dp/2-.1),z+b[1]),(*W(b[0],-dp/2+.1),z+b[1]),uv=[(0,0),(3,0),(3,1),(0,1)],c=S_,t=ASH,sd=3)
def monuments():
    for (x,y,yaw,w,d,hg,k) in((498,-251.6,-math.pi/2-.1,1.7,3.4,4.4,1.25),(487.6,-133.5,-math.pi/2+.25,2.3,4.6,5.2,1.5),(190.9,-321.5,math.pi/2,2.4,4.4,5.0,1.4)): z=base(x,y); plinth(x,y,yaw+math.pi/2,w,d,z,hg); horse(Figure(x,y,z+hg,yaw,k,(56,62,54),fine=2))
    z=base(436.5,-147); plinth(436.5,-147,.25,2.4,4.5,z,4.6)
    for x,y in((437.2,-204.6),(515,-184)): z=base(x,y); plinth(x,y,.25,2.2,2.2,z,4.2); man(Figure(x,y,z+4.2,-math.pi/2,1.9,BRONZE),None,True,1)
    x,y=215.1,-365.7; z=base(x,y); slab(C,x,y,6.2,6.2,.45,z-1,z+5.2,GRANITE,ASH,4); slab(C,x,y,6.8,6.8,.45,z+5.2,z+5.9,GRANITE,PLAIN,4); turned(x,y,[(2.3,z+5.9),(2.2,z+6.6),(1.75,z+7),(1.7,z+18),(1.45,z+32.5),(2.0,z+33.4),(2.4,z+34)],(170,150,140),n=18); slab(C,x,y,4.4,4.4,.45,z+34,z+34.8,GRANITE,PLAIN,4); turned(x,y,[(1.2,z+34.8),(1.2,z+36.6),(.8,z+37.2),(0,z+37.3)],GRANITE,n=12); man(Figure(x,y,z+37.2,-math.pi/2,2.3,BRONZE))
    # the lamps of the square's corners are the map's; the helter of the steps: treads on the wide stairs
    a,b=np.array(STEPS[0][:2]),np.array(STEPS[-1][:2]); D=b-a; ln=float(np.linalg.norm(D)); D/=ln; an=math.atan2(D[1],D[0]); hi=STEPS[0][2]; n=18; t=[]
    for k in range(n): half=k<n/2; s0=(k/(n/2)*.42 if half else .58+(k-n/2)/(n/2)*.42)*ln; zz=hi-(k+.0)*(hi-LOW)/n; q=a+D*(s0+ln*.42/(n/2)/2); slab(C,float(q[0]),float(q[1]),ln*.42/(n/2),25.2,an,zz-.5,zz+.13,(170,166,156),PLAIN,9)
    for w in(-1,1): e=np.array([-D[1],D[0]])*w*12.9; q=a+D*ln/2+e; slab(C,float(q[0]),float(q[1]),ln+.6,.8,an,LOW-.3,hi+1.13,GRANITE,ASH,9)
def screens():   # where the lit screens hang: along the curved front that looks on the Circus
    global SCREEN
    g=next(p for x in B.values() for p in polys(m(shape(x['geometry'])).buffer(0)) if p.contains(SCREENED)); r=ring(g)[:-1]; e=LineString(r+r[:1]); a=e.project(Point(-6.4,80.9)); k=max(range(len(r)),key=lambda i:-abs(e.project(Point(r[i]))-a)); r=r[k:]+r[:k]
    e=LineString(r+r+r[:1]); n=Polygon(r).length; a,b=e.project(Point(-6.4,80.9)),e.project(Point(31.6,83.5)); l=min((substring(e,min(u,v),max(u,v)) for u in(a,a+n) for v in(b,b+n) if u<=v),key=lambda q:q.length)   # (round the south corner; the outline runs anticlockwise, so from west to east)
    z=lift(15,68); q=max(polys(l.buffer(.55,cap_style=2,join_style=2)),key=lambda p:p.area); walls(C,q,z+5.1,z+23.6,(28,29,31),PLAIN,7); top(C,q,z+23.6,(40,41,43),PLAIN,7); o=l.parallel_offset(.62,'right').simplify(.02); P_=[[round(x,2),round(-y,2)] for x,y in o.coords]; P_=P_ if P_[0][0]<P_[-1][0] else P_[::-1]; SCREEN={'p':P_,'y':[round(z+5.5,2),round(z+23.2,2)]}; print('screen',round(o.length,1),'m',P_)
def landmarks(): nelson(); shaftesbury(); stmartin(); gallery(); fountains(); arch(); screens()
def bridge(): C.lift=0; monuments()
def bridge_lamps(): return []
def raised(): return [(Point(479,-205).buffer(6),13),(Point(547,-86).buffer(9),18),(Point(553,-86).buffer(4),40)]
# ---- further off: the clock tower at the end of Whitehall, the wheel, and whatever else is tall
def skyline():
    global DIAL; WM=importlib.import_module('westminster'); done=set(); P_={}; reach=m(box(*WIDE)).intersection(box(-1290,-1290,1290,1290))
    for x in L('wide/building_part'): P_.setdefault(x['properties']['building_id'],[]).append(x)
    for x in L('wide/building'):
        q=x['properties']; ps=P_.get(q['id'],[]); g=m(shape(x['geometry'])).buffer(0); nm=name(x); top_=max([num(q)[1] or 0]+[num(y['properties'])[1] or 0 for y in ps]); c=g.centroid
        if AREA.contains(c) or not reach.contains(g): continue
        if nm.startswith('London Eye') or c.distance(Point((-.11955-LON0)*KX,(51.50332-LAT0)*KY))<45: done.add(q['id']); continue
        z=lift(c.x,c.y)
        if nm=='Elizabeth Tower': done.add(q['id']); WM.__dict__.update({k:v for k,v in globals().items() if k in('math','np','m','shape','name','block','panel','spike','SIZE','affinity','Point','Polygon','box')}|{'C':FAR,'B':{q['id']:x},'ASH':ASH,'PANEL':PANEL,'PLAIN':PLAIN,'RIBS':RIBS}); FAR.lift=z; WM.landmarks(); DIAL=[round(WM.TX,2),round(-WM.TY,2),round(WM.ang,4),round(z,2)]; continue
        goth=nm.startswith(('Palace of West','Victoria Tower','Westminster Hall','Westminster Abbey'))
        if not ps or (top_<45 and not goth): continue
        done.add(q['id']); k=h(q['id']); FAR.lift=z; cc=HONEY[k%4] if goth else ((186,180,168),(132,146,156),(170,166,156))[k%3]
        for y in ps:
            r=y['properties']; z0,z1=num(r)
            for p in polys(m(shape(y['geometry'])).buffer(0).simplify(.5)):
                if p.area>25: H=max(z1 or top_,z0+.5); roof(FAR,p,H,r.get('roof_height') or 0,r.get('roof_shape'),r.get('roof_direction'),cc,IRON if goth else (120,124,126),GOTH if goth else PORT if k%3!=1 else GLASS,RIBS,k%250+5 if not goth else 3,z0)
    FAR.lift=0; return done
MINE=[(472,216.4),(467.1,198.2),(485.3,193.3),(490.2,211.4),(478.8,204.9),(498,251.6),(424.8,157.9),(484.8,168),(457,175.4),(190.9,321.5),(436.2,181)]   # (statues of the map that are built here by hand, or are part of something that is)
def meta():
    stand['statues'][:]=[q for q in stand['statues'] if min(math.dist(q,o) for o in MINE)>4]; sq=PLAZA.buffer(3).union(STAIRS.buffer(18)).union(Point(24.5,32.9).buffer(24)).union(Point(329,90).buffer(48)).union(Point(150,-250).buffer(60)).union(Point(498,-252).buffer(14)); sq=[p.buffer(0) for p in polys(sq)]
    for l in stand['lamps']:
        if any(p.contains(Point(l[0],-l[1])) for p in sq): l[2]=3   # (old iron lanterns where people walk)
    ey=((-.11955-LON0)*KX,(51.50332-LAT0)*KY); b=lambda lon,lat:[round((lon-LON0)*KX,1),round(-(lat-LAT0)*KY,1)]
    return {'busy':[[20,-38,70,10],[330,-90,60,3],[470,170,75,4],[110,-70,60,3],[590,130,60,2]],'glow':[[470,180,62,.34],[446.2,177.8,24,.2],[495,165,24,.2],[455,128,46,.2],[16,-38,52,.34],[330,-90,46,.3],[500,268,52,.24]],'dial':DIAL,'eye':[round(ey[0],1),round(-ey[1],1),round(lift(*ey),2)],'bridge':{'a':b(-.1235,51.50095),'b':b(-.1200,51.50075)},'mirror':[470.,LOW+1.2,172.],'pools':[{'p':p,'y':y} for p,y,_ in BASINS],'jets':[[round(c[0],2),round(-c[1],2),y] for _,y,c in BASINS],'screen':SCREEN}
