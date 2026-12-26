# Real map -> the 3D city, in metres: x east, y up, z south; the origin is the street camera. Reads the layers fetch-map.py saved (near ones here, a wider ring in wide/), writes city.bin.gz, city.json and sky.png.
import json, math, hashlib, gzip, sys, numpy as np, mapbox_earcut as ec
from collections import defaultdict
from shapely.geometry import shape, Polygon, LineString, Point, box
from shapely.ops import unary_union, split, nearest_points, substring
from shapely.strtree import STRtree
from shapely import affinity, prepare, contains_xy
LAT0,LON0=51.5009,-.11762; KX=111320*math.cos(math.radians(LAT0)); KY=111133
L=lambda t:json.load(open(t+'.geojson'))['features']
def m(g): return affinity.affine_transform(g,[KX,0,0,KY,-LON0*KX,-LAT0*KY])
def polys(g): return [p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>.05] if not g.is_empty else []
def lines_of(g): return [l for l in (g.geoms if hasattr(g,'geoms') else [g]) if l.geom_type=='LineString' and l.length>.05] if not g.is_empty else []
hexc=lambda h:tuple(int(h[i:i+2],16) for i in(1,3,5)); h=lambda s:int(hashlib.md5(str(s).encode()).hexdigest()[:8],16)
tags=lambda x:dict(x['properties'].get('source_tags') or []) if not isinstance(x['properties'].get('source_tags'),dict) else x['properties']['source_tags']
name=lambda x:((x or {}).get('properties',{}).get('names') or {}).get('primary') or ''; cls=lambda x:x['properties'].get('class'); flags=lambda q:[f for r in(q.get('road_flags') or q.get('rail_flags') or []) for f in r['values']]
AREA=m(box(-.1290,51.4975,-.1130,51.5045)); WIDE=m(box(-.1480,51.4880,-.0980,51.5160)).intersection(box(-1290,-1290,1290,1290))
# tiles of the facade sheet (facades.py) with the size in metres of one bay and one storey
ASH,SASH,BRICK,GOTH,GLASS,PORT,RUST,SHOP,BAND,PCH,ABBEY,RIBBON,SLATE,RIBS,FLAT,PANEL=range(16); PLAIN=16
SIZE={ASH:(3.2,3.2),SASH:(3.2,3.6),BRICK:(3.,3.4),GOTH:(3.4,5.),GLASS:(1.5,3.6),PORT:(3.,3.5),RUST:(3.2,4.4),SHOP:(4.2,4.3),BAND:(3.2,3.5),PCH:(3.6,3.7),ABBEY:(6.,12.),RIBBON:(3.,3.5),SLATE:(3.,3.),RIBS:(2.4,3.),FLAT:(8.,8.),PANEL:(2.4,6.),PLAIN:(8.,8.)}
class Mesh:
    def __init__(s): s.v=[]
    def tri(s,*p,uv=None,c=(200,200,200),t=PLAIN,sd=0):
        for i,q in enumerate(p): u=uv[i] if uv else (q[0]/SIZE[t][0]%64,q[1]/SIZE[t][1]%64); s.v.append((q[0],q[2],-q[1],*u,*c,t,sd))   # points are (east, north, up)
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
def spike(M,x,y,z,w,ht,c,sd=0):   # a pinnacle: a square post with a little pyramid
    a=[(x-w,y-w),(x+w,y-w),(x+w,y+w),(x-w,y+w)]; zm=z+ht*.42
    for i in range(4): p,q=a[i],a[(i+1)%4]; M.quad((*p,z),(*q,z),(*q,zm),(*p,zm),c=c,t=PLAIN,sd=sd); M.tri((*p,zm),(*q,zm),(x,y,z+ht),c=c,t=PLAIN,sd=sd)

