# Lit un fichier de statut ElevenLabs et télécharge les générations terminées, nommées d'après sessions.json
import json,sys,subprocess,re,os
st=json.load(open(sys.argv[1]));D=os.path.dirname(os.path.abspath(__file__))
ses=json.load(open(D+'/sessions.json'));noms={}
for k in ('J1','J7','INTRO','PREFACE'):
    for i,s in enumerate(ses[k]): noms.setdefault(s,f'{k}-{i:02d}')
links={l['generation_id']:l['fallback_download_url'] for l in st.get('generation_links',[])}
print('statuts',st.get('status_counts'),'échecs',[f.get('error_message') for f in st.get('failures',[])])
for g in st.get('generations',[]):
    if g['status']!='completed': print('pas fini',g['id'],g['status'],g.get('error_message','')); continue
    sess=re.search(r'content_generation/([^/]+)/',links.get(g['id'],'')).group(1)
    nom=noms.get(sess,sess)
    if nom.startswith('INTRO'): nom=f"INTRO-prise{ses['INTRO'].index(sess)+1}"
    out=f'{D}/{nom}.mp3'
    if not os.path.exists(out):
        subprocess.run(['curl','-sS','-f','-o',out,links[g['id']]],check=True)
    print(nom, g.get('duration_secs'), round(g['price']['credits']))
