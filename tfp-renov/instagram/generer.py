# Génère les visuels Instagram (1080 x 1350) : python3 generer.py puis node capturer.js
A = '../assets/img/'
ARW = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
TEL = '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>'
GO = f'<span class="go">Faites glisser {ARW}</span>'


# Trois couvertures qui alternent dans la grille : photo pleine, bleue, claire
def cover(style, t, img, go=False):
    g = GO if go else ''
    if style == 'photo':
        return f'<div class="s cv-photo"><img src="{A}{img}"><div class="band"><h1>{t}</h1>{g}</div>'
    if style == 'bleu':
        return f'<div class="s cv-bleu"><h1>{t}</h1>{g}<figure><img src="{A}{img}"></figure>'
    return f'<div class="s cv-clair"><figure><img src="{A}{img}"></figure><h1>{t}</h1>{g}'


def photo(tag, t, x, img): return f'<div class="s photo"><img src="{A}{img}"><div class="pan"><span class="tag">{tag}</span><h2>{t}</h2><p>{x}</p></div>'
def duo(tag, a, b): return f'<div class="s duo"><span class="tag top">{tag}</span>' + ''.join(f'<figure><img src="{A}{i}"><figcaption>{c}</figcaption></figure>' for i, c in (a, b))
def ba(t, av, ap): return f'<div class="s duo ba"><span class="tag top">{t}</span><figure><img src="{A}{av}"><figcaption>Avant</figcaption></figure><figure><img src="{A}{ap}"><figcaption class="r">Après</figcaption></figure>'
def step(n, t, x): return f'<div class="s step"><b>{n}</b><h2>{t}</h2><p>{x}</p>'
def avis(*l): return '<div class="s avis">' + ''.join(f'<blockquote><i>★★★★★</i><p>{x}</p><cite>{n}</cite></blockquote>' for x, n in l)
def stats(*l): return '<div class="s stats">' + ''.join(f'<div><b>{n}</b><p>{x}</p></div>' for n, x in l)
def liste(tag, t, items): return f'<div class="s liste"><span class="tag">{tag}</span><h2>{t}</h2><ul>' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'
def cta(t, img): return f'<div class="s cta"><img src="{A}{img}"><div class="bas"><h1>{t}</h1><span class="num">{TEL}09 83 32 21 22</span><p>ou 06 04 09 43 26 &nbsp;|&nbsp; devis gratuit &nbsp;|&nbsp; tfprenov.fr</p></div>'
def brut(img, pos='50% 50%'): return f'<div class="s brut"><img src="{A}{img}" style="object-position:{pos}">'


