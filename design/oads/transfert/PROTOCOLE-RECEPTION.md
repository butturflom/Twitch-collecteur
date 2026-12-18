# Recette OPT-T2 — procédure de transfert
1. Décompresser en espace privé temporaire, vérifier MANIFESTE.json (SHA-256 et taille), puis archives privées selon leurs index. Ne pas copier les images dans le dépôt public.
2. Relever main actuel, PR, SUIVI, registre, décisions et résultats OPT/ENV récents. Comparer aux snapshots historiques, sans écraser les travaux locaux.
3. Lire Master Specification et index, puis seulement les sections utiles. Examiner les 17 attentes de RECETTE-G1.md et produire un verdict PASS/PARTIAL/FAIL/BLOCKED/NOT RUN/N/A avec preuve pour chacune.
4. Réconcilier DEC, D17, autorités, contradictions, paramètres candidats, suspensions, dépendances et permissions. Signaler les références non disponibles et les écarts de version.
5. Vérifier la fermeture réelle de T0/T1, les tags, C12 et anomalies. G0 proposé : isoler les exceptions et demander leur acceptation. Ne pas créer de tags ni changer de configuration au titre de cette recette.
6. Comparer ROADMAP-INDEX.csv au Control Center actuel, conserver IDs et alias ; proposer les lignes manquantes, sans import automatique ni changement de schéma.
7. Présenter les arbitrages nécessaires à G1 et ceux différables, avec justification, risque, responsable et critère de reprise. Ne pas exiger que tous les paramètres de prototype soient résolus avant recette si leur report est sûr et accepté.
8. Restituer une matrice des 17 attentes, un diff documentaire proposé, la roadmap réconciliée, les écarts, preuves et autorisations restantes. Demander au propriétaire de déclarer l'OADS recevable et valider la roadmap. Ne pas franchir G1 soi-même.
9. Après accord séparé, préparer T3 : intégration des seuls documents autorisés dans design/oads/, DESIGN point d'entrée, archive Deep Space, SUIVI et instructions cohérents. T4 et suivants restent soumis à un lancement par lot. Aucune fusion, publication ou déploiement implicite.

## Routage contextuel proposé
C0 : mission, sécurité, invariants, autorisations. C1 : décisions et état pertinent. C2 : systèmes spécialisés selon Master Index. C3 : archives et preuves uniquement au besoin. Ne pas injecter les 58+ fichiers ni les images dans un hook. Vérifier ce comportement dans ENV-A/B avec mesures réelles ; aucun gain présumé. Une décision compatible ne bloque pas une action déjà autorisée ; une autorisation manquante reste bloquante.
