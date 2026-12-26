# real map -> 3D geometry in metres. x east, y up, z south; the origin is the street camera
import json, math, hashlib, sys, numpy as np, mapbox_earcut as ec
from shapely.geometry import shape, Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union, split, substring
from shapely import affinity
LAT0,LON0=51.5009,-.11762; KX=111320*math.cos(math.radians(LAT0)); KY=110574+1.0*559
L=lambda t:json.load(open(t+'.geojson'))['features']
def m(g): return affinity.affine_transform(g,[KX,0,0,KY,-LON0*KX,-LAT0*KY])
def polys(g): return [p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>.05] if not g.is_empty else []
AREA=m(box(-.1290,51.4975,-.1130,51.5045)); W=[];R=[];G={k:[] for k in('road','pave','grass','water','deck','kerb')}
hexc=lambda h:[int(h[i:i+2],16)/255 for i in(1,3,5)]
def tri(p):
    rings=[np.array(p.exterior.coords[:-1])]+[np.array(r.coords[:-1]) for r in p.interiors]; v=np.vstack(rings).astype(np.float64); e=np.cumsum([len(r) for r in rings]).astype(np.uint32); return v,ec.triangulate_float64(v,e).reshape(-1,3)
def ccw(a,b,c): return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0
def flat(dst,p,z,col=None,zf=None):
    v,t=tri(p)
    for a,b,c in t:
        if not ccw(v[a],v[b],v[c]): b,c=c,b
        for i in(a,b,c): dst.append((v[i][0],zf(v[i]) if zf else z,-v[i][1],*(col or())))
def wall(a,b,z0,za,zb,col,kind,u0=0):   # a->b with the outside on the right (exterior ring clockwise seen from below)
    l=math.dist(a,b); q=[(a,z0,u0),(b,z0,u0+l),(b,zb,u0+l),(a,za,u0)]
    for i in(0,1,2,0,2,3): p,z,u=q[i]; W.append((p[0],z,-p[1],*col,u,z,kind,l))
def ring(p): 
    c=list(p.exterior.coords); return c if p.exterior.is_ccw else c[::-1]
def solid(p,z0,z1,rh,rs,col,rcol,kind,rdir=None):
    rh=min(rh or 0,max(0,z1-z0)); zb=z1-rh; p=Polygon(ring(p),p.interiors) ; c=p.centroid; pts=ring(p); zf=lambda v:zb
    line=None
    if rs=='skillion' and rh>.05 and rdir is not None:
        d=(math.sin(math.radians(rdir)),math.cos(math.radians(rdir))); s=[q[0]*d[0]+q[1]*d[1] for q in pts]; lo,hi=min(s),max(s); zf=lambda v:zb+rh*(hi-(v[0]*d[0]+v[1]*d[1]))/max(.01,hi-lo)
    elif rs in('gabled','round') and rh>.05:
        r=list(p.minimum_rotated_rectangle.exterior.coords); e=[(r[1][0]-r[0][0],r[1][1]-r[0][1]),(r[2][0]-r[1][0],r[2][1]-r[1][1])]; k=0 if math.hypot(*e[0])>=math.hypot(*e[1]) else 1; ln=math.hypot(*e[k]) or 1; hw=max(.05,math.hypot(*e[1-k])/2); u=(e[k][0]/ln,e[k][1]/ln); n=(-u[1],u[0]); cc=((r[0][0]+r[2][0])/2,(r[0][1]+r[2][1])/2)
        zf=lambda v:zb+rh*max(0,1-abs((v[0]-cc[0])*n[0]+(v[1]-cc[1])*n[1])/hw); line=LineString([(cc[0]-u[0]*ln,cc[1]-u[1]*ln),(cc[0]+u[0]*ln,cc[1]+u[1]*ln)])
    u=0
    for ri in [pts]+[list(q.coords) if not q.is_ccw else list(q.coords)[::-1] for q in p.interiors]:
        for a,b in zip(ri,ri[1:]):
            seg=[a,b]
            if line is not None:
                x=LineString([a,b]).intersection(line)
                if x.geom_type=='Point' and .05<x.distance(Point(a))<math.dist(a,b)-.05: seg=[a,(x.x,x.y),b]
            for q,r2 in zip(seg,seg[1:]): wall(q,r2,z0,zf(q),zf(r2),col,kind if math.dist(a,b)>2.5 and zb-z0>3 else 0,u); u+=math.dist(q,r2)
    if rs in('pyramidal','hipped','dome','onion','cone') and rh>.05:
        n=1 if rs in('pyramidal','hipped','cone') else 7
        lv=[(1-i/n,i/n) if n==1 else (math.cos(i/n*math.pi/2),math.sin(i/n*math.pi/2)) for i in range(n+1)]
        for (s0,h0),(s1,h1) in zip(lv,lv[1:]):
            for a,b in zip(pts,pts[1:]):
                f=lambda q,s:(c.x+(q[0]-c.x)*s,c.y+(q[1]-c.y)*s); A,B,C,D=(*f(a,s0),zb+rh*h0),(*f(b,s0),zb+rh*h0),(*f(b,s1),zb+rh*h1),(*f(a,s1),zb+rh*h1)
                for t in((A,B,C),(A,C,D)) if s1>1e-6 else ((A,B,C),):
                    for x,y,z in t: R.append((x,z,-y,*rcol))
        return
    if rs=='mansard' and rh>.05:
        q=p.buffer(-min(rh*.45,3),join_style=2)
        if q.geom_type=='Polygon' and not q.is_empty and len(q.exterior.coords)==len(p.exterior.coords):
            o=ring(q); k=min(range(len(o)-1),key=lambda i:math.dist(o[i],pts[0])); o=o[k:-1]+o[:k+1]
            for i in range(len(pts)-1):
                for x,y,z in((*pts[i],zb),(*pts[i+1],zb),(*o[i+1],z1),(*pts[i],zb),(*o[i+1],z1),(*o[i],z1)): R.append((x,z,-y,*rcol))
            flat(R,q,z1,rcol); return
        zb=z1
    for q in (polys(split(p,line)) if line is not None else [p]): flat(R,q,zb,rcol,zf)
