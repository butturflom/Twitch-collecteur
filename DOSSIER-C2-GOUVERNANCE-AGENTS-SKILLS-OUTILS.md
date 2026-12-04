# DOSSIER C2 — Gouvernance des agents, skills et outils IA

**Date : 30 novembre 2026**  
**Statut : CLOS le 4 décembre 2026 (voir §12). Les §1 à §11 décrivent l'état au 30/11 et ne sont plus à jour.**

## 1. Objet et périmètre

C2 vise à rendre l'environnement Claude Code d'Overlap compréhensible, prévisible, sûr et économique : savoir quels agents, skills et outils sont réellement actifs, à quoi ils servent, quand les mobiliser, ce qu'ils peuvent modifier et quelles validations sont nécessaires.

Le dossier s'appuie sur l'arborescence GitHub, les fichiers de configuration versionnés, le lanceur de l'orchestrateur, les documents de suivi et l'archive fournie pour inspection. L'archive `twitch-overlap.zip` ne contenait que `twitch-overlap.html` (build standalone) : elle ne permettait pas d'auditer les réglages locaux Claude Code. Les configurations locales non versionnées, notamment `settings.local.json`, ne sont donc pas certifiées.

**Périmètre réalisé :** inventaire des éléments versionnés, distinction actif/archivé, analyse des responsabilités et des risques, proposition de règles d'utilisation.

**Hors périmètre :** installation/désinstallation, suppression ou déplacement de fichiers, modification de prompts, permissions, secrets, modèles, MCP, hooks, dépendances ou scripts ; lancement de commandes externes ; changement de branche ou déploiement.

## 2. Vocabulaire — ne pas confondre les composants

| Élément | Rôle | Exemple dans Overlap |
|---|---|---|
| Agent | Profil de travail qui définit rôle, comportement et délégation | Orchestrateur |
| Skill | Procédure/instructions spécialisées chargées à la demande | audit, verifier, UI UX Pro Max |
| MCP | Accès outillé à un service externe | Playwright MCP, Spline MCP |
| Hook | Commande déclenchée automatiquement à un événement | rappels de session et de prompt |
| Connecteur | Liaison à un service externe depuis un client | Higgsfield documenté dans SUIVI.md |
| Application externe | Logiciel utilisé dans le flux de création | Blender |

La présence d'un skill ne signifie pas que sa technologie est une dépendance de l'application. La présence d'un serveur MCP dans `.mcp.json` ne prouve pas qu'il est connecté, autorisé ou utilisé à chaque session.

## 3. Inventaire de l'environnement

### 3.1 Agent actif

| Élément | État observé | Rôle / constat |
|---|---|---|
| `.claude/agents/orchestrateur.md` | Actif | Centralise les demandes, oriente les tâches, choisit les modèles, délègue à des sous-agents et contrôle les livrables |
| `lancer-orchestrateur.bat` | Actif dans le dépôt | Lance `claude --agent orchestrateur` ; ne fixe pas à lui seul une version précise de modèle |
| Sous-agents spécialisés | Délégation à l'exécution | Les rôles délégués ne correspondent pas tous à des profils d'agents personnalisés persistants |

L'orchestrateur est le point d'entrée recommandé. Il doit rester un routeur et contrôleur, pas une autorisation implicite de modifier le projet. Les décisions produit, les arbitrages et les autorisations de changement restent à l'utilisateur.

**Point de vigilance modèle :** le frontmatter de l'orchestrateur utilise l'alias `sonnet`. `SUIVI.md` contient une cartographie Haiku 5.5 / Sonnet 5.5 / Opus 5.5. Cette cartographie peut être obsolète ; elle n'est pas considérée comme une preuve de disponibilité ni comme un verrouillage effectif du modèle. Le lanceur ne pinne pas explicitement une version numérotée.

### 3.2 Skills actifs

