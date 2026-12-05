# DOSSIER C3 — Sélection des expertises spécialisées Overlap

**Date : 30 novembre 2026**  
**Statut : évaluation documentaire terminée — sélection proposée, aucune installation ni modification de configuration.**

## 1. Décision en bref

Trois expertises sont retenues, mais pas sous la forme de trois nouveaux agents permanents :

1. **Overlap Domain Expert** — skill interne sur mesure, construit autour de `PRODUCT.md`, `CALCULS.md`, des décisions `SUIVI.md` et des dossiers A0/B0.
2. **Overlap Data Engineer** — skill interne sur mesure, nourri des bonnes pratiques Data Quality et Data Engineering, mais adapté au vrai socle : Node.js, PostgreSQL/Supabase, SQL, pg_cron, rollups et données Twitch.
3. **Supabase Security Auditor** — reprendre comme base documentaire le skill `supabase-audit` de `regisandre/supabase-audit-skill` (MIT), après adaptation stricte aux règles de lecture seule d'Overlap.

L'orchestrateur reste l'unique point d'entrée et route vers ces compétences à la demande. Aucun second orchestrateur ni agent persistant supplémentaire n'est recommandé à ce stade.

## 2. Critères d'évaluation

Les candidats sont évalués selon :
- adéquation au code et aux données réellement présents dans Overlap ;
- qualité et précision des méthodes ;
- compatibilité avec le flux Claude Code et les skills déjà actifs ;
- maintenance et licence ;
- scripts, commandes, accès réseau et effets persistants ;
- capacité à rester en lecture seule et à séparer constat, hypothèse et recommandation.

Les pages GitHub et fichiers de compétences ont été consultés. Aucun script candidat n'a été exécuté, aucun accès de production n'a été ouvert et aucun dépôt tiers n'a été copié dans Overlap.

## 3. Expertise métier — Overlap Domain Expert

### Besoin spécifique

Aucun skill générique ne connaît les définitions et compromis métier d'Overlap. Cette compétence doit empêcher qu'un agent applique des conventions analytiques génériques à des indicateurs dont la sémantique est propre au produit.

### Références à charger

- `PRODUCT.md` : utilisateurs visés, promesse produit, confidentialité, contraintes mono-utilisateur et usage agence/roster.
- `CALCULS.md` : définitions, sources, limites, vocabulaire et seuils métier.
- `SUIVI.md` : décisions validées et contraintes opérationnelles.
- `DOSSIER-A0-VERIFICATION-COLLECTEUR-RETENTION.md` : rétention, sources absentes et traitements de récupération.
- `DOSSIER-B0-AUDIT-CALCULS-EXPORTS.md` : parité des calculs et écarts d'exports.
- Les schémas SQL et les implémentations pertinentes, uniquement quand la demande le nécessite.

### Connaissances à encoder

- « viewers » Twitch et « viewers actifs » (personnes ayant écrit) sont deux populations distinctes.
- Net Reach exact (union des empreintes disponibles) et Net Reach estimé HLL sont deux modes à présenter séparément ; l'estimation HLL a une incertitude.
- La matrice instantanée est directionnelle ; la règle de ressemblance utilisée pour classer les paires ne doit pas être confondue avec une mesure de causalité.
- Les switches observés message par message et les estimations historiques ne sont pas interchangeables.
- Les règles de fidélité, de déduplication des raids, de participation, de rythme et de seuils de données doivent être citées avec leur fenêtre et leurs limites.
- Les sources brutes et les agrégats dérivés ont des rétentions différentes ; un agrégat présent ne signifie pas que son calcul est reconstructible.
- Les exports écran/PDF/CSV et le rapport mensuel doivent être contrôlés pour la parité, sans supposer qu'ils partagent toujours la même fonction.

### Garde-fous impératifs

- Ne jamais modifier, simplifier ou « corriger » une formule métier de sa propre initiative.
- Ne jamais inventer une donnée, un seuil ou une garantie statistique.
- Identifier pour chaque affirmation : source, fenêtre, unité, population, statut exact/estimé et limites.
- Si une règle est ambiguë ou contradictoire entre documentation, SQL et code, signaler le conflit et demander un arbitrage ; ne pas choisir silencieusement.
- Ne jamais réintroduire de pseudo, de texte de message ou de donnée personnelle dans les sorties.
- Sortie par défaut : audit, tableau de définitions, cas limites et tests proposés — pas de code modifié.

