# Westminster: what is only there. Seen from bake.py, whose names it uses (it is given them before each call).
AT=(51.5009,-.11762); NEAR=(-.1290,51.4975,-.1130,51.5045); WIDE=(-.1480,51.4880,-.0980,51.5160); BRIDGE='Westminster Bridge'
KNOWN={'Ministry of Defence':40,'New Scotland Yard':34,'Queen Elizabeth II Conference Ce':26,'Church House':28,'Foreign, Commonwealth':27,'GOGGS':29,'Royal Institution of Chartered':25,'Institution of Civil Eng':27,'Westminster Hall':28,'North Wing':52,'East Wing':50,'Lambeth Wing':46,'South Wing':17,'Gassiot House':28,'Evelina':32,'Cabinet Office':24,'Banqueting House':22,'Horse Guards':19,'Parliamentary Estate':22,'1 Millbank':24,'Office of the Secretary':24,'Prideaux':12,'London Waterloo Station':17,'Two Southbank Place':75,'10 Downing':15,'11 Downing':15,'12 Downing':14,'Jewel Tower':13,'Palace of Westminster':17,'10 Millbank':24,'Premier Inn':18}
GOTHIC=('Palace of Westminster','Westminster Hall','St. Stephen','Victoria Tower','Elizabeth Tower','Weston Tower','Cromwell Green'); AB=('Westminster Abbey','Chapter House','St Margaret','The King Charles III')
def islands(Polygon): return [Polygon([(u,-v) for u,v in ((-61.5,13.0),(-58,12.8),(-36.4,13.85),(-16,14.95),(-8,15.3),(-6.6,16.6),(-8,17.8),(-16,17.1),(-28,16.1),(-44.7,15.3),(-58,14.6),(-61.5,14.0))])]   # (the long island by the street camera: the gap between the halves is narrower than the smoothing of the kerbs)
def zebra(px,py): return math.hypot(px+27,py+9)>16
def zigzag(e,px,py): return e['one'] and e['c']=='p' and abs(px+62)<9 and -24<py<-4   # (the signals by the street camera have them on the side it sees)
def skip(x,q,part,own,nm):   # (the wheel and the clock tower are built by hand)
    if 'Tattershall' in nm or nm.startswith(('London Eye','Elizabeth Tower')) or (part and not own and (q.get('height') or 0)>62 and hexc(q.get('facade_color') or '#000000')[0]>210): return True
    d=shape(x['geometry']).distance(Point(-.11955,51.50332)); return (not part and not nm and d<.0002) or (part and not own and d<.00115)
def style(nm,q,part,p,H,z0,a,k,fc,rs,rh,mat):   # colour, facade and roof of the buildings everybody knows; None: like any other
    goth=nm.startswith(GOTHIC); abb=nm.startswith(AB)
    if goth or abb:
        c=(HONEY if goth else PALE)[h(q['id'])%3]; t=GOTH if goth else ABBEY; rt=RIBS; rc=IRON if goth else LEAD
        if fc and fc==(119,136,153) and rs in('pyramidal','hipped','gabled','dome','onion'): c=IRON; t=PLAIN
        if a<9 or p.minimum_rotated_rectangle.length<14: t=ASH
        elif a<150 and H>30: t=PANEL
        elif abb and H-z0<11: t=GOTH
        if rs in('pyramidal','cone') and a<40: rc=c; rt=PLAIN
        return dict(c=c,t=t,rt=rt,rc=rc,sd=3 if goth else 4,plain=True,fringe=goth)
    if nm=='Portcullis House': return dict(c=(168,158,138) if H<30 and fc!=(119,136,153) else (70,68,66),t=PCH if H-z0>6 and a>60 else PLAIN,base=RUST if H-z0>12 else None,rt=RIBS,rc=(66,66,66))
    if nm.startswith(('County Hall','The County Hall','South Block')): return dict(c=(190,183,168),t=SASH,base=RUST,rc=(120,72,58),rt=SLATE,rh=12 if rs=='hipped' or not part else rh,rs='mans',inset=9)
    if 'Shell Centre' in nm or nm.startswith(('Ministry of Defence','New Scotland')): return dict(c=(196,190,176),t=PORT,base=RUST if 'Shell' not in nm else None,rc=(110,112,110))
    if mat=='glass' or 'Casson' in nm or nm in('SEVEN','Two Southbank Place','One Southbank Place','Belvedere Gardens','Urbanest Westminster Bridge') or 'Park Plaza' in nm: t=GLASS if 'Casson' not in nm else PORT; return dict(c=(150,156,160) if t==GLASS else (170,160,148),t=t,rc=(128,130,130))
    if 'Parliamentary Estate' in nm or nm.startswith('Norman Shaw'): return dict(c=(140,72,54),t=BAND,base=RUST,rc=SL[0])
    if nm.startswith(('North Wing','East Wing','Lambeth Wing','Gassiot','Evelina','Queen Eliz')) or q.get('subtype')=='medical': return dict(c=(204,204,198),t=RIBBON,rc=(140,140,136))
def landmarks():
    global TX,TY,ang,ca,sa,et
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
def bridge():
    global a0,a1,hw,u,nn,sp,ln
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
def bridge_lamps(): return [[round(float(q[0]),2),round(-float(q[1]),2),2,0] for i in range(1,7) for sd in(-1,1) for q in[a0+u*sp*i+nn*sd*(hw+.5)]]
def raised(): return [(et.envelope,66)]
def meta(): return dict(dial=[round(TX,2),round(-TY,2),round(ang,4)],bridge={'a':[round(float(a0[0]),2),round(-float(a0[1]),2)],'b':[round(float(a1[0]),2),round(-float(a1[1]),2)],'hw':round(hw,2)},eye=[round((-.11955-LON0)*KX,1),round(-(51.50332-LAT0)*KY,1)])
