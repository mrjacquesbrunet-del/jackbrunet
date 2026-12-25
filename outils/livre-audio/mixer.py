# Produit fini RHEMA : voix assemblée + musique + sound design, recette du pilote.
import json, subprocess, os, re
D = os.path.dirname(os.path.abspath(__file__)); SR = 44100
segs = json.load(open(D + '/segments.json'))
LUM, GRA = f'{D}/LUM-02.mp3', f'{D}/GRA-01.mp3'
STUDIO = ("highpass=f=75,equalizer=f=220:t=q:w=1.0:g=-1.5,equalizer=f=3000:t=q:w=1.4:g=1.5,"
          "equalizer=f=10500:t=q:w=1.0:g=1,deesser=i=0.35,"
          "acompressor=threshold=-21dB:ratio=2.6:attack=8:release=140:makeup=2.5,"
          "aecho=0.88:0.55:24|41|63:0.06|0.045|0.03")

def run(*a): subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', *a], check=True)
def dur(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
def lufs(f):
    e = subprocess.run(['ffmpeg', '-nostdin', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])

def voix(fichiers, silences, sortie):
    """Assemble les segments (silences du pilote), traitement studio, -16 LUFS. Renvoie les repères (début, fin)."""
    inp, fc, t, marques = [], [], 0, []
    for k, (f, sil) in enumerate(zip(fichiers, silences)):
        w = f'{D}/tmp-{os.path.basename(f)}.wav'
        run('-i', f, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse', '-ar', str(SR), '-ac', '1', w)
        d = dur(w); marques.append((t, t + d)); t += d + (sil if k < len(fichiers) - 1 else 0)
        inp += ['-i', w]; fc.append(f"[{k}:a]apad=pad_dur={0 if k == len(fichiers) - 1 else sil}[p{k}]")
    fc.append(''.join(f'[p{k}]' for k in range(len(fichiers))) + f"concat=n={len(fichiers)}:v=0:a=1,{STUDIO},loudnorm=I=-16:TP=-1.5:LRA=10[o]")
    run(*inp, '-filter_complex', ';'.join(fc), '-map', '[o]', '-ar', str(SR), sortie)
    return marques

def mix(voix_wav, musique, sortie, titre, debut_voix=0.0, debut_musique=0.0, fin_voix=None,
        niveau_musique=-31, effets=(), tenue=3.0, fondu=3.5, fondu_entree=1.5):
    """effets : (fichier, instant, fondu_entree, debut_fondu_sortie, duree_fondu_sortie)"""
    fin_voix = (fin_voix if fin_voix is not None else dur(voix_wav)) + debut_voix
    total = fin_voix + tenue + fondu
    gm = niveau_musique - lufs(musique)
    lm = total - debut_musique
    inp = ['-i', voix_wav, '-i', musique]
    fc = [f"[0:a]adelay={int(debut_voix*1000)}|{int(debut_voix*1000)},apad=whole_dur={total}[v]",
          f"[1:a]atrim=0:{lm},volume={gm}dB,afade=t=in:d={fondu_entree},afade=t=out:st={lm-fondu}:d={fondu},adelay={int(debut_musique*1000)}|{int(debut_musique*1000)},apad=whole_dur={total}[m]"]
    noms = ['[v]', '[m]']
    for i, (f, at, fi, fos, fod) in enumerate(effets):
        g = -39.5 - lufs(f); inp += ['-i', f]
        fc.append(f"[{i+2}:a]volume={g}dB,afade=t=in:d={fi},afade=t=out:st={fos}:d={fod},adelay={int(at*1000)}|{int(at*1000)},apad=whole_dur={total}[e{i}]")
        noms.append(f'[e{i}]')
    fc.append(''.join(noms) + f"amix=inputs={len(noms)}:normalize=0:duration=longest,atrim=0:{total}[o]")
    tmp = sortie + '.wav'
    run(*inp, '-filter_complex', ';'.join(fc), '-map', '[o]', '-ar', str(SR), '-c:a', 'pcm_s24le', tmp)
    # Niveau final linéaire (comme le pilote) : gain fixe vers -16 LUFS + limiteur, sans compresser les silences
    g = -16 - lufs(tmp)
    run('-i', tmp, '-af', f'volume={g}dB,alimiter=limit=0.84:attack=5:release=60:level=disabled', '-ar', str(SR), '-b:a', '192k',
        '-metadata', f'title={titre}', '-metadata', 'artist=Jack Brunet', '-metadata', 'album=RHEMA · 365 révélations bibliques', sortie)
    os.remove(tmp)
    print(os.path.basename(sortie), round(dur(sortie), 1), 's', round(lufs(sortie), 1), 'LUFS')

def jour(j, prefixe_narratif, n_narratif, musique, sortie, titre):
    fich = []
    for i, s in enumerate(segs[j]):
        f = f'{D}/{prefixe_narratif}-{i:02d}.mp3' if i < n_narratif else f'{D}/J{j}-{i:02d}.mp3'
        if not os.path.exists(f): f = f'{D}/J1-10.mp3'          # intro prière commune
        fich.append(f)
    v = f'{D}/voix-{prefixe_narratif}.wav'
    m = voix(fich, [s['silence_apres'] for s in segs[j]], v)
    roles = [s['role'] for s in segs[j]]
    med = [i for i, r in enumerate(roles) if r.startswith('méditation')]
    inc = roles.index('incarne'); ip = roles.index('intro prière')
    deb_med, fin_med = m[med[0]][0], m[med[-1]][1]
    effets = [(LUM, max(0, deb_med - 4), 1.5, 3.2, 1.8),
              (LUM, fin_med - 2.5, 1.5, 3.4, 1.6),
              (LUM, m[inc][1] - 0.1, 1.5, 3.2, 1.8),
              (GRA, m[ip][0] - 4, 2.0, 4.5, 3.0)]
    mix(v, musique, f'{D}/{sortie}', titre, debut_musique=deb_med - 0.6, fin_voix=m[-1][1], niveau_musique=NIV[j], effets=effets)

NIV={'1':-34.2,'7':-32.3}
jour('1', 'N1', 6, f'{D}/MUS-00.mp3', 'RHEMA-Jour-001-La-voix-que-tu-choisis-FINI-voix-narrative.mp3', 'Jour 1 · La voix que tu choisis')
jour('7', 'N7', 5, f'{D}/MUS-01.mp3', 'RHEMA-Jour-007-Tetelestai-FINI-voix-narrative.mp3', 'Jour 7 · Tetelestai')
# Introduction : voix décalée de 2 s, musique dès le début, lumière sur « Bienvenue dans RHEMA »
v = f'{D}/voix-intro.wav'; m = voix([f'{D}/NINTRO-00.mp3'], [0], v)
mix(v, f'{D}/MUS-02.mp3', f'{D}/RHEMA-00-Introduction-FINI-voix-narrative.mp3', 'Introduction', debut_voix=2.0,
    niveau_musique=-31, effets=[(LUM, 2.0 + m[0][1] - 3.2, 1.2, 3.4, 1.6)])
# Préface : voix de Josy décalée de 2,5 s, musique dès le début, lumière à l'ouverture et avant la dernière phrase
v = f'{D}/voix-preface.wav'; m = voix([f'{D}/PREFACE-0{i}.mp3' for i in range(3)], [1.2, 1.2, 0], v)
mix(v, f'{D}/MUS-03.mp3', f'{D}/RHEMA-Preface-par-Josy-Brunet-FINI.mp3', 'Préface · Josy Brunet', debut_voix=2.5,
    niveau_musique=-33, effets=[(LUM, 0.3, 1.2, 3.2, 1.8), (LUM, 2.5 + m[-1][1] - 9, 1.5, 3.4, 1.6)])
