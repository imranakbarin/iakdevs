# The lie of the land, for places that are not flat. Heights are metres above the street camera's street. Two square grids (fine near, coarse far, the fine one nested in the coarse one) of flat triangles, and zones that lie at a level of their own
# (a bridge and its ramps, a moat), with a wall round them where the ground beside them is lower or higher. Everything that is laid on the ground is cut along those triangles, so all layers agree; the page rebuilds the same surface from meta().
import math, numpy as np, shapely
from shapely.geometry import Polygon, Point, LineString, box
from shapely.strtree import STRtree
from shapely import prepare, contains_xy
class Ramp:   # a level that follows a line: axis = [(east, north, height)...], every knot an edge across
    def __init__(s,poly,axis,reach=60): s.poly=poly; s.axis=axis; s.reach=reach; prepare(poly)
    def h(s,x,y):
        best=(1e18,0)
        for (ax,ay,az),(bx,by,bz) in zip(s.axis,s.axis[1:]):
            dx,dy=bx-ax,by-ay; l=dx*dx+dy*dy; t=((x-ax)*dx+(y-ay)*dy)/l; c=min(1,max(0,t)); d=(ax+dx*c-x)**2+(ay+dy*c-y)**2
            if d<best[0]-1e-9: best=(d,az+(bz-az)*c)
        return best[1]
    def cells(s):
        A=s.axis; N=[]
        for i in range(len(A)): p,q=A[max(0,i-1)],A[min(len(A)-1,i+1)]; l=math.hypot(q[0]-p[0],q[1]-p[1]); N.append((-(q[1]-p[1])/l*s.reach,(q[0]-p[0])/l*s.reach))
        out=[]
        for i in range(len(A)-1):
            a,b=list(A[i][:2]),list(A[i+1][:2])
            for k,(p,o) in enumerate(((a,b),(b,a))):   # (the first and the last piece run on past the ends)
                if (i==0 and k==0) or (i==len(A)-2 and k==1): l=math.dist(p,o); p[0]+=(p[0]-o[0])/l*40; p[1]+=(p[1]-o[1])/l*40
            out.append(Polygon([(a[0]+N[i][0],a[1]+N[i][1]),(a[0]-N[i][0],a[1]-N[i][1]),(b[0]-N[i+1][0],b[1]-N[i+1][1]),(b[0]+N[i+1][0],b[1]+N[i+1][1])]))
        return out
    def meta(s): return {'poly':ring2(s.poly),'axis':[[round(x,2),round(-y,2),round(z,2)] for x,y,z in s.axis]}
class Level:
    def __init__(s,poly,z): s.poly=poly; s.z=z; prepare(poly)
    def h(s,x,y): return s.z
    def cells(s): return [s.poly.envelope.buffer(1)]
    def meta(s): return {'poly':ring2(s.poly),'z':round(s.z,2)}