# ---- buildings. Heights and floors come from the map where it has them; these well-known ones are filled in by hand (approximate), the rest are guessed from the footprint
KNOWN={'Ministry of Defence':40,'New Scotland Yard':34,'Queen Elizabeth II Conference Ce':26,'Church House':28,'Foreign, Commonwealth':27,'GOGGS':29,'Royal Institution of Chartered':25,'Institution of Civil Eng':27,'Westminster Hall':28,'North Wing':52,'East Wing':50,'Lambeth Wing':46,'South Wing':17,'Gassiot House':28,'Evelina':32,'Cabinet Office':24,'Banqueting House':22,'Horse Guards':19,'Parliamentary Estate':22,'1 Millbank':24,'Office of the Secretary':24,'Prideaux':12,'London Waterloo Station':17,'Two Southbank Place':75,'10 Downing':15,'11 Downing':15,'12 Downing':14,'Jewel Tower':13,'Palace of Westminster':17,'10 Millbank':24,'Premier Inn':18}
GOTHIC=('Palace of Westminster','Westminster Hall','St. Stephen','Victoria Tower','Elizabeth Tower','Weston Tower','Cromwell Green'); AB=('Westminster Abbey','Chapter House','St Margaret','The King Charles III')
HONEY=[(174,155,122),(166,148,117),(181,163,130),(159,142,113)]; PALE=[(182,174,156),(174,167,150),(188,180,164)]; STONE=[(186,178,160),(172,163,145),(196,189,173),(163,152,132),(180,168,146)]; RED=[(136,82,62),(122,72,56),(148,96,74),(150,118,86),(140,112,84)]; IRON=(74,79,80); LEAD=(112,116,118); SL=[(84,88,94),(94,96,100),(78,80,86)]
def num(q): return (q.get('min_height') or (q.get('min_floor') or 0)*3.5),(q.get('height') or (q['num_floors']*3.6+1.5 if q.get('num_floors') else None))
def rough(c): r,g,b=c; return abs(r-g)<24 and abs(g-b)<30
B={x['properties']['id']:x for x in L('building')}; parts=L('building_part'); owners={x['properties']['building_id'] for x in parts}; todo=[]; rnd=np.random.default_rng(4)
for x in list(B.values())+parts:
    q=x['properties']; part='building_id' in q; own=B.get(q.get('building_id')) if part else x; nm=name(own)
    if q.get('is_underground') or (not part and q['id'] in owners) or 'Tattershall' in nm: continue
    if nm.startswith(('London Eye','Elizabeth Tower')) or (part and not own and (q.get('height') or 0)>62 and hexc(q.get('facade_color') or '#000000')[0]>210): continue   # (the wheel and the clock tower are built by hand)
    if not part and not nm and shape(x['geometry']).distance(Point(-.11955,51.50332))<.0002: continue
    if part and not own and shape(x['geometry']).distance(Point(-.11955,51.50332))<.00115: continue
    g=m(shape(x['geometry'])).buffer(0); g=g if part else g.intersection(AREA)
    z0,z1=num(q); known=next((v for k,v in KNOWN.items() if nm.startswith(k)),None)
    for p in polys(g):
        p=p.simplify(.08); a=p.area; H=z1 or (num(own['properties'])[1] if own and part else None) or known or (3.6 if a<40 else 6 if a<90 else 11+h(q['id'])%4*3.3+(3 if a>900 else 0))
        if not part and known and not z1: H=known
        if not part and known and z1 and z1<known*.6: H=known
        todo.append((x,q,part,own,nm,p,z0,max(H,z0+.2)))
tree=STRtree([t[5] for t in todo]); tops=[t[7] for t in todo]
def covered(x,y,z,me):   # something as tall stands right here
    pt=Point(x,y); return any(i!=me and tops[i]>=z and todo[i][5].contains(pt) for i in tree.query(pt))
