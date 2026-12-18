# Contrat candidat de validation OMS
Tous les tests NOT RUN ; utiliser fixtures fictives, même commit de référence, navigateur, matériel, DPR, cache et contexte. Réutiliser REC-04/05/06 et OPT-T1.

| ID | Scénario | Procédure | Attendu | État |
|---|---|---|---|---|
| OMS-T01 | Réduction système | activer avant chargement puis pendant animation | état final, pas de déplacement décoratif | NOT RUN |
| OMS-T02 | Réduction manuelle | activer/désactiver avec préférence système | priorité à la réduction | NOT RUN |
| OMS-T03 | Clavier | ouvrir panneau puis fermer | focus restauré, pas de piège | NOT RUN |
| OMS-T04 | Toucher | activer sans survol | même fonction et cible stable | NOT RUN |
| OMS-T05 | Pression répétée | double action rapide | pas de double opération involontaire | NOT RUN |
| OMS-T06 | Attente réseau | retarder réponse fixture | accusé distinct du succès | NOT RUN |
| OMS-T07 | Erreur | faire échouer fixture | aucun succès affiché | NOT RUN |
| OMS-T08 | Annulation | changer filtre pendant attente | ancienne réponse ignorée | NOT RUN |
| OMS-T09 | Interruption | inverser transition à mi-course | état cohérent, pas de blocage | NOT RUN |
| OMS-T10 | Parité | comparer trois rendus disponibles | mêmes chiffres et limites | NOT RUN |
| OMS-T11 | Manquant | injecter null puis zéro | états distincts | NOT RUN |
| OMS-T12 | Planète | sélectionner sans changer audience | rayon analytique inchangé | NOT RUN |
| OMS-T13 | Mobilité | fixture agrégée | aucune trajectoire individuelle inventée | NOT RUN |
| OMS-T14 | Restriction S4 | fixture métrique instable | pas de classement ou célébration interdite | NOT RUN |
| OMS-T15 | Contexte | changer représentation incompatible | perte annoncée, retour possible | NOT RUN |
| OMS-T16 | Gel | figer puis reprendre | collecteur non affecté | NOT RUN |
| OMS-T17 | Responsive | redimensionner pendant transition | contrôles accessibles | NOT RUN |
| OMS-T18 | Lecteur écran | mise à jour rapide | annonces utiles sans spam | NOT RUN |
| OMS-T19 | Onglet masqué | masquer puis revenir | décor arrêté, état actualisé | NOT RUN |
| OMS-T20 | Démontage | répéter montage/démontage | pas de fuite timers/RAF/abonnements | NOT RUN |
| OMS-T21 | Fallback | simuler perte WebGL si applicable | 2D et contexte préservés | NOT RUN |
| OMS-T22 | Performance | 100 planètes et interactions identiques | traces avant/après, seuils historiques distingués | NOT RUN |
| OMS-T23 | HTML autonome | ouvrir build file:// sans CDN | assets et contrôles disponibles | NOT RUN |
| OMS-T24 | Exports | export pendant transition | snapshot confirmé, chiffres et notes préservés | NOT RUN |

Preuves : commit, fixture, profil, étapes, résultat attendu/observé, capture ou trace, limites, responsable. PASS uniquement avec preuve ; FAIL si écart ; BLOCKED si dépendance ; N/A justifié. Mesurer p50/p95 des frames, FPS, latence, mémoire, poids HTML et erreurs console selon REC-06. 55 FPS à 100 planètes est historique ; 60/30 FPS sont candidats, pas résultats. Comparer au moins trois répétitions dans les mêmes conditions. Aucune validation de conformité ou performance sur planche statique.