| Skill | Fonction principale | Usage recommandé | Vigilance |
|---|---|---|---|
| `.claude/skills/audit/SKILL.md` | Audit du dépôt, liens, réglages, worktrees, branches et contrôles | Diagnostic en lecture seule avant un chantier | Ne pas transformer une découverte en correction automatique |
| `.claude/skills/verifier/SKILL.md` | Build, diff, démo, captures et vérifications | Contrôle après un changement autorisé ou baseline demandée | Certaines vérifications peuvent exécuter des scripts ; inspecter les effets avant usage |
| `.claude/skills/ui-ux-pro-max/SKILL.md` | Recherche de systèmes visuels, UX, accessibilité, responsive, graphiques et stack | Recommandations ciblées pour la refonte | Ses recommandations sont consultatives ; DESIGN.md et les invariants Overlap priment. Vérifier les options persistantes/génératrices avant exécution |
| `.claude/skills/three-js/SKILL.md` | Conseils de conception et d'optimisation Three.js | Prototypes 3D et optimisation d'assets/scènes | Préserver le moteur de Carte legacy et éviter les dépendances inutiles |
| `archives/outils-claude/skills/react-three-fiber/SKILL.md` (archivé le 04/12) | Scènes Three.js déclaratives dans React, assets et starters | Uniquement si une scène React dédiée est réellement retenue | `@react-three/fiber` n'est pas actuellement une dépendance de l'application ; le skill seul ne justifie pas son ajout |

UI UX Pro Max est déjà présent dans le dépôt : aucune installation supplémentaire n'est nécessaire sur la base de cet audit.

### 3.3 Agents archivés

Répertoire : `archives/outils-claude/agents/`.

- `analyste`
- `app-developer`
- `impeccable-asset-producer`
- `impeccable-documenter`
- `impeccable-finish-reviewer`
- `impeccable-manual-edit-applier`
- `impeccable-motion-reviewer`

Ces profils sont archivés et ne doivent pas être présentés comme actifs. La documentation d'archive indique que les profils génériques n'étaient pas utilisés et que les profils Impeccable ont été remplacés par UI UX Pro Max.

### 3.4 Skills archivés

Répertoire : `archives/outils-claude/skills/`.

- `contremaitre` — responsabilités fusionnées dans l'orchestrateur ;
- `deploy-to-vercel`, `vercel-cli-with-tokens`, `vercel-composition-patterns`, `vercel-optimize`, `vercel-react-best-practices`, `vercel-react-native-skills`, `vercel-react-view-transitions` — archivés car non adaptés à l'architecture et à la distribution actuelles ;
- `impeccable` — remplacé par UI UX Pro Max ;
- `web-design-guidelines`, `writing-guidelines` — archivés pour limiter les chevauchements avec les références et skills conservés.

Un élément archivé est conservé comme historique ; il n'est pas à réactiver automatiquement.

### 3.5 Serveurs MCP configurés

| Serveur | Configuration versionnée | Usage | Risque / contrôle |
|---|---|---|---|
| Playwright | `npx -y @playwright/mcp@latest --browser chrome` dans `.mcp.json` | Piloter Chrome, cliquer, survoler et tester les parcours | `@latest` rend la version non reproductible ; accès navigateur potentiellement sensible ; limiter les sites et actions |
| Spline | Serveur MCP distant avec authentification | Édition de scènes 3D | Vérifier compte, permissions, coûts, contenu transmis et droits avant usage |

La configuration Playwright utilise `@latest` : c'est un risque de reproductibilité, mais aucune modification de version n'est proposée comme déjà décidée. Spline est distant et nécessite une authentification ; la configuration ne suffit pas à confirmer son état de connexion.

### 3.6 Connecteurs et logiciels externes documentés

| Outil | Nature | Statut connu | Encadrement proposé |
|---|---|---|---|
| Higgsfield | Connecteur Claude.ai documenté dans SUIVI.md | Connexion effective non vérifiée | Réserver aux créations autorisées ; ne pas transmettre de données privées ou de production sans validation |
| Blender | Application desktop de modélisation et préparation 3D | Utilisé pour des prototypes planétaires | Conserver comme outil créatif ; inventorier les sources avant toute réutilisation |
| Three.js | Bibliothèque déjà utilisée par l'application | Présente dans le code | Privilégier la pile existante pour les prototypes web |
| React Three Fiber | Technologie visée par un skill | Pas une dépendance applicative identifiée | Ne pas ajouter la dépendance sur la seule présence du skill |

Aucun fichier source Blender (.blend), modèle GLB/glTF ou texture source n'a été identifié dans l'archive fournie ou l'arborescence GitHub inspectée. Cela ne prouve pas leur inexistence sur le poste local : leur inventaire nécessite un accès ou un partage distinct.

### 3.7 Hooks et réglages

