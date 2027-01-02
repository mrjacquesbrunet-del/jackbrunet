"""Génère une page par métier à partir de devis.html, puis le plan du site.

Lancer depuis le dossier tfp-renov, après outils/villes.py :  python3 outils/metiers.py
Modifier un texte : dans METIERS ci-dessous, puis relancer.
"""
import json, pathlib, re

racine = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://tfprenov.fr/'
TEL = '09&nbsp;83&nbsp;32&nbsp;21&nbsp;22'

# adresse, nom court, valeur du formulaire, titre de page, titre principal, accroche, description, photo, texte de la photo,
# paragraphes, prestations (titre, texte), questions (question, réponse), avant/après à garder
METIERS = [
    dict(
        adresse='couvreur-perpignan', nom='Toiture et charpente', projet='Toiture et charpente', service='Couverture et charpente',
        titre='Couvreur à Perpignan : toiture et charpente | TFP Rénov',
        h1='Couvreur à Perpignan : réparation et réfection de toiture.',
        accroche='Fuite, tuiles cassées, couverture à refaire ou charpente à reprendre&nbsp;: nous intervenons à Perpignan et dans les Pyrénées-Orientales.',
        desc='Couvreur à Perpignan : réparation de fuite, réfection de couverture, charpente, zinguerie, fenêtres de toit et démoussage. Visite et devis gratuits, garantie décennale.',
        photo='r-couverture.jpg', alt='Couverture en tuiles refaite par TFP Rénov',
        h2='Votre toiture, <em>de la fuite à la réfection</em>',
        textes=[
            'Une toiture prévient rarement avant de lâcher&nbsp;: une tache au plafond après un orage, des tuiles déplacées par la tramontane, de la mousse qui retient l’eau. Nous commençons par monter voir. La visite est gratuite, et vous recevez un devis écrit qui distingue ce qui doit être fait maintenant de ce qui peut attendre.',
            'Nous travaillons sur les couvertures en tuiles, en ardoises et en zinc, en réparation comme en pose neuve. Si le chantier touche aussi la façade, l’isolation ou un plafond abîmé par l’eau, la même entreprise s’en charge&nbsp;: vous n’avez pas à coordonner plusieurs artisans.',
        ],
        prestations=[
            ('Réparation de fuite', 'Recherche de l’entrée d’eau, remplacement des tuiles cassées ou déplacées, reprise des points singuliers.'),
            ('Réfection et remplacement de couverture', 'Dépose de l’ancienne couverture et pose neuve, en tuiles, en ardoises ou en zinc.'),
            ('Charpente', 'Reprise ou remplacement des pièces de bois qui portent la couverture.'),
            ('Zinguerie et étanchéité', 'Gouttières, rives, noues et solins&nbsp;: tout ce qui guide l’eau hors du toit.'),
            ('Pose de Velux et fenêtres de toit', 'Pose ou remplacement, avec le raccord d’étanchéité à la couverture.'),
            ('Démoussage et hydrofuge', 'Nettoyage de la couverture, traitement, puis hydrofuge coloré si vous le souhaitez.'),
        ],
        questions=[
            ('Pouvez-vous venir pour une fuite&nbsp;?', f'Oui. Appelez-nous au {TEL}, du lundi au samedi de 7&nbsp;h à 19&nbsp;h. Nous venons constater et nous vous disons ce qu’il faut réparer.'),
            ('Faut-il refaire toute la toiture&nbsp;?', 'Pas forcément. Après la visite, le devis sépare la réparation nécessaire de la réfection complète, pour que vous décidiez en connaissance de cause.'),
            ('Les travaux de toiture sont-ils garantis&nbsp;?', 'Oui, ils sont couverts par la garantie décennale. En cas de défaut, vous retrouvez le même interlocuteur.'),
        ], paires=True),
    dict(
        adresse='facadier-perpignan', nom='Façade', projet='Façade', service='Ravalement de façade',
        titre='Façadier à Perpignan : ravalement de façade | TFP Rénov',
        h1='Façadier à Perpignan : ravalement, enduit et peinture de façade.',
        accroche='Nettoyage, réparation, traitement et finition&nbsp;: nous remettons votre façade en état, à Perpignan et dans les Pyrénées-Orientales.',
        desc='Façadier à Perpignan : nettoyage, réparation, traitement et finition de façade. Visite et devis gratuits, garantie décennale, un seul interlocuteur.',
        photo='r-facade-grise.jpg', alt='Façade rénovée par TFP Rénov',
        h2='Une façade <em>remise en état, dans l’ordre</em>',
        textes=[
            'Une façade s’abîme par étapes&nbsp;: elle noircit, l’enduit se fissure, puis l’eau s’infiltre. Plus on attend, plus la reprise est lourde. Nous venons voir le support, gratuitement, et le devis écrit détaille chaque étape du ravalement et son coût.',
            'Le travail se fait toujours dans le même ordre&nbsp;: nettoyer, réparer ce qui est abîmé, traiter, puis finir. Une peinture posée sur un support mal préparé ne tient pas, c’est pourquoi la préparation compte autant que la finition. Et si la toiture ou les menuiseries demandent aussi une intervention, la même entreprise s’en occupe.',
        ],
        prestations=[
            ('Ravalement de façade', 'Le ravalement complet&nbsp;: nettoyage, réparation, traitement et finition, par la même entreprise.'),
            ('Crépi, toutes finitions', 'Crépi neuf ou repris, dans la finition que vous choisissez.'),
            ('Nettoyage', 'Retrait des salissures, des traces noires et des mousses pour retrouver un support sain.'),
            ('Réparation', 'Reprise des parties abîmées de la façade avant toute finition.'),
            ('Traitement', 'Protection du support contre l’humidité et le retour des mousses.'),
            ('Finition', 'Peinture de façade, dans la teinte que vous choisissez.'),
        ],
        questions=[
            ('Ma façade a-t-elle besoin d’un ravalement complet&nbsp;?', 'Nous vous le disons après la visite. Selon l’état du support, un nettoyage suivi d’un traitement peut suffire, ou une reprise complète s’impose.'),
            ('Faut-il une autorisation pour refaire une façade&nbsp;?', 'Cela dépend de votre commune et de votre secteur. Renseignez-vous auprès de votre mairie avant le début des travaux&nbsp;; nous vous indiquons ce que le chantier prévoit pour compléter la demande.'),
            ('La façade est-elle garantie après les travaux&nbsp;?', 'Oui, les travaux sont couverts par la garantie décennale.'),
        ], paires=True),
    dict(
        adresse='macon-perpignan', nom='Maçonnerie', projet='Maçonnerie', service='Maçonnerie',
        titre='Maçon à Perpignan : murs, dalles, ouvertures | TFP Rénov',
        h1='Maçon à Perpignan&nbsp;: murs, dalles, escaliers, ouvertures.',
        accroche='Monter un mur, couler une dalle, créer un escalier ou une ouverture&nbsp;: nous réalisons vos travaux de maçonnerie dans les Pyrénées-Orientales.',
        desc='Maçon à Perpignan : murs, dalles, escaliers et ouvertures, en rénovation comme en construction. Visite et devis gratuits, garantie décennale.',
        photo='r-maconnerie.jpg', alt='Travaux de maçonnerie réalisés par TFP Rénov',
        h2='Le gros œuvre, <em>puis tout le reste</em>',
        textes=[
            'La maçonnerie est souvent le premier poste d’une rénovation&nbsp;: on ouvre un mur porteur pour agrandir une pièce, on coule une dalle avant de poser un sol, on reprend un mur avant de refaire la façade. Nous venons voir le chantier, et le devis écrit détaille les travaux prévus et leur coût.',
            'Comme nous faisons aussi la plâtrerie, les sols, la peinture et la toiture, la suite du chantier s’enchaîne avec la même entreprise et le même interlocuteur. Vous n’avez pas à chercher un second artisan une fois le gros œuvre terminé.',
        ],
        prestations=[
            ('Murs', 'Montage de murs et de murets, reprise de murs existants.'),
            ('Dalles', 'Dalles et chapes, prêtes à recevoir un carrelage ou un autre revêtement.'),
            ('Escaliers', 'Création d’escaliers maçonnés, en intérieur comme en extérieur.'),
            ('Ouvertures', 'Création ou agrandissement d’une porte, d’une fenêtre ou d’un passage entre deux pièces.'),
        ],
        questions=[
            ('Pouvez-vous ouvrir un mur porteur&nbsp;?', 'Nous venons d’abord voir le mur et la structure. Le devis précise ce que l’ouverture demande avant, pendant et après les travaux.'),
            ('Faites-vous aussi les finitions après la maçonnerie&nbsp;?', 'Oui. Plâtrerie, sols, peinture&nbsp;: la même entreprise poursuit le chantier, avec le même interlocuteur.'),
            ('Les travaux de maçonnerie sont-ils garantis&nbsp;?', 'Oui, ils sont couverts par la garantie décennale.'),
        ], paires=False),
    dict(
        adresse='plaquiste-isolation-perpignan', nom='Plâtrerie et isolation', projet='Plâtrerie et isolation', service='Plâtrerie et isolation',
        titre='Plaquiste et isolation à Perpignan | TFP Rénov',
        h1='Plaquiste à Perpignan : plâtrerie, cloisons et isolation.',
        accroche='Cloisons, faux plafonds, doublages, isolation thermique et acoustique&nbsp;: nous redessinons et isolons votre intérieur.',
        desc='Plaquiste à Perpignan : cloisons, faux plafonds, doublages, isolation thermique et acoustique. Visite et devis gratuits, garantie décennale.',
        photo='r-platrerie.jpg', alt='Cloisons et plafond en plaques de plâtre posés par TFP Rénov',
        h2='Des pièces <em>redessinées et mieux isolées</em>',
        textes=[
            'Créer une chambre, fermer une cuisine, abaisser un plafond, isoler des murs froids ou une pièce bruyante&nbsp;: ces travaux changent l’usage d’un logement sans toucher à sa structure. Nous venons prendre les mesures, et le devis écrit détaille chaque poste.',
            'Nous utilisons des enduits et des bandes de marques reconnues, Toupret et Semin, pour des joints qui ne marquent pas sous la peinture. Et comme nous faisons aussi la peinture et les sols, la pièce est rendue terminée, par la même entreprise.',
        ],
        prestations=[
            ('Cloisons', 'Création ou déplacement de cloisons pour redistribuer les pièces.'),
            ('Faux plafonds', 'Plafonds suspendus, pour rattraper une hauteur ou intégrer un éclairage.'),
            ('Doublages', 'Habillage des murs, avec ou sans isolant.'),
            ('Isolation thermique et acoustique', 'Isolation des murs et des plafonds, contre le froid, la chaleur et le bruit.'),
            ('Enduit et joints', 'Bandes, joints et enduit des plaques, pour des murs et des plafonds prêts à peindre.'),
        ],
        questions=[
            ('Peut-on isoler sans tout casser&nbsp;?', 'Souvent, oui&nbsp;: un doublage posé contre le mur existant isole sans démolition. Nous vous disons ce qui convient après avoir vu les pièces.'),
            ('Faites-vous la peinture après la pose&nbsp;?', 'Oui. La même entreprise réalise les joints, la préparation et la peinture.'),
            ('Ces travaux sont-ils garantis&nbsp;?', 'Oui, ils sont couverts par la garantie décennale.'),
        ], paires=False),
    dict(
        adresse='carreleur-perpignan', nom='Sols et carrelage', projet='Sols et carrelage', service='Pose de carrelage et revêtements de sol',
        titre='Carreleur à Perpignan : sols et carrelage | TFP Rénov',
        h1='Carreleur à Perpignan : carrelage et sols.',
        accroche='De la chape au dernier carreau&nbsp;: nous préparons le support et posons votre carrelage ou votre dallage.',
        desc='Carreleur à Perpignan : pose de carrelage, chape et dallage, en intérieur et en extérieur. Visite et devis gratuits, garantie décennale.',
        photo='r-sols.jpg', alt='Pose de carrelage au sol par TFP Rénov',
        h2='Un sol posé sur <em>un support bien préparé</em>',
        textes=[
            'Un carrelage tient par ce qu’il y a dessous. Un support qui n’est pas plan ou pas sec finit par fissurer les carreaux ou les décoller. Nous commençons donc par regarder le sol existant, et le devis écrit indique s’il faut une chape avant la pose.',
            'Nous posons en intérieur comme en extérieur, dans une pièce ou dans tout le logement. Si le chantier comprend aussi une salle de bain, des cloisons ou de la peinture, la même entreprise s’en charge, dans le bon ordre.',
        ],
        prestations=[
            ('Pose de carrelage', 'Pose au sol, avec les coupes et les joints, dans le format que vous avez choisi.'),
            ('Revêtement de sol', 'Pose d’autres revêtements de sol que le carrelage, selon la pièce et l’usage.'),
            ('Chape', 'Mise à niveau du support avant la pose du revêtement.'),
            ('Dallage', 'Dallage extérieur, pour une terrasse ou une allée.'),
        ],
        questions=[
            ('Peut-on poser sur l’ancien carrelage&nbsp;?', 'Parfois. Cela dépend de l’état de l’ancien sol et de la hauteur disponible sous les portes&nbsp;: nous le vérifions pendant la visite.'),
            ('Fournissez-vous le carrelage&nbsp;?', 'Dites-nous ce que vous préférez au moment du devis&nbsp;: il précise qui fournit le carrelage et les quantités nécessaires.'),
            ('La pose est-elle garantie&nbsp;?', 'Oui, les travaux sont couverts par la garantie décennale.'),
        ], paires=False),
    dict(
        adresse='peintre-perpignan', nom='Peinture', projet='Peinture', service='Peinture intérieure et extérieure',
        titre='Peintre en bâtiment à Perpignan | TFP Rénov',
        h1='Peintre en bâtiment à Perpignan, intérieur et extérieur.',
        accroche='Murs, plafonds, façades et finitions décoratives&nbsp;: nous peignons pour les particuliers et les professionnels des Pyrénées-Orientales.',
        desc='Peintre en bâtiment à Perpignan : murs, plafonds, façades, peinture décorative. Supports préparés, surfaces protégées, devis gratuit et garantie décennale.',
        photo='r-peinture.jpg', alt='Travaux de peinture réalisés par TFP Rénov',
        h2='Une peinture qui tient, <em>parce que le support est prêt</em>',
        textes=[
            'Une peinture réussie se joue avant le premier coup de rouleau. Nous protégeons les sols et les meubles, nous rebouchons, nous ponçons, nous posons une sous-couche, puis nous peignons. C’est cette préparation qui évite les traces, les reprises visibles et les peintures qui s’écaillent.',
            'Nous travaillons avec des peintures et des enduits de marques reconnues&nbsp;: Tollens, Nuances Unikalo et Toupret. Nous intervenons chez les particuliers comme chez les professionnels, pour une pièce, un logement entier ou une façade. La visite et le devis sont gratuits.',
        ],
        prestations=[
            ('Murs et plafonds', 'Peinture intérieure de toutes les pièces, après préparation complète des supports.'),
            ('Façades', 'Peinture extérieure, sur une façade nettoyée et réparée.'),
            ('Ferronnerie', 'Peinture des grilles, portails, garde-corps et autres ouvrages en métal.'),
            ('Boiserie', 'Peinture et protection des volets, portes, avant-toits et autres ouvrages en bois.'),
            ('Peinture décorative', 'Finitions décoratives et effets de matière.'),
            ('Protection des surfaces', 'Sols, meubles et menuiseries protégés pendant tout le chantier.'),
        ],
        questions=[
            ('Faut-il vider les pièces avant votre arrivée&nbsp;?', 'Non. Dégagez ce qui est fragile&nbsp;; nous protégeons les sols et les meubles qui restent.'),
            ('Pouvez-vous reprendre des murs abîmés&nbsp;?', 'Oui. Rebouchage, enduit et ponçage font partie de la préparation, et le devis les détaille.'),
            ('Peignez-vous aussi les façades&nbsp;?', 'Oui. La façade est d’abord nettoyée, réparée et traitée, puis peinte.'),
        ], paires=False),
    dict(
        adresse='renovation-interieure-perpignan', nom='Rénovation intérieure', projet='Cuisine ou salle de bain', service='Rénovation intérieure, cuisine et salle de bain',
        titre='Rénovation intérieure à Perpignan | TFP Rénov',
        h1='Rénovation intérieure à Perpignan, par une seule entreprise.',
        accroche='Cuisine, salle de bain, cloisons, sols, plomberie, électricité et peinture&nbsp;: un seul interlocuteur pour transformer votre appartement ou votre maison.',
        desc='Rénovation intérieure à Perpignan : cuisine, salle de bain, cloisons, sols, plomberie, électricité, peinture. Un seul interlocuteur, devis gratuit, garantie décennale.',
        photo='r-sdb.jpg', alt='Salle de bain rénovée par TFP Rénov',
        h2='Tout l’intérieur, <em>sans coordonner cinq artisans</em>',
        textes=[
            'Refaire une salle de bain ou une cuisine fait appel à plusieurs métiers à la fois&nbsp;: plomberie, électricité, cloisons, carrelage, peinture. Quand ils ne se coordonnent pas, le chantier s’arrête entre deux interventions. Chez nous, la même entreprise réalise l’ensemble, et vous gardez le même interlocuteur de la première visite à la réception.',
            'Nous rénovons des appartements comme des maisons, une pièce ou le logement complet. Nous venons voir les lieux, gratuitement, et le devis écrit détaille chaque poste de travaux et son coût, pour que vous décidiez en toute transparence.',
        ],
        prestations=[
            ('Aménagement de salle de bain', 'Sanitaires, plomberie, revêtements des murs et du sol.'),
            ('Installation de cuisine', 'Meubles sur mesure, plomberie, électricité et revêtements.'),
            ('Cloisons et plafonds', 'Redistribution des pièces, faux plafonds, isolation.'),
            ('Sols', 'Pose de carrelage, après préparation du support.'),
            ('Électricité et plomberie', 'Les réseaux sont repris en même temps que le reste du chantier.'),
            ('Peinture', 'Murs et plafonds, pour rendre les pièces terminées.'),
        ],
        questions=[
            ('Faut-il plusieurs entreprises pour refaire une salle de bain&nbsp;?', 'Non. Plomberie, électricité, cloisons, carrelage et peinture sont réalisés par la même entreprise.'),
            ('Rénovez-vous aussi les appartements&nbsp;?', 'Oui, les appartements comme les maisons, pour une pièce ou pour le logement complet.'),
            ('Qui suit le chantier&nbsp;?', 'Un seul interlocuteur, du devis à la réception. Il répond du lundi au samedi, de 7&nbsp;h à 19&nbsp;h.'),
        ], paires=False),
]

