# Facade and roof tiles for the real city: each is worked out as a small relief (height in metres), and its colour, normals, contact shade and glass follow from that. One tile = one bay by one storey.
# Writes facades.webp (colour, wall colour left neutral so each building tints it) and relief.webp (normal x, normal y, glass), 16 tiles in a 4x4 sheet.
import numpy as np, sys
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter as blur, zoom
N=1024; OUT=512; rng=np.random.default_rng(5)
def noise(oct=5,base=4,seed=0):   # wraps round, so tiles repeat without a seam
    r=np.random.default_rng(seed); o=np.zeros((N,N)); a=1
    for k in range(oct):
        n=base*2**k; g=r.random((n,n)); g=np.pad(g,((3,3),(3,3)),mode='wrap'); z=zoom(g,N/n,order=3,mode='nearest',grid_mode=True); p=round(3*N/n); o+=a*z[p:p+N,p:p+N]; a*=.55
    return (o-o.mean())/o.std()
class Tile:
    def __init__(s,w,h,seed):
        s.w,s.h=w,h; s.x,s.y=np.meshgrid((np.arange(N)+.5)/N*w,h-(np.arange(N)+.5)/N*h); s.H=np.zeros((N,N)); s.C=np.ones((N,N,3))*.70; s.G=np.zeros((N,N)); s.seed=seed; s.keep=np.zeros((N,N))
    def box(s,x0,x1,y0,y1): return (s.x>=x0)&(s.x<x1)&(s.y>=y0)&(s.y<y1)
    def arch(s,x0,x1,y0,ys,k=1.0):  # rectangle up to the spring line, pointed (k>1) or round (k=1) above
        c=(x0+x1)/2; hw=(x1-x0)/2; R=hw*k; l=(s.x-(c+hw-R))**2+(s.y-ys)**2<R*R; r=(s.x-(c-hw+R))**2+(s.y-ys)**2<R*R
        return ((s.y>=y0)&(s.y<ys)&(s.x>=x0)&(s.x<x1))|((s.y>=ys)&l&r)
    def up(s,m,h,c=None): s.H=np.where(m,h,s.H);
    def paint(s,m,c): s.C[m]=c; s.keep[m]=1
    def glass(s,m,h=-.22): s.H=np.where(m,h,s.H); s.G=np.where(m,1.,s.G); s.C[m]=(.05,.06,.07)
    def ashlar(s,ch=.4,bl=.9,dep=.012,var=.05,wid=.012):
        n=max(1,round(s.h/ch)); ch=s.h/n; r=np.floor(s.y/ch).astype(int); nb=max(1,round(s.w/bl)); bl=s.w/nb; xx=s.x/bl+(r%2)*.5; c=np.floor(xx).astype(int)%nb
        j=np.minimum(s.y%ch,ch-s.y%ch); jx=np.minimum(xx%1,1-xx%1)*bl; m=np.minimum(j,jx); s.H-=dep*(1-np.clip(m/wid,0,1)); t=np.random.default_rng(s.seed).normal(0,var,(n+1,nb+1)); s.C*=(1+t[r%n,c])[...,None]
    def brick(s,var=.13):
        n=round(s.h/.075); ch=s.h/n; r=np.floor(s.y/ch).astype(int); nb=round(s.w/.225); bl=s.w/nb; xx=s.x/bl+(r%2)*.5; c=np.floor(xx).astype(int)%nb; m=np.minimum(np.minimum(s.y%ch,ch-s.y%ch),np.minimum(xx%1,1-xx%1)*bl); k=np.clip(m/.009,0,1); s.H-=.006*(1-k)
        t=np.random.default_rng(s.seed).normal(0,var,(n+1,nb+1)); s.C*=((1+t[r%n,c])*k+(1-k)*1.12)[...,None]
    def sash(s,x0,x1,y0,y1,cols=2,rows=3,rec=.2,frame=(.86,.85,.80),bar=.028,meet=True):
        m=s.box(x0,x1,y0,y1); s.H=np.where(m,-rec,s.H); s.paint(m,frame); f=.07; ix0,ix1,iy0,iy1=x0+f,x1-f,y0+f,y1-f; ym=(iy0+iy1)/2
        for (a,b,d) in ((iy0,ym-.025,-rec-.05),(ym+.025,iy1,-rec-.02)) if meet else ((iy0,iy1,-rec-.03),):
            q=rows//2 if meet and rows>2 else rows if not meet else 1
            for i in range(cols):
                for j in range(max(1,q)):
                    w=(ix1-ix0)/cols; h=(b-a)/max(1,q); s.glass(s.box(ix0+i*w+bar/2,ix0+(i+1)*w-bar/2,a+j*h+bar/2,a+(j+1)*h-bar/2),d)
    def out(s,grime=.09,ao=1.6):
        px=N/s.w; n1=noise(5,3,s.seed+50); n2=noise(4,32,s.seed+90); H=s.H; sm=[blur(H,px*r,mode='wrap') for r in(.05,.16,.4)]; occ=np.clip(sum(np.clip(b-H,0,.5) for b in sm)*ao,0,.75); lit=np.clip(sum(np.clip(H-b,0,.5) for b in sm)*.7,0,.16)
        streak=blur(noise(3,24,s.seed+7),(px*.35,px*.01),mode='wrap'); under=np.clip(blur(np.roll(np.clip(H,0,.3),int(px*.16),0),(px*.14,px*.02),mode='wrap')-np.clip(H,0,.3),0,.2)*1.6
        k=(1+grime*n1*.3+grime*.45*n2+streak*grime*.9-under)*(1-s.G); col=s.C*np.where(s.G>0,1,np.clip(k,.3,1.4))[...,None]*(1-occ*(1-.35*s.G)+lit)[...,None]
        gx=(np.roll(H,-1,1)-np.roll(H,1,1))*px/2; gy=(np.roll(H,-1,0)-np.roll(H,1,0))*(N/s.h)/2; H2=blur(H,1.2,mode='wrap'); gx=(np.roll(H2,-1,1)-np.roll(H2,1,1))*px/2; gy=(np.roll(H2,-1,0)-np.roll(H2,1,0))*(N/s.h)/2
        nz=1/np.sqrt(1+gx*gx+gy*gy); nx=-gx*nz; ny=gy*nz; dn=lambda a:a.reshape(OUT,2,OUT,2,*a.shape[2:]).mean((1,3)); return dn(np.clip(col,0,1)),np.dstack([dn(nx)*.5+.5,dn(ny)*.5+.5,dn(s.G)])