| Élément | Comportement observé | Contrôle |
|---|---|---|
| `.claude/hooks/rappel-session.sh` | Au démarrage, affiche l'état SUIVI.md, la branche/l'état Git et lance `node scripts/audit-projet.mjs --court` ; sortie neutralisée par `exit 0` | Vérifier que le script appelé reste en lecture seule |
| `.claude/hooks/rappel-prompt.sh` | Rappelle les règles de routage à l'envoi d'un prompt | Contrôler que le hook reste informatif et non mutateur |
| `.claude/settings.json` | Contient des règles de refus sur la lecture de configurations/secrets et certains fichiers générés | Ne pas affaiblir ces protections sans examen et accord |
| `settings.local.json` | Non versionné / non accessible dans cet audit | Permissions effectives incomplètement connues ; ne pas demander ni publier les secrets |

## 4. Matrice de routage recommandée

| Type de demande | Point d'entrée | Skill / outil | Modèle indicatif | Sortie attendue |
|---|---|---|---|---|
| Question, clarification, arbitrage produit | Orchestrateur ou réponse directe | Aucun si inutile | Haiku pour tâche simple ; Sonnet si synthèse | Réponse et décision explicite |
| Audit dépôt, architecture, sécurité, permissions | Orchestrateur | audit | Sonnet ; Opus si audit complexe multi-sources | Constats sourcés, inconnues, risques, aucun changement |
| Vérification d'un changement autorisé | Orchestrateur | verifier | Sonnet | Build/tests/diff et limites des contrôles |
| Recommandations UX/UI | Orchestrateur | ui-ux-pro-max | Sonnet | Recommandations confrontées à DESIGN.md et aux parcours existants |
| Prototypage ou optimisation Three.js | Orchestrateur | three-js | Sonnet ; Opus pour architecture complexe | Prototype isolé ou proposition, fallback et budget |
| Scène 3D construite en composants React | Orchestrateur | react-three-fiber seulement si retenu | Sonnet | Proposition technique ; aucune dépendance ajoutée sans accord |
| Tests de parcours dans un navigateur | Orchestrateur | Playwright MCP + verifier si utile | Sonnet | Scénarios, captures et résultats ; pas d'action destructive |
| Création/édition d'une scène Spline | Orchestrateur | Spline MCP | Sonnet | Brouillon isolé ; vérifier partage et persistance |
| Génération 3D externe | Orchestrateur | Higgsfield si connecté et autorisé | Sonnet | Asset de travail ; validation des droits, confidentialité et coût |
| Modélisation source | Utilisateur / workflow Blender | Blender | Sans modèle imposé | Fichiers source et exports versionnés après accord |

Les noms de modèles sont des niveaux indicatifs, pas une affirmation de disponibilité. Revalider les alias/versionnements auprès de la CLI et du compte avant de figer une politique.

## 5. Politique de délégation de l'orchestrateur

1. **Une demande = un objectif principal.** L'orchestrateur reformule le résultat attendu et identifie les fichiers/systèmes concernés.
2. **Plan avant action.** Pour un travail multi-étapes, annoncer le plan, les outils, les accès et les effets potentiels.
3. **Sous-agent seulement si bénéfice réel.** Déléguer une tâche autonome et bornée (audit SQL, inventaire UI, revue de tests), pas une simple recherche ou une décision produit.
4. **Pas de concurrence sur les mêmes fichiers.** Un seul agent responsable des écritures sur un fichier donné ; les autres peuvent relire et commenter.
5. **Retour structuré obligatoire.** Chaque sous-agent rapporte : périmètre, sources examinées, constats, niveau de confiance, risques, fichiers modifiés (ou « aucun »), tests effectués et questions ouvertes.
6. **L'orchestrateur réconcilie.** Il résout les contradictions, distingue faits et hypothèses, vérifie le diff et présente les décisions à l'utilisateur.
7. **Pas d'autorisation par délégation.** Le sous-agent ne reçoit pas plus de droits que l'agent principal ; la délégation ne contourne jamais l'accord de l'utilisateur.

## 6. Niveaux d'autorisation

| Niveau | Opérations | Règle |
|---|---|---|
| A0 — Lecture | Lire fichiers, cartographier, rechercher, comparer, analyser | Autorisé dans le cadre de la demande ; ne pas exposer secrets ou données personnelles |
| A1 — Vérification sans modification | Build, tests, captures, requêtes de contrôle en lecture seule | Vérifier les effets secondaires des scripts ; annoncer les opérations susceptibles de consommer des ressources |
| A2 — Brouillon isolé | Prototype dans un dossier dédié, document ou branche de travail explicitement autorisé | Accord explicite préalable sur le périmètre et les fichiers |
| A3 — Modification projet | Code, SQL, config, dépendances, scripts, permissions, hooks, modèles, fichiers actifs | Accord explicite préalable ; diff ciblé, tests, retour arrière |
| A4 — Opération externe / irréversible | Écriture DB, suppression, publication, déploiement, partage externe, actions sur comptes | Accord explicite spécifique à l'opération et à son périmètre ; confirmation avant exécution |