**Verdict : à créer en interne.** C'est l'expertise la plus différenciante et elle doit rester propre à Overlap plutôt que dépendre d'un skill public générique.

## 4. Expertise Data Engineer — sélection

### Candidats examinés

| Candidat | Atouts | Limites pour Overlap | Verdict |
|---|---|---|---|
| `borghei/Claude-Skills` — `data-quality-auditor` et `senior-data-engineer` | Catalogue de contrôles qualité, fraîcheur, dérive de schéma, contrats, incidents, pipelines et optimisation SQL | Le Data Engineer est orienté Airflow/Prefect/Dagster, Spark, dbt et Kafka ; les scripts qualité lisent surtout CSV/JSON locaux, pas directement les tables PostgreSQL/Supabase. Licence MIT + Commons Clause : restriction de revente et obligations d'attribution | Bon référentiel méthodologique, pas à intégrer tel quel |
| `AltimateAI/data-engineering-skills` | Skills orientés ingénierie analytique et bonnes pratiques de modélisation | Positionnement annoncé dbt/Snowflake, qui ne correspond pas au socle actuel ; introduirait du vocabulaire et des workflows inutiles | Écarter comme dépendance |
| Skill interne `overlap-data-engineer` | Peut couvrir les flux réels, la collecte Twitch, les RPC, les rollups, la rétention, les reprises et la qualité temporelle | Nécessite une rédaction et des tests de qualité propres au dépôt | **Recommandé** |

### Périmètre du skill interne proposé

1. Cartographier le trajet d'une donnée : Twitch → collecteur Node → lots/reprise → RPC Supabase → tables sources → agrégats quotidiens → API SQL → dashboard/exports.
2. Vérifier idempotence, doublons, ordre temporel, fuseaux horaires, fenêtres complètes, trous de collecte et reprise après interruption.
3. Contrôler fraîcheur, complétude, unicité, cohérence inter-tables, dérive de schéma et cohérence source/agrégat.
4. Vérifier les contrats entre code du collecteur, migrations, schéma SQL réellement déployé et consommateurs.
5. Contrôler les jobs pg_cron, leur historique, les statuts de traitement et la cohérence entre profondeur de récupération et rétention des sources.
6. Évaluer les performances SQL à partir de plans et de mesures réelles ; ne pas déduire une optimisation d'une lecture statique seule.
7. Proposer des tests de réconciliation et de non-régression sans introduire dbt, Airflow, Spark ou un nouvel orchestrateur sans besoin démontré.

### Priorité de validation

Le premier jeu de contrôles doit couvrir les constats A0/B0 : récupération sur sept jours vs présence conservée un jour, statut `source_missing` malgré des agrégats existants, dérives SQL entre production et fichiers versionnés, absence de tests automatisés et parité des exports non exécutée.

**Verdict : créer en interne.** Le skill tiers Data Quality peut servir de référence de conception, mais son script local CSV/JSON ne résout pas à lui seul les contrôles de production Overlap.

## 5. Expertise Supabase Security Auditor — sélection

### Candidat principal : `regisandre/supabase-audit-skill`

Dépôt : https://github.com/regisandre/supabase-audit-skill  
Licence déclarée : MIT.

Points forts observés :
- couvre les grants par rôle, les fonctions `SECURITY DEFINER`, RLS, les RPC, les Edge Functions, les webhooks, l'IDOR, les index et certains risques de performance ;
- inclut des requêtes SQL de détection et des scripts shell ;
- le script d'audit force `default_transaction_read_only=on` et utilise `psql` ;
- documente des contrôles de preuve et de non-régression plutôt que de proposer uniquement des changements.

Limites et précautions :
- le skill vise aussi l'optimisation et la correction ; ses étapes de migration, CI et benchmark ne sont pas une autorisation d'agir sur la base Overlap ;
- l'exécution de l'audit nécessite un rôle de lecture et peut produire un rapport local ;
- certaines requêtes supposent des extensions ou vues disponibles (par exemple `pg_stat_statements`, `net._http_response`) : vérifier leur présence et les droits avant toute exécution ;
- le benchmark de production, même annoncé read-only, reste une opération distincte à autoriser et à cadrer (charge, rôle, paramètres, durée).

