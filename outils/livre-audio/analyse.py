# Profil de narration d'une prise : hauteur, expressivité, souffle (chuchotement), débit, niveau brut.
import subprocess, numpy as np, sys, re, json, os
SR=16000
def load(f,ss=0,t=None):
    a=['ffmpeg','-nostdin','-ss',str(ss)]+(['-t',str(t)] if t else [])+['-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(a,capture_output=True).stdout,dtype=np.float32)
def lufs(f):
    e=subprocess.run(['ffmpeg','-nostdin','-i',f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
def profil(f, ss=0, t=None, nchar=None):
    x=load(f,ss,t); n=640; h=320; w=np.hanning(n)
    f0=[]; cpp=[]; hf=[]; lv=[]; voiced=[]
    for i in range(0,len(x)-n,h):
        fr=x[i:i+n]-np.mean(x[i:i+n]); e=np.sqrt(np.mean(fr**2)); lv.append(20*np.log10(e+1e-9))
    lv=np.array(lv); seuil=np.percentile(lv,95)-25
    for k,i in enumerate(range(0,len(x)-n,h)):
        if lv[k]<seuil: continue
        fr=(x[i:i+n]-np.mean(x[i:i+n]))
        ac=np.correlate(fr,fr,'full')[n-1:]; ac/=ac[0]+1e-12
        lo,hi=int(SR/300),int(SR/70); j=lo+np.argmax(ac[lo:hi]); v=ac[j]>0.45
        voiced.append(v)
        if v: f0.append(SR/j)
        S=np.abs(np.fft.rfft(fr*w))+1e-9; fq=np.fft.rfftfreq(n,1/SR)
        hf.append(10*np.log10(np.sum(S[(fq>4000)&(fq<7500)]**2)/np.sum(S[(fq>100)&(fq<1000)]**2)))
        if v:
            c=np.abs(np.fft.irfft(20*np.log10(S))); q=np.arange(len(c))
            a,b=int(SR/300),int(SR/70); pk=a+np.argmax(c[a:b])
            reg=np.polyfit(q[a:b],c[a:b],1); cpp.append(c[pk]-np.polyval(reg,pk))
    f0=np.array(f0); st=12*np.log2(f0/np.median(f0))
    parole=len(voiced)*h/SR
    r={'f0':round(float(np.median(f0))),'expr':round(float(np.percentile(st,90)-np.percentile(st,10)),1),
       'voisé':round(100*np.mean(voiced)),'souffle':round(float(np.median(hf)),1),'cpp':round(float(np.median(cpp)),2),
       'lufs':round(lufs(f),1) if ss==0 and t is None else None}
    if nchar: r['car/s']=round(nchar/parole,1)
    return r
if __name__=='__main__':
    for spec in sys.argv[1:]:
        f,*rest=spec.split(':'); ss=float(rest[0]) if rest else 0; t=float(rest[1]) if len(rest)>1 else None
        print(f"{os.path.basename(f)[:30]:30s}", profil(f,ss,t))
