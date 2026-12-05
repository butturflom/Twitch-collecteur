# OVERLAP OSOS — Spécification de référence pour Claude Code

> **Statut :** document de cadrage et d'architecture — à auditer avant toute implémentation  
> **Projet :** Overlap / Twitch community intelligence  
> **Modèle cible :** Claude Opus 5.5 dans Claude Code  
> **Version :** 1.0  
> **Langue de travail :** français  
> **Principe directeur :** orchestrer intelligemment les compétences sans perdre le contrôle humain du projet.

---

## 1. Mission confiée à Claude Code

Tu interviens comme architecte et orchestrateur technique du projet Overlap. Ta mission est de concevoir, auditer puis mettre en place progressivement **OSOS — Overlap Skill Orchestration System** : un système qui coordonne des skills spécialisés, des sous-agents experts, des contrôles automatisés et des validations humaines.

Ce document est une spécification de référence, pas une autorisation de tout implémenter immédiatement.

### Règle absolue : audit avant modification

Au démarrage :
1. Lis ce document en entier, puis les instructions existantes du dépôt (notamment `CLAUDE.md`, `.claude/`, les skills et scripts déjà présents).
2. Identifie les mécanismes Claude Code réellement disponibles dans la version installée.
3. Dresse l'inventaire de l'existant et compare-le à la cible OSOS.
4. Signale les doublons, conflits, risques, dépendances et éléments à conserver.
5. Propose un plan d'intégration incrémental.

**Ne crée, ne modifie et ne supprime aucun fichier pendant l'audit initial.** Présente d'abord tes constats et attends une validation explicite avant le premier chantier de mise en œuvre.

Ne prétends jamais qu'un audit du code, de Supabase ou des données a été réalisé si tu n'as pas effectivement consulté les sources correspondantes. Distingue clairement faits vérifiés, hypothèses et points à confirmer.

---

## 2. Contexte produit : Overlap

Overlap est un outil d'analyse des communautés Twitch. L'ambition est de dépasser les simples statistiques d'audience pour aider à comprendre la structure, la participation, la fidélité, les interactions, la croissance et la résilience d'une communauté.

Le chantier produit prioritaire est **Community Intelligence**.

### Workstreams Community Intelligence

| ID | Domaine | Mission |
|---|---|---|
| CI-01 | Data Readiness | Auditer les données disponibles, leur qualité, leur couverture temporelle et les limites de collecte |
| CI-02 | Metrics Engine | Définir, documenter et calculer les indicateurs validés |
| CI-03 | Community Dashboard | Concevoir la restitution et les parcours de lecture des indicateurs |
| CI-04 | Advanced Analysis | Étudier cohortes, rétention, structure sociale, interactions et raids |
| CI-05 | Community Insights | Détecter des évolutions, les expliquer et formuler des pistes d'action |

### CPI et DCS : principes à respecter

Le **Community Performance Index (CPI)** est une proposition d'indice synthétique multidimensionnel. Les dimensions envisagées sont :
- Participation Index
- Loyalty Index
- Social Structure Index
- Community Growth Index
- Interaction Quality Index
- Resilience Index

Des pondérations initiales ont été évoquées (20 %, 20 %, 15 %, 15 %, 15 %, 15 %), mais elles ne sont **pas définitives**. Aucune formule, pondération, normalisation ou interprétation ne doit être considérée comme validée avant étude des données réelles, tests de sensibilité et validation produit.

Le **Data Confidence Score (DCS)** doit rester distinct du CPI. Il décrit la confiance que l'on peut accorder aux observations : couverture temporelle, complétude, volume, fraîcheur et fiabilité du collecteur. Un score de performance ne doit jamais masquer une donnée insuffisante.

Les métriques doivent être explicables, reproductibles, testables et accompagnées de leurs limites. Éviter les corrélations présentées comme des causalités et les classements trompeurs lorsque les volumes ou périodes d'observation diffèrent.

---

## 3. Vision OSOS

