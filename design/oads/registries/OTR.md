# OTR — Overlap Token Registry | TR-03.07
Statut : index candidat, pas de configuration de production. Autorités : Foundations, OUI, ODVS, OMS et décisions utilisateur ; DESIGN reste le point d'entrée du dépôt. Les valeurs exactes ne sont pas validées par leur inscription.

## Contrat
Trois niveaux : primitive (valeur), sémantique (rôle), composant (alias de rôle). Identifiant stable `token.<famille>.<role>`, indépendant de la valeur. Chaque fiche porte type, unité, valeur ou référence, contexte, source, statut, dépendances, consommateurs, preuve et version. Une valeur inconnue reste null ; aucune valeur par défaut inventée. Les identifiants sont proposés, non installés. Les thèmes ne changent pas les encodages analytiques.

| Chantier | Responsabilité | Source / condition |
|---|---|---|
| OTR-01 | Architecture et résolution | REC-06 stratégie tokens |
| OTR-02 | Couleurs primitives et rôles | Foundations FND-02/03 |
| OTR-03 | Typographie | FND-04, licences et glyphes à tester |
| OTR-04 | Espacement et dimensions | OUI, tailles à tester |
| OTR-05 | Surfaces, bordures, élévations | FND-03, contraste réel |
| OTR-06 | Composants | OUI, alias par état |
| OTR-07 | Données | ODVS, couleurs communautaires conservées |
| OTR-08 | Mouvement | OMS, plages non définitives |
| OTR-09 | Matériaux et lumière | FND-08, prototypes suspendus |
| OTR-10 | Accessibilité | Constitution, OPT-T1 partiel |
| OTR-11 | Exports | REC-03 exports, parité |
| OTR-12 | Migration | REC-06, inventaire réel à faire |

## Résolution
Contexte = représentation + thème + état + profil mouvement + qualité + support. La réduction du mouvement et les contraintes de lisibilité priment sur les effets décoratifs. Résoudre les alias sans cycle ; absence de valeur = blocage du prototype concerné, maintien du rendu existant en production. Pas de changement silencieux de couleur communautaire, de seuil ou de rayon analytique. Les tokens de matériau ne contiennent pas de métrique.

Le catalogue JSON est un index de travail : les valeurs nulles et plages ne sont pas compilables en CSS de production. Les références aux documents existants évitent de recopier leurs règles. Voir MIGRATION-REGISTRES.md.