roadside=unary_union([m(shape(x['geometry'])).intersection(AREA) for x in L('segment') if cls(x) in('primary','secondary','tertiary')]); n=0
for me,(x,q,part,own,nm,p,z0,H) in enumerate(todo):
    k=h((own or x)['properties']['id']); sd=3 if nm.startswith(GOTHIC) else 4 if nm.startswith(AB) else k%250+5; mat=q.get('facade_material') or ''; fc=hexc(q['facade_color']) if q.get('facade_color') else None; rs=q.get('roof_shape'); rh=q.get('roof_height') or (0 if rs in(None,'flat') else min(4,H*.25)); a=p.area; base=None; rt=SLATE; rc=hexc(q['roof_color']) if q.get('roof_color') else None
    goth=nm.startswith(GOTHIC); abb=nm.startswith(AB); hall=nm.startswith(('County Hall','The County Hall','South Block')); w=min(math.dist(*e) for e in zip(ring(p),ring(p)[1:]))
    glassy=mat=='glass' or 'Casson' in nm or nm in('SEVEN','Two Southbank Place','One Southbank Place','Belvedere Gardens','Urbanest Westminster Bridge') or 'Park Plaza' in nm
    if goth or abb:
        c=(HONEY if goth else PALE)[h(q['id'])%3]; t=GOTH if goth else ABBEY; rt=RIBS; rc=IRON if goth else LEAD
        if fc and fc==(119,136,153) and rs in('pyramidal','hipped','gabled','dome','onion'): c=IRON; t=PLAIN
        if a<9 or p.minimum_rotated_rectangle.length<14: t=ASH
        elif a<150 and H>30: t=PANEL
        elif abb and H-z0<11: t=GOTH
        if rs in('pyramidal','cone') and a<40: rc=c; rt=PLAIN
    elif nm=='Portcullis House': c=(168,158,138) if H<30 and fc!=(119,136,153) else (70,68,66); t=PCH if H-z0>6 and a>60 else PLAIN; base=RUST if H-z0>12 else None; rt=RIBS; rc=(66,66,66)
    elif hall: c=(190,183,168); t=SASH; base=RUST; rc=(120,72,58); rt=SLATE; rh=12 if rs=='hipped' or not part else rh; rs='mans'
    elif 'Shell Centre' in nm or nm.startswith(('Ministry of Defence','New Scotland')) : c=(196,190,176); t=PORT; base=RUST if 'Shell' not in nm else None; rc=(110,112,110)
    elif glassy: c=(150,156,160); t=GLASS if 'Casson' not in nm else PORT; c=(150,156,160) if t==GLASS else (170,160,148); rc=(128,130,130)
    elif 'Parliamentary Estate' in nm or nm.startswith('Norman Shaw'): c=(140,72,54); t=BAND; base=RUST; rc=SL[0]
    elif nm.startswith(('North Wing','East Wing','Lambeth Wing','Gassiot','Evelina','Queen Eliz')) or q.get('subtype')=='medical': c=(204,204,198); t=RIBBON; rc=(140,140,136)
    elif mat=='brick' or q.get('class') in('house','apartments','residential','school') or k%3==0: c=RED[k%5]; t=BRICK; rc=SL[k%3]; base=SHOP if p.distance(roadside)<16 and a<1500 and H>9 else None
    elif k%5==1 and H>18: c=(188,184,174); t=RIBBON if k%2 else PORT; rc=(136,134,128)
    else: c=fc if fc and rough(fc) and max(fc)<215 else STONE[k%5]; t=SASH; base=(SHOP if k%4==0 else RUST); rc=SL[k%3]
    if a<45 and H<6: t=PLAIN if t in(GLASS,) else ASH; base=None
    if z0>1: base=None
    skip=None; old=t in(SASH,BRICK,BAND) and not part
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
    # life on the roofs: lift housings and plant, chimney stacks
    if a>260 and z0<1 and not goth and not abb and H>10 and rs in(None,'flat','mans','mansard'):
        inn=p.buffer(-5 if not hall else -9); r2=np.random.default_rng(k); bx=inn.bounds if not inn.is_empty else None; ed=ring(p); L2=max(zip(ed,ed[1:]),key=lambda e:math.dist(*e)); an=math.atan2(L2[1][1]-L2[0][1],L2[1][0]-L2[0][0])
        for _ in range(min(9,int(a/240)) if bx else 0):
            cx,cy=r2.uniform(bx[0],bx[2]),r2.uniform(bx[1],bx[3])
            if inn.contains(Point(cx,cy)):
                if t in(SASH,BRICK,BAND): block(C,cx,cy,r2.uniform(.8,1.2),r2.uniform(1.8,3.6),an,ztop-.2,ztop+r2.uniform(1.8,2.8),RED[k%3] if t!=SASH else c,ASH,sd)
                else: block(C,cx,cy,r2.uniform(3,9),r2.uniform(3,6),an,ztop-.1,ztop+r2.uniform(1.8,3.4),(150,152,150),PLAIN,sd,(132,132,130))
    if goth and H>14 and a>25 and rs in(None,'flat','gabled','hipped','mansard','pyramidal') and t in(GOTH,PANEL,ASH) and z0<20:   # the fringe of pinnacles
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

# ---- the clock tower, by hand: a square plan drawn up its height
et=next(m(shape(x['geometry'])) for x in B.values() if name(x)=='Elizabeth Tower'); r=list(et.minimum_rotated_rectangle.exterior.coords); ang=math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0]); TX,TY=et.centroid.x,et.centroid.y
def sq(M,hw0,z0,hw1,z1,c,t,sd=3,nu=1,nv=1,ch=0):   # four faces between two half-widths; ch cuts the corners
    ca,sa=math.cos(ang),math.sin(ang); w=lambda x,y:(TX+x*ca-y*sa,TY+x*sa+y*ca)
    def pl(a): k=a-ch; return [(-k,-a),(k,-a),(a,-k),(a,k),(k,a),(-k,a),(-a,k),(-a,-k)] if ch else [(-a,-a),(a,-a),(a,a),(-a,a)]
    A,B_=pl(hw0),pl(hw1)
    for i in range(len(A)): j=(i+1)%len(A); wide=not ch or i%2==0; M.quad((*w(*A[i]),z0),(*w(*A[j]),z0),(*w(*B_[j]),z1),(*w(*B_[i]),z1),uv=[(0,0),(nu if wide else .2,0),(nu if wide else .2,nv),(0,nv)],c=c,t=t if wide or t in(PLAIN,RIBS) else ASH,sd=sd)
def cap(M,hw,z,c,t=PLAIN):
    ca,sa=math.cos(ang),math.sin(ang); w=lambda x,y:(TX+x*ca-y*sa,TY+x*sa+y*ca); M.quad((*w(-hw,-hw),z),(*w(hw,-hw),z),(*w(hw,hw),z),(*w(-hw,hw),z),c=c,t=t,sd=3)