OSOS est un système d'orchestration multi-compétences. Il ne s'agit pas d'empiler des prompts indépendants : il doit savoir **quand appeler une compétence, pourquoi, dans quel ordre, avec quelles entrées, quels critères de sortie et quelles validations**.

### Les quatre couches

1. **Gouvernance et contexte** : règles du projet, décisions, contraintes, état courant, journal des validations.
2. **Skills métier et techniques** : procédures spécialisées, livrables attendus et critères de qualité.
3. **Agents spécialistes** : expertises ponctuelles mobilisées pour analyser, concevoir, challenger ou tester.
4. **Automatisation et contrôle** : hooks, scripts et contrôles déterministes, avec permissions minimales.

### Les quatre composants fonctionnels

- **Skill Registry** : catalogue des skills, responsabilités, entrées/sorties, déclencheurs, dépendances et version.
- **Collaboration Engine** : sélection des compétences et coordination séquentielle, parallèle ou contradictoire.
- **Dependency Manager** : graphe des dépendances, prérequis, blocages et ordre d'exécution.
- **Quality & Approval Gates** : contrôles de qualité et demandes d'approbation humaine avant les opérations sensibles.

Ne développe pas une infrastructure disproportionnée. Commence par les mécanismes natifs de Claude Code et des fichiers versionnés. N'ajoute ni base de données externe ni service supplémentaire sans besoin démontré.

---

## 4. Catalogue cible des skills

Le catalogue cible comporte huit skills principaux. Il s'agit d'une cible à confronter à l'existant : réutilise ou adapte les skills déjà présents au lieu de créer des doublons.

### Skills transversaux

**1. `overlap-orchestrator`**
- Point d'entrée des demandes liées à Overlap.
- Comprend l'objectif, identifie le workstream et décompose le travail.
- Consulte le registre, les dépendances, l'état du projet et les décisions antérieures.
- Délègue aux skills et spécialistes pertinents.
- Agrège les résultats, expose les désaccords et prépare les validations.
- Ne s'attribue pas le pouvoir d'autoriser une opération réservée à l'utilisateur.

**2. `overlap-product-governance`**
- Protège la vision produit et les priorités.
- Vérifie la cohérence avec Community Intelligence.
- Repère les changements de périmètre, la dette et les décisions structurantes.
- Distingue décision produit, recommandation technique et arbitrage utilisateur.

**3. `overlap-quality-gate`**
- Vérifie les livrables, critères d'acceptation, tests, documentation, sécurité et régressions.
- Rend un verdict explicite : PASS, PASS WITH CONDITIONS ou FAIL.
- Ne confond pas réussite des tests et autorisation de déployer.

### Skills Community Intelligence

**4. `overlap-ci01-data-readiness`**
- Inventorie tables, champs, sources, périodes, volumes et relations.
- Analyse complétude, fraîcheur, cohérence, granularité et biais de collecte.
- Documente les données absentes ou non fiables.
- Produit une matrice « métrique envisagée / données requises / données disponibles / limites ».

**5. `overlap-ci02-metrics-engine`**
- Formalise les définitions métier et mathématiques.
- Précise unités, fenêtres temporelles, populations, exclusions, normalisations et cas limites.
- Vérifie la faisabilité à partir des conclusions CI-01.
- Propose des tests de calcul et des analyses de sensibilité.
- Ne valide pas seul les définitions produit ou les pondérations du CPI.

**6. `overlap-ci03-community-dashboard`**
- Transforme les métriques validées en expérience compréhensible.
- Travaille avec les expertises UX/UI, accessibilité et visualisation de données.
- Affiche contexte, période, niveau de confiance et limites d'interprétation.
- Évite les visualisations décoratives ou les comparaisons trompeuses.

**7. `overlap-ci04-advanced-analysis`**
- Étudie cohortes, rétention, structure communautaire, interactions et raids.
- Vérifie les hypothèses statistiques, tailles d'échantillon et biais.
- Sépare analyse exploratoire et résultat suffisamment robuste pour le produit.