C = {
'1-avant-apres': [cover('photo', 'Avant / Après', 'ba-couverture-apres.jpg', True),
    ba('Couverture refaite', 'ba-couverture-avant.jpg', 'ba-couverture-apres.jpg'),
    ba('Cour et murs', 'ba-cour-avant.jpg', 'ba-cour-apres.jpg'),
    cta('Et chez vous&nbsp;?', 'ba-cour-apres.jpg')],
'2-sept-metiers': [cover('bleu', 'Sept métiers, une entreprise', 'accueil-facade.jpg'),
    duo('Extérieur', ('r-couverture.jpg', 'Toiture et charpente'), ('r-facade-grise.jpg', 'Façade')),
    duo('Gros œuvre et cloisons', ('r-maconnerie.jpg', 'Maçonnerie'), ('duo-interieur.jpg', 'Plâtrerie et isolation')),
    duo('Sols et peinture', ('r-sols.jpg', 'Pose de carrelage'), ('r-peinture.jpg', 'Couloir repeint')),
    photo('Intérieur', 'Cuisine et salle de bain', 'Plomberie, électricité, revêtements et pose&nbsp;: un seul devis.', 'r-cuisine.jpg'),
    cta('Un seul interlocuteur', 'duo-exterieur.jpg')],
'3-deroulement': [cover('clair', 'Un chantier en quatre étapes', 'duo-exterieur.jpg', True),
    step(1, 'Visite et diagnostic', 'Nous venons sur place et étudions votre projet. Vous savez ce qui est prioritaire.'),
    step(2, 'Devis détaillé', 'Les travaux prévus et leur coût, poste par poste. Gratuit et sans engagement.'),
    step(3, 'Chantier', 'Vous avez un seul interlocuteur, joignable du lundi au samedi de 7&nbsp;h à 19&nbsp;h.'),
    step(4, 'Réception', 'Nous faisons le tour des travaux avec vous, point par point. Ils sont couverts par la garantie décennale.'),
    cta('On commence par la visite&nbsp;?', 'r-charpente.jpg')],
'4-avis': [cover('bleu', '5/5 sur 28 avis Google', 'ba-cour-apres.jpg'),
    avis(('Très professionnel, travail de qualité, le rapport qualité-prix est incroyable.', 'Avis Google'),
         ('Très satisfaite des travaux extérieurs et intérieurs, super équipe, à l’écoute, très réactive, travaux réalisés avec soin, respect des délais.', 'Marie Rousseau, avis Google')),
    avis(('Entreprise sérieuse, très réactive, intervention rapide et de qualité.', 'Virginie Fauconnier, avis Google'),
         ('Entreprise sérieuse, travail soigné, je recommande.', 'Patrick Michel, avis Google'),
         ('Très satisfaite. Bon travail, équipe au top. Je recommande&nbsp;!', 'Danièle Vidal, avis Google')),
    cta('Le prochain avis, le vôtre&nbsp;?', 'accueil-facade.jpg')],
'5-toiture': [cover('photo', 'Votre toiture', 'r-couverture.jpg'),
    duo('Refaire', ('ba-couverture-apres.jpg', 'Réfection de couverture'), ('r-charpente.jpg', 'Charpente')),
    duo('Protéger', ('r-etancheite.jpg', 'Zinguerie et étanchéité'), ('r-velux.jpg', 'Fenêtre de toit')),
    duo('Entretenir', ('r-mousse.jpg', 'Démoussage et traitement'), ('r-hydrofuge.jpg', 'Hydrofuge')),
    cta('Une toiture à refaire&nbsp;?', 'r-couverture.jpg')],
'6-facade': [cover('clair', 'Une façade qui vieillit&nbsp;?', 'r-facade-grise.jpg'),
    photo('Étape 1', 'Nettoyage et traitement', 'La façade est nettoyée et traitée avant toute finition.', 'r-nettoyage-facade.jpg'),
    photo('Étape 2', 'Enduit, toutes finitions', 'Réparation du support, puis enduit dans la finition que vous choisissez.', 'accueil-facade.jpg'),
    photo('Ravalement', 'Pendant, puis après', 'Une maison de ville&nbsp;: l’échafaudage, puis la façade terminée.', 'r-facade.jpg'),
    cta('Un devis pour votre façade', 'r-enduit.jpg')],
'7-chiffres': [cover('bleu', 'TFP Rénov en cinq chiffres', 'duo-interieur.jpg', True),
    stats(('+10 ans', 'd’expérience dans le bâtiment'), ('7', 'métiers, un spécialiste pour chaque'), ('+100', 'chantiers déjà réalisés')),
    stats(('5/5', 'sur 28 avis Google'), ('Décennale', 'nos travaux sont garantis dix ans')),
    cta('Parlons de votre projet', 'r-sdb.jpg')],
'8-neuf-et-renovation': [cover('photo', 'Neuf ou rénovation&nbsp;?', 'r-charpente.jpg'),
    duo('En neuf', ('r-charpente.jpg', 'Charpente'), ('r-maconnerie.jpg', 'Maçonnerie')),
    duo('En rénovation', ('r-facade.jpg', 'Ravalement de façade'), ('r-sdb.jpg', 'Salle de bain rénovée')),
    cta('Nous faisons les deux', 'r-maconnerie.jpg')],
'9-interieur': [cover('clair', 'Refaire son intérieur', 'r-sdb.jpg'),
    duo('Cloisons et sols', ('duo-interieur.jpg', 'Plaques de plâtre et joints'), ('r-sols.jpg', 'Carrelage')),
    duo('Finitions', ('r-peinture.jpg', 'Peinture intérieure'), ('r-cuisine.jpg', 'Pose de cuisine')),
    cta('Un intérieur à refaire&nbsp;?', 'r-cuisine-2.jpg')],
'10-zone': [cover('bleu', 'Pyrénées-Orientales et Aude', 'village.jpg'),
    liste('66', 'Pyrénées-Orientales', ['Perpignan', 'Canet-en-Roussillon', 'Saint-Estève', 'Argelès-sur-Mer', 'Saint-Cyprien', 'Rivesaltes', 'Thuir', 'Céret', 'Prades']),
    liste('11', 'Aude', ['Narbonne', 'Carcassonne', 'Castelnaudary', 'Lézignan-Corbières', 'Limoux']),
    cta('Votre commune n’y est pas&nbsp;? Appelez-nous', 'village.jpg')],
# Photos de chantier plein cadre, sans texte : une publication sur deux
'photos-brutes': [brut('ba-couverture-apres.jpg'), brut('ba-cour-apres.jpg'), brut('accueil-facade.jpg'), brut('duo-interieur.jpg'),
                  brut('duo-exterieur.jpg'), brut('r-sdb.jpg')],
}

out = []
for k, sl in C.items():
    for i, s in enumerate(sl, 1):
        pied = '' if k == 'photos-brutes' else f'<span>{i} / {len(sl)}</span>'
        out.append(s.replace('<div class="s ', f'<div id="{k}-{i}" class="s ', 1) + f'<footer><span class="lg"><img src="{A}logo-tfp-renov.png"></span>{pied}</footer></div>')