T=[]
def tile(w,h,**k):
    def f(fn): t=Tile(w,h,len(T)*11+3); fn(t); T.append(t.out(**k)); return fn
    return f
@tile(3.2,3.2)
def ashlar(t): t.ashlar(.4,.8)
@tile(3.2,3.6)
def stone_sash(t):
    t.ashlar(.36,.8); t.up(t.box(0,3.2,3.36,3.52),.09); t.up(t.box(0,3.2,3.42,3.52),.14); t.up(t.box(.82,2.38,.62,3.02),.07); t.up(t.box(.72,2.48,.5,.64),.16); t.up(t.box(.72,2.48,3.0,3.13),.18); t.sash(1.0,2.2,.7,2.88,2,4)
@tile(3.0,3.4)
def brick_sash(t):
    t.brick(); m=t.box(.8,2.2,2.72,3.0); t.paint(m,(.86,.78,.66)); t.up(m,.012); m=t.box(.8,2.2,.62,.74); t.paint(m,(.80,.78,.72)); t.up(m,.09); t.sash(.95,2.05,.74,2.72,3,4,rec=.12)
@tile(3.4,5.0,grime=.12)
def gothic(t):
    t.ashlar(.42,.7,var=.04)
    for x in(.0,3.4): t.up(abs(t.x-x)<.42,.18); t.up(abs(t.x-x)<.30,.42); t.up(abs(t.x-x)<.10,.50)
    t.up(t.box(.42,2.98,4.55,4.75),.16); t.up(t.box(.42,2.98,3.55,3.66),.10)
    for i in range(6):   # a band of quatrefoil panels under the string course
        c=.63+i*.427; t.up(t.box(c-.18,c+.18,3.72,4.48),-.05); t.up(((t.x-c)**2+(t.y-4.1)**2<.13**2),.07)
    t.up(t.box(.5,2.9,.35,3.5),.05)
    for x0,x1 in((.56,.86),(2.54,2.84)):
        for y0,y1 in((.5,1.9),(2.05,3.35)): t.up(t.arch(x0,x1,y0,y1-.12,1.3),-.05)
    t.up(t.arch(.95,2.45,.5,2.75,1.05),-.16)
    for i in range(3):
        a=1.0+i*.47;
        for y0,ys in((.55,1.55),(1.68,2.62 if i==1 else 2.5)): t.glass(t.arch(a+.035,a+.435,y0,ys,1.4),-.32)