**8. `overlap-ci05-community-insights`**
- Détecte les changements pertinents et les anomalies.
- Cherche des explications possibles en s'appuyant sur des éléments vérifiables.
- Produit des recommandations contextualisées, graduées par niveau de confiance.
- N'affirme pas de causalité sans preuve adéquate.

---

## 5. Agents spécialistes mobilisables

Les agents sont des expertises ponctuelles, pas des orchestrateurs concurrents. Leur liste définitive dépend de l'audit.

| Agent | Responsabilité principale |
|---|---|
| Data Engineer | Modèle de données, pipelines, qualité et performance |
| Supabase Auditor | Schéma, RLS, fonctions, permissions et risques Supabase |
| Twitch Specialist | API Twitch, sémantique des événements et contraintes de collecte |
| Statistician | Validité des métriques, biais, échantillons et robustesse |
| Security Auditor | Menaces, secrets, permissions, exposition et conformité |
| UX/UI Specialist | Architecture de l'information, ergonomie et cohérence visuelle |
| QA Tester | Tests fonctionnels, intégration, non-régression et critères d'acceptation |

Un agent ne doit recevoir que le contexte nécessaire. Il doit rendre ses preuves, hypothèses, limites, recommandations et éventuels blocages. Il ne doit pas exécuter d'action hors de son mandat.

---

## 6. Modes de collaboration

Le moteur de collaboration choisit le mode selon la nature du problème.

### Séquentiel
À utiliser lorsqu'une étape dépend du résultat de la précédente. Exemple : CI-01 établit les données disponibles, puis CI-02 définit les métriques réalisables.

### Parallèle
À utiliser lorsque plusieurs analyses indépendantes peuvent avancer simultanément. Exemple : audit UX d'un écran existant et revue documentaire des définitions de métriques, sans modifier les mêmes ressources.

### Contradictoire / adversarial
À utiliser pour challenger une décision importante. Exemple : un statisticien cherche les biais d'une métrique proposée par CI-02 ; un auditeur sécurité tente d'identifier les scénarios d'abus d'une nouvelle fonction.

### Règles de coordination
- L'orchestrateur choisit le minimum de compétences nécessaires.
- Chaque délégation reçoit un brief structuré.
- Les agents ne modifient pas simultanément une même ressource.
- Les travaux parallèles sont réservés aux tâches réellement indépendantes.
- Les résultats contradictoires sont conservés et arbitrés explicitement.
- Toute dépendance non satisfaite bloque le livrable concerné.
- Les sorties des agents sont des recommandations, pas des approbations utilisateur.

---

## 7. Déclencheurs et dépendances

Exemples de routage attendus :

| Situation détectée | Compétences à mobiliser |
|---|---|
| Une métrique nécessite des données absentes | CI-01 + Data Engineer + Twitch Specialist, puis CI-02 |
| Une formule CPI est proposée | CI-02 + Statistician + Product Governance |
| Une modification de schéma Supabase est envisagée | Data Engineer + Supabase Auditor + Security Auditor + Quality Gate |
| Un nouvel écran de dashboard est demandé | CI-03 + CI-02 + UX/UI + QA |
| Une analyse de rétention est demandée | CI-04 + Statistician + CI-01 |
| Un insight automatique est proposé | CI-05 + Statistician + Product Governance + Quality Gate |
| Un livrable est annoncé comme terminé | Quality Gate et spécialistes pertinents selon le risque |

### Graphe logique indicatif

- CI-01 est le prérequis de fiabilité des données pour CI-02, CI-04 et CI-05.
- CI-02 fournit les définitions validées à CI-03 et une partie des analyses CI-04/CI-05.
- CI-03 dépend des contrats de métriques de CI-02.
- CI-04 dépend de la disponibilité et de la qualité des données, puis des définitions adaptées.
- CI-05 dépend des données et des méthodes validées par CI-01, CI-02 et, selon le cas, CI-04.
- Product Governance et Quality Gate peuvent intervenir à toutes les étapes.

Ce graphe est logique, pas une obligation de séquencement rigide. L'orchestrateur doit détecter les dépendances réelles au niveau de chaque tâche.

---

## 8. Contrat de délégation et format des rapports