def ring2(p): return [[[round(a,2),round(-b,2)] for a,b in r.coords[:-1]] for r in[p.exterior,*p.interiors]]
class Grid:
    def __init__(s,x0,y0,step,a): s.x0,s.y0,s.step,s.a=x0,y0,step,a
    def has(s,x,y): return s.x0<=x<=s.x0+s.step*(s.a.shape[1]-1) and s.y0<=y<=s.y0+s.step*(s.a.shape[0]-1)
    def h(s,x,y):
        u,v=(x-s.x0)/s.step,(y-s.y0)/s.step; i=min(max(int(math.floor(u)),0),s.a.shape[1]-2); j=min(max(int(math.floor(v)),0),s.a.shape[0]-2); u=min(1,max(0,u-i)); v=min(1,max(0,v-j)); a,b,c,d=s.a[j,i],s.a[j,i+1],s.a[j+1,i+1],s.a[j+1,i]
        return float(a+(b-a)*u+(c-b)*v if u>=v else a+(d-a)*v+(c-d)*u)
    def cells(s,area,flat=.09):   # triangles, and larger squares where the ground is even
        k=s.step; x0,y0,x1,y1=area.bounds; out=[]; Q=lambda i,j,w:[(s.x0+a*k,s.y0+b*k) for a,b in((i,j),(i+w,j),(i+w,j+w),(i,j+w))]
        def put(i,j,w):
            if i>=s.a.shape[1]-1 or j>=s.a.shape[0]-1 or s.x0+i*k>x1 or s.y0+j*k>y1 or s.x0+(i+w)*k<x0 or s.y0+(j+w)*k<y0: return
            if i+w<s.a.shape[1] and j+w<s.a.shape[0]:
                q=s.a[j:j+w+1,i:i+w+1]; u=np.arange(w+1)/w; e=q[0,0]+(q[0,-1]-q[0,0])*u[None,:]+(q[-1,0]-q[0,0])*u[:,None]
                if np.abs(q-e).max()<flat: out.append(Polygon(Q(i,j,w))); return
                if w==1: a,b,c,d=Q(i,j,1); out.extend([Polygon([a,b,c]),Polygon([a,c,d])]); return
            for a in(0,w//2):
                for b in(0,w//2): put(i+a,j+b,w//2)
        for j in range(0,s.a.shape[0],8):
            for i in range(0,s.a.shape[1],8): put(i,j,8)
        return out
class Ground:
    def __init__(s,near,far,area,zones=()):
        s.near,s.far,s.area,s.zones=near,far,area,list(zones); prepare(area); s.rest=area; s.done=[]
        for z in s.zones: s.done.append((STRtree(z.cells()),z.poly.intersection(s.rest))); s.rest=s.rest.difference(z.poly)
        s.tn=STRtree(near.cells(area)); s.tf=STRtree(far.cells(box(far.x0,far.y0,far.x0+far.step*(far.a.shape[1]-1),far.y0+far.step*(far.a.shape[0]-1))))
    def zone(s,x,y): return next((z for z in s.zones if contains_xy(z.poly,x,y)),None)
    def h(s,x,y): z=s.zone(x,y); return z.h(x,y) if z else s.plain(x,y)
    def plain(s,x,y): return s.near.h(x,y) if contains_xy(s.area,x,y) else s.far.h(x,y)
    def cut(s,g):   # g in pieces that are each flat, with the height to use for each
        for z,(t,own) in zip(s.zones,s.done): yield from ((p,z.h) for p in pieces(g.intersection(own),t))
        yield from ((p,s.near.h) for p in pieces(g.intersection(s.rest),s.tn)); yield from ((p,s.far.h) for p in pieces(g.difference(s.area),s.tf))
    def edge(s,step=8):   # round the zones: (a, b, the ground on the left of ab, on the right)
        for z in s.zones:
            for r in[z.poly.exterior,*z.poly.interiors]:
                l=shapely.segmentize(LineString(r.coords),step)
                for a,b in zip(l.coords,l.coords[1:]):
                    d=math.dist(a,b); nx,ny=-(b[1]-a[1])/d*.25,(b[0]-a[0])/d*.25; f=lambda q,k:s.h(q[0]+nx*k+(b[0]-a[0])*(.02 if q is a else -.02),q[1]+ny*k+(b[1]-a[1])*(.02 if q is a else -.02)); yield a,b,(f(a,1),f(b,1)),(f(a,-1),f(b,-1)),z
    def meta(s):
        g=lambda q:{'x':q.x0,'z':-q.y0,'step':q.step,'n':q.a.shape[1],'h':[int(round(v*100)) for v in q.a.reshape(-1)]}   # (centimetres; rows from south to north)
        a=s.area.bounds; return {'near':g(s.near),'far':g(s.far),'area':[a[0],-a[3],a[2],-a[1]],'zones':[z.meta() for z in s.zones]}
def pieces(g,tree):
    if g.is_empty: return
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.geom_type!='Polygon' or p.area<.02: continue
        ix=tree.query(p,predicate='intersects'); prepare(p); c=tree.geometries[ix]; inn=shapely.contains(p,c); out=shapely.intersection(p,c[~inn])
        yield from c[inn]
        for q in out:
            for r in (q.geoms if hasattr(q,'geoms') else [q]):
                if r.geom_type=='Polygon' and r.area>.005: yield r
class Survey:   # the heights of the bare ground, from the public terrain tiles in a folder (fetch-land.py)
    def __init__(s,d,Z=15):
        import glob,re; from PIL import Image
        T={tuple(map(int,re.findall(r'(\d+)_(\d+)_(\d+)\.png$',f)[0]))[1:]:f for f in glob.glob(d+'/*.png')}; s.N=2**Z; s.x0=min(x for x,_ in T); s.y0=min(y for _,y in T); nx=max(x for x,_ in T)-s.x0+1; ny=max(y for _,y in T)-s.y0+1; s.t=np.zeros((ny*256,nx*256))
        for (x,y),f in T.items(): a=np.asarray(Image.open(f).convert('RGB'),float); s.t[(y-s.y0)*256:(y-s.y0+1)*256,(x-s.x0)*256:(x-s.x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    def at(s,lon,lat):
        x=((lon+180)/360*s.N-s.x0)*256-.5; y=((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*s.N-s.y0)*256-.5; i,j=np.floor(x).astype(int),np.floor(y).astype(int); u,v=x-i,y-j; t=s.t; return (t[j,i]*(1-u)+t[j,i+1]*u)*(1-v)+(t[j+1,i]*(1-u)+t[j+1,i+1]*u)*v
def grids(survey,unsure,area,wide,geo,datum,low,step=10,k=4,res=5,pit=9):   # unsure: where the survey does not show the ground (houses, water, what gets a zone of its own); it is filled in from round about. Pits narrower than pit*res are filled
    from scipy.ndimage import gaussian_filter, grey_closing
    K=step*k; x0,y0,x1,y1=[(math.floor if i<2 else math.ceil)(v/K)*K for i,v in enumerate(wide)]; X,Y=np.meshgrid(np.arange(x0,x1+res,res),np.arange(y0,y1+res,res)); z=survey.at(*geo(X,Y)); ok=~contains_xy(unsure,X,Y)
    def fill(z,ok):
        out=np.where(ok,z,0.); have=ok.copy()
        for sg in(1,2,4,8,16,32,64): w=gaussian_filter(ok.astype(float),sg); v=gaussian_filter(np.where(ok,z,0.),sg)/np.maximum(w,1e-6); new=~have&(w>.04); out[new]=v[new]; have|=new
        return out
    z=fill(z,ok); z=grey_closing(z,pit); z=gaussian_filter(np.maximum(z,low),1.3)-datum; q=int(K/res); far=Grid(x0,y0,K,np.round(gaussian_filter(z,2.5)[::q,::q],2))
    ax0,ay0,ax1,ay1=area.bounds; bx0,by0=math.floor(ax0/K)*K,math.floor(ay0/K)*K; nx,ny=int((math.ceil(ax1/K)*K-bx0)/step)+1,int((math.ceil(ay1/K)*K-by0)/step)+1; a=np.zeros((ny,nx))
    for j in range(ny):
        for i in range(nx): x,y=bx0+i*step,by0+j*step; d=min(x-ax0,ax1-x,y-ay0,ay1-y); w=min(1,max(0,(d-step*1.6)/40)); n=z[int(round((y-y0)/res)),int(round((x-x0)/res))]; a[j,i]=n*w+far.h(x,y)*(1-w)
    return Grid(bx0,by0,step,np.round(a,2)),far   # (at the border of the two they are the same)