@tile(1.5,3.6,grime=.03)
def curtain(t):
    t.C[:]=(.42,.45,.47); t.keep[:]=1; t.glass(t.box(.03,1.47,.95,3.5),-.05); t.glass(t.box(.03,1.47,.06,.86),-.05); t.C[t.box(.03,1.47,.06,.86)]=(.13,.16,.18); t.G[t.box(.03,1.47,.06,.86)]=.55; t.up((t.x<.03)|(t.x>1.47),.08)
@tile(3.0,3.5,grime=.06)
def portland(t):
    t.ashlar(.7,1.5,dep=.006,var=.025); t.up(t.box(.62,2.38,.78,2.86),.03); t.sash(.72,2.28,.88,2.76,2,2,rec=.16,frame=(.42,.43,.42),bar=.05,meet=False); t.up(t.box(.6,2.4,.72,.86),.07)
@tile(3.2,4.4)
def rusticated(t):
    t.ashlar(.55,1.1,dep=.07,wid=.05); t.up(t.box(0,3.2,4.12,4.4),.14); t.up(t.box(0,3.2,0,.5),.10); t.up(t.arch(.72,2.48,.5,2.55,1),.05); m=t.arch(.9,2.3,.62,2.55,1); t.up(m,-.3); t.paint(m,(.60,.59,.55))
    for i in range(2):
        for y0,y1 in((.7,1.5),(1.56,2.45)): t.glass(t.box(.98+i*.64,1.56+i*.64+.02,y0,y1)&m,-.34)
    t.glass(t.arch(1.0,2.2,2.55,2.56,1),-.34)
@tile(4.2,4.3,grime=.05)
def shop(t):
    t.ashlar(.5,1.0); t.up(t.box(.35,3.85,3.3,4.0),.16); t.paint(t.box(.35,3.85,3.3,4.0),(.17,.20,.22)); m=t.box(.35,3.85,.0,3.28); t.up(m,-.12); t.paint(m,(.16,.17,.18)); t.up(t.box(0,4.2,4.0,4.3),.12)
    for a,b in((.45,1.45),(1.55,2.35),(2.45,3.75)): t.glass(t.box(a,b,.12 if a>1.5 and b<2.4 else .55,2.55),-.18); t.glass(t.box(a,b,2.65,3.2),-.18)
@tile(3.2,3.5)
def banded(t):
    t.brick(.10)
    for y in(.0,.70,1.40,2.10,2.80): m=t.box(0,3.2,y,y+.23); t.C[m]=(1.18,1.12,.98); t.C[m]*=np.array([1.,1.10,1.20]); t.H[m]=.012
    m=t.box(.86,2.34,.56,3.0); t.C[m]=(1.12,1.18,1.12); t.up(m,.05); t.sash(1.0,2.2,.7,2.8,3,4,rec=.14); t.C=np.clip(t.C,0,1.45)
@tile(3.6,3.7,grime=.05)
def portcullis(t):
    t.ashlar(.62,1.2,dep=.01,var=.03); m=t.box(.62,2.98,.0,3.7); t.up(m,-.12); t.paint(m,(.20,.18,.15)); t.glass(t.box(.72,1.75,.95,3.3),-.2); t.glass(t.box(1.85,2.88,.95,3.3),-.2); t.up(t.box(.62,2.98,.62,.86),.10); t.up(t.box(1.74,1.86,0,3.7),.02)
