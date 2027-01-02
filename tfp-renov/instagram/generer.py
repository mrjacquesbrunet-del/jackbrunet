# Génère les carrousels Instagram (1080 x 1350) : python3 generer.py puis node capturer.js
import html
A='../assets/img/'
ARW='<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
TEL='<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>'
def cover(t,s,img): return f'<div class="s cover"><img src="{A}{img}"><div class="ov"></div><div class="in"><h1>{t}</h1><p>{s}</p><span class="go">Faites glisser {ARW}</span></div>'
def photo(tag,t,x,img): return f'<div class="s photo"><img src="{A}{img}"><div class="pan"><span class="tag">{tag}</span><h2>{t}</h2><p>{x}</p></div>'
def duo(tag,a,b): return f'<div class="s duo"><span class="tag top">{tag}</span>'+''.join(f'<figure><img src="{A}{i}"><figcaption>{c}</figcaption></figure>' for i,c in (a,b))
def ba(t,av,ap): return f'<div class="s duo ba"><span class="tag top">{t}</span><figure><img src="{A}{av}"><figcaption>Avant</figcaption></figure><figure><img src="{A}{ap}"><figcaption class="r">Après</figcaption></figure>'
def step(n,t,x): return f'<div class="s step"><b>{n}</b><h2>{t}</h2><p>{x}</p>'
def quote(x,n): return f'<div class="s quote"><i>★★★★★</i><blockquote>{x}</blockquote><cite>{n}, avis Google</cite>'
def stat(n,x): return f'<div class="s stat"><b>{n}</b><p>{x}</p>'
def liste(tag,t,items): return f'<div class="s liste"><span class="tag">{tag}</span><h2>{t}</h2><ul>'+''.join(f'<li>{i}</li>' for i in items)+'</ul>'
def cta(t='Un projet de rénovation&nbsp;?'): return f'<div class="s cta"><h1>{t}</h1><p>Nous venons voir, nous chiffrons, vous décidez. L’étude et le devis sont gratuits.</p><span class="num">{TEL}09 83 32 21 22</span><span class="num">{TEL}06 04 09 43 26</span><p class="sm"><strong>5/5</strong> sur 28 avis Google<br>Pyrénées-Orientales et Aude<br>tfprenov.fr</p>'
C={
'1-avant-apres':[cover('Avant, après.','Trois chantiers, en photos.','ba-couverture-apres.jpg'),
  ba('Couverture refaite','ba-couverture-avant.jpg','ba-couverture-apres.jpg'),
  ba('Cour et murs','ba-cour-avant.jpg','ba-cour-apres.jpg'),
  photo('Façade','Ravalement de façade','À gauche, l’échafaudage. À droite, la façade terminée.','r-enduit.jpg'),cta()],
'2-sept-metiers':[cover('Sept métiers, une seule entreprise.','Du toit au sol, nous faisons tout nous-mêmes.','accueil-facade.jpg'),
  duo('Extérieur',('r-couverture.jpg','Toiture et charpente'),('r-facade-grise.jpg','Façade')),
  duo('Gros œuvre et cloisons',('r-maconnerie.jpg','Maçonnerie'),('duo-interieur.jpg','Plâtrerie et isolation')),
  duo('Finitions',('r-sols.jpg','Sols et carrelage'),('r-peinture.jpg','Peinture')),
  photo('Intérieur','Cuisine et salle de bain','Plomberie, électricité, revêtements et meubles : un seul devis.','r-sdb.jpg'),
  cta('Un seul interlocuteur pour tous vos travaux.')],
'3-deroulement':[cover('Comment se passe un chantier avec nous&nbsp;?','Quatre étapes, sans surprise.','duo-exterieur.jpg'),
  step(1,'Visite et diagnostic','Nous venons sur place et étudions votre projet. Vous savez ce qui est prioritaire.'),
  step(2,'Devis détaillé','Les travaux prévus et leur coût, poste par poste. Gratuit et sans engagement.'),
  step(3,'Chantier','Vous avez un seul interlocuteur, joignable du lundi au samedi de 7&nbsp;h à 19&nbsp;h.'),
  step(4,'Réception','Nous faisons le tour des travaux avec vous, point par point. Ils sont couverts par la garantie décennale.'),
  cta('On commence par la visite&nbsp;?')],
'4-avis':[cover('5/5 sur 28 avis Google.','Ce que disent nos clients.','ba-cour-apres.jpg'),
  quote('Très satisfaite des travaux extérieurs et intérieurs, super équipe, à l’écoute, très réactive, travaux réalisés avec soin, respect des délais.','Marie Rousseau'),
  quote('Entreprise sérieuse, très réactive, intervention rapide et de qualité.','Virginie Fauconnier'),
  quote('Entreprise sérieuse, travail soigné, je recommande.','Patrick Michel'),
  quote('Très satisfaite. Bon travail, équipe au top. Je recommande&nbsp;!','Danièle Vidal'),
  cta('Et si le prochain avis était le vôtre&nbsp;?')],
'5-toiture':[cover('Votre toiture, de la charpente à la dernière tuile.','Six interventions, une seule équipe.','r-couverture.jpg'),
  duo('Refaire',('ba-couverture-apres.jpg','Réfection de couverture'),('r-charpente.jpg','Charpente')),
  duo('Protéger',('r-etancheite.jpg','Zinguerie et étanchéité'),('r-velux.jpg','Fenêtre de toit')),
  duo('Entretenir',('r-mousse.jpg','Démoussage et traitement'),('r-hydrofuge.jpg','Hydrofuge')),
  cta('Une toiture à refaire ou à entretenir&nbsp;?')],
'6-facade':[cover('Une façade qui vieillit&nbsp;?','Nous la nettoyons, la réparons et la refaisons.','r-facade-grise.jpg'),
  photo('Étape 1','Nettoyage et traitement','La façade est nettoyée et traitée avant toute finition.','r-nettoyage-facade.jpg'),
  photo('Étape 2','Enduit, toutes finitions','Réparation du support, puis enduit dans la finition que vous choisissez.','accueil-facade.jpg'),
  photo('Résultat','Avant, après','Ravalement complet d’une maison de ville.','r-facade.jpg'),
  cta('Votre façade mérite un devis gratuit.')],
}
C.update({
'7-chiffres':[cover('TFP Rénov en cinq chiffres.','Ce qui compte avant de nous confier vos travaux.','accueil-facade.jpg'),
  stat('+10 ans','d’expérience dans le bâtiment'),stat('7','métiers, un spécialiste pour chaque'),stat('+100','chantiers déjà réalisés'),
  stat('5/5','sur 28 avis Google'),stat('10 ans','de garantie décennale sur nos travaux'),cta('Parlons de votre projet.')],
'8-neuf-et-renovation':[cover('Neuf ou rénovation&nbsp;?','Nous faisons les deux.','r-charpente.jpg'),
  duo('En neuf',('r-charpente.jpg','Charpente'),('r-maconnerie.jpg','Maçonnerie')),
  duo('En rénovation',('ba-couverture-apres.jpg','Couverture refaite'),('r-sdb.jpg','Salle de bain rénovée')),
  cta('Neuf ou rénovation, le devis est gratuit.')],
'9-interieur':[cover('Refaire son intérieur avec une seule entreprise.','Cloisons, sols, peinture, cuisine, salle de bain.','duo-interieur.jpg'),
  duo('Cloisons et sols',('duo-interieur.jpg','Plaques de plâtre et joints'),('r-sols.jpg','Carrelage')),
  duo('Finitions',('r-peinture.jpg','Peinture intérieure'),('r-cuisine.jpg','Pose de cuisine')),
  photo('Pièces d’eau','Salle de bain','Plomberie, électricité, sanitaires et revêtements, par la même équipe.','r-sdb.jpg'),
  cta('Un intérieur à refaire&nbsp;?')],
'10-zone':[cover('Nous intervenons dans les Pyrénées-Orientales et l’Aude.','Chaque ville, et sa périphérie.','village.jpg'),
  liste('66','Pyrénées-Orientales',['Perpignan','Canet-en-Roussillon','Saint-Estève','Argelès-sur-Mer','Saint-Cyprien','Rivesaltes','Thuir','Céret','Prades']),
  liste('11','Aude',['Narbonne','Carcassonne','Castelnaudary','Lézignan-Corbières','Limoux']),
  cta('Votre commune n’est pas dans la liste&nbsp;? Appelez-nous.')],
})
out=[]
for k,sl in C.items():
    for i,s in enumerate(sl,1):
        out.append(s.replace('<div class="s ',f'<div id="{k}-{i}" class="s ',1)+f'<footer><span class="lg"><img src="{A}logo-tfp-renov.png"></span><span>{i} / {len(sl)}</span></footer></div>')
