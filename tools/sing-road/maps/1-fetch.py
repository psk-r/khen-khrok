import sys,os,time,concurrent.futures as cf
import pyarrow.fs as fs,pyarrow.parquet as pq,pyarrow as pa,pyarrow.compute as pc
BX={'tubberk':(101.00,16.80,101.32,17.02),'phukha':(100.86,19.08,101.18,19.28),'inthanon':(98.44,18.38,98.74,18.64),'namdang':(98.53,19.05,98.97,19.37)}
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ['HTTPS_PROXY'],tls_ca_file_path='/root/.ccr/ca-bundle.crt')
t=time.time();fl=[f.path for f in s3.get_file_info(fs.FileSelector('overturemaps-us-west-2/release/2026-12-16.0/theme=transportation/type=segment'))];print(len(fl))
C=['id','subtype','class','geometry','sources','names','routes','road_surface','bbox']
def one(p):
    f=pq.ParquetFile(s3.open_input_file(p));md=f.metadata;ix={md.schema.column(i).path:i for i in range(md.num_columns)};o=[]
    for r in range(md.num_row_groups):
        rg=md.row_group(r);s=lambda k:rg.column(ix['bbox.'+k]).statistics;hit=[k for k,B in BX.items() if s('xmin').min<=B[2] and s('xmax').max>=B[0] and s('ymin').min<=B[3] and s('ymax').max>=B[1]]
        if not hit:continue
        tb=f.read_row_group(r,columns=C);b=tb['bbox'].combine_chunks()
        for k in hit:
            B=BX[k];m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),B[2]),pc.greater_equal(b.field('xmax'),B[0])),pc.and_(pc.less_equal(b.field('ymin'),B[3]),pc.greater_equal(b.field('ymax'),B[1])));o.append((k,tb.filter(m)))
    return o
R={}
with cf.ThreadPoolExecutor(12) as ex:
    for o in ex.map(one,fl):
        for k,tb in o:R.setdefault(k,[]).append(tb)
for k,v in R.items():tb=pa.concat_tables(v,promote_options='default');pq.write_table(tb,f'raw/{k}.parquet');print(k,tb.num_rows)
print(round(time.time()-t))
