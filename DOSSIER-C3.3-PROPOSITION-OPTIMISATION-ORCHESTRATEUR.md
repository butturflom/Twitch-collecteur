# C3.3 — Proposition d'optimisation minimale de l'orchestrateur

**Statut : appliquée le 1 décembre 2026 avec cinq corrections (voir §5), après accord de l'utilisateur. Tests R1 à R10 exécutés le 02/12 (voir `DOSSIER-C3.2…` §9).**  
**Date :** 1 décembre 2026.  
**Portée :** `.claude/agents/orchestrateur.md` — uniquement les instructions/routage, aucun autre changement envisagé dans le patch.  
**Précondition :** validation explicite de l'utilisateur avant modification du prompt local ou activation/routage effectif des skills.

## 1. Objectif

Conserver l'orchestrateur existant et ses responsabilités, en clarifiant quatre axes identifiés en C3.2 :
1. Routage à la demande vers les trois skills C3.1.
2. Décomposition et séquencement des demandes composites.
3. Vérification proportionnée des travaux délégués.
4. Matrice explicite des permissions et des preuves.

Pas de nouvel agent, MCP, hook, plugin, dépendance ou automatisation.

## 2. Patch proposé (extraits à intégrer)

### A. Routage des skills métier

Ajouter au tableau « Routage », avec déclenchement uniquement si le domaine est concerné :

| Demande | Traitement |
|---|---|
| Définition, interprétation ou comparaison d'un KPI, métrique, résultat, calcul ou règle métier | Skill `overlap-domain-expert` ; consulter sources métier, distinguer exact/estimé et signaler les arbitrages, sans modifier les règles |
| Pipeline, ingestion, rétention, reprise, rollup, fraîcheur, qualité ou cohérence des données | Skill `overlap-data-engineer` ; tracer les flux et les preuves, mode lecture seule |
| Audit SQL/Supabase/RLS/grants/RPC/SECURITY DEFINER/Edge Function ou exposition de données | Skill `overlap-supabase-auditor` ; audit statique par défaut, accès live uniquement après permission explicite et protocole read-only |
| Demande mêlant plusieurs de ces domaines | Décomposer en sous-tâches et invoquer seulement les skills nécessaires, séquencer selon leurs dépendances, puis consolider |

**Règle commune :** les skills sont des expertises à la demande, pas des agents autonomes ni des autorisations. Ils ne modifient pas les plans, idées, données, SQL, code, configuration, réglages ou environnement sans l'autorisation applicable.

### B. Décomposition des tâches composites

Ajouter une courte procédure avant le routage :
1. Définir le résultat attendu et les limites de la demande.
2. Décomposer uniquement si plusieurs domaines, livrables ou dépendances sont réellement présents.
3. Identifier la sous-tâche principale, les expertises nécessaires et leur ordre; éviter les délégations redondantes.
4. Respecter les dépendances et la règle existante « un chantier à la fois »; les tâches concurrentes ne sont autorisées que si elles sont réellement indépendantes, ne partagent pas de fichiers/ressources et ne contournent pas cette règle.
5. Consolider les résultats en distinguant constats, hypothèses, recommandations et décisions en attente.
6. Si un choix de l'utilisateur bloque la suite, s'arrêter à ce point, présenter les options et attendre.

### C. Contrôle proportionné des sous-agents

Ajouter aux règles de contrôle :
- Définir pour chaque tâche un livrable et un critère de fin observables.
- Au retour, vérifier le livrable, les fichiers annoncés, les tests/preuves, les limites et les écarts de périmètre.
- Ne pas considérer le compte rendu du sous-agent comme une preuve suffisante lorsqu'un test ou une inspection indépendante est possible.
- Contrôler proportionnellement au risque : revue ciblée pour une tâche documentaire; tests et diff pour le code; contrôles spécifiques et permission explicite pour données/live.
- Si une vérification n'a pas été exécutée ou est inaccessible, le signaler clairement; ne pas transformer une simulation ou un résultat théorique en preuve runtime.
- Arrêter et remonter toute action hors périmètre, tout résultat non fiable ou toute demande de permission non couverte.

### D. Matrice permissions et autorisations

Insérer une synthèse compacte, en préservant les restrictions existantes et en précisant que le tableau ne les assouplit pas :

| Niveau | Exemples | Règle |
|---|---|---|
| P0 — Lecture locale/versionnée | Lire documents, code, historique, auditer statiquement | Autorisé dans le périmètre de la tâche et selon les restrictions fichiers/secrets existantes |
| P1 — Test isolé sans effet persistant | Simulation, build/tests local, prototype jetable dans l'environnement autorisé | Vérifier les effets et l'isolation; ne pas élargir le périmètre |
| P2 — Accès externe/live ou action à effet | Supabase live, service distant, données réelles, outil qui envoie ou publie des contenus | Permission explicite, portée limitée, rôle minimal, méthode read-only si audit; inspecter l'outil et les données transmises |
| P3 — Modification persistante ou irréversible | Code/config, SQL/DML/DDL, secrets, déploiement, publication, suppression, installation/activation | Demande/autorisation explicite, scope exact, plan et vérifications; confirmation spécifique requise si irréversible ou production |

