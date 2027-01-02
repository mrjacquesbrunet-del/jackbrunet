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
    ('perpignan', 'Perpignan', PO, ['Cabestany', 'Saint-Estève', 'Le Soler', 'Toulouges', 'Bompas', 'Pollestres', 'Canohès', 'Pia', 'Saleilles', 'Villeneuve-de-la-Raho']),
    ('canet-en-roussillon', 'Canet-en-Roussillon', PO, ['Sainte-Marie-la-Mer', 'Saint-Nazaire', 'Villelongue-de-la-Salanque', 'Torreilles', 'Le Barcarès', 'Saint-Laurent-de-la-Salanque', 'Cabestany']),
    ('saint-esteve', 'Saint-Estève', PO, ['Baho', 'Baixas', 'Peyrestortes', 'Le Soler', 'Saint-Féliu-d’Avall', 'Pézilla-la-Rivière', 'Villeneuve-la-Rivière']),
    ('argeles-sur-mer', 'Argelès-sur-Mer', PO, ['Collioure', 'Port-Vendres', 'Banyuls-sur-Mer', 'Saint-André', 'Sorède', 'Laroque-des-Albères', 'Palau-del-Vidre', 'Saint-Génis-des-Fontaines']),
    ('saint-cyprien', 'Saint-Cyprien', PO, ['Elne', 'Alénya', 'Latour-Bas-Elne', 'Théza', 'Corneilla-del-Vercol', 'Montescot', 'Ortaffa', 'Bages']),
    ('rivesaltes', 'Rivesaltes', PO, ['Salses-le-Château', 'Espira-de-l’Agly', 'Peyrestortes', 'Claira', 'Saint-Hippolyte', 'Cases-de-Pène', 'Estagel']),
    ('thuir', 'Thuir', PO, ['Ille-sur-Têt', 'Millas', 'Trouillas', 'Ponteilla', 'Llupia', 'Terrats', 'Fourques', 'Sainte-Colombe-de-la-Commanderie']),
    ('ceret', 'Céret', PO, ['Le Boulou', 'Maureillas-las-Illas', 'Saint-Jean-Pla-de-Corts', 'Reynès', 'Amélie-les-Bains-Palalda', 'Arles-sur-Tech']),
    ('prades', 'Prades', PO, ['Vinça', 'Marquixanes', 'Ria-Sirach', 'Codalet', 'Catllar', 'Eus', 'Villefranche-de-Conflent', 'Vernet-les-Bains']),
    ('narbonne', 'Narbonne', AUDE, ['Coursan', 'Gruissan', 'Cuxac-d’Aude', 'Vinassan', 'Salles-d’Aude', 'Montredon-des-Corbières', 'Sigean', 'Port-la-Nouvelle']),
    ('carcassonne', 'Carcassonne', AUDE, ['Trèbes', 'Pennautier', 'Villemoustaussou', 'Cazilhac', 'Palaja', 'Lavalette', 'Berriac', 'Conques-sur-Orbiel']),
    ('castelnaudary', 'Castelnaudary', AUDE, ['Villeneuve-la-Comptal', 'Saint-Martin-Lalande', 'Mas-Saintes-Puelles', 'Bram', 'Villepinte', 'Saint-Papoul', 'Labastide-d’Anjou']),
    ('lezignan-corbieres', 'Lézignan-Corbières', AUDE, ['Ferrals-les-Corbières', 'Conilhac-Corbières', 'Fabrezan', 'Ornaisons', 'Luc-sur-Orbieu', 'Escales', 'Cruscades']),
    ('limoux', 'Limoux', AUDE, ['Pieusse', 'Cournanel', 'Saint-Hilaire', 'Alet-les-Bains', 'Magrie', 'Pomas', 'Couiza', 'Quillan']),
]