def rib(M,x,y,w_,z0,z1,c,t=PLAIN,gold=False):
    ca,sa=math.cos(ang),math.sin(ang); block(M,TX+x*ca-y*sa,TY+x*sa+y*ca,w_,w_,ang,z0,z1,c,t,3)
HN=(176,157,124); GOLD=(186,146,62); IR=(66,72,76)
sq(C,7.0,0,7.0,3.2,HN,ASH,nu=4,nv=1); cap(C,7.0,3.2,HN); sq(C,6.05,3.2,6.05,46.5,HN,PANEL,nu=4,nv=8)
for sx in(-1,1):
    for sy in(-1,1): rib(C,sx*5.75,sy*5.75,1.75,3.2,61.5,HN,ASH); 
for z in(9,17.5,26,34.5,43):
    sq(C,6.35,z,6.35,z+.55,HN,PLAIN); cap(C,6.35,z+.55,HN)
sq(C,6.05,46.5,6.75,48.0,HN,PLAIN); sq(C,6.75,48.0,6.75,61.2,HN,ASH,nu=3,nv=4); sq(C,7.15,61.2,7.15,62.2,HN,PLAIN); cap(C,7.15,62.2,HN); sq(C,6.75,60.6,7.15,61.2,HN,PLAIN)
ca,sa=math.cos(ang),math.sin(ang)
for k in range(4):   # the gilded frames round the dials and the belfry's arches
    a=ang+k*math.pi/2; ux,uy=math.cos(a),math.sin(a); nx,ny=uy,-ux; P=lambda s,o:(TX+nx*o+ux*s,TY+ny*o+uy*s)
    for s0,s1,z0,z1,cc in((-4.35,-3.85,50.9,59.4,GOLD),(3.85,4.35,50.9,59.4,GOLD),(-4.35,4.35,50.4,50.9,GOLD),(-4.35,4.35,59.4,59.9,GOLD),(-4.6,4.6,48.6,49.9,HN)): o=6.98; panel(C,P(s0,o),P(s1,o),z0,z1,cc,PLAIN,3); C.quad((*P(s0,o),z1),(*P(s1,o),z1),(*P(s1,6.7),z1),(*P(s0,6.7),z1),c=cc,t=PLAIN)
    for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1)):   # spandrels
        q=[(sx*3.85,55.15+sz*4.25),(sx*3.85,55.15+sz*1.6),(sx*1.7,55.15+sz*4.25)]; q=q if sx*sz>0 else [q[0],q[2],q[1]]; C.tri(*[(*P(s,6.86),z) for s,z in q],c=(150,124,70),t=PLAIN)
    for i in range(8): s=-5.25+i*1.5; b=P(s,5.95); block(C,b[0],b[1],.42,.42,ang,62.2,66.6,HN,PLAIN,3)
    for i in range(7):
        s=-4.5+i*1.5; A,B_=P(s-.55,5.98),P(s+.55,5.98); mid=P(s,5.98); C.tri((*A,65.6),(*mid,66.7),(*P(s-.75,5.98),66.7),c=HN); C.tri((*B_,65.6),(*P(s+.75,5.98),66.7),(*mid,66.7),c=HN)
    for lv,(z,cnt) in enumerate(((70.2,4),(73.4,3))):   # gilded dormers in the lower roof
        for i in range(cnt): s=(i-(cnt-1)/2)*1.9; o=6.3-(z-67.6)*.335; b=P(s,o); block(C,b[0],b[1],.8,.8,ang,z,z+.95,GOLD,PLAIN,3); spike(C,b[0],b[1],z+.9,.36,1.0,GOLD)
sq(C,4.6,62.2,4.6,66.8,(48,46,42),PLAIN); sq(C,6.5,66.7,6.5,67.6,HN,PLAIN); sq(C,6.0,66.6,6.5,66.7,HN,PLAIN); cap(C,6.5,67.6,HN); sq(C,6.15,67.6,3.15,76.6,IR,RIBS,nu=5,nv=3)
for sx in(-1,1):
    for sy in(-1,1): q=(TX+sx*6.3*ca-sy*6.3*sa,TY+sx*6.3*sa+sy*6.3*ca); spike(C,*q,67.4,.55,6.4,HN); 
sq(C,3.45,76.6,3.45,77.3,GOLD,PLAIN); cap(C,3.45,77.3,IR); sq(C,2.0,77.3,2.0,81.6,(60,56,48),PLAIN)
for k in range(4):
    a=ang+k*math.pi/2; ux,uy=math.cos(a),math.sin(a); nx,ny=uy,-ux
    for i in range(5): s=-2.7+i*1.35; b=(TX+nx*2.75+ux*s,TY+ny*2.75+uy*s); block(C,b[0],b[1],.3,.3,ang,77.3,81.6,GOLD,PLAIN,3)
