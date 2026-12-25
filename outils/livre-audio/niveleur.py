# Niveleur lent pour la musique : remonte les passages très clairsemés (piano seul) pour que la musique
# reste audible sous la voix comme dans le pilote, sans toucher à la fin naturelle du morceau.
import sys, subprocess, numpy as np
src, dst, fin_hold = sys.argv[1], sys.argv[2], float(sys.argv[3])
SR=44100
x=np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-i',src,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,dtype=np.float32).reshape(-1,2).copy()
m=x.mean(1); hop=SR//2; w=SR*6
t=np.arange(0,len(m),hop)
env=np.array([10*np.log10(np.mean(m[max(0,i-w//2):i+w//2]**2)+1e-12) for i in t])
corps=np.percentile(env,70)
g=np.clip(0.8*(corps-env),-2,12)
g[t/SR>=fin_hold]=g[np.searchsorted(t/SR,fin_hold)-1]   # on garde la décroissance finale telle quelle
k=np.ones(5)/5; g=np.convolve(np.pad(g,2,mode='edge'),k,mode='valid')   # lissage ~2,5 s
gain=10**(np.interp(np.arange(len(m)),t,g)/20)
y=x*gain[:,None]
p=np.abs(y).max()
if p>0.97: y*=0.97/p
subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-',dst],input=y.astype(np.float32).tobytes(),check=True)
print('corps',round(corps,1),'dB; gain min/max',round(g.min(),1),round(g.max(),1))
