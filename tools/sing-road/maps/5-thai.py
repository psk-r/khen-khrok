# ภาพแผนที่ประเทศไทยแบบสมจริง: ภาพดาวเทียม Sentinel-2 ทั้งปี (ESA WorldCover 2021, CC BY 4.0) กับความสูง Copernicus DEM 90 ม.
# ใช้: python3 -I 5-thai.py <โฟลเดอร์เก็บไฟล์ชั่วคราว>   ได้ sat.npy, dem.npy  (แล้วรัน 6-thai.py วาด)
import sys,numpy as np,concurrent.futures as cf,os
os.environ.update(AWS_NO_SIGN_REQUEST='YES',GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_MAX_RETRY='3',CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt')
import rasterio
from rasterio.enums import Resampling as Rs
P=240;X0,X1,Y0,Y1=97,106,5,21;W,H=(X1-X0)*P,(Y1-Y0)*P;S=np.zeros((3,H,W),'f4');D=np.zeros((H,W),'f4');ok=[0,0]
def one(t):
    la,lo=t;r=[None,None]
    for i,(u,b) in enumerate([(f'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/N{la:02d}/ESA_WorldCover_10m_2021_v200_N{la:02d}E{lo:03d}_S2RGBNIR.tif',[1,2,3]),(f'https://copernicus-dem-90m.s3.eu-central-1.amazonaws.com/Copernicus_DSM_COG_30_N{la:02d}_00_E{lo:03d}_00_DEM/Copernicus_DSM_COG_30_N{la:02d}_00_E{lo:03d}_00_DEM.tif',[1])]):
        try:
            with rasterio.open('/vsicurl/'+u) as f:r[i]=f.read(b,out_shape=(len(b),P,P),resampling=Rs.average).astype('f4')
        except Exception as e:r[i]=None;err.append(str(e)[:150])
    return t,r
err=[]
with cf.ThreadPoolExecutor(16) as ex:
    for (la,lo),(s,d) in ex.map(one,[(a,b) for a in range(Y0,Y1) for b in range(X0,X1)]):
        j=(Y1-1-la)*P;i=(lo-X0)*P
        if s is not None:S[:,j:j+P,i:i+P]=s;ok[0]+=1
        if d is not None:D[j:j+P,i:i+P]=d[0];ok[1]+=1
o=sys.argv[1];np.save(o+'/sat.npy',S);np.save(o+'/dem.npy',D);print(ok,len(err),err[:3],np.percentile(S[S>0],[5,50,95]) if ok[0] else '')