B={x['properties']['id']:x for x in L('building')}; name=lambda x:(x['properties'].get('names') or {}).get('primary') or ''
STONE=['#c9bda3','#b8aa8e','#d3cbb8','#a89a84','#c2b59c'];BRICK=['#8d5a48','#7d4f40','#9a6a52'];h=lambda s:int(hashlib.md5(s.encode()).hexdigest()[:8],16)
def soften(c,k=.3): g=[.74,.70,.62]; return [a*(1-k)+b*k*(.6+.4*sum(c)/3) for a,b in zip(c,g)]
def num(q,z0d=0):
    z0=q.get('min_height') or (q.get('min_floor') or 0)*3.4; z1=q.get('height') or ((q.get('num_floors') or 0)*3.5+1 if q.get('num_floors') else None); return z0,z1
GOTHIC=('Palace of Westminster','Westminster Hall',"St. Stephen",'Victoria Tower','Westminster Abbey','Chapter House','Weston Tower','St Margaret','Elizabeth Tower','King Charles III'); n=0
parts=L('building_part'); owners={x['properties']['building_id'] for x in parts}; skip=set()
for x in list(B.values())+parts:
    q=x['properties']; part='building_id' in q; own=B.get(q.get('building_id')) if part else x; nm=name(own) if own else ''
    if q.get('is_underground') or (not part and q['id'] in owners): continue
    z0,z1=num(q); g=m(shape(x['geometry'])).intersection(AREA) if not part else m(shape(x['geometry']))
    for p in polys(g.buffer(0)):
        a=p.area; H=z1 or (num(own['properties'])[1] if own and part else None) or (4 if a<60 else 14+h(q['id'])%9); mat=q.get('facade_material') or ''
        col=hexc(q['facade_color']) if q.get('facade_color') else hexc('#8fa3ad' if mat=='glass' else BRICK[h(q['id'])%3] if mat=='brick' or (not part and h(q['id'])%5==0) else STONE[h(q['id'])%5]); gothic=nm.startswith(GOTHIC); eye='Eye' in nm
        kind=0 if eye or H-z0<3.5 else 3 if mat=='glass' or (H>60 and not gothic) else 2 if gothic else 1
        if gothic: col=soften(col,.45)
        rcol=hexc(q['roof_color']) if q.get('roof_color') else hexc('#565a5e' if h(q['id'])%2 else '#6b655d'); solid(p.simplify(.05),z0,max(z0+.2,H),q.get('roof_height') or (0 if q.get('roof_shape') in(None,'flat') else min(4,H*.25)),q.get('roof_shape'),col,rcol,kind,q.get('roof_direction')); n+=1
