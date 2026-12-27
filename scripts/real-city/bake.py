# Real map -> the 3D city, in metres: x east, y up, z south; the origin is the street camera. python bake.py <place>: reads the layers fetch-map.py saved (near ones here, a wider ring in wide/), writes out/city.bin.gz, city.json and sky.webp.
# What belongs to one place only (where it is, its landmarks, its bridge) is in places/<place>.py; its functions see every name of this file.
import json, math, hashlib, gzip, sys, os, importlib, numpy as np, mapbox_earcut as ec
from collections import defaultdict
from shapely.geometry import shape, Polygon, LineString, Point, box
from shapely.ops import unary_union, split, nearest_points, substring
from shapely.strtree import STRtree
from shapely import affinity, prepare, contains_xy
from ground import Ground, Grid, Ramp, Level, Survey, grids
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'places')); P=importlib.import_module(sys.argv[1] if len(sys.argv)>1 else 'westminster'); GIVEN={}
def give():   # (what the place has set itself is left alone)
    v=vars(P); new={k:x for k,x in globals().items() if not k.startswith('__') and (k not in v or (k in GIVEN and v[k] is GIVEN[k]))}; v.update(new); GIVEN.update(new); return P
LAT0,LON0=P.AT; KX=111320*math.cos(math.radians(LAT0)); KY=111133
L=lambda t:json.load(open(t+'.geojson'))['features']
def m(g): return affinity.affine_transform(g,[KX,0,0,KY,-LON0*KX,-LAT0*KY])
def polys(g): return [p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>.05] if not g.is_empty else []
def lines_of(g): return [l for l in (g.geoms if hasattr(g,'geoms') else [g]) if l.geom_type=='LineString' and l.length>.05] if not g.is_empty else []
hexc=lambda h:tuple(int(h[i:i+2],16) for i in(1,3,5)); h=lambda s:int(hashlib.md5(str(s).encode()).hexdigest()[:8],16)
tags=lambda x:dict(x['properties'].get('source_tags') or []) if not isinstance(x['properties'].get('source_tags'),dict) else x['properties']['source_tags']
name=lambda x:((x or {}).get('properties',{}).get('names') or {}).get('primary') or ''; cls=lambda x:x['properties'].get('class'); flags=lambda q:[f for r in(q.get('road_flags') or q.get('rail_flags') or []) for f in r['values']]
AREA=m(box(*P.NEAR)); WIDE=m(box(*P.WIDE)).intersection(box(-1290,-1290,1290,1290))
# tiles of the facade sheet (facades.py) with the size in metres of one bay and one storey
ASH,SASH,BRICK,GOTH,GLASS,PORT,RUST,SHOP,BAND,PCH,ABBEY,RIBBON,SLATE,RIBS,FLAT,PANEL=range(16); PLAIN=16
SIZE={ASH:(3.2,3.2),SASH:(3.2,3.6),BRICK:(3.,3.4),GOTH:(3.4,5.),GLASS:(1.5,3.6),PORT:(3.,3.5),RUST:(3.2,4.4),SHOP:(4.2,4.3),BAND:(3.2,3.5),PCH:(3.6,3.7),ABBEY:(6.,12.),RIBBON:(3.,3.5),SLATE:(3.,3.),RIBS:(2.4,3.),FLAT:(8.,8.),PANEL:(2.4,6.),PLAIN:(8.,8.)}; SIZE.update(getattr(P,'SIZES',{}))
LAND=None; WATER=getattr(P,'WATER',-4.4); lift=lambda x,y:LAND.h(x,y) if LAND else 0   # (the lie of the land, where there is one: ground.py)
def sub(a,b,step=8): l=math.dist(a,b); n_=max(1,math.ceil(l/step)) if LAND else 1; q=[a]+[(a[0]+(b[0]-a[0])*i/n_,a[1]+(b[1]-a[1])*i/n_) for i in range(1,n_)]+[b]; return list(zip(q,q[1:]))
class Mesh:   # lift: what everything put in it is raised by, a number or a height for each spot
    def __init__(s): s.v=[]; s.lift=0
    def tri(s,*p,uv=None,c=(200,200,200),t=PLAIN,sd=0):
        for i,q in enumerate(p): u=uv[i] if uv else (q[0]/SIZE[t][0]%64,q[1]/SIZE[t][1]%64); s.v.append((q[0],q[2]+(s.lift(q[0],q[1]) if callable(s.lift) else s.lift),-q[1],*u,*c,t,sd))   # points are (east, north, up)
    def quad(s,a,b,c_,d,uv=None,**k): s.tri(a,b,c_,uv=uv and(uv[0],uv[1],uv[2]),**k); s.tri(a,c_,d,uv=uv and(uv[0],uv[2],uv[3]),**k)
C=Mesh(); FAR=Mesh(); G=[]; MK=[]
def tri(p):
    rings=[np.array(p.exterior.coords[:-1])[:,:2]]+[np.array(r.coords[:-1])[:,:2] for r in p.interiors]; v=np.vstack(rings).astype(np.float64); return v,ec.triangulate_float64(v,np.cumsum([len(r) for r in rings]).astype(np.uint32)).reshape(-1,3)
def tris(p):
    v,t=tri(p); a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]; f=((b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]))<0; t[f]=t[f][:,[0,2,1]]; return v[t]
def ring(p): c=[q[:2] for q in p.exterior.coords]; return c if p.exterior.is_ccw else c[::-1]
def holes(p): return [[q[:2] for q in(r.coords if not r.is_ccw else r.coords[::-1])] for r in p.interiors]
def top(M,p,zf,c,t=FLAT,sd=0):
    zf=zf if callable(zf) else (lambda q,z=zf:z)
    for a,b,d in tris(p): M.tri((*a,zf(a)),(*b,zf(b)),(*d,zf(d)),c=c,t=t,sd=sd)
def panel(M,a,b,z0,z1,c,t,sd,u=(0,1),v=(0,1),zb=None): M.quad((*a,z0),(*b,z0),(*b,zb if zb is not None else z1),(*a,z1),uv=((u[0],v[0]),(u[1],v[0]),(u[1],v[1]),(u[0],v[1])),c=c,t=t,sd=sd)
def bays(l,t): return max(1,round(l/SIZE[t][0]))
def face(M,a,b,z0,z1,c,t,sd,base=None,plinth=0,u0=0):   # one wall: a ground floor, whole storeys above it, and what is left over as plain stone at the top
    l=math.dist(a,b); H=z1-z0
    if l<.05 or H<.05: return
    if t in(ASH,PLAIN) or l<SIZE[t][0]*.55 or H<2.6: k=ASH if t!=PLAIN else PLAIN; return panel(M,a,b,z0,z1,c,k,sd,(u0/3.2,(u0+l)/3.2),(z0/3.2,z1/3.2))
    z=z0
    if base is not None and H>7: gh=SIZE[base][1]; n=bays(l,base); panel(M,a,b,z,z+gh,c,base,sd,(0,n)); z+=gh
    fh=SIZE[t][1]; n=max(1,round((z1-z)/fh-.12)) if base is None or H>7 else max(1,round(H/fh)); fit=min((z1-z)/n,fh*1.12); panel(M,a,b,z,z+n*fit,c,t,sd,(0,bays(l,t)),(0,n)); z+=n*fit
    if z1-z>.05: panel(M,a,b,z,z1,c,ASH,sd,(u0/3.2,(u0+l)/3.2),(z/3.2,z1/3.2))
