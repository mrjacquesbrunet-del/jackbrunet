# Assemble les segments d'un jour avec les silences du pilote, puis traitement studio et niveau -16 LUFS.
import json,subprocess,os
D=os.path.dirname(os.path.abspath(__file__));SR=44100
segs=json.load(open(D+'/segments.json'))
STUDIO=("highpass=f=75,equalizer=f=220:t=q:w=1.0:g=-1.5,equalizer=f=3000:t=q:w=1.4:g=1.5,"
        "equalizer=f=10500:t=q:w=1.0:g=1,deesser=i=0.35,"
        "acompressor=threshold=-21dB:ratio=2.6:attack=8:release=140:makeup=2.5,"
        "aecho=0.88:0.55:24|41|63:0.06|0.045|0.03")
def run(*a): subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error',*a],check=True)
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
def nettoie(src,dst):
    run('-i',src,'-af','silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse','-ar',str(SR),'-ac','1',dst)
def assemble(fichiers,silences,sortie,titre):
    parts=[];inp=[];fc=[];t=0;marques=[]
    for k,(f,sil) in enumerate(zip(fichiers,silences)):
        w=f'{D}/tmp-{os.path.basename(f)}.wav';nettoie(f,w);d=dur(w)
        marques.append((round(t,2),round(t+d,2)));t+=d+(sil if k<len(fichiers)-1 else 0)
        inp+=['-i',w];fc.append(f"[{k}:a]apad=pad_dur={0 if k==len(fichiers)-1 else sil}[p{k}]")
    fc.append(''.join(f'[p{k}]' for k in range(len(fichiers)))+f"concat=n={len(fichiers)}:v=0:a=1,{STUDIO},loudnorm=I=-16:TP=-1.5:LRA=10[o]")
    run(*inp,'-filter_complex',';'.join(fc),'-map','[o]','-ar',str(SR),'-b:a','192k','-metadata',f'title={titre}','-metadata','artist=Jack Brunet',sortie)
    print(os.path.basename(sortie),round(dur(sortie),1),'s')
    return marques
out={}
for j,nom,titre in (('1','RHEMA-Jour-001-La-voix-que-tu-choisis-voix-Jack-Brnt-Top.mp3','Jour 1 · La voix que tu choisis'),('7','RHEMA-Jour-007-Tetelestai-voix-Jack-Brnt-Top.mp3','Jour 7 · Tetelestai')):
    fich=[]
    for i,s in enumerate(segs[j]):
        f=f'{D}/J{j}-{i:02d}.mp3'
        if not os.path.exists(f): f=f'{D}/J1-10.mp3'   # intro prière commune
        fich.append(f)
    out[j]=assemble(fich,[s['silence_apres'] for s in segs[j]],f'{D}/{nom}',titre)
for p in (1,2): assemble([f'{D}/INTRO-prise{p}.mp3'],[0],f'{D}/RHEMA-00-Introduction-voix-Jack-Brnt-Top-prise-{p}.mp3','Introduction')
assemble([f'{D}/PREFACE-0{i}.mp3' for i in range(3)],[1.2,1.2,0],f'{D}/RHEMA-Preface-par-Josy-Brunet.mp3','Préface · Josy Brunet')
json.dump(out,open(D+'/marques.json','w'),indent=1)