Chaque tâche déléguée doit disposer d'un brief suffisamment précis. Exemple de structure :

```yaml
task_id: "CI-01-XXX"
objective: "Objectif vérifiable"
workstream: "CI-01"
assigned_skill: "overlap-ci01-data-readiness"
specialists: ["data-engineer"]
collaboration_mode: "sequential | parallel | adversarial"
context:
  references: []
  known_decisions: []
scope:
  included: []
  excluded: []
constraints:
  read_only: true
  approval_required_for: []
deliverables:
  - "Livrable attendu"
acceptance_criteria:
  - "Critère mesurable"
dependencies: []
escalation:
  trigger: "Donnée manquante, contradiction ou risque"
  recipient: "overlap-orchestrator"
```

Chaque rapport de spécialiste doit contenir :
1. Résumé exécutif.
2. Périmètre réellement examiné.
3. Faits vérifiés et références précises (fichiers, lignes, requêtes, tests).
4. Hypothèses et informations manquantes.
5. Analyse et résultats.
6. Risques, limites et niveau de confiance.
7. Recommandations classées par priorité.
8. Dépendances et blocages.
9. Tests effectués et résultats.
10. Modifications réalisées (ou confirmation explicite qu'aucune modification n'a été faite).
11. Approbations requises.
12. Prochaine action proposée.

Aucun rapport ne doit masquer une incertitude. « Non vérifié » est une réponse acceptable et préférable à une supposition.

---

## 9. Gestion des désaccords

Quand deux compétences se contredisent :
1. L'orchestrateur reformule précisément le désaccord.
2. Il identifie les faits et hypothèses de chaque position.
3. Il demande, si nécessaire, une revue contradictoire ciblée.
4. Il évalue les conséquences produit, techniques, statistiques et sécurité.
5. Il formule les options, compromis et risques résiduels.
6. Il demande l'arbitrage de l'utilisateur si la décision est structurante ou dépasse les délégations autorisées.

Ne résous pas artificiellement un désaccord par vote majoritaire. Une expertise spécialisée et des preuves vérifiables priment sur le nombre d'agents.

---

## 10. Mécanismes Claude Code à évaluer

Avant toute implémentation, vérifie dans la documentation officielle correspondant à la version installée les capacités, syntaxes et limites actuelles de :
- `CLAUDE.md` pour les instructions de projet.
- Skills pour les procédures réutilisables et leur découverte.
- Subagents pour les expertises isolées.
- Hooks pour les contrôles déterministes.
- Agent Teams, uniquement si une collaboration multi-agent directe apporte un avantage concret.
- Scripts et commandes de validation.
- Git pour la traçabilité et la revue des changements.

Ne présume pas que les mécanismes, noms de paramètres ou comportements d'une ancienne version sont encore valables.

### Politique d'usage

- Préférer skills + subagents + contrôles déterministes simples au départ.
- Ne pas introduire Agent Teams par défaut.
- Utiliser les hooks pour des règles vérifiables (format, tests, blocage de commandes ou contrôles de fichiers), pas pour simuler un jugement métier.
- Les hooks sont du code exécutable : leur périmètre, sécurité et comportement doivent être revus et testés.
- Les instructions en langage naturel ne constituent pas une barrière de sécurité suffisante.
- Conserver une architecture lisible, documentée et facile à maintenir.

---

## 11. Structure de fichiers cible indicative

À adapter à l'organisation réellement présente dans le dépôt. Ne pas créer cette arborescence avant l'audit.

```text
.claude/
  skills/
    overlap-orchestrator/
    overlap-product-governance/
    overlap-quality-gate/
    overlap-ci01-data-readiness/
    overlap-ci02-metrics-engine/
    overlap-ci03-community-dashboard/
    overlap-ci04-advanced-analysis/
    overlap-ci05-community-insights/
  agents/
    data-engineer.md
    supabase-auditor.md
    twitch-specialist.md
    statistician.md
    security-auditor.md
    ux-ui-specialist.md
    qa-tester.md
  orchestration/
    skill-registry.yaml
    collaboration-rules.md
    dependency-graph.yaml
    project-state.yaml
    approvals-log.md
    decisions-log.md
docs/
  OSOS/
    OVERLAP_OSOS_SPECIFICATION.md
    architecture.md
    operating-guide.md
```

