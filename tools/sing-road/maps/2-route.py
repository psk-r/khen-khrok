import route as R,pyarrow.parquet as pq,json,numpy as np
P={'tubberk':((16.8836,101.2344),(16.8958,101.0860)),'phukha':((19.1777,100.9150),(19.1755,101.1073)),'inthanon':((18.4965,98.6712),(18.5887,98.4868)),'namdang':((19.2038,98.6787),(19.3136,98.6042))}
O={}
for k,(s,e) in P.items():
    G=R.graph(k);a,b,p,C=R.path(G,s,e);ids={i for _,i in C};way={}
    for r in pq.read_table(f'raw/{k}.parquet').to_pylist():
        if r['id'] in ids:way[r['id']]=[[x['record_id'],x.get('between')] for x in r['sources'] if x['record_id']]
    X=np.array([R.T.transform(*q) for q in p]);S=np.r_[0,np.hypot(*np.diff(X,axis=0).T).cumsum()]
    O[k]={'ll':p,'C':C,'way':way};n={w[0].split('@')[0][1:] for v in way.values() for w in v};print(k,round(S[-1]),len(p),'ways',len(n));open(f'{k}.ids','w').write(' '.join(sorted(n)))
json.dump(O,open('routes.json','w'))
