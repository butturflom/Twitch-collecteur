# Overlap Control Center

MVP indépendant construit après validation des spécifications v0.1.

## Utilisation

Le tableau de bord charge data/registry.csv en lecture seule. Servez **seulement le dossier control-center/**, et **seulement pour cette machine** : servir la racine du dépôt exposerait `config.json` (clé secrète Supabase, sel, code du tableau) à tout le réseau local.

Depuis la racine du projet :

    python -m http.server 8000 --bind 127.0.0.1 --directory control-center

Puis ouvrir http://127.0.0.1:8000/. Le lien de pied de page vers `../audit/README.md` ne fonctionne pas dans ce mode.

Le registre est une vue dérivée : `SUIVI.md` et `IDEES.md` font foi (décision D5 du 08/12, `SUIVI.md` §4).

Le bouton « Lire GitHub » appelle uniquement les métadonnées publiques de butturflom/Twitch-collecteur. Il ne pousse aucun changement. L'export CSV crée une copie locale du registre courant.

## Périmètre

- Vue générale avec indicateurs, alertes et limites d'accès.
- Vue Avancement avec chantiers regroupés, statuts réalisés / en cours / à réaliser, responsables et dépendances.
- Référentiel de neuf disciplines, avec périmètre, spécialités techniques, routage suggéré et preuves utiles.
- Triage local des idées et corrections : discipline principale, domaines associés, contexte, responsable suggéré et statut d'analyse.
- Registre filtrable et extensible par ligne.
- Modification locale d'un statut et d'une validation, avec historique conservé dans le navigateur.
- Chronologie des jalons documentés et des modifications locales.
- Décisions, contradictions et protocole de validation technique/produit.
- Recommandations contextualisées dans Décisions, filtrables par urgence (bloquante, haute, normale, basse), avec prochaine étape et IDs du registre à l'appui. L'urgence exprime les dépendances/risques documentés, sans inventer d'échéance.
- Références canoniques et SHA observés.
- Bibliothèque visuelle pour déposer des PNG d'état actuel, maquettes ou inspirations, ajouter un contexte, voir les aperçus et télécharger les fichiers.
- Synchronisation GitHub en lecture seule, avec comparaison au dernier instantané du navigateur.

Le registre initial est une copie versionnée de audit/registre.csv; le code et les données de l'application sont séparés du dépôt Overlap, de Supabase et de sources/. Les modifications de statut, les propositions et les PNG de la bibliothèque visuelle restent dans le stockage local du navigateur sur cet appareil et ne remplacent pas automatiquement le CSV versionné. Ils ne sont donc pas synchronisés entre deux ordinateurs. Les PNG peuvent être téléchargés depuis leur fiche pour les joindre à une conversation ou les transférer manuellement. Une proposition retenue doit être reprise explicitement dans le registre versionné après analyse et accord du propriétaire.
