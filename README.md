# Comparateur SP95-E10 — Acigné et alentours

Version statique basée sur la liste de stations fournie dans `data/stations.json`.

## Fonctionnement

- `data/stations.json` contient la liste de référence des stations, leurs identifiants officiels et leurs noms/enseignes.
- `app.js` interroge le flux officiel des prix en filtrant uniquement ces identifiants.
- Le carburant affiché est le SP95-E10 (`e10_*`).
- Les prix sont triés par ordre croissant ; les ruptures et prix indisponibles sont affichés après les prix connus.
- `data/colors.json` définit le dégradé vert.

Aucune recherche géographique ni découverte automatique de stations n'est effectuée.

## Lancer en local

Ne pas ouvrir `index.html` par double-clic (`file://`), car le navigateur peut bloquer le chargement des fichiers JSON. Utiliser un serveur local, par exemple l'extension **Live Server** de Visual Studio Code, puis ouvrir l'adresse `http://127.0.0.1:...` fournie par l'extension.

## Déploiement GitHub Pages

1. Créer un dépôt GitHub indépendant.
2. Ajouter le contenu de cette archive à la racine du dépôt.
3. Dans **Settings → Pages**, choisir la branche `main` et le dossier `/ (root)`.
4. Enregistrer et attendre la publication.

## À savoir

Le fichier conserve les 52 entrées et identifiants fournis. Leur présence dans la configuration ne garantit pas qu'ils remontent tous encore dans le flux officiel ni que chacun propose actuellement du SP95-E10. Le site affiche uniquement les stations pour lesquelles le flux renvoie une disponibilité ou un prix E10.
