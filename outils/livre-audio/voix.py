# Assemblage voix v2 : segments calmes, silences du pilote, chaîne studio + égalisation calée sur le pilote
import json, subprocess, os, re, sys, numpy as np
D = os.path.dirname(os.path.abspath(__file__)); SR = 44100
def run(*a): subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error',*a], check=True)
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
STUDIO=("highpass=f=75,equalizer=f=220:t=q:w=1.0:g=-1.5,equalizer=f=3000:t=q:w=1.4:g=1.5,"
        "equalizer=f=10500:t=q:w=1.0:g=1,deesser=i=0.35,"
        "acompressor=threshold=-21dB:ratio=2.6:attack=8:release=140:makeup=2.5,"
        "aecho=0.88:0.55:24|41|63:0.06|0.045|0.03")
BANDES=[(140,80,200),(350,200,500),(700,500,1000),(1400,1000,2000),(2800,2000,4000),(5600,4000,8000),(10000,8000,14000)]
def spectre(f, ss=0, t=None):
    a=['ffmpeg','-nostdin','-ss',str(ss)]+(['-t',str(t)] if t else [])+['-i',f,'-ac','1','-ar','44100','-f','f32le','-']
    x=np.frombuffer(subprocess.run(a,capture_output=True).stdout,dtype=np.float32)
    n=4096;w=np.hanning(n);acc=np.zeros(n//2+1);k=0
    for i in range(0,len(x)-n,n//2):
        fr=x[i:i+n]
        if np.sqrt(np.mean(fr**2))<0.03: continue   # trames de voix seulement
        acc+=np.abs(np.fft.rfft(fr*w))**2;k+=1
    fq=np.fft.rfftfreq(n,1/44100);acc/=max(k,1)
    e=np.array([10*np.log10(acc[(fq>=a)&(fq<b)].sum()+1e-12) for _,a,b in BANDES]); return e-e.mean()
def voix(liste, sortie, eq=''):
    inp,fc,t,marques=[],[],0,[]
    for k,(f,sil) in enumerate(liste):
        w=f'{D}/tmp2-{k}.wav'
        run('-i',f'{D}/{f}.mp3','-af','silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse','-ar',str(SR),'-ac','1',w)
        d=dur(w); marques.append((f,round(t,2),round(t+d,2))); t+=d+(sil if k<len(liste)-1 else 0)
        inp+=['-i',w]; fc.append(f"[{k}:a]apad=pad_dur={0 if k==len(liste)-1 else sil}[p{k}]")
    chaine=STUDIO+(','+eq if eq else '')
    fc.append(''.join(f'[p{k}]' for k in range(len(liste)))+f"concat=n={len(liste)}:v=0:a=1,{chaine},loudnorm=I=-16:TP=-1.5:LRA=10[o]")
    run(*inp,'-filter_complex',';'.join(fc),'-map','[o]','-ar',str(SR),sortie)
    for k in range(len(liste)): os.remove(f'{D}/tmp2-{k}.wav')
    return marques
J1=[('G1-00',1.6),('L1A-00',0.7),('L1B-00',0.7),('L1C-00',0.7),('L1D-01',1.0),('L2A-00',0.7),('L2B-00',0.8),('L2C-01',1.0),('G1-03',1.8),
    ('G1-04',0.7),('G1-05',2.5),('J1-06',3),('J1-07',8),('J1-08',8),('J1-09',5),('J1-10',1.2),('J1-11',0)]
J7=[('G7-00',1.6),('K7A-00',0.7),('K7B-00',0.7),('K7C-01',1.0),('L7D-00',0.7),('L7E-01',1.8),('G7-03',0.7),('G7-04',2.5),
    ('J7-05',3),('J7-06',8),('J7-07',8),('CL-01',5),('J1-10',1.2),('J7-10',0)]
INTRO=[('KIA-00',1.0),('KIB-01',1.0),('KIC-01',0)]
if __name__=='__main__':
    eq=''
    if len(sys.argv)>1 and sys.argv[1]=='eq':
        eq=open(f'{D}/eq-pilote.txt').read().strip()
    m={}
    for nom,l in (('J1',J1),('J7',J7),('INTRO',INTRO)):
        m[nom]=voix(l,f'{D}/V2-{nom}.wav',eq)
    json.dump(m,open(f'{D}/marques2.json','w'),indent=1)
    for nom in m: print(nom, m[nom][-1][2], 's')
