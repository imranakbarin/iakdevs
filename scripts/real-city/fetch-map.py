# Overture Maps layers for one bounding box, read straight from the public bucket: footers first, then only the row groups that touch the box
import sys, json, time, concurrent.futures as cf, pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc, shapely
REL='2026-12-16.0'; W,S,E,N=map(float,sys.argv[1].split(',')); theme,typ=sys.argv[2].split('/')
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',connect_timeout=15,request_timeout=60); t0=time.time()
files=[f.path for f in s3.get_file_info(fs.FileSelector(f'overturemaps-us-west-2/release/{REL}/theme={theme}/type={typ}/')) if f.path.endswith('.parquet')]
def groups(p):
    for k in range(4):
        try:
            f=pq.ParquetFile(s3.open_input_file(p)); m=f.metadata; ix={m.schema.column(i).path:i for i in range(m.num_columns)}; out=[]
            for g in range(m.num_row_groups):
                r=m.row_group(g); st={k:r.column(ix['bbox.'+k]).statistics for k in('xmin','xmax','ymin','ymax')}
                if st['xmin'].min<=E and st['xmax'].max>=W and st['ymin'].min<=N and st['ymax'].max>=S: out.append(g)
            return p,out
        except Exception as e: err=e; time.sleep(1)
    raise err
with cf.ThreadPoolExecutor(24) as ex: hit=[(p,g) for p,g in ex.map(groups,files) if g]
print(typ,len(files),'files,',sum(len(g) for _,g in hit),'row groups in',len(hit),'files',round(time.time()-t0),'s',flush=True)
feats=[]
for p,gs in hit:
    f=pq.ParquetFile(s3.open_input_file(p))
    for g in gs:
        t=f.read_row_group(g); b=t['bbox'].combine_chunks(); m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),E),pc.greater_equal(b.field('xmax'),W)),pc.and_(pc.less_equal(b.field('ymin'),N),pc.greater_equal(b.field('ymax'),S)))
        for r in t.filter(m).to_pylist():
            geo=json.loads(shapely.to_geojson(shapely.from_wkb(r.pop('geometry')))); r.pop('bbox',None); feats.append({'type':'Feature','geometry':geo,'properties':r})
json.dump({'type':'FeatureCollection','features':feats},open(typ+'.geojson','w'),default=str); print(typ,len(feats),'features',round(time.time()-t0),'s',flush=True)
