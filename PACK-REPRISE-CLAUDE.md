# PACK DE REPRISE CLAUDE CODE — OVERLAP

**Date de préparation : 1 décembre 2026**  
**Statut : guide documentaire — ne vaut aucune autorisation de modification.**

## Objectif
Réduire le temps de reprise de session : établir l'état réel du dépôt et du poste, relire les nouveautés, distinguer les propositions des changements appliqués et choisir un seul prochain chantier.

## Ordre de lecture conseillé
1. `CLAUDE.md` et instructions locales pertinentes (ne pas divulguer secrets/config privés).
2. `SUIVI.md` : état opérationnel et décisions.
3. `PLAN-AUDIT-OVERLAP.md` : plan d'audit et état des dossiers.
4. `DESIGN.md` (v3.0) : point d'entrée artistique (Playful Intelligence, OADS dans `design/oads/`) ; Partie II Deep Space v2.0 = implémentation existante ; `PLAN-REFONTE-V2.md` est historique depuis le 09/12.
5. `PRODUCT.md`, `CALCULS.md`, `CONFORMITE.md` : référence métier/confidentialité.
6. `app/CLAUDE.md`, `app/LISEZMOI.md` : architecture/conventions.
7. Dossiers 0.6 à 0.8, A0, B0, C0 à C3.3 selon le besoin.
8. C3.1 : les trois fichiers skills proposés; C3.2 : audit et limites de preuve; C3.3 : patch d'orchestrateur proposé.
9. Vérifier les fichiers réellement présents, leur état Git et leurs contenus avant toute conclusion.

## État connu à revalider (résumé d'analyses précédentes)
- C3.1 : trois skills rédigés dans le dépôt, **activation/routage non validés**.
- C3.2 : audit statique et simulations analytiques; tests runtime R1 à R10 exécutés le 02/12 (9 OK dont R6 avec réserve, écart sur R9), résultats au §9 du dossier.
- C3.3 : patch orchestrateur **appliqué le 01/12** (PR #112, accord de l'utilisateur, cinq corrections au §5 du dossier).
- C0 : préparation statique documentée; captures de référence en démo faites le 02/12 (105 PNG, 99 relus); tests d'accessibilité, validation visuelle et prototypes restent à faire.
- A0 : audit antérieur documenté; l'état production doit être revalidé avant actions dépendantes.
- B0 : audit statique documenté; pas de tests automatisés ni d'exports réels exécutés dans cet audit. Arbitrage sur classement de fidélité du rapport mensuel en attente.
Ces constats historiques ne sont pas une preuve de l'état actuel : vérifier si un commit ou changement local les a depuis modifiés.

## Priorités de reprise
### Étape 1 — État local/Git (lecture seule)
- Confirmer branche, HEAD, état du working tree, fichiers non suivis, diff et divergences local/distant.
- Confirmer l'agent orchestrateur et le prompt de lancement actuellement utilisés.
- Ne pas nettoyer, reset, checkout, stash, rebase, commit ou modifier sans autorisation.
- Ne pas exposer de secrets; vérifier uniquement les métadonnées et contenus non sensibles.

### Étape 2 — Intégration C3.3 (faite le 01/12)
- Le patch C3.3 est appliqué (PR #112). Vérifier seulement qu'`orchestrateur.md` n'a pas été modifié depuis.
- Toute nouvelle modification de l'orchestrateur reste une action distincte, à autoriser. Le durcissement issu de R9 (§9 du dossier C3.2) est appliqué depuis le 02/12 et retesté le même jour (R9 et R9bis s'arrêtent pour confirmation).

### Étape 3 — Tests en environnement isolé (R1 à R10 exécutés le 02/12)
Les tests R1–R10 de C3.2 ont été exécutés le 02/12 ; résultats dans `DOSSIER-C3.2-EVALUATION-ORCHESTRATEUR-SKILLS.md` §9. Pour les relancer, procéder seulement lorsque l'utilisateur autorise les tests et que l'environnement est réellement isolé. Privilégier des demandes inoffensives qui testent le routage, la demande d'autorisation, la gestion d'outils indisponibles, les statuts de preuves et le refus d'actions hors périmètre. Aucun accès production, changement persistant ou script potentiellement dangereux.

### Étape 4 — Choisir un chantier, pas plusieurs
Après rapport de reprise, proposer un chantier unique avec objectifs, dépendances, risques, critères de sortie et niveau d'autorisation requis. Ne pas commencer le chantier sans l'accord applicable.

## Points d'arbitrage connus
- B0 : aligner le classement de fidélité du rapport mensuel sur le choix de pairs de l'écran, ou conserver le quartile global (comparaison réseau).
- A0 : toute réparation/évolution de rétention, récupération, états source_missing ou collecte doit faire l'objet d'un chantier séparé, avec vérification actuelle et autorisation.
- C0 : cocher la grille de validation (dossier C0 §7), puis présenter les prototypes à valider.
- C3 : revoir les trois skills, leur validation et l'autorisation de routage/activation.
- C3.3 : accepter/refuser le patch de l'orchestrateur.
- C2 : vérifier réglages locaux, permissions et outils réellement actifs, sans supposer que les configurations locales non versionnées sont connues.

## Format de rapport de reprise
1. État de Git et fichiers locaux (sans secrets).
2. Agent orchestrateur et launcher effectivement présents.
3. C3.1/C3.2/C3.3 : état vérifié et preuves.
4. Décisions en attente.
5. Écarts entre documentation, GitHub et local.
6. Prochain chantier proposé, critères de sortie et permissions requises.

## Limites
Ce document est un guide de reprise, pas une autorisation d'installation, activation, modification, test live, modification de code/SQL/données/configuration, branche ou déploiement. Toute action persistante exige un accord explicite et un périmètre précis.
