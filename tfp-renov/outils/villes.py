"""Génère une page par ville à partir de devis.html.

Lancer depuis le dossier tfp-renov :  python3 outils/villes.py
Ajouter une ville : une ligne dans VILLES, puis relancer.
"""
import json, pathlib, re

racine = pathlib.Path(__file__).resolve().parent.parent
PO = ('Pyrénées-Orientales', 'les Pyrénées-Orientales', 'des Pyrénées-Orientales')
AUDE = ('Aude', 'l’Aude', 'de l’Aude')

# adresse, ville, département, communes voisines
VILLES = [
    ('perpignan', 'Perpignan', PO, ['Cabestany', 'Saint-Estève', 'Le Soler', 'Toulouges', 'Bompas', 'Pollestres', 'Canohès', 'Pia']),
    ('canet-en-roussillon', 'Canet-en-Roussillon', PO, ['Sainte-Marie-la-Mer', 'Saint-Nazaire', 'Saint-Cyprien', 'Villelongue-de-la-Salanque', 'Cabestany']),
    ('saint-esteve', 'Saint-Estève', PO, ['Baho', 'Baixas', 'Peyrestortes', 'Le Soler', 'Perpignan']),
    ('argeles-sur-mer', 'Argelès-sur-Mer', PO, ['Collioure', 'Port-Vendres', 'Saint-André', 'Sorède', 'Palau-del-Vidre', 'Elne']),
    ('saint-cyprien', 'Saint-Cyprien', PO, ['Elne', 'Alénya', 'Latour-Bas-Elne', 'Saleilles', 'Canet-en-Roussillon']),
    ('rivesaltes', 'Rivesaltes', PO, ['Salses-le-Château', 'Espira-de-l’Agly', 'Peyrestortes', 'Pia', 'Claira']),
    ('narbonne', 'Narbonne', AUDE, ['Coursan', 'Gruissan', 'Cuxac-d’Aude', 'Vinassan', 'Montredon-des-Corbières', 'Bages']),
    ('carcassonne', 'Carcassonne', AUDE, ['Trèbes', 'Pennautier', 'Villemoustaussou', 'Cazilhac', 'Palaja', 'Lavalette']),
    ('castelnaudary', 'Castelnaudary', AUDE, ['Villeneuve-la-Comptal', 'Saint-Martin-Lalande', 'Mas-Saintes-Puelles', 'Bram']),
    ('lezignan-corbieres', 'Lézignan-Corbières', AUDE, ['Ferrals-les-Corbières', 'Conilhac-Corbières', 'Fabrezan', 'Ornaisons', 'Luc-sur-Orbieu']),
    ('limoux', 'Limoux', AUDE, ['Pieusse', 'Cournanel', 'Saint-Hilaire', 'Alet-les-Bains', 'Magrie']),
]

modele = (racine / 'devis.html').read_text(encoding='utf8')


def remplace(texte, ancien, nouveau):
    assert ancien in texte, ancien[:60]
    return texte.replace(ancien, nouveau)


