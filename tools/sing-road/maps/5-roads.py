# ดึงทางหลวงทั้งประเทศจาก Overture ลง raw/throads.parquet   python3 5-roads.py
import os,time,concurrent.futures as cf,sys
import pyarrow.fs as fs,pyarrow.parquet as pq,pyarrow as pa,pyarrow.compute as pc
B=(97.2,5.5,105.8,20.6);s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ['HTTPS_PROXY'],tls_ca_file_path='/root/.ccr/ca-bundle.crt')
t=time.time();fl=[f.path for f in s3.get_file_info(fs.FileSelector('overturemaps-us-west-2/release/2026-12-16.0/theme=transportation/type=segment'))]
def plan(p):
    md=pq.ParquetFile(s3.open_input_file(p)).metadata;ix={md.schema.column(i).path:i for i in range(md.num_columns)};o=[]
    for r in range(md.num_row_groups):
        rg=md.row_group(r);s=lambda k:rg.column(ix['bbox.'+k]).statistics
        if s('xmin').min<=B[2] and s('xmax').max>=B[0] and s('ymin').min<=B[3] and s('ymax').max>=B[1]:o.append((p,r))
    return o
def rd(a):
    p,r=a;tb=pq.ParquetFile(s3.open_input_file(p)).read_row_group(r,columns=['class','geometry','bbox']);b=tb['bbox'].combine_chunks()
    m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),B[2]),pc.greater_equal(b.field('xmax'),B[0])),pc.and_(pc.less_equal(b.field('ymin'),B[3]),pc.greater_equal(b.field('ymax'),B[1])))
    return tb.filter(pc.and_(m,pc.is_in(tb['class'],pa.array(['motorway','trunk','primary','secondary'])))).select(['class','geometry'])
with cf.ThreadPoolExecutor(16) as ex:
    J=[x for o in ex.map(plan,fl) for x in o];print(len(J),round(time.time()-t),flush=True)
    T=[]
    for i,tb in enumerate(ex.map(rd,J)):
        T.append(tb)
        if i%20==0:print(i,round(time.time()-t),flush=True)
tb=pa.concat_tables(T,promote_options='default');pq.write_table(tb,'raw/throads.parquet');print('done',tb.num_rows,round(time.time()-t))