open('carrousels.html','w',encoding='utf8').write('''<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Sora;src:url(../assets/fonts/sora.woff2);font-weight:100 800}
@font-face{font-family:Titre;src:url(../assets/fonts/instrument-serif.woff2)}
*{box-sizing:border-box;margin:0}body{font-family:Sora;background:#888}
.s{position:relative;width:1080px;height:1350px;overflow:hidden;background:#eef3fb;color:#0b3a86;margin-bottom:20px}
.s>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
h1{font-family:Titre;font-weight:400;font-size:104px;line-height:1.02;letter-spacing:-.01em}
h2{font-size:60px;line-height:1.1;font-weight:700}
p{font-size:38px;line-height:1.4}
svg{width:44px;height:44px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
footer{position:absolute;left:60px;right:60px;bottom:50px;display:flex;justify-content:space-between;align-items:center;font-size:28px;font-weight:600}
.lg{background:#fff;border-radius:20px;padding:12px 20px;display:flex}.lg img{height:62px}
.tag{display:inline-block;background:#e30000;color:#fff;font-size:30px;font-weight:700;padding:12px 26px;border-radius:99px}
.cover{color:#fff}.cover .ov{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,52,128,.15) 0,rgba(0,52,128,.55) 38%,#00449e 78%)}
.cover .in{position:absolute;left:70px;right:70px;bottom:190px}.cover p{margin:28px 0 44px;font-size:42px}
.go{display:inline-flex;align-items:center;gap:18px;background:#e30000;font-size:34px;font-weight:700;padding:20px 34px;border-radius:99px}
.photo>img{height:760px}.pan{position:absolute;left:50px;right:50px;top:690px;background:#fff;border-radius:34px;border-left:12px solid #e30000;padding:48px 50px;box-shadow:0 20px 50px rgba(0,52,128,.15)}
.pan h2{margin:24px 0 16px}.pan p{color:#4f5a75}
.duo{padding:150px 50px 0;display:flex;flex-direction:column;gap:24px}.top{position:absolute;left:50px;top:56px}
figure{position:relative;height:500px;border-radius:34px;overflow:hidden}figure img{width:100%;height:100%;object-fit:cover}
figcaption{position:absolute;left:24px;bottom:24px;background:#fff;color:#0b3a86;font-size:36px;font-weight:700;padding:14px 28px;border-radius:99px}
.ba figcaption{background:#00449e;color:#fff}.ba figcaption.r{background:#e30000}
.step,.cta,.quote{background:#00449e;color:#fff;padding:120px 80px}
.step b{display:block;font-family:Titre;font-weight:400;font-size:420px;line-height:.9;color:#fff;-webkit-text-stroke:0}
.step b{width:340px;height:340px;border-radius:50%;background:#e30000;font-size:230px;line-height:330px;text-align:center;margin-bottom:90px}
.step h2{font-size:76px;margin-bottom:34px}.step p{font-size:44px;opacity:.92}
.quote{background:#fff;color:#0b3a86;border-left:24px solid #e30000;padding-top:170px}
.quote i{font-style:normal;color:#f5a800;font-size:80px;letter-spacing:8px}
blockquote{font-family:Titre;font-size:80px;line-height:1.12;margin:50px 0 60px}cite{font-style:normal;font-size:36px;font-weight:700;color:#e30000}
.cta p{margin:36px 0 50px;opacity:.92}.cta h1{font-size:96px}
.num{display:flex;width:max-content;align-items:center;gap:22px;background:#fff;color:#0b3a86;font-size:50px;font-weight:700;padding:22px 44px 22px 26px;border-radius:99px;margin-bottom:22px}
.num svg{width:76px;height:76px;padding:16px;background:#e30000;color:#fff;border-radius:50%}
.sm{font-size:34px;margin-top:44px!important}
.step footer,.cta footer,.cover footer,.stat footer{color:#fff}
.stat{background:#00449e;color:#fff;padding:0 80px;display:flex;flex-direction:column;justify-content:center}
.stat b{font-family:Titre;font-weight:400;font-size:330px;line-height:1;border-bottom:14px solid #e30000;width:max-content;max-width:100%;padding-bottom:20px;margin-bottom:50px}
.stat p{font-size:58px;line-height:1.25}
.liste{padding:80px 80px}.liste h2{font-family:Titre;font-weight:400;font-size:92px;margin:24px 0 36px}
.liste ul{list-style:none;padding:0}.liste li{font-size:42px;font-weight:600;padding:16px 0 16px 34px;border-left:10px solid #e30000;background:#fff;border-radius:18px;margin-bottom:16px}
</style>'''+'\n'.join(out))