CONTEXTES = {'perpignan': 'Perpignan mêle des maisons de ville anciennes dans le centre, des pavillons dans les quartiers plus récents et des villas dans les communes de la première couronne. La tramontane y souffle fort une bonne partie de l’année : c’est elle qui déplace les tuiles et fatigue les enduits exposés au nord-ouest.',
             'canet-en-roussillon': 'À Canet et sur le littoral de la Salanque, les bâtiments vivent avec l’air marin : le sel et le vent attaquent les enduits, les peintures extérieures et les ferronneries plus vite qu’à l’intérieur des terres. Beaucoup de logements sont des résidences de vacances, qu’on rénove hors saison.',
             'saint-esteve': 'Saint-Estève et les villages de la vallée de la Têt sont surtout faits de pavillons et de maisons de village. Le secteur est à quelques minutes de notre base de Perpignan, ce qui simplifie les visites et le suivi de chantier.',
             'argeles-sur-mer': 'D’Argelès à la Côte Vermeille, les maisons sont exposées à l’air marin, et au pied des Albères les terrains sont souvent en pente. Les villages comme Collioure ont des rues étroites et des maisons anciennes, où l’accès au chantier se prépare dès la visite.',
             'saint-cyprien': 'Saint-Cyprien et la plaine d’Elne réunissent des résidences de bord de mer et des maisons de village. L’air marin et le vent y usent les toitures et les façades, et les logements de vacances se rénovent le plus souvent entre deux saisons.',
             'rivesaltes': 'Rivesaltes et la vallée de l’Agly sont parmi les secteurs les plus exposés à la tramontane. On y trouve des maisons de village mitoyennes au cœur des bourgs et des pavillons en périphérie, avec des toitures en tuiles qu’il faut surveiller après les coups de vent.',
             'thuir': 'Thuir et les Aspres, ce sont des bourgs anciens et des villages entourés de vignes, avec beaucoup de maisons de village en pierre et de mas. Les murs épais et les charpentes anciennes demandent de regarder l’existant de près avant de chiffrer.',
             'ceret': 'Céret et le Vallespir sont au pied des Pyrénées : les villages y sont plus humides et plus arrosés que la plaine, et les maisons anciennes aux rues étroites y sont nombreuses. Le trajet depuis Perpignan passe par Le Boulou.',
             'prades': 'Prades et le Conflent sont en moyenne vallée de la Têt, avec des hivers plus froids que sur la plaine et des maisons en pierre dans les villages. L’isolation et l’état des toitures y comptent davantage qu’en bord de mer.',
             'narbonne': 'Narbonne et le Narbonnais sont balayés par le cers, le vent du nord-ouest, et par le marin venu de la mer. Le secteur va des maisons de ville du centre aux résidences du littoral, vers Gruissan et Port-la-Nouvelle. Nous nous y déplaçons depuis Perpignan par l’autoroute A9.',
             'carcassonne': 'Carcassonne et ses environs mêlent des maisons de ville, des pavillons et des maisons de village dans la vallée de l’Aude. C’est le secteur le plus éloigné de notre base de Perpignan : nous y regroupons la visite et le chiffrage en un seul déplacement.',
             'castelnaudary': 'Castelnaudary et le Lauragais sont un pays de bourgs et de fermes, exposé au vent d’autan et au cers. Les bâtiments anciens y sont nombreux, avec des toitures et des murs qui demandent un diagnostic avant travaux.',
             'lezignan-corbieres': 'Lézignan et les Corbières sont un secteur de villages viticoles, entre Narbonne et Carcassonne. On y rénove surtout des maisons de village et des bâtiments anciens, dans des bourgs exposés au cers.',
             'limoux': 'Limoux et la haute vallée de l’Aude sont faits de bourgs et de villages aux maisons anciennes, jusqu’à Quillan. Le climat y est plus frais et plus humide que sur le littoral, ce qui pèse sur les toitures et les façades.'}

modele = (racine / 'devis.html').read_text(encoding='utf8')


def remplace(texte, ancien, nouveau):
    assert ancien in texte, ancien[:60]
    return texte.replace(ancien, nouveau)