### Candidat secondaire : `ekhorkov/rls-audit`

Dépôt : https://github.com/ekhorkov/rls-audit  
Licence déclarée : MIT.

Il cible les politiques RLS, les tables sans RLS, les politiques permissives, les grants et les fonctions `SECURITY DEFINER`. Cependant, son workflow demande de générer une migration de correction ; certaines règles génériques (par exemple imposer `FORCE ROW LEVEL SECURITY` ou considérer l'absence de couverture CRUD comme un défaut) peuvent produire des faux positifs selon le modèle d'accès. Il ne couvre pas aussi largement les grants RPC, la sécurité des fonctions et les flux de collecte que le candidat principal.

**Verdict : retenir regisandre comme base à adapter ; garder ekhorkov comme référence secondaire RLS, pas comme skill autonome à installer.**

### Règles d'adaptation Overlap

- Mode strictement lecture seule par défaut, sans exception implicite.
- Ne jamais créer de migration, modifier une policy, révoquer un grant, exécuter du DDL ou lancer un déploiement.
- Commencer par les sources versionnées et les migrations ; distinguer ce que le dépôt décrit de ce qui est réellement déployé.
- Toute interrogation de production doit utiliser un accès explicitement autorisé et un rôle minimal en lecture seule.
- Ne jamais afficher, copier ou enregistrer des secrets ; ne pas demander de publier `.env` ou une chaîne de connexion.
- Pour chaque fonction SQL : vérifier signature, schéma, `SECURITY DEFINER/INVOKER`, `search_path`, propriétaire, grants effectifs, validation des paramètres et exposition aux rôles.
- Pour chaque table : vérifier RLS, policies, grants, vues, triggers et usages applicatifs ; ne pas conclure qu'une policy permissive est vulnérable sans connaître la donnée et le besoin fonctionnel.
- Restituer preuve, portée, rôle concerné, scénario d'abus, sévérité et correctif proposé séparément.

## 6. Architecture d'intégration recommandée

Pas de nouveaux agents permanents pour le moment. Ajouter trois skills spécialisés appelés par l'orchestrateur :

| Skill | Déclencheur | Sortie |
|---|---|---|
| `overlap-domain-expert` | KPI, définition métier, interprétation, audience, fidélité, raids, exports | Référentiel et audit métier |
| `overlap-data-engineer` | Collecteur, flux, rétention, rollups, qualité, récupération, SQL de données | Diagnostic data/pipeline et tests proposés |
| `overlap-supabase-auditor` | RLS, grants, RPC, SECURITY DEFINER, exposition, Edge Functions | Rapport de sécurité en lecture seule |

L'orchestrateur reste responsable du routage, des arbitrages, du plan et des autorisations. Les skills ne tiennent pas de plans concurrents et ne modifient pas `IDEES.md`, `SUIVI.md` ou les références métier de leur propre initiative.

## 7. Ordre de réalisation proposé

1. Rédiger `overlap-domain-expert` à partir des références métier et le tester sur cinq questions connues de CALCULS.md.
2. Rédiger `overlap-data-engineer` et le tester sur les constats A0/B0, sans accès production.
3. Adapter le workflow Supabase en mode lecture seule et vérifier chaque requête/script avant d'envisager un audit réel.
4. Faire relire les trois skills par l'orchestrateur et vérifier qu'ils ne se contredisent pas avec `.claude/agents/orchestrateur.md`, `CLAUDE.md` et les skills existants.
5. Présenter les fichiers finaux et les changements proposés avant toute installation/activation.

## 8. Hors périmètre et état des actions

- Aucun skill ni plugin installé ou activé.
- Aucun agent, hook, MCP, permission ou fichier de configuration modifié.
- Aucun script tiers exécuté.
- Aucun accès à Supabase de production effectué dans C3.
- Aucun code, SQL, schéma, donnée, collecte, build ou déploiement modifié.

**Conclusion C3 :** les trois expertises sont pertinentes. La meilleure solution est deux skills métier/data créés sur mesure et un audit Supabase fondé sur un skill MIT existant, mais strictement adapté aux garde-fous d'Overlap. La prochaine étape est la rédaction des trois skills dans une proposition séparée, sans les activer tant que leur contenu n'a pas été validé.