**Règle Overlap :** une demande de lancement d'un dossier d'audit autorise la documentation de l'audit, pas les corrections découvertes. Les modifications applicatives, SQL, données, permissions, configurations, branches et déploiements restent soumises à une autorisation distincte.

## 7. Sécurité, confidentialité et maîtrise des coûts

- Ne jamais envoyer à un service externe des tokens, clés, données d'audience identifiantes, exports privés, journaux de production ou fichiers confidentiels sans autorisation et vérification de la politique du service.
- Avant Spline, Higgsfield ou tout autre service distant : vérifier le compte connecté, la portée des permissions, la persistance, le partage, les coûts et la nature des contenus transmis.
- Pour Playwright : utiliser de préférence le mode démo et des données synthétiques ; ne pas cliquer sur des actions de publication, suppression, paiement, autorisation ou écriture en production.
- Ne pas afficher, copier ou committer les fichiers secrets ; conserver les règles de refus existantes.
- Préférer une version de package MCP explicitement validée plutôt que `@latest`, après vérification de compatibilité et accord.
- Ne pas lancer un skill générateur, un mode `--persist`, un script de scaffolding ou une commande de déploiement sans avoir identifié les fichiers et effets attendus.
- Limiter les appels de sous-agents et le niveau de modèle à la complexité utile ; pas d'Opus par défaut pour une tâche simple.
- Toute création externe doit respecter les droits sur les assets, marques, modèles et contenus fournis.

## 8. Décisions proposées — à valider

| Sujet | Proposition | Motif |
|---|---|---|
| Orchestrateur | **Conserver** comme point d'entrée unique | Centralise le routage et les validations |
| audit | **Conserver** | Utile pour la compréhension avant action |
| verifier | **Conserver et encadrer** | Vérification nécessaire ; inspecter les scripts exécutés |
| UI UX Pro Max | **Conserver** | Déjà installé, cohérent avec le chantier de refonte |
| three-js | **Conserver** | Technologie existante et prototypes 3D |
| react-three-fiber | **Conserver en veille / usage conditionnel** | Aucun besoin démontré dans l'app actuelle |
| Playwright MCP | **Conserver sous réserve** | Complète les vérifications, mais accès navigateur à encadrer et version à stabiliser |
| Spline MCP | **Usage conditionnel** | Pertinent pour la 3D, mais service distant et permissions à vérifier |
| Higgsfield | **Usage conditionnel** | Statut de connexion et règles de confidentialité non vérifiés |
| Blender | **Conserver** | Outil de création source, indépendant du runtime |
| Agents/skills archivés | **Laisser archivés** | Historique utile ; pas de réactivation automatique |
| Hooks | **Conserver sous audit de non-mutation** | Rappels utiles, vérifier les scripts appelés |
| Mapping modèles | **À revalider** | Les références 5.5 peuvent être obsolètes |
| Playwright @latest | **Étudier un pin de version** | Reproductibilité et maîtrise des changements |

Aucune de ces propositions n'est une modification déjà effectuée ni une décision prise à la place de l'utilisateur.

## 9. Plan d'action progressif proposé

- **C2.1 — Validation de la matrice :** arbitrer les statuts conserver / conditionnel / veille / archivé.
- **C2.2 — Audit local des permissions :** examiner les réglages locaux non versionnés, après partage volontaire et retrait des secrets.
- **C2.3 — Audit des effets :** relire les commandes et scripts des skills/hook pour classer lecture, vérification, génération et écriture.
- **C2.4 — Clarification du routage :** vérifier les modèles disponibles et mettre à jour les règles de délégation si l'utilisateur l'autorise.
- **C2.5 — Stabilisation MCP :** vérifier Playwright/Spline, leurs permissions et versions ; proposer un pin uniquement après test.
- **C2.6 — Mise en œuvre approuvée :** modifier uniquement les éléments explicitement validés, avec diff, vérification et retour arrière.

## 10. Limites de l'audit

