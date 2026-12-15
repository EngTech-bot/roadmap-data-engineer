# Guide d'utilisation de l'application interactive

## Ouvrir l'application
Double-cliquez sur `index.html` (ou ouvrez-le avec Chrome, Edge ou Firefox). Aucune installation, aucun serveur ni connexion Internet n'est nécessaire. Gardez les dossiers `assets/` et `data/` à côté du fichier `index.html`.

## Espaces disponibles (menu de gauche ; bouton ☰ sur mobile)
| Espace | Contenu |
|---|---|
| Accueil | Chiffres clés, accès rapides, concepts les plus cités dans les offres |
| Roadmap globale | Les 7 étapes (E0 à E6) avec toutes les compétences ; filtres ; survol = prérequis surlignés |
| Roadmaps par domaine | 11 domaines dépliables ; notions, sous-notions, savoir-faire ; schéma SVG du domaine |
| Fiche compétence | 17 rubriques, niveaux par profil, prérequis cliquables, compétences débloquées, sources |
| Dépendances | Choix d'une compétence : chaîne complète des prérequis et compétences débloquées |
| Parcours et projets | Étapes, activités, validation ; 6 projets intégrateurs dépliables |
| Spécialisations | 6 spécialisations observées dans les offres |
| Architectures | 5 architectures de référence, composants reliés aux compétences |
| Technologies | Outils par fonction, filtrables par type et par nom |
| Schémas | Les 28 schémas SVG avec zoom (molette, boutons, touches + et −) et déplacement (glisser, flèches) |
| Autoévaluation | Niveau actuel 0–4 par compétence, profil cible, progression, écarts ; sauvegarde locale |
| Sources et méthodologie | Méthode, échantillon, limites, registre des sources |

## Rechercher et filtrer
- La barre de recherche (en haut) cherche dans les intitulés, définitions, notions, savoir-faire et outils, sans tenir compte des accents.
- Les filtres (domaine, priorité/catégorie, profil + niveau minimal, spécialisation, statut, preuve) estompent les compétences qui ne correspondent pas. « Réinitialiser » rétablit tout.

## Lire une carte compétence
Bande colorée = domaine ; badge = catégorie (PRÉ, SOC, REC, SPÉ, AVA) doublée par le style de bordure ; points ●●● = niveau de preuve ; ★ = émergent. Au survol : rouge = prérequis strict, orange = recommandé, vert = compétence débloquée.

## Autoévaluation
Choisissez un profil cible puis votre niveau pour chaque compétence. Chaque modification est enregistrée automatiquement dans le stockage local du navigateur (rien n'est envoyé sur Internet). « Exporter (JSON) » télécharge vos réponses ; « Réinitialiser » efface tout. L'effacement des données du navigateur supprime aussi l'autoévaluation.

## Mettre à jour les données
Les données proviennent de `02_Referentiel_Pedagogique/Referentiel_Roadmap.json`. Après modification, régénérez `data/referentiel.js` avec `06_Sources_Generation/Scripts/build_app.py` (voir 00_README.md).