@tile(6.0,12.0,grime=.12)
def abbey(t):
    t.ashlar(.45,.9,var=.05)
    for x in(0,6.): t.up(abs(t.x-x)<.75,.5); t.up((abs(t.x-x)<.62)&(t.y>5),.35); t.up((abs(t.x-x)<.9)&(t.y<2.2),.65)
    t.up(t.box(.75,5.25,1.6,1.8),.12); t.up(t.box(0,6,11.5,11.8),.25); t.up(t.arch(1.2,4.8,2.2,7.0,1.15),.08); t.up(t.arch(1.45,4.55,2.4,7.0,1.15),-.25)
    for i in range(4): a=1.55+i*.74; t.glass(t.arch(a+.05,a+.69,2.5,6.7,1.3)&t.arch(1.5,4.5,2.4,7.0,1.15),-.45)
    for i in range(3): c=2.27+i*.73; t.glass(((t.x-c)**2+(t.y-(8.1 if i!=1 else 8.75))**2<.30**2)&t.arch(1.5,4.5,2.4,7.0,1.15),-.45)
@tile(3.0,3.5,grime=.07)
def ribbon(t):
    t.ashlar(1.75,1.5,dep=.01,var=.02,wid=.02); m=t.box(0,3.0,1.05,2.75); t.up(m,-.08); t.paint(m,(.62,.63,.62)); t.glass(t.box(.06,.94,1.13,2.67),-.12); t.glass(t.box(1.06,1.94,1.13,2.67),-.12); t.glass(t.box(2.06,2.94,1.13,2.67),-.12)
@tile(3.0,3.0,grime=.10)
def slate(t):
    n=12; ch=3/n; r=np.floor(t.y/ch).astype(int); c=np.floor(t.x/.3+(r%2)*.5).astype(int)%10; v=np.random.default_rng(9).normal(0,.10,(n+1,11)); t.C*=(1+v[r%n,c])[...,None]; f=t.y%ch; fx=(t.x/.3+(r%2)*.5)%1; t.H=.03*(1-f/ch)-.01*((fx<.04)|(fx>.96))
@tile(2.4,3.0,grime=.12)
def ribs(t):
    t.C*=.95; t.up((t.x%.6)<.07,.07); t.up((t.y%1.5)<.05,.03)
@tile(8.,8.,grime=.10)
def flatroof(t):
    t.up((t.x%4)<.05,.02); t.up((t.y%2)<.03,.015)
@tile(2.4,6.0,grime=.11)
def panel(t):   # the narrow upright tracery on the towers and turrets
    t.ashlar(.5,.6,var=.035); t.up((t.x<.12)|(t.x>2.28),.16); t.up(t.box(0,2.4,5.6,5.85),.12); t.up(t.box(0,2.4,2.75,2.95),.07)
    for i in range(3):
        a=.2+i*.68
        for y0,ys in((.2,2.3),(3.1,5.1)): t.up(t.arch(a+.05,a+.61,y0,ys,1.3),-.09);
        t.up(abs(t.x-(a+.33))<.03,-.03)
    t.glass(t.arch(1.0,1.42,3.5,4.9,1.4),-.25)
# a place can have some of its own in the place of tiles it does not use: python facades.py <folder> tower
OWN={}
def own(place,i,w,h,**k):
    def g(fn): OWN.setdefault(place,{})[i]=(fn,w,h,k); return fn
    return g
@own('tower',8,5.,6.,grime=.16)
def rag(t):   # rubble walls with a loop to shoot from
    t.ashlar(.24,.42,dep=.03,var=.09,wid=.025); m=t.box(2.38,2.62,2.0,3.7)|t.box(2.2,2.8,2.72,2.96); t.up(t.box(2.05,2.95,1.8,3.95),.03); t.up(m,-.3); t.paint(m,(.03,.03,.03))
@own('tower',9,6.4,7.4,grime=.10)
def keep(t):   # the White Tower: flat buttresses, round arches, dressed stone round the windows
    t.ashlar(.26,.45,dep=.02,var=.07,wid=.02); t.up((t.x<.75)|(t.x>5.65),.30); t.up(t.box(0,6.4,.0,.35),.12); t.up(t.arch(2.05,4.35,1.7,4.35,1),.07); t.paint(t.arch(2.05,4.35,1.7,4.35,1),(.80,.79,.74)); m=t.arch(2.45,3.95,1.95,4.2,1); t.up(m,-.32); t.paint(m,(.62,.6,.55))
    for i in range(2): t.glass(t.arch(2.52+i*.72,3.16+i*.72,2.05,3.75,1),-.36)