for adresse, ville, (dept, dans_dept, du_dept), voisines in VILLES:
    t = modele
    t = re.sub(r'<!--\n  PAGE D.*?-->\n', '', t, flags=re.S)
    t = remplace(t, '<meta name="robots" content="noindex">\n', '')
    t = remplace(t, '<title>Devis de rénovation gratuit | TFP Rénov</title>', f'<title>Rénovation à {ville} : toiture, façade, intérieur | TFP Rénov</title>')
    url = f'https://tfprenov.fr/renovation-{adresse}.html'
    titre = f'Rénovation à {ville} : toiture, façade, intérieur | TFP Rénov'
    desc = f'Entreprise de rénovation à {ville} : toiture, façade, maçonnerie, plâtrerie, sols, peinture, cuisine et salle de bain. Étude et devis gratuits.'
    fiche = json.dumps({'@context': 'https://schema.org', '@type': 'GeneralContractor', '@id': 'https://tfprenov.fr/#entreprise', 'name': 'TFP Rénov', 'url': 'https://tfprenov.fr/',
                        'telephone': '+33604094326', 'image': 'https://tfprenov.fr/assets/img/accueil-renovation.jpg',
                        'address': {'@type': 'PostalAddress', 'streetAddress': '126 rue Pierre Pascal Fauvelle', 'postalCode': '66000', 'addressLocality': 'Perpignan', 'addressCountry': 'FR'},
                        'areaServed': {'@type': 'City', 'name': ville}}, ensure_ascii=False, separators=(',', ':'))
    t = re.sub(r'<meta name="description" content="[^"]*">\n',
               f'<meta name="description" content="{desc}">\n<link rel="canonical" href="{url}">\n<meta property="og:type" content="website">\n<meta property="og:locale" content="fr_FR">\n'
               f'<meta property="og:site_name" content="TFP Rénov">\n<meta property="og:title" content="{titre}">\n<meta property="og:description" content="{desc}">\n'
               f'<meta property="og:url" content="{url}">\n<meta property="og:image" content="https://tfprenov.fr/assets/img/accueil-renovation.jpg">\n'
               f'<meta name="twitter:card" content="summary_large_image">\n<script type="application/ld+json">{fiche}</script>\n', t)
    t = remplace(t, '<span class="logo"><img src="assets/img/logo-tfp-renov.png" alt="TFP Rénov, rénovation intérieure et extérieure" width="512" height="198"></span>',
                 '<a class="logo" href="index.html"><img src="assets/img/logo-tfp-renov.png" alt="TFP Rénov, retour à l’accueil" width="512" height="198"></a>')
    t = remplace(t, 'Vos travaux de rénovation : étude et devis gratuits.', f'Votre rénovation à {ville}, du toit au sol.')
    t = remplace(t, 'une seule entreprise pour tout votre chantier.', f'TFP Rénov intervient à {ville} et dans {dans_dept}.')
    t = remplace(t, '<li>Pyrénées-Orientales et Aude</li>', f'<li>Intervention à {ville} et dans les communes voisines</li>')
    t = remplace(t, 'Vos coordonnées servent uniquement à traiter votre demande de devis.</p>', 'Vos coordonnées servent uniquement à traiter votre demande de devis. <a href="index.html">Voir tout le site</a></p>')
    t = re.sub(r'<script>\n\(\(\) => \{.*?</script>\n', '', t, flags=re.S)
    t = remplace(t, 'data-lead="devis-pub"', 'data-lead="devis-ville"')
    t = remplace(t, 'name="commune" type="text"', f'name="commune" type="text" value="{ville}"')
    t = remplace(t, f'name="departement" value="{dept}"', f'name="departement" value="{dept}" checked')
    t = remplace(t, '<details name="faq" open><summary>Le devis est-il vraiment gratuit',
                 f'<details name="faq" open><summary>Intervenez-vous à {ville}&nbsp;?</summary><p>Oui. Notre entreprise est basée à Perpignan et nous nous déplaçons à {ville} et dans le reste {du_dept} pour la visite, le devis et le chantier. La visite est gratuite, comme le devis.</p></details>\n      <details name="faq"><summary>Le devis est-il vraiment gratuit')
    autres = ''.join(f'<li><a href="renovation-{a}.html">{v}</a></li>' for a, v, _, _ in VILLES if a != adresse)
    bloc = f'''<section class="lp-section">
  <div class="wrap">
    <div class="head">
      <h2>Autour de <em>{ville}</em></h2>
      <p>Nous nous déplaçons aussi dans les communes voisines.</p>
    </div>
    <ul class="places">{''.join(f'<li>{c}</li>' for c in voisines)}</ul>
    <p class="note">Nos métiers</p>
    <ul class="places places-links"><li><a href="couvreur-perpignan.html">Couvreur à Perpignan</a></li><li><a href="facadier-perpignan.html">Façadier à Perpignan</a></li><li><a href="macon-perpignan.html">Maçon à Perpignan</a></li><li><a href="plaquiste-isolation-perpignan.html">Plaquiste et isolation à Perpignan</a></li><li><a href="carreleur-perpignan.html">Carreleur à Perpignan</a></li><li><a href="peintre-perpignan.html">Peintre à Perpignan</a></li><li><a href="renovation-interieure-perpignan.html">Rénovation intérieure à Perpignan</a></li></ul>
    <p class="note">Nos autres secteurs dans les Pyrénées-Orientales et l’Aude</p>
    <ul class="places places-links">{autres}</ul>
  </div>
</section>

<section class="lp-section contact">'''
    t = remplace(t, '<section class="lp-section contact">', bloc)
    (racine / f'renovation-{adresse}.html').write_text(t, encoding='utf8')
    print('renovation-' + adresse + '.html')