open('carrousels.html', 'w', encoding='utf8').write('''<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Sora;src:url(../assets/fonts/sora.woff2);font-weight:100 800}
@font-face{font-family:Titre;src:url(../assets/fonts/instrument-serif.woff2)}
*{box-sizing:border-box;margin:0}body{font-family:Sora;background:#888}
.s{position:relative;width:1080px;height:1350px;overflow:hidden;background:#eef3fb;color:#0b3a86;margin-bottom:20px}
.s>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
h1{font-family:Titre;font-weight:400;font-size:150px;line-height:.98;letter-spacing:-.01em}
h2{font-size:60px;line-height:1.1;font-weight:700}
p{font-size:38px;line-height:1.4}
svg{width:44px;height:44px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
footer{position:absolute;left:60px;right:60px;bottom:50px;display:flex;justify-content:space-between;align-items:center;font-size:28px;font-weight:600}
.lg{background:#fff;border-radius:20px;padding:12px 20px;display:flex}.lg img{height:62px}
.tag{display:inline-block;background:#e30000;color:#fff;font-size:30px;font-weight:700;padding:12px 26px;border-radius:99px}
.go{display:inline-flex;align-items:center;gap:18px;background:#e30000;color:#fff;font-size:34px;font-weight:700;padding:20px 34px;border-radius:99px;margin-top:40px}
.cv-photo .band{position:absolute;left:50px;right:50px;bottom:180px;background:#fff;border-radius:34px;border-left:16px solid #e30000;padding:50px 56px 56px}
.cv-photo footer{color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6)}
.cv-bleu{background:#00449e;color:#fff;padding:110px 80px 0}
.cv-bleu h1{border-bottom:14px solid #e30000;padding-bottom:36px}
.cv-bleu figure{position:absolute;left:80px;right:80px;bottom:170px;height:380px;border-radius:34px;overflow:hidden}
.cv-bleu footer,.step footer,.stats footer{color:#fff}
.cv-clair{background:#fff;padding:60px 60px 0}
.cv-clair figure{height:600px;border-radius:34px;overflow:hidden;margin-bottom:56px}
.cv-clair h1{color:#00449e;border-left:16px solid #e30000;padding-left:40px;font-size:136px}
.cv-clair .go{margin-left:56px}
figure{position:relative;height:500px;border-radius:34px;overflow:hidden}figure img{width:100%;height:100%;object-fit:cover}
.photo>img{height:760px}.pan{position:absolute;left:50px;right:50px;top:690px;background:#fff;border-radius:34px;border-left:12px solid #e30000;padding:48px 50px;box-shadow:0 20px 50px rgba(0,52,128,.15)}
.pan h2{margin:24px 0 16px}.pan p{color:#4f5a75}
.duo{padding:150px 50px 0;display:flex;flex-direction:column;gap:24px}.top{position:absolute;left:50px;top:56px}
figcaption{position:absolute;left:24px;bottom:24px;background:#fff;color:#0b3a86;font-size:36px;font-weight:700;padding:14px 28px;border-radius:99px}
.ba figcaption{background:#00449e;color:#fff}.ba figcaption.r{background:#e30000}
.step{background:#00449e;color:#fff;padding:120px 80px}
.step b{display:block;font-family:Titre;font-weight:400;width:340px;height:340px;border-radius:50%;background:#e30000;font-size:230px;line-height:330px;text-align:center;margin-bottom:90px}
.step h2{font-size:76px;margin-bottom:34px}.step p{font-size:44px;opacity:.92}
.avis{background:#eef3fb;padding:70px 60px 0;display:flex;flex-direction:column;gap:26px}
.avis blockquote{background:#fff;border-radius:34px;border-left:14px solid #e30000;padding:40px 46px}
.avis i{font-style:normal;color:#f5a800;font-size:50px;letter-spacing:6px}
.avis p{font-family:Titre;font-size:58px;line-height:1.14;margin:16px 0 20px}
.avis cite{font-style:normal;font-size:30px;font-weight:700;color:#e30000}
.stats{background:#00449e;color:#fff;padding:90px 80px 0;display:flex;flex-direction:column;gap:44px}
.stats div{border-left:14px solid #e30000;padding-left:44px}
.stats b{font-family:Titre;font-weight:400;font-size:210px;line-height:1;display:block}
.stats p{font-size:44px;line-height:1.25;margin-top:6px}
.liste{padding:80px 80px}.liste h2{font-family:Titre;font-weight:400;font-size:92px;margin:24px 0 36px}
.liste ul{list-style:none;padding:0}.liste li{font-size:42px;font-weight:600;padding:16px 0 16px 34px;border-left:10px solid #e30000;background:#fff;border-radius:18px;margin-bottom:16px}
.cta{background:#00449e;color:#fff}.cta>img{height:620px}
.cta .bas{position:absolute;left:0;right:0;top:560px;bottom:0;background:#00449e;border-radius:60px 60px 0 0;padding:70px 70px 0}
.cta h1{font-size:104px;margin-bottom:44px}
.num{display:flex;width:max-content;align-items:center;gap:26px;background:#fff;color:#0b3a86;font-size:74px;font-weight:700;padding:22px 56px 22px 26px;border-radius:99px}
.num svg{width:104px;height:104px;padding:24px;background:#e30000;color:#fff;border-radius:50%}
.cta p{font-size:32px;margin-top:34px;opacity:.95}.cta footer{color:#fff}
.brut footer{justify-content:flex-end}.brut .lg{padding:8px 14px}.brut .lg img{height:44px}
</style>''' + '\n'.join(out))