def walls(M,p,z0,z1,c,t,sd,base=None,zf=None,line=None,skip=None):
    for r in [ring(p)]+holes(p):
        u=0
        for a,b in zip(r,r[1:]):
            l=math.dist(a,b); seg=[a,b]
            if line is not None:
                x=LineString([a,b]).intersection(line)
                if x.geom_type=='Point' and .05<x.distance(Point(a))<l-.05: seg=[a,(x.x,x.y),b]
            if not(skip and skip(a,b)): face(M,a,b,z0,z1,c,t,sd,base,u0=u)
            if zf:
                for q,s in zip(seg,seg[1:]):
                    A,B=zf(q),zf(s)
                    if max(A,B)>z1+.03: M.quad((*q,z1),(*s,z1),(*s,B),(*q,A),uv=[(0,0),(math.dist(q,s)/3.2,0),(math.dist(q,s)/3.2,(B-z1)/3.2),(0,(A-z1)/3.2)],c=c,t=ASH,sd=sd)
            u+=l
def roof(M,p,z1,rh,rs,rdir,c,rc,t,rt,sd,z0,base=None,skip=None):   # walls and the roof on them; z1 is the very top
    rh=min(rh or 0,max(0,z1-z0)); zb=z1-rh; pts=ring(p); cc=p.centroid; line=None; zf=None
    if rs=='skillion' and rh>.05 and rdir is not None:
        d=(math.sin(math.radians(rdir)),math.cos(math.radians(rdir))); s=[q[0]*d[0]+q[1]*d[1] for q in pts]; lo,hi=min(s),max(s); zf=lambda v:zb+rh*(hi-(v[0]*d[0]+v[1]*d[1]))/max(.01,hi-lo)
    elif rs in('gabled','round') and rh>.05:
        r=list(p.minimum_rotated_rectangle.exterior.coords); e=[(r[1][0]-r[0][0],r[1][1]-r[0][1]),(r[2][0]-r[1][0],r[2][1]-r[1][1])]; k=0 if math.hypot(*e[0])>=math.hypot(*e[1]) else 1; ln=math.hypot(*e[k]) or 1; hw=max(.05,math.hypot(*e[1-k])/2); u=(e[k][0]/ln,e[k][1]/ln); n=(-u[1],u[0]); o=((r[0][0]+r[2][0])/2,(r[0][1]+r[2][1])/2)
        zf=lambda v:zb+rh*max(0,1-abs((v[0]-o[0])*n[0]+(v[1]-o[1])*n[1])/hw); line=LineString([(o[0]-u[0]*ln,o[1]-u[1]*ln),(o[0]+u[0]*ln,o[1]+u[1]*ln)])
    walls(M,p,z0,zb,c,t,sd,base,zf,line,skip)
    if rs in('pyramidal','hipped','dome','onion','cone') and rh>.05:
        n=1 if rs in('pyramidal','hipped','cone') else 7; lv=[(1-i/n,i/n) if n==1 else (math.cos(i/n*math.pi/2),math.sin(i/n*math.pi/2)) for i in range(n+1)]; f=lambda q,s:(cc.x+(q[0]-cc.x)*s,cc.y+(q[1]-cc.y)*s); u=0
        for a,b in zip(pts,pts[1:]):
            l=math.dist(a,b)
            for (s0,h0),(s1,h1) in zip(lv,lv[1:]):
                A,B,Q,D=(*f(a,s0),zb+rh*h0),(*f(b,s0),zb+rh*h0),(*f(b,s1),zb+rh*h1),(*f(a,s1),zb+rh*h1); uv=[(u/3,h0*rh/3),((u+l)/3,h0*rh/3),((u+l*(1+s1)/2)/3,h1*rh/3),((u+l*(1-s1)/2)/3,h1*rh/3)]
                M.tri(A,B,Q,uv=uv[:3],c=rc,t=rt,sd=sd)
                if s1>1e-6: M.tri(A,Q,D,uv=[uv[0],uv[2],uv[3]],c=rc,t=rt,sd=sd)
            u+=l
        return
    for q in (polys(split(p,line)) if line is not None else [p]): top(M,q,zf or zb,rc,rt if zf else FLAT,sd)
def mansard(M,p,z,rc,sd,rise=3.4,run=1.7):   # a slate slope behind the parapet, chimneys on top
    q=p.buffer(-run,join_style=2)
    if q.geom_type!='Polygon' or q.is_empty or len(q.exterior.coords)!=len(p.exterior.coords) or q.interiors or p.interiors: return False
    a=ring(p); b=ring(q); k=min(range(len(b)-1),key=lambda i:math.dist(b[i],a[0])); b=b[k:-1]+b[:k+1]
    if max(math.dist(x,y) for x,y in zip(a,b))>run*4: return False
    for i in range(len(a)-1): l=math.dist(a[i],a[i+1]); M.quad((*a[i],z),(*a[i+1],z),(*b[i+1],z+rise),(*b[i],z+rise),uv=[(0,0),(l/3,0),(l/3,1.2),(0,1.2)],c=rc,t=SLATE,sd=sd)
    top(M,q,z+rise,rc,FLAT,sd); return True
