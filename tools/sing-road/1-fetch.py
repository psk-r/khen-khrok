import sys,os,time,re,urllib.request,concurrent.futures as cf
import pyarrow.fs as fs,pyarrow.parquet as pq,pyarrow as pa,pyarrow.compute as pc
B=(98.84,18.74,99.0,18.86)
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ['HTTPS_PROXY'],tls_ca_file_path='/root/.ccr/ca-bundle.crt')
def run(theme,out):
    t=time.time();fl=[f.path for f in s3.get_file_info(fs.FileSelector(f'overturemaps-us-west-2/release/2026-12-16.0/{theme}'))]
    def one(p):
        f=pq.ParquetFile(s3.open_input_file(p));md=f.metadata;ix={md.schema.column(i).path:i for i in range(md.num_columns)};g=[]
        for r in range(md.num_row_groups):
            rg=md.row_group(r);s=lambda k:rg.column(ix['bbox.'+k]).statistics
            if s('xmin').min<=B[2] and s('xmax').max>=B[0] and s('ymin').min<=B[3] and s('ymax').max>=B[1]: g.append(r)
        if not g:return None
        tb=f.read_row_groups(g);b=tb['bbox'].combine_chunks()
        m=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),B[2]),pc.greater_equal(b.field('xmax'),B[0])),pc.and_(pc.less_equal(b.field('ymin'),B[3]),pc.greater_equal(b.field('ymax'),B[1])))
        return tb.filter(m)
    with cf.ThreadPoolExecutor(12) as ex: r=[x for x in ex.map(one,fl) if x is not None]
    tb=pa.concat_tables(r,promote_options='default');pq.write_table(tb,out);print(theme,len(fl),tb.num_rows,round(time.time()-t),flush=True)
run(sys.argv[1],sys.argv[2])