# streets
WID={'motorway':14,'trunk':12,'primary':9,'secondary':8,'tertiary':7.5,'residential':7,'unclassified':7,'service':4,'cycleway':2.6}; car=[];lines=[];rail=[]
for x in L('segment'):
    q=x['properties']; c=q.get('class'); lv=[r['value'] for r in q.get('level_rules') or []]; fl=[f for r in(q.get('road_flags') or q.get('rail_flags') or []) for f in r['values']]
    g=m(shape(x['geometry'])).intersection(AREA)
    if g.is_empty or 'is_tunnel' in fl or 'is_covered' in fl or any(v<0 for v in lv): continue
    if q.get('subtype')=='road' and c in WID:
        car.append(g.buffer(WID[c]/2,cap_style=1,quad_segs=4))
        if c not in('service','cycleway'):
            one=any(a['access_type']=='denied' and (a.get('when') or {}).get('heading')=='backward' and not (a.get('when') or {}).get('mode') for a in q.get('access_restrictions') or [])
            for l in(g.geoms if hasattr(g,'geoms') else [g]): lines.append({'c':c,'one':one,'w':WID[c],'n':name(x),'con':[k['connector_id'] for k in q.get('connectors') or []],'p':[[round(a,2),round(-b,2)] for a,b in l.coords]})
    if q.get('subtype')=='rail' and c=='standard_gauge' : rail.append(g.buffer(2.2,cap_style=2))
water=unary_union([m(shape(x['geometry'])).buffer(0) for x in L('water') if x['properties'].get('class') in('river','sea') and 'Polygon' in x['geometry']['type']]).intersection(AREA)
water=unary_union([Polygon(p.exterior) for p in polys(water)])   # (the piers of the bridge are holes in the river)
br=[(name(x),m(shape(x['geometry'])).buffer(0)) for x in L('infrastructure') if x['properties'].get('class')=='bridge' and x['geometry']['type']=='Polygon']; wb=max((g for k,g in br if k=='Westminster Bridge'),key=lambda g:g.area)
carr=unary_union(car).buffer(1.2).buffer(-1.2).simplify(.08); foot=unary_union([m(shape(x['geometry'])).buffer(1.6) for x in L('segment') if x['properties'].get('class') in('footway','pedestrian','path') and not any(r['value']<0 for r in x['properties'].get('level_rules') or [])])
land=AREA.difference(water); dry=unary_union([land,wb]); roadp=carr.intersection(dry); pave=dry.difference(roadp)
grass=unary_union([m(shape(x['geometry'])).buffer(0) for x in L('land_use') if x['properties'].get('class') in('grass','garden','park','flowerbed','pitch') and 'Polygon' in x['geometry']['type']]).intersection(pave).difference(foot).difference(wb)
for p in polys(roadp): flat(G['road'],p,0)
for p in polys(pave.difference(grass)): flat(G['pave'],p,.14)
for p in polys(grass): flat(G['grass'],p,.17)
flat(G['water'],Polygon(AREA.exterior),-5.2)
def skirt(g,z1,z0,col,only=None):
    for p in polys(g):
        for r,o in [(p.exterior,1)]+[(i,0) for i in p.interiors]:
            c=list(r.coords); c=c if r.is_ccw==bool(o) else c[::-1]
            for a,b in zip(c,c[1:]):
                if only is None or only((a[0]+b[0])/2,(a[1]+b[1])/2): wall(a,b,z0,z1,z1,col,0)
