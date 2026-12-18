# Overlap — TR-02.10 | Cartographie des sources d’autorité

Version 0.1 — 17 décembre 2026 — dossier de transfert, non normatif avant intégration OPT.

## 1. Objet et preuves

Réconcilier le futur OADS avec le pilotage existant, sans créer de registre concurrent. Sources inspectées : CLAUDE.md racine, SUIVI.md, IDEES.md, DESIGN.md, ART_DIRECTION.md, UI_DESIGN_SYSTEM.md, orchestrateur.md et TR-02.01/REGISTRE-DECISIONS.md. Les chemins ci-dessous sont ceux déclarés dans ces documents ; les fichiers non fournis ne sont pas réputés vérifiés.

- CLAUDE.md, lignes 7–17 : hiérarchie existante ; lignes 100–117 : un fichier, un rôle et responsabilités.
- SUIVI.md, ligne 186, décision D5 du 08/12 : Control Center dérivé, registre mis à jour dans la même PR, accès local uniquement.
- IDEES.md, lignes 172–196 : CC1/CC2, journal, outil cc.mjs, contrôle de cohérence ; réalisation déclarée, non testée ici.
- orchestrateur.md, sections Routage, Délégation, Contrôle et Niveaux d’autorisation : responsabilités et N0–N3.
- DESIGN.md, introduction : Deep Space v2.0 encore déclaré officiel dans la copie reçue. Le choix B du propriétaire dans notre échange le remplace comme cible, sans autoriser une refonte immédiate.
- ART_DIRECTION.md et UI_DESIGN_SYSTEM.md, introduction : déjà marqués historiques depuis le 09/12. Il ne faut donc pas prétendre que leur archivage est absent ; vérifier plutôt les liens actifs et les renvois devenus anciens.

## 2. Matrice d’autorité

| Information | Autorité existante | Destination OADS proposée | Action |
|---|---|---|---|
| Décision utilisateur | SUIVI.md §4 ; §5 pour remplacées | Lien vers décision | Enregistrer le choix B et sa portée |
| État des chantiers et PR | SUIVI.md | Références de lots | Conserver |
| Idées et plans | IDEES.md, tenu par orchestrateur | Liens vers propositions | Importer après dédoublonnage |
| Produit et périmètre | PRODUCT.md | Références fonctionnelles | Préserver |
| Identité et règles visuelles | DESIGN.md | Spécifications spécialisées OADS | Réconcilier ; DESIGN reste point d’entrée |
| Formules, sources, limites | CALCULS.md | Contrats métriques par référence | Ne pas recopier les formules en parallèle |
| Robustesse statistique | ETUDE-STATISTIQUE.md (déclaré) | Liens vers verdicts | Vérifier avant toute nouvelle métrique |
| Confidentialité | CONFORMITE.md (déclaré) | Références | Préserver |
| Invariants techniques | CLAUDE.md, app/CLAUDE.md (second non fourni) | Critères par référence | Préserver |
| Routage et délégation | orchestrateur.md | Index de consultation OADS | Adapter après audit |
| Modèles et rétention | SUIVI.md §7 et §8 | Aucun doublon | Conserver |
| Procédures spécialisées | .claude/agents, skills, CLAUDE.md local | Liens contextuels | Audit OPT |
| Hooks | .claude/hooks | Rappels non normatifs | Vérifier les copies |
| Versions | CHANGELOG.md et versions dans code | Preuves par lien | Conserver |
| Statuts affichés | control-center/data/registry.csv | Aucun registre parallèle | Vue dérivée |
| Règles d’état | control-center/README.md (non fourni) | Correspondance à vérifier | Ne pas inventer le schéma |
| Journal | control-center/data/journal.csv ; journal-auto.csv local | Liens de preuve | Vérifier les scripts |
| Références visuelles | Pas de registre confirmé | Index OADS contextualisé | Proposer, non normatif |
| Tokens | DESIGN.md + code existant à auditer | Catalogue spécialisé, autorité à désigner par token | Pas de valeurs finales inventées |
| Archives | archives/ ; archives externes déclarées | Index et conditions de reprise | Préserver |

## 3. Hiérarchie et conflits

Respecter la hiérarchie de CLAUDE.md : décision utilisateur > produit/design > invariants > procédures > copies. La hiérarchie ne permet pas de modifier des calculs, la confidentialité ou la sécurité au nom d’une préférence visuelle. Un conflit inter-domaines est remonté au propriétaire. Les niveaux R0–R3 restent une proposition de criticité normative, indépendante des autorisations N0–N3 existantes. Une maquette ne tranche ni une formule ni une faisabilité. Une décision récente ne remplace que les décisions incompatibles de même portée.

Pendant OPT, Deep Space est une référence de l’implémentation à préserver, non la cible. Playful Intelligence est la cible ; les détails OADS non consolidés restent en attente. Aucun agent ne doit improviser les spécifications manquantes.

## 4. Routage minimal proposé