sq(C,3.15,81.4,3.15,82.2,GOLD,PLAIN); cap(C,3.15,82.2,IR); sq(C,2.85,82.2,.22,92.6,IR,RIBS,nu=2,nv=3); sq(C,.2,92.6,.05,96.3,GOLD,PLAIN); rib(C,0,0,.7,93.2,93.7,GOLD)

# ---- streets. The map has centre lines; two one-way halves of one road are kept apart so the island between them survives
WID={'motorway':14,'trunk':12,'primary':10.4,'secondary':9,'tertiary':8,'residential':7,'unclassified':7,'service':4.2,'cycleway':2.6}; segs=[]
for x in L('segment'):
    q=x['properties']; c=q.get('class'); fl=flags(q)
    if q.get('subtype')!='road' or 'is_tunnel' in fl or any(r['value']<0 for r in q.get('level_rules') or []): continue
    g=m(shape(x['geometry'])); one=any(a['access_type']=='denied' and (a.get('when') or {}).get('heading')=='backward' and not (a.get('when') or {}).get('mode') and not (a.get('when') or {}).get('using') for a in q.get('access_restrictions') or []); segs.append((x,q,c,g,one,fl))
main=[s for s in segs if s[2] in WID and s[2] not in('service','cycleway')]; mt=STRtree([s[3] for s in main])
def width(s):
    w=WID[s[2]]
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
    if s[2] in('service','cycleway') and not s[3].intersection(AREA).is_empty: car.append(s[3].intersection(AREA).buffer(WID[s[2]]/2,cap_style=1,quad_segs=3))
infra=L('infrastructure'); water=unary_union([m(shape(x['geometry'])).buffer(0) for x in L('water') if cls(x) in('river','sea') and 'Polygon' in x['geometry']['type']]).intersection(AREA); water=unary_union([Polygon(p.exterior) for p in polys(water)])   # (the piers of the bridge are holes in the river)
br=[(name(x),m(shape(x['geometry'])).buffer(0)) for x in infra if cls(x)=='bridge' and x['geometry']['type']=='Polygon']; wb=max((g for k,g in br if k=='Westminster Bridge'),key=lambda g:g.area)
isl=unary_union([m(shape(x['geometry'])).buffer(0) for x in infra if cls(x)=='kerb' and x['geometry']['type']=='Polygon']); isl=unary_union([isl,Polygon([(u,-v) for u,v in ((-61.5,13.0),(-58,12.8),(-36.4,13.85),(-16,14.95),(-8,15.3),(-6.6,16.6),(-8,17.8),(-16,17.1),(-28,16.1),(-44.7,15.3),(-58,14.6),(-61.5,14.0))])])   # (the long island by the street camera: the gap between the halves is narrower than the smoothing of the kerbs)
foot=[s for s in segs if s[2] in('footway','pedestrian','path','steps')]; paths=unary_union([s[3].buffer(1.5) for s in foot])
solidp=unary_union([t[5] for t in todo if t[6]<1]); land=AREA.difference(water); dry=unary_union([land,wb]); roadp=unary_union(car).buffer(1.6).buffer(-1.6).simplify(.06).difference(isl).intersection(dry); roadp=roadp.difference(solidp.buffer(-.2)); pave=dry.difference(roadp)
lu=L('land_use'); green=lambda src:unary_union([m(shape(x['geometry'])).buffer(0) for x in src if cls(x) in('grass','garden','park','flowerbed','pitch','recreation_ground','cemetery') and 'Polygon' in x['geometry']['type']])
grass=green(lu).intersection(pave).difference(paths).difference(wb).difference(roadp.buffer(2)).buffer(-.3).buffer(.3); ROAD,PAVE,GRASS,KERB,PATH,FARG,FARR,FARP=range(8)
def lay(g,z,k):
    for p in polys(g):
        for t in tris(p): G.extend((u[0],z,-u[1],k) for u in t)
kerb=pave.intersection(roadp.buffer(.28)); lay(roadp,0,ROAD); lay(kerb,.13,KERB); rest=pave.difference(kerb).difference(grass); park=green([x for x in lu if cls(x)=='park']); lay(rest.difference(park),.13,PAVE); lay(rest.intersection(park),.13,PATH); lay(grass,.17,GRASS)
for p in polys(roadp):
    for r in[list(p.exterior.coords) if not p.exterior.is_ccw else list(p.exterior.coords)[::-1]]+[list(i.coords) if i.is_ccw else list(i.coords)[::-1] for i in p.interiors]:   # kerb faces look at the road
        for a,b in zip(r,r[1:]):
            for q,z in((a,0),(b,0),(b,.13),(a,0),(b,.13),(a,.13)): G.append((q[0],z,-q[1],KERB))
# white and red paint
WHITE,REDL,STUD,YEL=0,1,2,3
def paint(g,k):
    for p in polys(g):
        for t in tris(p): MK.extend((u[0],.012,-u[1],k) for u in t)
