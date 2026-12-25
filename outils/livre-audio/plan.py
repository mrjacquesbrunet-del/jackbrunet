# Plan de génération des jours : textes préparés (textes.json) tels quels, balises de voix ajoutées.
import json, re, sys
T=json.load(open('../livre/textes.json'))
NARR=('[gently] [warmly] ','[warmly] ',0.85)     # narration : posée, racontée, pas chuchotée
def phrases(t): return [p for p in re.split(r'(?<=[.?…!»])\s+(?=[«A-ZÀÂÉÈÊÎÔÙÇ])',t.strip()) if p]
def baliser(t, tete, rappel, tous=220):
    # rappel de la balise toutes les ~220 caractères, à une fin de phrase, jamais à l'intérieur d'une citation
    out=[]; ouvert=0; depuis=0
    for i,p in enumerate(phrases(t)):
        if i and depuis>=tous and ouvert==0: out.append(rappel.strip()); depuis=0
        out.append(p); ouvert+=p.count('«')-p.count('»'); depuis+=len(p)
    return tete+' '.join(out)
BONS=("Peut-être","Mais ","Alors","Car ","Parce","Ce que","Et regarde","Et puis","Voilà","Applique","Le vrai","Le secret","La maturité")
def couper(p, maxi):
    ph=phrases(p); n=-(-len(p)//maxi); cible=len(p)/n; res=[]
    while ph and sum(len(x)+1 for x in ph)>maxi:
        pos=0; best=None
        for i in range(1,len(ph)):
            pos+=len(ph[i-1])+1
            if pos>maxi: break
            sc=abs(pos-cible)
            if ph[i].startswith(BONS): sc-=90
            if ph[i].startswith('À ') or ph[i].split()[0]==ph[i-1].split()[0]: sc+=150
            if best is None or sc<best[0]: best=(sc,i)
        i=best[1]; res.append(' '.join(ph[:i])); ph=ph[i:]
    if ph: res.append(' '.join(ph))
    return res
def blocs(med, maxi=480):
    pars=[p.strip() for p in med.split('\n\n') if p.strip()]
    morceaux=[]
    for p in pars: morceaux+= [p] if len(p)<=520 else couper(p,maxi)
    res=[]
    for m in morceaux:
        if res and len(res[-1])+len(m)<=maxi: res[-1]+=' '+m
        else: res.append(m)
    return res
plan={}
for j in [2,3,4,5,6,8,9,10]:
    d=T[j]; S={lab:txt for lab,txt,_ in d['s']}; k=f'D{j:02d}'
    vr=S['Verset et référence']; i=vr.rindex('»')+1
    segs=[{'cle':k+'-A','role':'accueil+verset','sil':1.6,'stab':0.85,'n':1,
           'prompt':baliser(S['Accueil'],*NARR[:2])+' [pause] [slowly] [reading aloud] '+vr[:i].strip()+' [gently] '+vr[i:].strip()}]
    mb=blocs(S['Méditation du livre'])
    for n,b in enumerate(mb,1):
        segs.append({'cle':f'{k}-M{n}','role':f'méditation {n}/{len(mb)}','sil':1.8 if n==len(mb) else 0.8,'stab':0.85,'n':2,'prompt':baliser(b,*NARR[:2])})
    segs+=[{'cle':k+'-T','role':'transition','sil':0.7,'stab':0.85,'n':1,'prompt':baliser(S['Transition'],*NARR[:2])},
           {'cle':k+'-I','role':'incarne','sil':2.5,'stab':0.85,'n':2,'prompt':baliser(S['Incarne la révélation (livre)'],*NARR[:2])},
           {'cle':k+'-V','role':'invitation','sil':3,'stab':0.65,'n':1,'prompt':'[gently] [slowly] '+S['Invitation']},
           {'cle':k+'-Q1','role':'question 1','sil':8,'stab':0.65,'n':1,'prompt':'[gently] '+S['Question 1']},
           {'cle':k+'-Q2','role':'question 2','sil':8,'stab':0.65,'n':1,'prompt':'[gently] '+S['Question 2']},
           {'cle':k+'-C','role':'clôture','sil':5,'stab':0.85,'n':1,'prompt':baliser(S['Clôture'],'[gently] ','[gently] ')},
           {'cle':'J1-10','role':'intro prière (reprise)','sil':1.2,'stab':None,'n':0,'prompt':S['Intro prière']},
           {'cle':k+'-P','role':'prière','sil':0,'stab':0.65,'n':2,'prompt':baliser(S['Prière'],'[gently] [prayerful] ','[gently] ')}]
    plan[j]={'titre':d['t'],'ref':d['r'],'segments':segs}
json.dump(plan,open('plan.json','w'),ensure_ascii=False,indent=1)
tot=0
for j,p in plan.items():
    c=sum(len(s['prompt'])*s['n'] for s in p['segments']); tot+=c
    print(j,p['titre'],'| blocs méditation',[len(s['prompt']) for s in p['segments'] if '-M' in s['cle']],'| car. à générer',c)
    if '!' in ''.join(s['prompt'] for s in p['segments']): print('   contient !')
print('total caractères',tot)