| Mission | Lire en priorité | Écrire après autorisation | Preuve attendue |
|---|---|---|---|
| Question simple | Source du sujet | Rien | Référence |
| Design UI | DESIGN, OADS section UI, PRODUCT, app/CLAUDE | Code et spécification propriétaire si changement validé | Captures, tests, accessibilité |
| Planète/Bean | DESIGN, OADS 3D/ODVS, CALCULS si encodage | Composants concernés | Test visuel, exactitude, performance |
| Nouvelle métrique | CALCULS, étude statistique, PRODUCT, conformité | IDEES puis CALCULS si approuvée | Formule, population, période, limites, tests |
| Bug | Invariants, code ciblé, SUIVI | Correctif autorisé, suivi/version selon règles | Reproduction et test |
| Supabase | CLAUDE, CALCULS, conformité, skill dédié | Aucun accès direct sans accord N2 ; écriture N3 distincte | Audit statique ou preuve autorisée |
| Idée | IDEES, PRODUCT | IDEES via orchestrateur | Évaluation et décision |
| Clôture lot | SUIVI, règle d’état CC, tests | SUIVI et registre dérivé même PR | Résultats, PR, limites |
| Reprise suspendue | Archive, IDEES, SUIVI, dépendances | Plan après validation | Autorisation de reprise |
| Conflit | Sources en désaccord et décision applicable | Source inférieure seulement après résolution autorisée | Trace du conflit et arbitrage |

Chargement contextuel proposé : C0 repères et mission ; C1 règles applicables ; C2 spécifications spécialisées ; C3 archives seulement si nécessaire. Ne pas injecter tout OADS dans les hooks.

## 5. Réconciliation des douze registres envisagés

| Registre conceptuel | Destination | Statut |
|---|---|---|
| Décisions | SUIVI §4/5 | Réutiliser |
| Règles | CLAUDE, DESIGN, PRODUCT, CALCULS selon domaine | Indexer |
| Propositions | IDEES | Réutiliser |
| Contradictions | Dossier OPT temporaire puis arbitrages SUIVI | Proposé |
| Arbitrages | SUIVI ; idées non tranchées dans IDEES | Réutiliser |
| Chantiers | SUIVI/IDEES | Réutiliser |
| Dépendances | Plans IDEES et liens de lots | Étendre si nécessaire |
| Visuels | Index OADS | Proposé |
| Tokens | Spécification design spécialisée + correspondance code | À auditer |
| Métriques | CALCULS + étude statistique | Réutiliser |
| Validation | Preuves tests/PR et suivi | Étendre si nécessaire |
| Archives | Archives existantes + index de reprise | Réutiliser |

Aucun nouveau registre JSON normatif n’est requis par cette proposition. Un index peut être généré à partir des sources, sans devenir éditable comme seconde vérité.

## 6. Protocole d’import du registre TR-02.01

Pour chaque DEC-001 à DEC-074 : relever le statut et la provenance, retrouver une décision existante ou identifier une nouvelle entrée, vérifier la portée et les conflits, proposer une destination unique, conserver l’alias DEC dans une table de correspondance temporaire, obtenir l’autorisation requise, vérifier la mise à jour dérivée. Les orientations O ne deviennent pas des décisions explicites V par import ; les P/T restent à arbitrer/tester ; les H/S ne deviennent pas des instructions actives. Les identifiants P/CTR/R0 historiques ne sont pas assimilés automatiquement aux DEC. Ne pas déclarer un lot terminé sur la seule présence d’une spécification.

## 7. Contrat de suivi proposé

Chaque lot doit pouvoir référencer : identifiant existant, objectif, source d’autorité, état réel, maturité de spécification, autorisation, dépendances, critères d’acceptation, preuve, limites et prochaine action. Ce sont des besoins logiques, pas des colonnes CSV imposées. Mapper vers les champs existants avant toute extension. Préserver la distinction entre terminé techniquement et validé par le propriétaire. Respecter D5 : même PR pour SUIVI et registre dérivé ; journal selon le fonctionnement existant. Ne pas exposer le Control Center publiquement.

## 8. Critères de sortie et blocages

| Contrôle | État |
|---|---|
| Autorités principales identifiées | Initial réalisé |
| D5 et règle un fichier/un rôle respectées dans la proposition | Réalisé |
| Anciennes directions contextualisées | Initial réalisé |
| Routage et destinations proposés | Réalisé |
| Correspondance exhaustive DEC vers identifiants dépôt | En attente OPT |
| Schéma CSV et états réels vérifiés | Bloqué : fichiers CC absents |
| Scripts cc.mjs et audit-projet.mjs testés | Non exécutés |
| Audit des sept skills | Incomplet |
| Réconciliation physique et validation propriétaire | En attente |

À récupérer : retour OPT, control-center/README.md, SPECIFICATIONS.md, data/registry.csv, scripts/cc.mjs, scripts/audit-projet.mjs, app/CLAUDE.md, ETUDE-STATISTIQUE.md, CONFORMITE.md et archive .claude ciblée si nécessaire. Certains anciens envois ont expiré. Aucun fichier du dépôt, réglage, service ou base n’a été modifié.

## 9. Suite

TR-03.01 peut commencer en parallèle sous forme de constitution candidate, en réutilisant les invariants existants et en distinguant règles proposées et décisions confirmées. La publication normative et la refonte restent conditionnées au retour OPT et à la validation du propriétaire.