def strip(a,b,w,k): l=math.dist(a,b) or 1; nx,ny=-(b[1]-a[1])/l*w/2,(b[0]-a[0])/l*w/2; q=[(a[0]+nx,a[1]+ny),(a[0]-nx,a[1]-ny),(b[0]-nx,b[1]-ny),(b[0]+nx,b[1]+ny)]; MK.extend((q[i][0],.012,-q[i][1],k) for i in(0,1,2,0,2,3))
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
    s=e['g'].project(pt); (px,py),(dx,dy)=at(e['g'],s); w=e['w']/2+1.5; z=(k.get('crossing:markings')=='zebra' or k.get('crossing')=='zebra' or k.get('crossing_ref')=='zebra') and math.hypot(px+27,py+9)>16; walkx.append([round(px,2),round(-py,2),round(w,1),int(k.get('crossing')=='traffic_signals' or k.get('crossing:signals')=='yes')])
    if z:
        zebra.append([round(px,2),round(-py,2),round(-dy,3),round(-dx,3),round(w,1)])
        for i in range(-int(w/.6),int(w/.6)+1):
            if i%2==0: o=i*.6; a=(px-dy*o-dx*1.4,py+dx*o-dy*1.4); paint(LineString([a,(a[0]+dx*2.8,a[1]+dy*2.8)]).buffer(.3,cap_style=2).intersection(roadp),WHITE)
    zz=e['one'] and e['c']=='p' and abs(px+62)<9 and -24<py<-4   # (the signals by the street camera have them on the side it sees)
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
wbb=wb.buffer(.6); edge=water.boundary; GR=(150,144,130)
for p in polys(land):
    for r in[ring(p)]+holes(p):
        for a,b in zip(r,r[1:]):
            mid=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
            if edge.distance(mid)<.3 and not wbb.contains(mid):
                l=math.dist(a,b); panel(C,a,b,-7,1.15,GR,ASH,9,(0,l/3.2),(-7/3.2,1.15/3.2)); nx,ny=(b[1]-a[1])/l*.45,-(b[0]-a[0])/l*.45; a2,b2=(a[0]-nx,a[1]-ny),(b[0]-nx,b[1]-ny); panel(C,b2,a2,.1,1.15,GR,ASH,9,(0,l/3.2),(0,.33)); C.quad((*a,1.15),(*b,1.15),(*b2,1.15),(*a2,1.15),c=GR,t=PLAIN,sd=9)
r=list(wb.minimum_rotated_rectangle.exterior.coords); e=[math.dist(r[0],r[1]),math.dist(r[1],r[2])]; k=0 if e[0]>e[1] else 1; ln=e[k]; hw=e[1-k]/2; u=((r[k+1][0]-r[k][0])/ln,(r[k+1][1]-r[k][1])/ln); cc=((r[0][0]+r[2][0])/2,(r[0][1]+r[2][1])/2)
ax=LineString([(cc[0]-u[0]*ln,cc[1]-u[1]*ln),(cc[0]+u[0]*ln,cc[1]+u[1]*ln)]).intersection(water); ends=sorted((float(np.dot(np.array(c)-np.array(cc),u)),c) for l in lines_of(ax) if l.length>5 for c in l.coords); a0=np.array(ends[0][1]);a1=np.array(ends[-1][1]); ln=float(np.linalg.norm(a1-a0)); u=(a1-a0)/ln; nn=np.array([-u[1],u[0]]); GN=(98,116,102); sp=ln/7; fc_=box(0,-6,ln,.2)
for i in range(7): fc_=fc_.difference(affinity.scale(Point((i+.5)*sp,-5.2).buffer(1,quad_segs=16),sp/2-1.6,4.6))
P3=lambda s,o,z:(*(a0+u*s+nn*o),z)
for sd in(-1,1):
    for p in polys(fc_):
        for t in tris(p): q=[P3(v[0],sd*(hw-.2),v[1]) for v in t]; C.tri(*(q if sd<0 else q[::-1]),c=GN,t=PLAIN,sd=9)
    for z0,z1,o0,o1,c in((-.1,.2,hw-.45,hw+.15,GN),(1.12,1.28,hw-.32,hw-.05,GN),(.2,.42,hw-.32,hw-.05,GN)):
        for f,g_ in((o0,o1),):
            A=[P3(-6,sd*f,z0),P3(ln+6,sd*f,z0),P3(ln+6,sd*f,z1),P3(-6,sd*f,z1)]; D=[P3(-6,sd*g_,z0),P3(ln+6,sd*g_,z0),P3(ln+6,sd*g_,z1),P3(-6,sd*g_,z1)]
            for Q,flip in((A,sd<0),(D,sd>0)): C.quad(*(Q[::-1] if flip else Q),c=c,t=PLAIN,sd=9)
            T_=[A[3],A[2],D[2],D[3]]; C.quad(*(T_ if sd<0 else T_[::-1]),c=c,t=PLAIN,sd=9); C.quad(*(T_[::-1] if sd<0 else T_),c=c,t=PLAIN,sd=9)
    for i in range(int((ln+12)/.62)):   # the pierced panels
        s=-6+i*.62; b=a0+u*s+nn*sd*(hw-.18); block(C,b[0],b[1],.2,.12,math.atan2(u[1],u[0]),.42,1.12,GN,PLAIN,9)