- Les réglages locaux non versionnés ne sont pas visibles ; la politique effective de permissions peut donc différer des fichiers versionnés.
- La connexion réelle à Spline et Higgsfield n'a pas été vérifiée.
- La version exacte des modèles disponibles dans la CLI n'a pas été testée.
- Les effets de toutes les commandes internes des skills n'ont pas été exécutés ni exhaustivement testés ; la matrice de risque est une première classification documentaire.
- L'archive fournie ne contenait que le build HTML, pas les sources Blender ou la configuration locale.
- Les statuts « actif » et « archivé » décrivent l'arborescence versionnée inspectée, pas nécessairement les installations globales de la machine.

## 11. Conclusion

L'environnement versionné est relativement compact : un orchestrateur, cinq skills actifs, deux serveurs MCP configurés, deux hooks principaux et plusieurs outils externes documentés. Les anciennes familles d'agents et skills sont archivées. Le principal enjeu n'est pas d'ajouter davantage d'outils, mais d'expliciter le routage, les permissions, les effets des scripts, les accès externes et la validation humaine.

**C2 est terminé au niveau inventaire et proposition de gouvernance.** La prochaine étape est l'arbitrage utilisateur sur la matrice de décisions. Aucun agent, skill, MCP, hook, permission, réglage, dépendance, code, donnée ou déploiement n'a été modifié.

## 12. Clôture du 4 décembre 2026

Lancée par l'utilisateur (« Lance la clôture de C2 en trois points et retire les si nous avons plus besoin de ces outils pour la suite », puis « oui » sur la liste des fichiers touchés).

### 12.1 Arbitrages de l'utilisateur

| Élément | Décision | Motif |
|---|---|---|
| Skill `react-three-fiber` | **Retiré**, déplacé dans `archives/outils-claude/skills/` | `@react-three/fiber` n'est pas une dépendance ; le skill `three-js` couvre les conseils utiles |
| Serveur MCP Spline | **Retiré** de `.mcp.json` | Aucune scène ni usage dans l'application ; la 3D passe par Blender et Three.js. Remplace « Higgsfield et Spline pour la 3D » (26/11) : Higgsfield reste |
| Playwright MCP | **Conservé, version fixée à 0.0.86** | Reproductibilité. Testé le 04/12 : démarrage, 25 outils, navigation, clic, largeur 390, capture. Changer de version = refaire ce test |

Les autres lignes du §8 restent telles que proposées, sans arbitrage contraire.

### 12.2 État des étapes du §9

- C2.1 (matrice) : arbitrée par le tableau ci-dessus.
- C2.2 (réglages locaux) et C2.3 (effets de toutes les commandes) : **écartées pour l'instant**, aucun incident ne les justifie. Contrepartie : les permissions locales effectives restent non vérifiées.
- C2.4 (routage) : faite pour l'essentiel par C3.3 (01/12) : routage dans l'orchestrateur, niveaux N0 à N3 à la place des A0 à A4 du §6.
- C2.5 (MCP) : Playwright fixé, Spline retiré.
- C2.6 (mise en œuvre) : cette clôture.

### 12.3 Ajout à l'inventaire : connecteur Supabase

Absent du §3 au 30/11.

| Élément | Constat | Encadrement |
|---|---|---|
| Connecteur Supabase (Claude.ai, hors `.mcp.json`) | Présent dans les sessions. Il permet de lire **et d'écrire** : SQL, migrations, fonctions Edge, branches, pause du projet. Utilisé le 04/12 pour remplacer deux fonctions en production (projet `twitch-overlap`) | Accès même en lecture : accord explicite (N2). Écriture ou migration : « oui » explicite sur le périmètre exact (N3), retour arrière préparé. Audit statique par `overlap-supabase-auditor` |

Les autres connecteurs visibles en session (navigateur Chrome, artefacts) n'ont pas été audités.

### 12.4 Autres écarts avec le 30/11

- Skills actifs au 04/12 : `audit`, `verifier`, `ui-ux-pro-max`, `three-js`, `overlap-domain-expert`, `overlap-data-engineer`, `overlap-supabase-auditor`.
- Blender : les scripts de rendu des titres sont versionnés dans `app/src/dev/`.
- Rappel de démarrage : il recopiait tout `SUIVI.md` §0 (environ 70 Ko), tronqué à l'affichage. Le §0 a été raccourci et son historique déplacé dans `archives/suivi-historique.md`.