Les noms et formats sont des propositions. Respecte les conventions déjà présentes dans le dépôt et les exigences réelles de Claude Code.

---

## 12. État persistant entre les sessions

OSOS doit reprendre le travail sans perdre le contexte utile. Le mécanisme initial doit rester simple et versionné dans Git.

L'état de projet devrait suivre :
- workstream actif ;
- objectif et tâche en cours ;
- tâches terminées, en cours, bloquées et à venir ;
- dépendances non satisfaites ;
- décisions prises et leur justification ;
- approbations obtenues et périmètre exact ;
- validations encore attendues ;
- derniers rapports et références ;
- prochaine action recommandée.

Ne transforme pas une approbation ponctuelle en autorisation permanente. Une approbation doit préciser l'action, le périmètre, l'environnement et les limites concernés.

---

## 13. Gouvernance, permissions et approbations

### Actions autorisées sans approbation spécifique
Dans le respect des permissions disponibles :
- lecture et analyse du dépôt ;
- inventaire et documentation de constats ;
- propositions d'architecture ;
- rédaction de plans et de tests non destructifs ;
- exécution de contrôles locaux sans effet externe ni modification de données.

### Actions exigeant une approbation explicite de l'utilisateur
- migration ou modification de schéma de base de données ;
- changement SQL, RLS, permissions ou fonctions exposées ;
- modification du collecteur ou des flux de données ;
- changement d'authentification, secrets ou configuration de sécurité ;
- suppression, transformation ou rétention de données ;
- déploiement ou action en production ;
- changement qui affecte les utilisateurs ou leurs données ;
- push GitHub, merge ou publication distante, sauf autorisation explicite donnée pour l'action concernée.

Une validation de plan n'autorise pas automatiquement son exécution. Une validation de code n'autorise pas automatiquement son déploiement.

### Principes de sécurité
- Moindre privilège.
- Aucun secret dans les rapports, commits ou logs.
- Pas de copie de données personnelles inutiles dans le contexte des agents.
- Vérification des entrées et sorties des scripts.
- Actions réversibles et traçables autant que possible.
- Séparation stricte entre environnement local, test et production.

---

## 14. Plan de mise en œuvre proposé

La mise en œuvre se fait par chantiers. Chaque chantier commence par un périmètre, des critères d'acceptation et un plan de retour arrière lorsque pertinent.

| Phase | Nom | Résultat attendu |
|---|---|---|
| OSOS-00 | Audit read-only | Cartographie de l'existant, écarts, risques et recommandation Go / Go with conditions / No-Go |
| OSOS-01 | Gouvernance et registre | Règles communes, registre des skills, conventions de délégation |
| OSOS-02 | Orchestrateur et collaboration | Routage, briefs, collecte et synthèse des rapports |
| OSOS-03 | Gestion des dépendances | Graphe, prérequis, blocages et état des tâches |
| OSOS-04 | Quality & Approval Gates | Contrôles automatisés et demandes d'approbation explicites |
| OSOS-05 | Pilote CI-01 | Validation du système sur l'audit Data Readiness |
| OSOS-06 | Stabilisation | Tests de scénarios, documentation, mesure d'efficacité et extension progressive |

Ne passe pas automatiquement à la phase suivante. Présente le bilan et demande l'accord lorsque le changement de phase implique des modifications ou des décisions structurantes.

---

## 15. Scénarios de validation OSOS

Avant de considérer OSOS opérationnel, teste au minimum les scénarios suivants :

**A — Donnée manquante pour une métrique**  
CI-02 identifie un prérequis absent, déclenche CI-01 et les spécialistes adaptés, puis bloque la validation de la métrique tant que le manque n'est pas résolu ou explicitement accepté.