def block(M,cx,cy,w,d,ang,z0,z1,c,t=PLAIN,sd=0,rc=None): p=affinity.rotate(box(cx-w/2,cy-d/2,cx+w/2,cy+d/2),ang,use_radians=True); walls(M,p,z0,z1,c,t,sd); top(M,p,z1,rc or c,PLAIN if t==PLAIN else ASH,sd); return p
def footing(M,p,at=None,deep=True):   # sets M.lift for something that stands on p: the middle height of the ground round it, and stone below that down to the lowest
    if not LAND: M.lift=0; return 0
    r=p.exterior.segmentize(6).buffer(.6).exterior.coords; z=sorted(LAND.h(*q[:2]) for q in r); M.lift=z[len(z)//2] if at is None else at
    if deep and M.lift-z[0]>.12: walls(M,p,z[0]-M.lift-.2,0,(150,144,130),ASH,9)
    return M.lift
def merlons(M,p,z,c,sd,w=1.1,gap=.9,hi=.95,th=.5):   # battlements round the edge of a flat roof
    for r in [ring(p)]+holes(p):
        for a,b in zip(r,r[1:]):
            l=math.dist(a,b); k=int((l+gap)/(w+gap))
            if k<1: continue
            an=math.atan2(b[1]-a[1],b[0]-a[0]); dx,dy=math.cos(an),math.sin(an); o=(l-k*(w+gap)+gap)/2
            for i in range(k): s_=o+i*(w+gap)+w/2; block(M,a[0]+dx*s_-dy*th/2,a[1]+dy*s_+dx*th/2,w,th,an,z-.05,z+hi,c,PLAIN,sd)
def spike(M,x,y,z,w,ht,c,sd=0):   # a pinnacle: a square post with a little pyramid
    a=[(x-w,y-w),(x+w,y-w),(x+w,y+w),(x-w,y+w)]; zm=z+ht*.42
    for i in range(4): p,q=a[i],a[(i+1)%4]; M.quad((*p,z),(*q,z),(*q,zm),(*p,zm),c=c,t=PLAIN,sd=sd); M.tri((*p,zm),(*q,zm),(x,y,z+ht),c=c,t=PLAIN,sd=sd)

# ---- buildings. Heights and floors come from the map where it has them; these well-known ones are filled in by hand (approximate), the rest are guessed from the footprint
HONEY=[(174,155,122),(166,148,117),(181,163,130),(159,142,113)]; PALE=[(182,174,156),(174,167,150),(188,180,164)]; STONE=[(186,178,160),(172,163,145),(196,189,173),(163,152,132),(180,168,146)]; RED=[(136,82,62),(122,72,56),(148,96,74),(150,118,86),(140,112,84)]; IRON=(74,79,80); LEAD=(112,116,118); SL=[(84,88,94),(94,96,100),(78,80,86)]
def num(q): return (q.get('min_height') or (q.get('min_floor') or 0)*3.5),(q.get('height') or (q['num_floors']*3.6+1.5 if q.get('num_floors') else None))
def rough(c): r,g,b=c; return abs(r-g)<24 and abs(g-b)<30
B={x['properties']['id']:x for x in L('building')}; parts=L('building_part'); owners={x['properties']['building_id'] for x in parts}; todo=[]; rnd=np.random.default_rng(4)
for x in list(B.values())+parts:
    q=x['properties']; part='building_id' in q; own=B.get(q.get('building_id')) if part else x; nm=name(own)
    if q.get('is_underground') or (not part and q['id'] in owners): continue
    if give().skip(x,q,part,own,nm): continue
    g=m(shape(x['geometry'])).buffer(0); g=g if part else g.intersection(AREA)
    z0,z1=num(q); known=next((v for k,v in P.KNOWN.items() if nm.startswith(k)),None)
    for p in polys(g):
        p=p.simplify(.08); a=p.area; H=z1 or (P.tall(nm,p,q) if hasattr(P,'tall') else None) or (num(own['properties'])[1] if own and part else None) or known or (3.6 if a<40 else 6 if a<90 else 11+h(q['id'])%4*3.3+(3 if a>900 else 0))
        if not part and known and not z1: H=known
        if not part and known and z1 and z1<known*.6: H=known
        todo.append((x,q,part,own,nm,p,z0,max(H,z0+.2)))
tree=STRtree([t[5] for t in todo]); tops=[t[7] for t in todo]
def covered(x,y,z,me):   # something as tall stands right here
    pt=Point(x,y); return any(i!=me and tops[i]>=z and todo[i][5].contains(pt) for i in tree.query(pt))
roadside=unary_union([m(shape(x['geometry'])).intersection(AREA) for x in L('segment') if cls(x) in('primary','secondary','tertiary','trunk')]); n=0
if hasattr(P,'ground'): LAND=give().ground()
lifts={}
for me,(x,q,part,own,nm,p,z0,H) in enumerate(todo):
    k=h((own or x)['properties']['id']); sd=k%250+5; mat=q.get('facade_material') or ''; fc=hexc(q['facade_color']) if q.get('facade_color') else None; rs=q.get('roof_shape'); rh=q.get('roof_height') or (0 if rs in(None,'flat') else min(4,H*.25)); a=p.area; base=None; rt=SLATE; rc=hexc(q['roof_color']) if q.get('roof_color') else None
    if LAND:   # (all parts of one building stand at one height)
        i=(own or x)['properties']['id']; low=give().level(nm,p,own)
        if i not in lifts: g0=max(polys(m(shape((own or x)['geometry'])).buffer(0)),key=lambda g:g.area); lifts[i]=footing(Mesh(),g0,low,False)
        footing(C,p,lifts[i],z0<1)
    w=min(math.dist(*e) for e in zip(ring(p),ring(p)[1:])); own_=give().style(nm,q,part,p,H,z0,a,k,fc,rs,rh,mat); look={}
    if own_: look=own_; c,t=own_['c'],own_['t']; rc=own_.get('rc',rc); rt=own_.get('rt',rt); rh=own_.get('rh',rh); rs=own_.get('rs',rs); base=own_.get('base'); sd=own_.get('sd',sd)
    elif mat=='brick' or q.get('class') in('house','apartments','residential','school') or k%3==0: c=RED[k%5]; t=BRICK; rc=SL[k%3]; base=SHOP if p.distance(roadside)<16 and a<1500 and H>9 else None
    elif k%5==1 and H>18: c=(188,184,174); t=RIBBON if k%2 else PORT; rc=(136,134,128)
    else: c=fc if fc and rough(fc) and max(fc)<215 else STONE[k%5]; t=SASH; base=(SHOP if k%4==0 else RUST); rc=SL[k%3]
    if a<45 and H<6: t=PLAIN if t in(GLASS,) else ASH; base=None
    if z0>1: base=None
    skip=None; old=t in(SASH,BRICK,BAND) and not part and not look.get('plain')
    if rs=='mans' or (old and rs in(None,'flat','mansard') and H>9 and a>90):
        rise=rh if rs=='mans' else 3.4 if (k>>4)%3 else 0; zb=H-rise; pw=.9
        walls(C,p,z0,zb+pw*.6,c,t,sd,base); q2=p.buffer(.38,join_style=2,mitre_limit=2)
        if q2.geom_type=='Polygon':   # cornice
            o=q2.difference(p); walls(C,Polygon(q2.exterior),zb-.55,zb-.1,c,PLAIN,sd)
            for u in polys(o): top(C,u,zb-.1,c,PLAIN,sd)
        inn=p.buffer(-.35,join_style=2)
        for u in polys(p.difference(inn)): top(C,u,zb+pw*.6,c,PLAIN,sd)
        for u in polys(inn):
            if not(rise and mansard(C,u.simplify(.4),zb-.1,rc,sd,rise,rise*.5)):
                for r in[ring(u)]+holes(u):
                    for e,f in zip(r,r[1:]): panel(C,f,e,zb-.1,zb+pw*.6,c,PLAIN,sd)
                top(C,u,zb-.1,rc if rise else (128,124,116),FLAT,sd)
        ztop=zb-.1+(rise if rise else 0)
    else: roof(C,p,H,rh,rs,q.get('roof_direction'),c,rc or c,t,rt,sd,z0,base); ztop=H-rh
    if look.get('merlon'): merlons(C,p,ztop,c,sd)
    # life on the roofs: lift housings and plant, chimney stacks
    if a>260 and z0<1 and not look.get('plain') and H>10 and rs in(None,'flat','mans','mansard'):
        inn=p.buffer(-look.get('inset',5)); r2=np.random.default_rng(k); bx=inn.bounds if not inn.is_empty else None; ed=ring(p); L2=max(zip(ed,ed[1:]),key=lambda e:math.dist(*e)); an=math.atan2(L2[1][1]-L2[0][1],L2[1][0]-L2[0][0])
        for _ in range(min(9,int(a/240)) if bx else 0):
            cx,cy=r2.uniform(bx[0],bx[2]),r2.uniform(bx[1],bx[3])
            if inn.contains(Point(cx,cy)):
                if t in(SASH,BRICK,BAND): block(C,cx,cy,r2.uniform(.8,1.2),r2.uniform(1.8,3.6),an,ztop-.2,ztop+r2.uniform(1.8,2.8),RED[k%3] if t!=SASH else c,ASH,sd)
                else: block(C,cx,cy,r2.uniform(3,9),r2.uniform(3,6),an,ztop-.1,ztop+r2.uniform(1.8,3.4),(150,152,150),PLAIN,sd,(132,132,130))
    if look.get('fringe') and H>14 and a>25 and rs in(None,'flat','gabled','hipped','mansard','pyramidal') and t in(GOTH,PANEL,ASH) and z0<20:   # the fringe of pinnacles
        zb=H-rh
        for r in[ring(p)]:
            for e,f in zip(r,r[1:]):
                l=math.dist(e,f)
                if l<2.2: continue
                nx,ny=(f[1]-e[1])/l,-(f[0]-e[0])/l; nb=bays(l,GOTH)
                if covered((e[0]+f[0])/2+nx*.6,(e[1]+f[1])/2+ny*.6,zb-1.5,me): continue
                for i in range(nb+1): s=i/nb; X,Y=e[0]+(f[0]-e[0])*s,e[1]+(f[1]-e[1])*s; spike(C,X,Y,zb-.3,.24 if H<40 else .32,3.0 if H<40 else 3.6,c,sd)
                for i in range(int(l/1.1)): s=(i+.5)/int(l/1.1); X,Y=e[0]+(f[0]-e[0])*s,e[1]+(f[1]-e[1])*s; panel(C,(X-(f[0]-e[0])/l*.3,Y-(f[1]-e[1])/l*.3),(X+(f[0]-e[0])/l*.3,Y+(f[1]-e[1])/l*.3),zb-.05,zb+.55,c,PLAIN,sd)
    n+=1

C.lift=0; give().landmarks()

# ---- streets. The map has centre lines; two one-way halves of one road are kept apart so the island between them survives
WID={'motorway':14,'trunk':12,'primary':10.4,'secondary':9,'tertiary':8,'residential':7,'unclassified':7,'service':4.2,'cycleway':2.6}; segs=[]
for x in L('segment'):
    q=x['properties']; c=q.get('class'); fl=flags(q)
    if q.get('subtype')!='road' or ('is_tunnel' in fl and 'is_bridge' not in fl) or any(r['value']<0 for r in q.get('level_rules') or []): continue
    g=m(shape(x['geometry'])); one=any(a['access_type']=='denied' and (a.get('when') or {}).get('heading')=='backward' and not (a.get('when') or {}).get('mode') and not (a.get('when') or {}).get('using') for a in q.get('access_restrictions') or []); segs.append((x,q,'primary' if c=='trunk' else c,g,one,fl))
main=[s for s in segs if s[2] in WID and s[2] not in('service','cycleway')]; mt=STRtree([s[3] for s in main])
def width(s):
    w=P.width(s) if hasattr(P,'width') and P.width(s) else WID[s[2]]
    if s[4] and s[2]=='primary':
        w=9.6; g=s[3]
        for f in(.25,.5,.75):
            pt=g.interpolate(f,normalized=True)
            for i in mt.query(pt.buffer(14)):
                o=main[i]
                if o[0] is s[0] or o[2]!='primary': continue
                d=o[3].distance(pt); e=nearest_points(o[3],pt)[0]; s1=g.interpolate(min(1,f+.05),normalized=True); dx,dy=s1.x-pt.x,s1.y-pt.y; l=math.hypot(dx,dy) or 1; across=abs((e.x-pt.x)*-dy/l+(e.y-pt.y)*dx/l)
                if d>5 and across>d*.9: w=min(w,max(6.4,d-2.4))
    return w
car=[]; roads=[]; nodes={}; W={}
def nid(c): return nodes.setdefault(c,len(nodes))
share=defaultdict(int)
for s in main:
    for k in s[1]['connectors']: share[k['connector_id']]+=1
for s in main:
    x,q,c,g,one,fl=s; w=width(s); W[q['id']]=w; car.append(g.intersection(AREA).buffer(w/2,cap_style=1,quad_segs=4)); cn=sorted(q['connectors'],key=lambda k:k['at']); cut=[k for i,k in enumerate(cn) if i in(0,len(cn)-1) or share[k['connector_id']]>1]
    for a,b in zip(cut,cut[1:]):
        if b['at']-a['at']<1e-6: continue
        e=substring(g,a['at'],b['at'],normalized=True)
        if e.geom_type=='LineString' and e.length>.4 and AREA.buffer(4).contains(e.interpolate(.5,normalized=True)): roads.append({'p':[[round(u,2),round(-v,2)] for u,v in e.coords],'w':round(w,1),'one':int(one),'c':c[0],'a':nid(a['connector_id']),'b':nid(b['connector_id']),'n':name(x),'g':e,'up':[],'dn':[]})
for s in segs:
    if s[2] in('service','cycleway') and not s[3].intersection(AREA).is_empty: car.append((s[3].difference(P.OVER) if LAND else s[3]).intersection(AREA).buffer(WID[s[2]]/2,cap_style=1,quad_segs=3))
infra=L('infrastructure'); water=unary_union([m(shape(x['geometry'])).buffer(0) for x in L('water') if cls(x) in('river','sea') and 'Polygon' in x['geometry']['type']]).intersection(AREA); water=unary_union([Polygon(p.exterior) for p in polys(water)])   # (the piers of the bridge are holes in the river)
if LAND: water=unary_union([water]+[p for p,_ in give().pools()])
br=[(name(x),m(shape(x['geometry'])).buffer(0)) for x in infra if cls(x)=='bridge' and x['geometry']['type']=='Polygon']; wb=max((g for k,g in br if k==P.BRIDGE),key=lambda g:g.area,default=Polygon())
if LAND: wb=give().deck(wb)
isl=unary_union([m(shape(x['geometry'])).buffer(0) for x in infra if cls(x)=='kerb' and x['geometry']['type']=='Polygon']); isl=unary_union([isl]+P.islands(Polygon))
foot=[s for s in segs if s[2] in('footway','pedestrian','path','steps')]; paths=unary_union([s[3].buffer(1.5) for s in foot])
solidp=unary_union([t[5] for t in todo if t[6]<1]); land=AREA.difference(water); dry=unary_union([land,wb]); roadp=unary_union(car).buffer(1.6).buffer(-1.6).simplify(.06).difference(isl).intersection(dry); roadp=roadp.difference(solidp.buffer(-.2)); pave=dry.difference(roadp)
lu=L('land_use'); green=lambda src:unary_union([m(shape(x['geometry'])).buffer(0) for x in src if cls(x) in('grass','garden','park','flowerbed','pitch','recreation_ground','cemetery') and 'Polygon' in x['geometry']['type']])
grass=green(lu).intersection(pave).difference(paths).difference(wb).difference(roadp.buffer(2)).buffer(-.3).buffer(.3); ROAD,PAVE,GRASS,KERB,PATH,FARG,FARR,FARP=range(8)
def lay(g,z,k):
    for p,f in (LAND.cut(g) if LAND else ((p,None) for p in polys(g))):
        for t in tris(p): G.extend((u[0],z+(f(u[0],u[1]) if f else 0),-u[1],k) for u in t)
kerb=pave.intersection(roadp.buffer(.28)); lay(roadp,0,ROAD); lay(kerb,.13,KERB); rest=pave.difference(kerb).difference(grass); park=green([x for x in lu if cls(x)=='park']); lay(rest.difference(park),.13,PAVE); lay(rest.intersection(park),.13,PATH); lay(grass,.17,GRASS)
for p in polys(roadp):
    for r in[list(p.exterior.coords) if not p.exterior.is_ccw else list(p.exterior.coords)[::-1]]+[list(i.coords) if i.is_ccw else list(i.coords)[::-1] for i in p.interiors]:   # kerb faces look at the road
        for a,b in (e for e in zip(r,r[1:]) for e in sub(*e,9)):
            for q,z in((a,0),(b,0),(b,.13),(a,0),(b,.13),(a,.13)): G.append((q[0],z+lift(q[0],q[1]),-q[1],KERB))
# white and red paint
WHITE,REDL,STUD,YEL=0,1,2,3
def paint(g,k):
    for p,f in (LAND.cut(g) if LAND else ((p,None) for p in polys(g))):
        for t in tris(p): MK.extend((u[0],.012+(f(u[0],u[1]) if f else 0),-u[1],k) for u in t)
def strip(a,b,w,k): l=math.dist(a,b) or 1; nx,ny=-(b[1]-a[1])/l*w/2,(b[0]-a[0])/l*w/2; q=[(a[0]+nx,a[1]+ny),(a[0]-nx,a[1]-ny),(b[0]-nx,b[1]-ny),(b[0]+nx,b[1]+ny)]; MK.extend((q[i][0],.012+lift(*q[i]),-q[i][1],k) for i in(0,1,2,0,2,3))
def at(g,s): a=g.interpolate(max(0,s-.4)); b=g.interpolate(min(g.length,s+.4)); l=math.dist(a.coords[0],b.coords[0]) or 1; p=g.interpolate(s); return (p.x,p.y),((b.x-a.x)/l,(b.y-a.y)/l)
jn=[Point(e['g'].coords[0 if k=='a' else -1]) for e in roads for k in('a','b')]; deg=defaultdict(int); pos={}
for e in roads:
    for k,i in(('a',0),('b',-1)): deg[e[k]]+=1; pos[e[k]]=e['g'].coords[i]
busy=unary_union([Point(pos[i]).buffer(8.5) for i in pos if deg[i]>2]); cross=[(x,m(shape(x['geometry']))) for x in infra if cls(x)=='crossing']; cross=[c for c in cross if roadp.contains(c[1])]; noline=unary_union([busy]+[c[1].buffer(4.5) for c in cross]); prepare(noline)
def lanes(e): return max(1,round((e['w'] if e['one'] else e['w']/2)/3.4))
for e in roads:
    g=e['g']; n_=lanes(e); lw=(e['w'] if e['one'] else e['w']/2)/n_; offs=[(-e['w']/2+lw*i,False) for i in range(1,n_)] if e['one'] else [(0,True)]+[(sg*lw*i,False) for i in range(1,n_) for sg in(1,-1)]
    for off,centre in offs:
        s=1.
        while s+2<g.length:
            (px,py),(dx,dy)=at(g,s); ln=4. if centre else 2.
            if not contains_xy(noline,px,py): a=(px-dy*off,py+dx*off); strip(a,(a[0]+dx*ln,a[1]+dy*ln),.11,WHITE)
            s+=6
for w0,w1 in((.30,.38),(.48,.56)):   # the double red lines of London's main roads
    big=unary_union([e['g'].buffer(e['w']/2+2) for e in roads if e['c']=='p']); paint(roadp.buffer(-w0).difference(roadp.buffer(-w1)).intersection(big).difference(unary_union([c[1].buffer(5) for c in cross])),REDL)
rt_=STRtree([e['g'] for e in roads]); zebra=[]; walkx=[]
def nearest(pt): i=rt_.nearest(pt); return roads[i] if roads[i]['g'].distance(pt)<6 else None
for x,pt in cross:
    e=nearest(pt); k=tags(x)
    if not e: continue
    s=e['g'].project(pt); (px,py),(dx,dy)=at(e['g'],s); w=e['w']/2+1.5; z=(k.get('crossing:markings')=='zebra' or k.get('crossing')=='zebra' or k.get('crossing_ref')=='zebra') and give().zebra(px,py); walkx.append([round(px,2),round(-py,2),round(w,1),int(k.get('crossing')=='traffic_signals' or k.get('crossing:signals')=='yes')])
    if z:
        zebra.append([round(px,2),round(-py,2),round(-dy,3),round(-dx,3),round(w,1)])
        for i in range(-int(w/.6),int(w/.6)+1):
            if i%2==0: o=i*.6; a=(px-dy*o-dx*1.4,py+dx*o-dy*1.4); paint(LineString([a,(a[0]+dx*2.8,a[1]+dy*2.8)]).buffer(.3,cap_style=2).intersection(roadp),WHITE)
    zz=P.zigzag(e,px,py)
    if z or zz:
        for sg in((-1,1) if z else ((1,) if dx>0 else (-1,))):   # zigzags
            for o in(-w+1.8,0,w-1.8):
                for i in range(6 if z else 9): d0=(2.2 if z else 5)+i*2; a,b=[(px+sg*dx*d-dy*(o+t),py+sg*dy*d+dx*(o+t)) for d,t in((d0,.18 if i%2 else -.18),(d0+2,-.18 if i%2 else .18))]; strip(a,b,.1,WHITE)
    if not z and (k.get('crossing:markings')=='dots' or k.get('crossing')=='traffic_signals'):
        for sg in(-1.6,1.6):
            for i in range(-int(w/.5),int(w/.5)+1): a=(px-dy*i*.5+dx*sg,py+dx*i*.5+dy*sg); strip(a,(a[0]+dx*.1,a[1]+dy*.1),.1,STUD)
signals=[]
for x in infra:
    if cls(x)!='traffic_signals': continue
    pt=m(shape(x['geometry'])).centroid; e=nearest(pt); k=tags(x)
    if not e or not AREA.contains(pt): continue
    s=e['g'].project(pt); back=k.get('traffic_signals:direction')=='backward' and not e['one']; (px,py),(dx,dy)=at(e['g'],s); dx,dy=(-dx,-dy) if back else (dx,dy); hw=e['w']/2; cx=min((math.hypot(c[1].x-px,c[1].y-py) for c in cross),default=99); s0=3.2 if cx<3 else .8
    a=(px-dx*s0-dy*(hw-.3),py-dy*s0+dx*(hw-.3)); b=(px-dx*s0-dy*(-hw+.3 if e['one'] else .15),py-dy*s0+dx*(-hw+.3 if e['one'] else .15)); strip(a,b,.3,WHITE)
    e['dn' if back else 'up'].append(round((e['g'].length-s if back else s)-s0,1)); signals.append([round(px-dx*s0-dy*(hw+.7),2),round(-(py-dy*s0+dx*(hw+.7)),2),round(math.atan2(-dy,dx),3),round(px,1),round(-py,1)])
# river, embankment walls and the bridge: seven spans of green iron, lattice parapets on top
water=Polygon() if water.is_empty else water; wbb=wb.buffer(.6); edge=water.boundary; C.lift=lift if LAND else 0; GR=(150,144,130)
for p in polys(land):
    for r in[ring(p)]+holes(p):
        for a,b in (e for e in zip(r,r[1:]) for e in sub(*e)):
            mid=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
            if edge.distance(mid)<.3 and not wbb.contains(mid):
                l=math.dist(a,b); panel(C,a,b,-7,1.15,GR,ASH,9,(0,l/3.2),(-7/3.2,1.15/3.2)); nx,ny=(b[1]-a[1])/l*.45,-(b[0]-a[0])/l*.45; a2,b2=(a[0]-nx,a[1]-ny),(b[0]-nx,b[1]-ny); panel(C,b2,a2,.1,1.15,GR,ASH,9,(0,l/3.2),(0,.33)); C.quad((*a,1.15),(*b,1.15),(*b2,1.15),(*a2,1.15),c=GR,t=PLAIN,sd=9)
if LAND:   # the walls round what lies at a level of its own
    C.lift=0
    for a,b,l_,r_,z in LAND.edge(): give().border(a,b,l_,r_,z)
C.lift=0; give().bridge()
for k2,g in br:
    if g is wb or g.area<200 or g.intersection(water).area<200 or (LAND and g.intersection(wb).area>.3*g.area): continue
    for p in polys(g.intersection(AREA)): C.lift=lift(p.centroid.x,p.centroid.y); roof(C,p,3.6,0,'flat',None,(138,141,144),(111,112,114),PLAIN,FLAT,1,2.2)
# the railway on its brick arches into Waterloo
rail=unary_union([m(shape(x['geometry'])).buffer(2.1,cap_style=2) for x in L('segment') if x['properties'].get('subtype')=='rail' and cls(x)=='standard_gauge' and 'is_tunnel' not in flags(x['properties'])]).buffer(.6).buffer(-.3).intersection(AREA).difference(solidp)
for p in polys(rail.difference(roadp.buffer(1.5))): footing(C,p); roof(C,p.simplify(.3),6.6,0,'flat',None,(128,92,70),(92,84,76),ASH,FLAT,5,0)
for p in polys(rail.intersection(roadp.buffer(1.5))): p=p.simplify(.3); footing(C,p,None,False); roof(C,p,6.6,0,'flat',None,(84,92,90),(92,84,76),PLAIN,FLAT,5,5.2); top(C,p,5.2,(50,50,50),PLAIN)
for sg,k in((1,0),): pass
C.lift=lift if LAND else 0
for g in lines_of(rail.boundary): 
    g=g.simplify(.3)
    for a,b in zip(g.coords,g.coords[1:]):
        if math.dist(a,b)>.3 and not solidp.distance(Point(a))<.5: panel(C,a,b,6.6,7.7,(120,90,70),ASH,5,(0,math.dist(a,b)/3.2),(0,.3)); panel(C,b,a,6.6,7.7,(120,90,70),ASH,5,(0,math.dist(a,b)/3.2),(0,.3))
# low walls and railings
rails=[]
for x in infra:
    if x['geometry']['type']!='LineString' or cls(x) not in('wall','fence','hedge') or (hasattr(P,'nowall') and P.nowall(m(shape(x['geometry'])))): continue
    g=m(shape(x['geometry'])).simplify(.1).intersection(land).difference(solidp)
    for l in lines_of(g):
        if cls(x)=='fence': rails.append([[round(a,2),round(-b,2)] for a,b in l.coords]); continue
        hg=1.2 if cls(x)=='wall' else 1.4; cw=(150,142,126) if cls(x)=='wall' else (58,66,40); q=l.buffer(.2 if cls(x)=='wall' else .45,cap_style=2,join_style=2)
        for p in polys(q): walls(C,p,.1,hg,cw,ASH if cls(x)=='wall' else PLAIN,7); top(C,p,hg,cw,PLAIN)
# ---- things that stand in the street
pt2=lambda p:[round(p.x,2),round(-p.y,2)]; near=lambda c,f=lambda x:True:[pt2(p) for x in infra if cls(x)==c and f(x) for p in[m(shape(x['geometry'])).centroid] if AREA.contains(p) and not solidp.contains(p)]
trees=[pt2(p) for p in(m(shape(x['geometry'])) for x in L('land') if cls(x)=='tree') if AREA.contains(p)]; trees=[t for t in trees if not(LAND and roadp.contains(Point(t[0],-t[1])))]; tl=STRtree([Point(a,-b) for a,b in trees])
woods=unary_union([m(shape(x['geometry'])).buffer(0) for x in lu if cls(x) in('park','garden') and 'Polygon' in x['geometry']['type']]).intersection(AREA).difference(solidp.buffer(3)).difference(roadp.buffer(3)).difference(paths)
lamps=[[a,b,0,0] for a,b in near('street_lamp')]; have=[Point(a,-b) for a,b,*_ in lamps]
def lamp_line(g,off,step,kind,ok):
    s=step/2
    while s<g.length:
        (px,py),(dx,dy)=at(g,s); q=Point(px-dy*off,py+dx*off)
        if ok.contains(q) and all(q.distance(z)>step*.62 for z in have): have.append(q); lamps.append([round(q.x,2),round(-q.y,2),kind,round(math.atan2((1 if off>0 else -1)*dx,(1 if off>0 else -1)*-dy),2)])   # (the arm reaches over the road)
        s+=step
walkable=pave.difference(solidp.buffer(.4)).difference(grass).difference(wb)
for e in sorted(roads,key=lambda e:-e['w']):
    for sg in(1,-1): lamp_line(e['g'],sg*(e['w']/2+.75),30 if e['c'] in'pst' else 34,0,walkable)
lamps+=give().bridge_lamps()
for l in lines_of(edge if not LAND else edge.difference(unary_union([p for p,_ in give().pools()]).buffer(1))):   # the globes along the river wall
    s=10
    while s<l.length:
        p=l.interpolate(s); s+=20
        if AREA.buffer(-3).contains(p) and wb.distance(p)>6 and land.distance(p)<.2:
            v=[q for q in(Point(p.x+math.cos(a)*.3,p.y+math.sin(a)*.3) for a in np.arange(0,6.28,.4)) if land.contains(q)]
            if v: lamps.append([round(float(np.mean([q.x for q in v])),2),round(-float(np.mean([q.y for q in v])),2),1,0])
stops=[]
for x in infra:
    if cls(x)=='bus_stop':
        p=m(shape(x['geometry'])); e=nearest(p) or roads[rt_.nearest(p)]
        if AREA.contains(p) and pave.contains(p) and e['g'].distance(p)<14: (px,py),(dx,dy)=at(e['g'],e['g'].project(p)); stops.append([*pt2(p),round(math.atan2(-(py-p.y),px-p.x),3),int(tags(x).get('shelter')=='yes')])
stand={'signals':signals,'zebra':zebra,'lamps':lamps,'trees':trees,'bins':near('waste_basket'),'post':near('post_box'),'bollards':[q for q in near('bollard') if True],'bench':near('bench'),'stops':stops,'statues':near('artwork',lambda x:tags(x).get('artwork_type') in('statue','sculpture')),'rails':rails}
# ---- where people walk
fn={}; walks=[]; fs=defaultdict(int); fid=lambda c:fn.setdefault(c,len(fn)); okw=[s for s in foot if s[2]!='steps' and not s[3].intersection(AREA).is_empty and 'is_covered' not in s[5] and 'is_indoor' not in s[5]]
for s in okw:
    for k in s[1]['connectors']: fs[k['connector_id']]+=1
pr=roadp.buffer(-.3); prepare(pr)
for x,q,c,g,one,fl in okw:
    cn=sorted(q['connectors'],key=lambda k:k['at']); cut=[k for i,k in enumerate(cn) if i in(0,len(cn)-1) or fs[k['connector_id']]>1]
    for a,b in zip(cut,cut[1:]):
        if b['at']-a['at']<1e-6: continue
        e=substring(g,a['at'],b['at'],normalized=True)
        if e.geom_type!='LineString' or e.length<.3 or not AREA.buffer(2).contains(e) or e.intersection(solidp).length>2.5 or e.intersection(water.difference(wb)).length>1: continue
        walks.append({'p':[[round(u_,2),round(-v,2)] for u_,v in e.simplify(.15).coords],'a':fid(a['connector_id']),'b':fid(b['connector_id']),'x':int(e.intersection(pr).length>.35*e.length and e.length>2)})
# ---- the ring around it, plainer the further out
ww=unary_union([m(shape(x['geometry'])).buffer(0) for x in L('wide/water') if cls(x) in('river','sea') and 'Polygon' in x['geometry']['type']]).intersection(WIDE); ww=unary_union([Polygon(p.exterior) for p in polys(ww)]); ring_=WIDE.difference(AREA)
wr=unary_union([m(shape(x['geometry'])).buffer(WID[cls(x)]/2+.6,quad_segs=2) for x in L('wide/segment') if cls(x) in('primary','secondary','tertiary','trunk','residential','unclassified') and 'is_tunnel' not in flags(x['properties']) and 'is_bridge' not in flags(x['properties'])]).intersection(ring_).simplify(.6); wg=green(L('wide/land_use')).intersection(ring_).simplify(1).difference(wr).difference(ww); wl=ring_.difference(ww).difference(wg).difference(wr)
C.lift=0; rg=np.random.default_rng(8); wp=green([x for x in L('wide/land_use') if cls(x) in('park','garden')]).intersection(wg).buffer(-3); prepare(wp); bx=wp.bounds; far_trees=[[round(float(a),1),round(-float(b),1)] for a,b in zip(rg.uniform(bx[0],bx[2],26000),rg.uniform(bx[1],bx[3],26000)) if contains_xy(wp,a,b)][:1500]
lay(wr,-.02,FARR); lay(wg,.0,GRASS); lay(wl.simplify(.3),-.02,FARP); nf=0
for p in polys(WIDE.difference(ww)):
    for r in[ring(p)]+holes(p):
        for a,b in zip(r,r[1:]):
            q=Point((a[0]+b[0])/2,(a[1]+b[1])/2); FAR.lift=lift if LAND else 0
            if not AREA.contains(q) and ww.distance(q)<.5: panel(FAR,a,b,-7,1.1,GR,ASH,9,(0,math.dist(a,b)/3.2),(0,2.5))
FAR.lift=getattr(P,'SPAN',0)
for x in L('wide/segment'):
    if 'is_bridge' in flags(x['properties']) and cls(x) in('primary','secondary','standard_gauge','trunk'):
        g=m(shape(x['geometry'])).intersection(ww).difference(AREA)
        for l in lines_of(g):
            if l.length>60:
                for p in polys(l.buffer(9 if cls(x)!='standard_gauge' else 4,cap_style=2)): roof(FAR,p.simplify(.5),3.4,0,'flat',None,(126,124,118),(90,90,90),PLAIN,FLAT,1,1.2)
hv=water.union(ww); inA=AREA
tall=give().skyline() if LAND else set()   # (built there, in more detail)
for x in L('wide/building'):
    q=x['properties']; g=m(shape(x['geometry']))
    if q['id'] in tall: continue
    if inA.contains(g.centroid) or not WIDE.contains(g) or q.get('is_underground'): continue
    H=num(q)[1]; a=g.area; d=g.distance(AREA)
    if a<(60 if d<120 else 160 if d<350 else 320): continue
    k=h(q['id']); H=H or (8+k%4*2.6 if a<250 else 13+k%5*3.2); t,c=((BRICK,tuple(int(v*.6+60) for v in RED[k%5])) if k%3==0 else (SASH,STONE[k%5])) if H<38 else ((PORT,(186,180,168)) if k%2 else (GLASS,(140,148,154)))
    for p in polys(g.buffer(0).simplify(.6 if d<150 else 1.4)):
        p=Polygon(p.exterior) if d>200 else p; footing(FAR,p); rs=q.get('roof_shape'); rh=q.get('roof_height') or (min(4,H*.25) if rs in('gabled','hipped','pyramidal') else 0)
        if d<260 and not rh and t in(BRICK,SASH) and H>8 and k%3: walls(FAR,p,0,H-3,c,t,k%250+5); z=mansard(FAR,p,H-3,SL[k%3],k%250+5,3,1.6); (top(FAR,p,H-3,(120,116,110),FLAT,k%250+5) if not z else None)
        else: roof(FAR,p,H,rh,rs,q.get('roof_direction'),c,SL[k%3],t,SLATE,k%250+5,0)
        nf+=1
# ---- how much sky each spot sees (R) and how high the things around it stand (G), one metre to the pixel
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt, shift
x0,y0,x1,y1=AREA.bounds; NX,NY=int(x1-x0),int(y1-y0); im=Image.new('F',(NX,NY),0); dr=ImageDraw.Draw(im); px=lambda c:[(q[0]-x0,y1-q[1]) for q in c]
for t in sorted(todo,key=lambda t:t[7]):
    if t[6]<4: dr.polygon(px(t[5].exterior.coords),fill=t[7]*(.92 if t[7]>20 else 1))
for g,z in give().raised(): dr.polygon(px(g.exterior.coords),fill=z)
for p in polys(rail): dr.polygon(px(p.exterior.coords),fill=6.6)
Z=np.array(im); open_=np.zeros((NY,NX)); D=16
for i in range(D):
    a=i/D*2*math.pi; hz=np.zeros((NY,NX))
    for d in(1.5,3,5,8,12,17,24,34,48,68,95): dx,dy=round(math.cos(a)*d),round(math.sin(a)*d); s=np.zeros_like(Z); ys,yd=(slice(max(0,dy),NY+min(0,dy)),slice(max(0,-dy),NY+min(0,-dy))); xs,xd=(slice(max(0,dx),NX+min(0,dx)),slice(max(0,-dx),NX+min(0,-dx))); s[yd,xd]=Z[ys,xs]; hz=np.maximum(hz,s/d)
    open_+=1-hz/np.sqrt(1+hz*hz)
open_/=D; hh=gaussian_filter(Z,9)/np.maximum(.15,gaussian_filter((Z>2).astype(float),9)); inside=Z>2.5; ix=distance_transform_edt(inside,return_distances=False,return_indices=True); open_=open_[ix[0],ix[1]]; hh=np.where(gaussian_filter((Z>2).astype(float),9)<.02,0,hh)
sky=np.dstack([np.clip(gaussian_filter(open_,.8),0,1)*255,np.clip(hh/100,0,1)*255,np.zeros((NY,NX))]).astype('u1'); Image.fromarray(sky).save('out/sky.webp',quality=88,method=6)
# ---- pack: 16-bit positions (4 cm), tile coordinates, colour, tile, seed; equal corners shared
def pack(v,kind):
    v=np.array(v,dtype=np.float64); n_=len(v); v[:,:3]=np.round(v[:,:3]*25); assert np.abs(v[:,:3]).max()<32767
    if kind=='solid': rec=np.zeros(n_,dtype=[('p','<i2',3),('t','u1'),('s','u1'),('uv','<i2',2),('c','u1',3),('_','u1')]); rec['p']=v[:,:3]; rec['uv']=np.clip(np.round(v[:,3:5]*256),-32767,32767); rec['c']=v[:,5:8]; rec['t']=v[:,8]; rec['s']=v[:,9]
    else: rec=np.zeros(n_,dtype=[('p','<i2',3),('t','<u2')]); rec['p']=v[:,:3]; rec['t']=v[:,3]
    raw=rec.view(np.dtype((np.void,rec.dtype.itemsize))).reshape(-1); un,first,inv=np.unique(raw,return_index=True,return_inverse=True); order=np.argsort(first); rank=np.empty_like(order); rank[order]=np.arange(len(order)); ix=rank[inv.reshape(-1)].astype('<u4').reshape(-1,3); ix=ix[(ix[:,0]!=ix[:,1])&(ix[:,1]!=ix[:,2])&(ix[:,0]!=ix[:,2])]; return rec[first[order]],ix
out=bytearray(); meta={'scale':25,'groups':{}}
for k,v,kd in(('city',C.v,'solid'),('far',FAR.v,'solid'),('ground',G,'flat'),('marks',MK,'flat')):
    r_,i_=pack(v,kd); st=r_.dtype.itemsize; rb=np.frombuffer(r_.tobytes(),'u1').reshape(-1,st); de=np.diff(i_.reshape(-1).astype(np.int64),prepend=0); zz=((de<<1)^(de>>63)).astype('<u4'); 
    while len(out)%4: out.append(0)
    meta['groups'][k]={'off':len(out),'n':len(r_),'stride':st,'ioff':len(out)+len(rb)*st,'ni':i_.size}; out.extend(rb.T.tobytes()); out.extend(np.frombuffer(zz.tobytes(),'u1').reshape(-1,4).T.tobytes()); print(k,len(r_),'corners',i_.size//3,'triangles')
stand['more']=far_trees
for e in roads: del e['g']
meta.update(area=[round(v,1) for v in(x0,-y1,x1,-y0)],**({'water':WATER,'land':LAND.meta()} if LAND else {}),**give().meta(),roads=roads,nodes=len(nodes),walks=walks,cross=walkx,river=[[[round(a,1),round(-b,1)] for a,b in p.simplify(2).exterior.coords] for p in polys(water)],roadpoly=[[[ [round(a,1),round(-b,1)] for a,b in r_.coords] for r_ in[p.exterior,*p.interiors]] for p in polys(roadp.simplify(.4)) if p.area>300],**stand)
gz=gzip.compress(bytes(out),9,mtime=0); open('out/city.bin.gz','wb').write(gz); json.dump(meta,open('out/city.json','w'),separators=(',',':')); print(n,'solids near',nf,'far; trees',len(trees),'lamps',len(lamps),'signals',len(signals),'roads',len(roads),'walks',len(walks),'crossings',len(walkx),'zebra',len(zebra),'| bin',round(len(out)/1e6,1),'MB, gz',round(len(gz)/1e6,2),'json',round(len(json.dumps(meta))/1e3),'kB')