for i in range(1,7):
    b=a0+u*sp*i; an=math.atan2(u[1],u[0]); block(C,b[0],b[1],3.0,hw*2+4.4,an,-7,-1.6,GR,ASH,9)
    for sd in(-1,1): q=a0+u*sp*i+nn*sd*(hw+.5); block(C,q[0],q[1],2.6,1.9,an,-1.6,1.35,GR,ASH,9)
top(C,wb.intersection(water.buffer(1)).buffer(-.3),-.3,(80,90,82),PLAIN)
for t in tris(Polygon([P3(0,-hw+.3,0)[:2],P3(ln,-hw+.3,0)[:2],P3(ln,hw-.3,0)[:2],P3(0,hw-.3,0)[:2]])): C.tri(*[(*v,-.55) for v in t[::-1]],c=(52,60,54),t=PLAIN)
for k2,g in br:
    if g is wb or g.area<200 or g.intersection(water).area<200: continue
    for p in polys(g.intersection(AREA)): roof(C,p,3.6,0,'flat',None,(138,141,144),(111,112,114),PLAIN,FLAT,1,2.2)
# the railway on its brick arches into Waterloo
rail=unary_union([m(shape(x['geometry'])).buffer(2.1,cap_style=2) for x in L('segment') if x['properties'].get('subtype')=='rail' and cls(x)=='standard_gauge' and 'is_tunnel' not in flags(x['properties'])]).buffer(.6).buffer(-.3).intersection(AREA).difference(solidp)
for p in polys(rail.difference(roadp.buffer(1.5))): roof(C,p.simplify(.3),6.6,0,'flat',None,(128,92,70),(92,84,76),ASH,FLAT,5,0)
for p in polys(rail.intersection(roadp.buffer(1.5))): p=p.simplify(.3); roof(C,p,6.6,0,'flat',None,(84,92,90),(92,84,76),PLAIN,FLAT,5,5.2); top(C,p,5.2,(50,50,50),PLAIN)
for sg,k in((1,0),): pass
for g in lines_of(rail.boundary): 
    g=g.simplify(.3)
    for a,b in zip(g.coords,g.coords[1:]):
        if math.dist(a,b)>.3 and not solidp.distance(Point(a))<.5: panel(C,a,b,6.6,7.7,(120,90,70),ASH,5,(0,math.dist(a,b)/3.2),(0,.3)); panel(C,b,a,6.6,7.7,(120,90,70),ASH,5,(0,math.dist(a,b)/3.2),(0,.3))
# low walls and railings
rails=[]
for x in infra:
    if x['geometry']['type']!='LineString' or cls(x) not in('wall','fence','hedge'): continue
    g=m(shape(x['geometry'])).simplify(.1).intersection(land).difference(solidp)
    for l in lines_of(g):
        if cls(x)=='fence': rails.append([[round(a,2),round(-b,2)] for a,b in l.coords]); continue
        hg=1.2 if cls(x)=='wall' else 1.4; cw=(150,142,126) if cls(x)=='wall' else (58,66,40); q=l.buffer(.2 if cls(x)=='wall' else .45,cap_style=2,join_style=2)
        for p in polys(q): walls(C,p,.1,hg,cw,ASH if cls(x)=='wall' else PLAIN,7); top(C,p,hg,cw,PLAIN)
# ---- things that stand in the street
pt2=lambda p:[round(p.x,2),round(-p.y,2)]; near=lambda c,f=lambda x:True:[pt2(p) for x in infra if cls(x)==c and f(x) for p in[m(shape(x['geometry'])).centroid] if AREA.contains(p) and not solidp.contains(p)]
trees=[pt2(p) for p in(m(shape(x['geometry'])) for x in L('land') if cls(x)=='tree') if AREA.contains(p)]; tl=STRtree([Point(a,-b) for a,b in trees])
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
for i in range(1,7):
    for sd in(-1,1): q=a0+u*sp*i+nn*sd*(hw+.5); lamps.append([round(float(q[0]),2),round(-float(q[1]),2),2,0])
