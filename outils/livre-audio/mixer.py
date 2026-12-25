# Produit fini v2, recette du pilote : musique composée sur le texte et recalée section par section,
# niveau constant sous la voix (pas d'atténuation quand la voix parle), effets du pilote.
import json, subprocess, os, re, sys
D = os.path.dirname(os.path.abspath(__file__)); SR = 44100
def run(*a): subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error',*a], check=True)
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
def lufs(f):
    e=subprocess.run(['ffmpeg','-nostdin','-i',f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
LUM, GRA = f'{D}/PSFX-lumiere.mp3', f'{D}/PSFX-grave.mp3'
X = 1.5   # fondu enchaîné entre sections (s)

def recaler(musique, ancres, total, sortie, gain_db):
    """ancres : [(temps musique, temps voix)] ; chaque section de musique est étirée (±15 %) ou coupée
    pour que chaque moment musical tombe sur la phrase correspondante, puis posée à l'échantillon près."""
    import numpy as np
    md = dur(musique); N = int(round(total*SR)); acc = np.zeros((N,2), dtype=np.float64)
    for i in range(len(ancres)-1):
        (m0,v0),(m1,v1) = ancres[i], ancres[i+1]
        L = v1 - v0; r = max(0.87, min(1.15, (m1-m0)/L))
        dernier = i == len(ancres)-2
        fin = min(md, m0 + (L + (0 if dernier else X)) * r)
        out_len = (fin-m0)/r; fo = 3.5 if dernier else X
        ch = f"atrim={m0:.3f}:{fin:.3f},asetpts=PTS-STARTPTS,atempo={r:.4f}"
        if i: ch += f",afade=t=in:d={X}:curve=qsin"
        ch += f",afade=t=out:st={max(0,out_len-fo):.3f}:d={fo}:curve=qsin"
        y = np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',musique,'-af',ch,'-ac','2','-ar',str(SR),'-f','f64le','-'],
                          capture_output=True, check=True).stdout, dtype=np.float64).reshape(-1,2)
        o = int(round(v0*SR)); n = min(len(y), N-o)
        if n > 0: acc[o:o+n] += y[:n]
        print(f'  section {i}: musique {m0:6.1f}-{m1:6.1f}  voix {v0:6.1f}-{v1:6.1f}  tempo x{r:.2f}' + ('  (coupe)' if (m1-m0)/L > 1.15 else ''))
    acc *= 10**(gain_db/20)
    subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error','-f','f64le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_s24le',sortie],
                   input=acc.astype(np.float64).tobytes(), check=True)

def mixer(voix_wav, musique_wav, effets, total, sortie, titre, retard_voix=0.0):
    inp=['-i',voix_wav,'-i',musique_wav]; d=int(retard_voix*1000)
    fc=[f"[0:a]adelay={d}|{d},apad=whole_dur={total},aformat=channel_layouts=stereo[v]", f"[1:a]apad=whole_dur={total}[m]"]; noms=['[v]','[m]']
    for i,(f,at) in enumerate(effets):
        g=-39.5-lufs(f); inp+=['-i',f]; fd=dur(f); a=int(max(0,at)*1000)
        fc.append(f"[{i+2}:a]volume={g:.2f}dB,afade=t=in:d=1,afade=t=out:st={fd-3:.2f}:d=3,adelay={a}|{a},apad=whole_dur={total}[e{i}]"); noms.append(f'[e{i}]')
    fc.append(''.join(noms)+f"amix=inputs={len(noms)}:normalize=0,atrim=0:{total}[o]")
    tmp=sortie+'.wav'
    run(*inp,'-filter_complex',';'.join(fc),'-map','[o]','-ar',str(SR),'-c:a','pcm_s24le',tmp)
    g=-16-lufs(tmp)
    run('-i',tmp,'-af',f'volume={g:.2f}dB,alimiter=limit=0.84:attack=5:release=60:level=disabled','-ar',str(SR),'-b:a','192k',
        '-metadata',f'title={titre}','-metadata','artist=Jack Brunet','-metadata','album=RHEMA · 365 révélations bibliques',sortie)
    os.remove(tmp); print(os.path.basename(sortie), round(dur(sortie),1),'s', round(lufs(sortie),1),'LUFS')

def niveau_pilote(musique):   # même niveau de musique que le pilote : -31,6 LUFS intégrés
    return -31.6 - lufs(musique)

M = json.load(open(f'{D}/marques2.json'))
def t(jour, seg, bord=1): return [x for x in M[jour] if x[0]==seg][0][bord]
quoi = sys.argv[1:] or ['J1','J7','INTRO']
if 'J1' in quoi:
    print('Jour 1 — musique du pilote recalée')
    deb = t('J1','L1A-00',1) - 0.6; amen = t('J1','J1-11',2)
    A = [(0,deb),(75,t('J1','L2A-00',1)-0.5),(109,t('J1','L2B-00',1)-0.5),(126,t('J1','L2C-01',1)-0.5),(148,t('J1','G1-03',1)-0.5),
         (178,t('J1','G1-04',1)-0.5),(215,t('J1','J1-06',1)-0.5),(263,t('J1','J1-09',1)-0.5),(287,t('J1','J1-10',1)-0.5),(318,amen+3.0),(326,amen+11.0)]
    total = amen + 11.0
    recaler(f'{D}/pilote/pilote-musique-J1.mp3', A, total, f'{D}/M2-J1.wav', -17.5)
    eff=[(LUM,t('J1','L1A-00',1)-4),(LUM,t('J1','G1-03',2)-2.5),(LUM,t('J1','G1-05',2)-0.1),(GRA,t('J1','J1-10',1)-4)]
    mixer(f'{D}/V2-J1.wav', f'{D}/M2-J1.wav', eff, total, f'{D}/RHEMA-Jour-001-La-voix-que-tu-choisis.mp3', 'Jour 1 · La voix que tu choisis')
if 'J7' in quoi and os.path.exists(f'{D}/M7-brut.mp3'):
    print('Jour 7 — musique composée sur le minutage')
    deb = t('J7','K7A-00',1) - 0.6; amen = t('J7','J7-10',2); md = dur(f'{D}/M7-brut.mp3')
    A = [(0,deb),(md, deb+md)]
    total = deb + md
    recaler(f'{D}/M7-niv.wav', A, total, f'{D}/M2-J7.wav', niveau_pilote(f'{D}/M7-niv.wav'))
    eff=[(LUM,t('J7','K7A-00',1)-4),(LUM,t('J7','L7E-01',2)-2.5),(LUM,t('J7','G7-04',2)-0.1),(GRA,t('J7','J1-10',1)-4)]
    mixer(f'{D}/V2-J7.wav', f'{D}/M2-J7.wav', eff, total, f'{D}/RHEMA-Jour-007-Tetelestai.mp3', 'Jour 7 · Tetelestai')
if 'INTRO' in quoi and os.path.exists(f'{D}/MI-brut.mp3'):
    print('Introduction — musique composée sur le minutage')
    md = dur(f'{D}/MI-brut.mp3'); total = md
    recaler(f'{D}/MI-brut.mp3', [(0,0),(md,md)], total, f'{D}/M2-INTRO.wav', niveau_pilote(f'{D}/MI-brut.mp3')+2.5)
    fin_voix = 2.0 + t('INTRO','KIC-01',2)
    mixer(f'{D}/V2-INTRO.wav', f'{D}/M2-INTRO.wav', [(LUM, fin_voix-3.2)], total, f'{D}/RHEMA-00-Introduction.mp3', 'Introduction', retard_voix=2.0)