@own('tower',10,4.6,11.3,grime=.08)
def lofty(t):   # the towers of the bridge: a tall window under a pointed arch, panels below it
    t.ashlar(.42,.8,dep=.012,var=.045)
    for x in(0,4.6): t.up(abs(t.x-x)<.34,.22)
    t.up(t.box(0,4.6,.0,.45),.16); t.up(t.box(.34,4.26,10.7,11.),.16); t.up(t.arch(.75,3.85,2.6,7.9,1.2),.10); m=t.arch(1.0,3.6,2.8,7.8,1.2); t.up(m,-.24)
    for i in range(4): x=.42+i*.95; t.up(t.arch(x+.08,x+.83,.75,1.75,1.2),-.09)
    for i in range(3):
        a=1.06+i*.84
        for y0,ys in((2.95,5.0),(5.25,7.55 if i!=1 else 8.0)): t.glass(t.arch(a+.05,a+.75,y0,ys,1.25),-.4)
    for c in(1.72,2.88): t.glass(((t.x-c)**2+(t.y-8.75)**2<.2**2)&m,-.4)
@own('westend',8,3.6,4.1,grime=.08)
def regent(t):   # Regent Street: channelled stone, a window with a hood on brackets
    t.ashlar(.41,1.2,dep=.03,var=.03,wid=.03); t.up(t.box(0,3.6,3.86,4.1),.16); t.up(t.box(.78,2.82,.5,.68),.18); t.up(t.box(.86,2.74,.68,3.12),.09); t.up(t.box(.66,2.94,3.12,3.34),.24); t.up(t.box(.8,1.0,2.8,3.12),.2); t.up(t.box(2.6,2.8,2.8,3.12),.2); t.sash(1.1,2.5,.72,3.0,2,4,rec=.24)
@own('westend',9,5.2,9.4,grime=.09)
def blind(t):   # the National Gallery: flat pillars, a blind window between them, an entablature
    t.ashlar(.5,1.1,dep=.01,var=.03)
    for x in(0,5.2): t.up(abs(t.x-x)<.5,.22); t.up((abs(t.x-x)<.62)&(t.y<.5),.28); t.up((abs(t.x-x)<.62)&(t.y>7.0)&(t.y<7.7),.30)
    t.up(t.box(0,5.2,7.7,8.2),.24); t.up(t.box(0,5.2,8.7,9.1),.42); t.up(t.box(0,5.2,9.1,9.4),.3); t.up(t.box(1.45,3.75,1.0,5.5),.08); t.up(t.box(1.3,3.9,5.5,5.8),.22); t.up(t.box(1.3,3.9,.8,1.0),.18); t.up(t.box(1.7,3.5,1.1,5.3),-.12)
@own('westend',10,4.4,8.8,grime=.08)
def order(t):   # two storeys between tall half-columns
    t.ashlar(.44,1.1,dep=.012,var=.035); d=np.minimum(t.x,4.4-t.x); t.H=np.where(d<.42,np.sqrt(np.clip(.42**2-d**2,0,1))*.9+.06,t.H); t.up((d<.56)&(t.y<.45),.5); t.up((d<.56)&(t.y>7.2)&(t.y<7.8),.52); t.up(t.box(0,4.4,7.8,8.25),.46); t.up(t.box(0,4.4,8.4,8.8),.66)
    t.up(t.box(1.05,3.35,.55,4.35),.08); t.up(t.box(.95,3.45,4.35,4.6),.24); t.sash(1.3,3.1,.7,4.2,2,4,rec=.24); t.up(t.box(1.15,3.25,4.95,7.3),.08); t.sash(1.35,3.05,5.1,7.15,2,3,rec=.22)
if len(sys.argv)>2:
    for i,(fn,w,h,k) in OWN[sys.argv[2]].items(): t=Tile(w,h,i*11+503); fn(t); T[i]=t.out(**k)
S=Image.new('RGB',(OUT*4,OUT*4)); R=Image.new('RGB',(OUT*4,OUT*4))
for i,(c,n) in enumerate(T):
    at=(i%4*OUT,i//4*OUT); srgb=np.clip(c,0,1); S.paste(Image.fromarray((srgb*255+.5).astype('u1')),at); R.paste(Image.fromarray((np.clip(n,0,1)*255+.5).astype('u1')),at)
d=sys.argv[1] if len(sys.argv)>1 else '.'; S.save(d+'/facades.webp',quality=80,method=6); R.save(d+'/relief.webp',quality=82,method=6); print(len(T),'tiles')