VILLES = re.findall(r"^    \('([a-z\-]+)', '([^']+)'", (racine / 'outils/villes.py').read_text(encoding='utf8'), flags=re.M)
modele = (racine / 'devis.html').read_text(encoding='utf8')


def remplace(texte, ancien, nouveau):
    assert ancien in texte, 'Repère introuvable dans devis.html : ' + ancien[:70]
    return texte.replace(ancien, nouveau)


def section(texte, repere, nouveau):
    """Remplace la section qui contient le repère."""
    i = texte.index(repere)
    debut = texte.rindex('<section', 0, i)
    fin = texte.index('</section>', i) + len('</section>')
    return texte[:debut] + nouveau + texte[fin:]


for m in METIERS:
    url = SITE + m['adresse'] + '.html'
    t = modele
    t = re.sub(r'<!--\n  PAGE D.*?-->\n', '', t, flags=re.S)
    t = remplace(t, '<meta name="robots" content="noindex">\n', '')
    t = remplace(t, '<title>Devis de rénovation gratuit | TFP Rénov</title>', f'<title>{m["titre"]}</title>')
    brut = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', s).replace('&nbsp;', ' ')).strip()
    fiche = json.dumps({'@context': 'https://schema.org', '@graph': [
        {'@type': 'Service', 'name': m['nom'] + ' à Perpignan', 'serviceType': m['service'], 'description': m['desc'], 'url': url,
         'provider': {'@id': SITE + '#entreprise'},
         'areaServed': [{'@type': 'City', 'name': 'Perpignan'}, {'@type': 'AdministrativeArea', 'name': 'Pyrénées-Orientales'}, {'@type': 'AdministrativeArea', 'name': 'Aude'}]},
        {'@type': 'GeneralContractor', '@id': SITE + '#entreprise', 'name': 'TFP Rénov', 'url': SITE, 'telephone': '+33983322122',
         'address': {'@type': 'PostalAddress', 'streetAddress': '126 rue Pierre Pascal Fauvelle', 'postalCode': '66000', 'addressLocality': 'Perpignan', 'addressCountry': 'FR'}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Accueil', 'item': SITE},
            {'@type': 'ListItem', 'position': 2, 'name': m['nom'] + ' à Perpignan', 'item': url}]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': brut(q), 'acceptedAnswer': {'@type': 'Answer', 'text': brut(r)}} for q, r in m['questions']]},
    ]}, ensure_ascii=False, separators=(',', ':'))
    t = re.sub(r'<meta name="description" content="[^"]*">\n',
               f'<meta name="description" content="{m["desc"]}">\n<link rel="canonical" href="{url}">\n<meta property="og:type" content="website">\n<meta property="og:locale" content="fr_FR">\n'
               f'<meta property="og:site_name" content="TFP Rénov">\n<meta property="og:title" content="{m["titre"]}">\n<meta property="og:description" content="{m["desc"]}">\n'
               f'<meta property="og:url" content="{url}">\n<meta property="og:image" content="{SITE}assets/img/{m["photo"]}">\n'
               f'<meta name="twitter:card" content="summary_large_image">\n<script type="application/ld+json">{fiche}</script>\n', t)
    t = remplace(t, '<span class="logo"><img src="assets/img/logo-tfp-renov.png" alt="TFP Rénov, rénovation intérieure et extérieure" width="512" height="198"></span>',
                 '<a class="logo" href="index.html"><img src="assets/img/logo-tfp-renov.png" alt="TFP Rénov, retour à l’accueil" width="512" height="198"></a>')
    t = remplace(t, 'Vos travaux de rénovation : étude et devis gratuits.', m['h1'])
    t = re.sub(r'(<p class="lp-lead" id="lp-lead">).*?(</p>)', lambda x: x.group(1) + m['accroche'] + x.group(2), t, count=1)
    t = remplace(t, 'Vos coordonnées servent uniquement à traiter votre demande de devis.</p>', 'Vos coordonnées servent uniquement à traiter votre demande de devis. <a href="index.html">Voir tout le site</a></p>')
    t = re.sub(r'<script>\n\(\(\) => \{.*?</script>\n', '', t, flags=re.S)
    t = remplace(t, 'data-lead="devis-pub"', 'data-lead="devis-metier"')
    t = remplace(t, f'name="projet" value="{m["projet"]}"', f'name="projet" value="{m["projet"]}" checked')

    contenu = f'''<section class="lp-section">
  <div class="wrap">
    <div class="doc">
      <img src="assets/img/{m['photo']}" alt="{m['alt']}" loading="lazy">
      <div>
        <h2>{m['h2']}</h2>
        {''.join(f'<p>{p}</p>' for p in m['textes'])}
        <a class="btn btn-dark" href="#devis"><span>Demander mon devis gratuit</span><i aria-hidden="true"></i></a>
      </div>
    </div>
    <ul class="presta">
      {''.join(f'<li><h3>{a}</h3><p>{b}</p></li>' for a, b in m['prestations'])}
    </ul>
  </div>
</section>'''
    t = section(t, 'Un seul appel pour <em>tous vos travaux</em>', contenu)
    if not m['paires']:
        t = section(t, 'Nos chantiers, <em>avant et après</em>', '').replace('\n\n\n', '\n\n')
    faq = ''.join(f'<details name="faq"{" open" if i == 0 else ""}><summary>{q}</summary><p>{r}</p></details>\n      ' for i, (q, r) in enumerate(m['questions']))
    t = remplace(t, '<details name="faq" open><summary>Le devis est-il vraiment gratuit', faq + '<details name="faq"><summary>Le devis est-il vraiment gratuit')
    autres = ''.join(f'<li><a href="{o["adresse"]}.html">{o["nom"]} à Perpignan</a></li>' for o in METIERS if o is not m)
    villes = ''.join(f'<li><a href="renovation-{a}.html">{v}</a></li>' for a, v in VILLES)
    bloc = f'''<section class="lp-section">
  <div class="wrap">
    <div class="head">
      <h2>Une seule entreprise, <em>sept métiers</em></h2>
      <p>Votre chantier demande d’autres travaux&nbsp;? Nous les réalisons aussi.</p>
    </div>
    <ul class="places places-links">{autres}</ul>
    <p class="note">Nos secteurs dans les Pyrénées-Orientales et l’Aude</p>
    <ul class="places places-links">{villes}</ul>
    <p class="fiche">TFP Rénov est une entreprise de rénovation tous corps d’état installée au 126 rue Pierre Pascal Fauvelle, 66000 Perpignan. Elle intervient dans les Pyrénées-Orientales et l’Aude, du lundi au samedi de 7&nbsp;h à 19&nbsp;h. L’étude et le devis sont gratuits, les travaux sont couverts par la garantie décennale et vous avez un seul interlocuteur. Téléphone&nbsp;: {TEL}.</p>
  </div>
</section>

<section class="lp-section contact">'''
    t = remplace(t, '<section class="lp-section contact">', bloc)
    (racine / (m['adresse'] + '.html')).write_text(t, encoding='utf8')
    print(m['adresse'] + '.html', len(re.sub(r'<[^>]+>', ' ', contenu).split()), 'mots propres')

pages = [m['adresse'] + '.html' for m in METIERS] + [f'renovation-{a}.html' for a, _ in VILLES]
(racine / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>' + SITE + '</loc></url>\n'
                                    + ''.join(f'<url><loc>{SITE}{p}</loc></url>\n' for p in pages) + '</urlset>\n', encoding='utf8')
liens = lambda liste: ''.join(f'- [{nom}]({SITE}{adr})\n' for nom, adr in liste)
(racine / 'llms.txt').write_text(
    '# TFP Rénov\n\n> Entreprise de rénovation tous corps d’état à Perpignan (66). Zone : Pyrénées-Orientales et Aude. '
    '126 rue Pierre Pascal Fauvelle, 66000 Perpignan. Tél. 09 83 32 21 22. Du lundi au samedi, de 7 h à 19 h. '
    'Étude et devis gratuits, travaux couverts par la garantie décennale, un seul interlocuteur.\n\n## Métiers\n'
    + liens([(m['nom'] + ' à Perpignan', m['adresse'] + '.html') for m in METIERS])
    + '\n## Secteurs\n' + liens([(v + ' et sa périphérie', f'renovation-{a}.html') for a, v in VILLES]), encoding='utf8')