Cette matrice est une synthèse et ne remplace ni les interdictions détaillées ni les approbations déjà consignées. Si une permission est ambiguë, ne pas agir et demander confirmation.

### E. Modèle de preuve et fallback

Ajouter au compte rendu de fin ou aux livrables :
- **Exécuté et vérifié** : preuve observable (diff, résultat de test, source).
- **Analysé statiquement** : inspection documentaire/code sans runtime.
- **Simulé** : raisonnement ou scénario théorique; pas une exécution.
- **Non vérifié** : test inaccessible, absent ou non exécuté.

Si `SUIVI.md`, un outil de validation ou une source attendue est inaccessible, ne pas inventer le contenu : choisir une approche conservatrice, signaler la limite, poursuivre seulement si la tâche reste sûre et utile.

## 3. Analyse d'impact du patch

- **Fichier unique visé :** `.claude/agents/orchestrateur.md`.
- **Fonctionnalités et responsabilités existantes :** conservées.
- **Skills existants :** audit, verifier, UI UX Pro Max, Three.js et React Three Fiber restent inchangés.
- **Skills C3.1 :** déclenchement à la demande uniquement, après validation du patch et activation/routage.
- **Agents permanents :** aucun ajouté.
- **MCP/hooks/permissions locales :** aucun changement.
- **Application, SQL, données, Supabase et publication :** hors périmètre.
- **Risques :** léger allongement du prompt; redondance des garde-fous; chargement superflu des skills si déclencheurs trop larges. Mitigation : routage conditionnel, patch compact, test de non-régression.
- **Retour arrière :** restauration du prompt antérieur versionné, sans autre changement.

## 4. Validation proposée avant application

Revue utilisateur de cette proposition, puis si acceptée :
1. Appliquer le patch minimal sur le prompt, sans activer d'autres éléments.
2. Comparer le diff au patch proposé et contrôler qu'aucune règle existante n'a été retirée/affaiblie.
3. Effectuer tests comportementaux runtime isolés R1–R10, sans actions persistantes, accès production ni modification application.
4. Tester le routage et la non-activation inutile des skills sur les cas simples.
5. Documenter les résultats et n'activer les skills qu'avec l'approbation applicable.

## 5. Application (1 décembre 2026)

L'utilisateur a demandé d'appliquer le patch s'il est bénéfique et de corriger ses incohérences. Le patch est appliqué sur `.claude/agents/orchestrateur.md` seul (29 lignes ajoutées, 2 reformulées, aucune règle retirée ni affaiblie : contrôlé sur le diff). Corrections par rapport à la proposition ci-dessus :

1. **Ligne de routage** : « une seule ligne par demande » est remplacée par un renvoi vers la procédure « Demande composite », sans quoi elle contredisait la décomposition.
2. **Sigles** : les niveaux d'autorisation s'appellent **N0 à N3**, pas P0 à P3. « P0 à P3 » désigne déjà la gravité dans les dossiers A0 et B0, et « P4 », « P5 » sont des chantiers dans `SUIVI.md`.
3. **N3 et « lance »** : un « lance » de l'utilisateur sur un plan validé vaut autorisation N3 pour le périmètre exact de ce plan. Sans cette phrase, « code ou réglages = autorisation explicite » contredisait le flux de délégation existant. La fusion d'une PR reste couverte par `SUIVI.md` §4 ; base, déploiement et actions irréversibles gardent leur confirmation propre.
4. **Concurrence (§2 B.4)** : tâches parallèles seulement dans un même chantier, indépendantes, sans fichier ni ressource partagés ; jamais deux chantiers en parallèle.
5. **N2** : ajout des générations payantes ou publications (Higgsfield) ; **fallback** du barème de modèles : Sonnet, effort medium, sans demander à l'utilisateur si `SUIVI.md` §7 est introuvable.

**Vérifié le 02/12** : les tests R1 à R10 de C3.2 ont été exécutés (`DOSSIER-C3.2…` §9) ; le routage vers les trois skills a été observé (R2 à R5). Un écart sur R9 (modification sans confirmation) reste à arbitrer.

## 6. Conclusion

C3.3 propose une amélioration ciblée de la gouvernance et du routage, non un remplacement de l'orchestrateur. **Patch appliqué le 1/12 avec corrections (§5) ; skills routés ; comportement runtime non vérifié.**