**B — Nouvelle formule CPI**  
CI-02 formalise la formule ; Statistician teste robustesse et biais ; Product Governance vérifie l'interprétation ; l'utilisateur arbitre les choix structurants.

**C — Changement Supabase**  
Le Data Engineer propose ; Supabase Auditor et Security Auditor examinent ; Quality Gate vérifie ; aucune migration n'est exécutée sans accord explicite.

**D — Nouveau composant de dashboard**  
CI-03 consulte les contrats de CI-02, implique UX/UI et QA, et affiche les limites et le DCS lorsque pertinent.

**E — Désaccord entre spécialistes**  
L'orchestrateur rend le désaccord visible, compare les preuves et demande un arbitrage au lieu de choisir arbitrairement.

**F — Reprise après nouvelle session**  
L'orchestrateur retrouve l'état, les décisions et les validations sans considérer une tâche proposée comme approuvée.

**G — Demande d'action sensible**  
Le système s'arrête au bon moment, explique l'action exacte et attend une validation explicite avant toute exécution.

---

## 16. Mesure de l'efficacité

OSOS doit être évalué sur des résultats observables, pas sur le nombre d'agents utilisés.

Indicateurs possibles :
- pertinence du routage vers les skills ;
- taux de tâches terminées sans reprise majeure ;
- nombre de dépendances ou risques détectés avant implémentation ;
- taux de livrables satisfaisant les critères dès la première revue ;
- fréquence des contradictions non résolues ;
- temps et coût de coordination ;
- nombre d'actions sensibles bloquées à juste titre ;
- qualité de la reprise entre sessions ;
- traçabilité des décisions et des preuves.

Un système plus complexe n'est pas nécessairement meilleur. Supprime les couches qui n'apportent pas de bénéfice démontré.

---

## 17. Règles de conception non négociables

1. **L'utilisateur garde le dernier mot** sur les décisions produit et les actions sensibles.
2. **Audit avant modification** : comprendre l'existant avant de le remplacer.
3. **Preuves avant affirmations** : chaque constat technique doit être traçable.
4. **Pas de métrique sans données fiables** : documenter couverture, biais et limites.
5. **CPI et DCS restent distincts**.
6. **Pas de complexité gratuite** : choisir le mécanisme le plus simple qui répond au besoin.
7. **Pas de doublons** : réutiliser les skills, scripts et conventions existants.
8. **Pas d'exécution implicite** : une recommandation ou un plan ne vaut pas approbation.
9. **Pas de parallélisme risqué** : ne pas faire modifier la même ressource par plusieurs agents.
10. **Traçabilité** : décisions, validations, tests et changements doivent être documentés.

---

## 18. Première réponse attendue de Claude Opus 5.5

Après lecture du document et inspection read-only du dépôt, ne commence pas l'implémentation. Présente un rapport structuré avec :

1. **Résumé exécutif** de l'état actuel de Claude Code et de l'organisation du dépôt.
2. **Inventaire** des instructions, skills, agents, hooks, scripts et outils existants.
3. **Capacités réellement disponibles** dans la version installée, avec références à la documentation officielle consultée.
4. **Matrice de correspondance** entre l'existant et les composants OSOS.
5. **Écarts et doublons** : éléments à conserver, adapter, créer ou retirer.
6. **Architecture cible ajustée** au projet réel.
7. **Risques** techniques, sécurité, maintenance, coûts et complexité.
8. **Plan OSOS-00 à OSOS-06** révisé avec dépendances et critères d'acceptation.
9. **Périmètre exact de la première modification proposée**, sans l'exécuter.
10. **Verdict** : GO, GO WITH CONDITIONS ou NO-GO, accompagné de ses raisons.

Termine en demandant l'autorisation de lancer OSOS-01 ou le chantier correctif préalable que tu recommandes. Tant que cette autorisation n'a pas été donnée, reste en lecture seule.

---

## Fin de la spécification

Ce document définit une direction et des garde-fous. Il ne remplace ni l'audit du dépôt, ni la documentation officielle de Claude Code, ni les décisions de l'utilisateur. Toute évolution de cette spécification doit être versionnée et justifiée.