for l in lines_of(edge):   # the globes along the river wall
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
rg=np.random.default_rng(8); wp=green([x for x in L('wide/land_use') if cls(x) in('park','garden')]).intersection(wg).buffer(-3); prepare(wp); bx=wp.bounds; far_trees=[[round(float(a),1),round(-float(b),1)] for a,b in zip(rg.uniform(bx[0],bx[2],26000),rg.uniform(bx[1],bx[3],26000)) if contains_xy(wp,a,b)][:1500]
lay(wr,-.02,FARR); lay(wg,.0,GRASS); lay(wl.simplify(.3),-.02,FARP); nf=0
for p in polys(WIDE.difference(ww)):
    for r in[ring(p)]+holes(p):
        for a,b in zip(r,r[1:]):
            q=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
            if not AREA.contains(q) and ww.distance(q)<.5: panel(FAR,a,b,-7,1.1,GR,ASH,9,(0,math.dist(a,b)/3.2),(0,2.5))
for x in L('wide/segment'):
    if 'is_bridge' in flags(x['properties']) and cls(x) in('primary','secondary','standard_gauge'):
        g=m(shape(x['geometry'])).intersection(ww).difference(AREA)
        for l in lines_of(g):
            if l.length>60:
                for p in polys(l.buffer(9 if cls(x)!='standard_gauge' else 4,cap_style=2)): roof(FAR,p.simplify(.5),3.4,0,'flat',None,(126,124,118),(90,90,90),PLAIN,FLAT,1,1.2)
hv=water.union(ww); inA=AREA
for x in L('wide/building'):
    q=x['properties']; g=m(shape(x['geometry']))
    if inA.contains(g.centroid) or not WIDE.contains(g) or q.get('is_underground'): continue
    H=num(q)[1]; a=g.area; d=g.distance(AREA)
    if a<(60 if d<120 else 160 if d<350 else 320): continue
    k=h(q['id']); H=H or (8+k%4*2.6 if a<250 else 13+k%5*3.2); t,c=((BRICK,tuple(int(v*.6+60) for v in RED[k%5])) if k%3==0 else (SASH,STONE[k%5])) if H<38 else ((PORT,(186,180,168)) if k%2 else (GLASS,(140,148,154)))
    for p in polys(g.buffer(0).simplify(.6 if d<150 else 1.4)):
        p=Polygon(p.exterior) if d>200 else p; rs=q.get('roof_shape'); rh=q.get('roof_height') or (min(4,H*.25) if rs in('gabled','hipped','pyramidal') else 0)
        if d<260 and not rh and t in(BRICK,SASH) and H>8 and k%3: walls(FAR,p,0,H-3,c,t,k%250+5); z=mansard(FAR,p,H-3,SL[k%3],k%250+5,3,1.6); (top(FAR,p,H-3,(120,116,110),FLAT,k%250+5) if not z else None)
        else: roof(FAR,p,H,rh,rs,q.get('roof_direction'),c,SL[k%3],t,SLATE,k%250+5,0)
        nf+=1
# ---- how much sky each spot sees (R) and how high the things around it stand (G), one metre to the pixel
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt, shift
x0,y0,x1,y1=AREA.bounds; NX,NY=int(x1-x0),int(y1-y0); im=Image.new('F',(NX,NY),0); dr=ImageDraw.Draw(im); px=lambda c:[(q[0]-x0,y1-q[1]) for q in c]
for t in sorted(todo,key=lambda t:t[7]):
    if t[6]<4: dr.polygon(px(t[5].exterior.coords),fill=t[7]*(.92 if t[7]>20 else 1))
dr.polygon(px(affinity.scale(et.envelope,1,1).exterior.coords),fill=66)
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
meta.update(area=[round(v,1) for v in(x0,-y1,x1,-y0)],dial=[round(TX,2),round(-TY,2),round(ang,4)],bridge={'a':[round(float(a0[0]),2),round(-float(a0[1]),2)],'b':[round(float(a1[0]),2),round(-float(a1[1]),2)],'hw':round(hw,2)},eye=[round((-.11955-LON0)*KX,1),round(-(51.50332-LAT0)*KY,1)],roads=roads,nodes=len(nodes),walks=walks,cross=walkx,river=[[[round(a,1),round(-b,1)] for a,b in p.simplify(2).exterior.coords] for p in polys(water)],roadpoly=[[[ [round(a,1),round(-b,1)] for a,b in r_.coords] for r_ in[p.exterior,*p.interiors]] for p in polys(roadp.simplify(.4)) if p.area>300],**stand)
gz=gzip.compress(bytes(out),9,mtime=0); open('out/city.bin.gz','wb').write(gz); json.dump(meta,open('out/city.json','w'),separators=(',',':')); print(n,'solids near',nf,'far; trees',len(trees),'lamps',len(lamps),'signals',len(signals),'roads',len(roads),'walks',len(walks),'crossings',len(walkx),'zebra',len(zebra),'| bin',round(len(out)/1e6,1),'MB, gz',round(len(gz)/1e6,2),'json',round(len(json.dumps(meta))/1e3),'kB')