for adresse, ville, (dept, dans_dept, du_dept), voisines in VILLES:
    t = modele
    t = re.sub(r'<!--\n  PAGE D.*?-->\n', '', t, flags=re.S)
    t = remplace(t, '<meta name="robots" content="noindex">\n', '')
    t = remplace(t, '<title>Devis de rénovation gratuit | TFP Rénov</title>', f'<title>Rénovation à {ville} et sa périphérie | TFP Rénov</title>')
    url = f'https://tfprenov.fr/renovation-{adresse}.html'
    titre = f'Rénovation à {ville} et sa périphérie | TFP Rénov'
    desc = f'Rénovation à {ville} et alentours ({", ".join(voisines[:2])}…) : toiture, façade, maçonnerie, sols, peinture, salle de bain. Devis gratuit.'
    if len(desc) > 155:
        desc = f'Rénovation à {ville} et alentours : toiture, façade, maçonnerie, sols, peinture, salle de bain. Devis gratuit.'
    fiche = json.dumps({'@context': 'https://schema.org', '@graph': [
        {'@type': 'Service', 'name': f'Rénovation à {ville} et sa périphérie', 'serviceType': 'Rénovation intérieure et extérieure', 'url': url,
         'provider': {'@id': 'https://tfprenov.fr/#entreprise'}, 'areaServed': [{'@type': 'City', 'name': c} for c in [ville] + voisines]},
        {'@type': 'GeneralContractor', '@id': 'https://tfprenov.fr/#entreprise', 'name': 'TFP Rénov', 'url': 'https://tfprenov.fr/', 'telephone': '+33983322122',
         'address': {'@type': 'PostalAddress', 'streetAddress': '126 rue Pierre Pascal Fauvelle', 'postalCode': '66000', 'addressLocality': 'Perpignan', 'addressCountry': 'FR'}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Accueil', 'item': 'https://tfprenov.fr/'},
            {'@type': 'ListItem', 'position': 2, 'name': f'Rénovation à {ville}', 'item': url}]},
    ]}, ensure_ascii=False, separators=(',', ':'))
    t = re.sub(r'<meta name="description" content="[^"]*">\n',
               f'<meta name="description" content="{desc}">\n<link rel="canonical" href="{url}">\n<meta property="og:type" content="website">\n<meta property="og:locale" content="fr_FR">\n'
               f'<meta property="og:site_name" content="TFP Rénov">\n<meta property="og:title" content="{titre}">\n<meta property="og:description" content="{desc}">\n'
               f'<meta property="og:url" content="{url}">\n<meta property="og:image" content="https://tfprenov.fr/assets/img/accueil-facade.jpg">\n'
               f'<meta name="twitter:card" content="summary_large_image">\n<script type="application/ld+json">{fiche}</script>\n', t)
    t = remplace(t, '<span class="logo"><img src="assets/img/logo-tfp-renov.png" alt="TFP Rénov, rénovation intérieure et extérieure" width="512" height="198"></span>',
                 '<a class="logo" href="index.html"><img src="assets/img/logo-tfp-renov.png" alt="TFP Rénov, retour à l’accueil" width="512" height="198"></a>')
    t = remplace(t, 'Vos travaux de rénovation : étude et devis gratuits.', f'Votre rénovation à {ville} et sa périphérie, du toit au sol.')
    t = remplace(t, 'une seule entreprise pour tout votre chantier.', f'TFP Rénov intervient à {ville}, {voisines[0]}, {voisines[1]}, {voisines[2]} et dans tout le secteur.')
    t = remplace(t, '<li id="lp-zone">Pyrénées-Orientales et Aude</li>', f'<li id="lp-zone">Intervention à {ville} et dans les communes voisines</li>')
    t = remplace(t, 'Vos coordonnées servent uniquement à traiter votre demande de devis.</p>', 'Vos coordonnées servent uniquement à traiter votre demande de devis. <a href="index.html">Voir tout le site</a></p>')
    t = re.sub(r'<script>\n\(\(\) => \{.*?</script>\n', '', t, flags=re.S)
    t = remplace(t, 'data-lead="devis-pub"', 'data-lead="devis-ville"')
    t = remplace(t, 'name="commune" type="text"', f'name="commune" type="text" value="{ville}"')
    t = remplace(t, f'name="departement" value="{dept}"', f'name="departement" value="{dept}" checked')
    t = remplace(t, '<details name="faq" open><summary>Le devis est-il vraiment gratuit',
                 f'<details name="faq" open><summary>Intervenez-vous à {ville}&nbsp;?</summary><p>Oui. Notre entreprise est basée à Perpignan et nous nous déplaçons à {ville}, dans les communes voisines ({', '.join(voisines[:5])}…) et dans le reste {du_dept} pour la visite, le devis et le chantier. La visite est gratuite, comme le devis.</p></details>\n      <details name="faq"><summary>Le devis est-il vraiment gratuit')
    autres = ''.join(f'<li><a href="renovation-{a}.html">{v}</a></li>' for a, v, _, _ in VILLES if a != adresse)
    bloc = f'''<section class="lp-section">
  <div class="wrap">
    <div class="head">
      <h2>{ville} et <em>sa périphérie</em></h2>
      <p>Les communes du secteur où nous nous déplaçons pour la visite, le devis et le chantier.</p>
    </div>
    <p class="fiche">{CONTEXTES[adresse]}</p>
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
