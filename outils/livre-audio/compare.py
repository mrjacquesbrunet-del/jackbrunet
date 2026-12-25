import subprocess,re,sys,statistics
def momentary(f):
    e=subprocess.run(['ffmpeg','-nostdin','-i',f,'-af','ebur128=metadata=1,ametadata=print:key=lavfi.r128.M','-f','null','-'],capture_output=True,text=True).stderr
    t=[float(x) for x in re.findall(r'pts_time:([\d.]+)',e)];m=[float(x) for x in re.findall(r'lavfi\.r128\.M=(-?[\d.inf]+)',e) if x!='-inf']
    I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1]);return list(zip(t,m)),I
for f in sys.argv[1:]:
    tm,I=momentary(f)
    # passages « musique seule » : au moins 4 s sous I-9 dB
    runs=[];cur=[]
    for t,m in tm:
        if m< I-9: cur.append((t,m))
        else:
            if cur and cur[-1][0]-cur[0][0]>=4: runs.append(cur)
            cur=[]
    if cur and cur[-1][0]-cur[0][0]>=4: runs.append(cur)
    vals=[m for r in runs for t,m in r if t>20]
    spk=[m for t,m in tm if m>=I-6]
    print(f.split('/')[-1][:60], f'| global {I} LUFS | voix (médiane) {statistics.median(spk):.1f} | musique seule (médiane) {statistics.median(vals):.1f} | écart voix-musique {statistics.median(spk)-statistics.median(vals):.1f} dB | {len(runs)} passages')