skirt(pave,.14,0,hexc('#8f8c86')); wbb=wb.buffer(.5); edge=water.boundary.buffer(.3) if not water.is_empty else Point(0,0)
skirt(land,1.1,-6,hexc('#8d8678'),lambda x,y:edge.contains(Point(x,y)) and not wbb.contains(Point(x,y)))
# Westminster Bridge: seven spans of green iron between its two long sides
r=list(wb.minimum_rotated_rectangle.exterior.coords); e=[math.dist(r[0],r[1]),math.dist(r[1],r[2])]; k=0 if e[0]>e[1] else 1; ln=e[k]; hw=e[1-k]/2; u=((r[k+1][0]-r[k][0])/ln,(r[k+1][1]-r[k][1])/ln); nn=(-u[1],u[0]); cc=((r[0][0]+r[2][0])/2,(r[0][1]+r[2][1])/2)
ax=LineString([(cc[0]-u[0]*ln,cc[1]-u[1]*ln),(cc[0]+u[0]*ln,cc[1]+u[1]*ln)]).intersection(water); ends=sorted((np.dot(np.array(c)-np.array(cc),u),c) for l in getattr(ax,'geoms',[ax]) if l.length>5 for c in l.coords); a0=np.array(ends[0][1]);a1=np.array(ends[-1][1]); ln=float(np.linalg.norm(a1-a0)); u=(a1-a0)/ln; nn=np.array([-u[1],u[0]]); green=hexc('#4e6652'); sp=ln/7
face=box(0,-6,ln,1.25)
for i in range(7): face=face.difference(affinity.scale(Point((i+.5)*sp,-5.2).buffer(1,quad_segs=16),sp/2-1.6,4.9))
for sd in(-1,1):
    for p in polys(face):
        v,t=tri(p)
        for q in t:
            for i in(q if sd<0 else q[::-1]): pt=a0+u*v[i][0]+nn*sd*(hw-.1); W.append((pt[0],v[i][1],-pt[1],*green,v[i][0],v[i][1],0,0))
for i in range(1,7):
    c=a0+u*sp*i; d=[c+u*s*1.6+nn*t*(hw+1.5) for s,t in((-1,-1),(1,-1),(1,1),(-1,1))]; solid(Polygon(d),-7,-.5,0,'flat',hexc('#8f8a7e'),hexc('#8f8a7e'),0)
for k2,g in br:
    if g is wb or g.area<200 or g.intersection(water).area<200: continue
    for p in polys(g.intersection(AREA)): solid(p,2.2,3.6,0,'flat',hexc('#8a8d90'),hexc('#6f7072'),0)
trees=[[round(a,2),round(-b,2)] for a,b in((p.x,p.y) for p in(m(shape(x['geometry'])) for x in L('land') if x['properties'].get('class')=='tree') if AREA.contains(p) )]
lamps=[[round(p.x,2),round(-p.y,2)] for p in(m(shape(x['geometry'])) for x in L('infrastructure') if x['properties'].get('class')=='street_lamp') if AREA.contains(p)]
sig=[[round(p.x,2),round(-p.y,2)] for p in(m(shape(x['geometry'])).centroid for x in L('infrastructure') if x['properties'].get('class')=='traffic_signals') if AREA.contains(p)]
et=next(m(shape(x['geometry'])) for x in B.values() if name(x)=='Elizabeth Tower'); r=list(et.minimum_rotated_rectangle.exterior.coords); ang=math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0])
meta={'dial':[et.centroid.x,-et.centroid.y,ang],'bridge':{'a':[*a0.tolist()],'b':[*a1.tolist()],'hw':hw},'trees':trees,'lamps':lamps,'signals':sig,'lines':lines,'groups':{}}
out=bytearray()
def put(k,a): a=np.asarray(a,dtype=np.float32); meta['groups'][k]={'off':len(out)//4,'n':len(a),'w':a.shape[1]}; out.extend(a.tobytes())
put('walls',W);put('roofs',R)
for k in G:
    if G[k]: put(k,G[k])
open('city.bin','wb').write(out); json.dump(meta,open('city.json','w')); print(n,'solids',len(W)//3,'wall tris',len(R)//3,'roof tris',{k:len(v)//3 for k,v in G.items()},'trees',len(trees),'lamps',len(lamps),'lines',len(lines),round(len(out)/1e6,1),'MB dial',meta['dial'],'bridge',round(ln),round(hw))
