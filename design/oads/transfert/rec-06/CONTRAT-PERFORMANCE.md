# REC-06.09–10, 12 — Contrat de performance et compatibilité

Statut : restitution documentaire candidate, aucune implémentation autorisée. Référence OPT : commit 9a92b27, dossier OPT §2, §10–12 et annexe B ; app/CLAUDE.md et app/LISEZMOI.md de la restitution. Les constats de code sont rapportés par OPT, non revérifiés dans app/src (exclu de l’archive). Les propositions ci-dessous ne remplacent pas les règles existantes.

Tous les essais ci-dessous sont NOT RUN. Mesurer OPT-T1 avant de fixer budgets ; aucun seuil nouveau n’est approuvé ici.
| ID | Essai | Critère / preuve |
|---|---|---|
| TEC-T01 | Build et TypeScript | commandes existantes, logs, HTML généré |
| TEC-T02 | npm test | aucune régression, comparer 73/73 rapportés à commit égal |
| TEC-T03 | npm run fumee | Carte/Audiences, positions finies, raids, erreurs JS |
| TEC-T04 | Captures | 9 pages 1440×900 et 390×844, environnement et données figés |
| TEC-T05 | Mobile | 320 et 390 px, clavier, focus, cibles tactiles |
| TEC-T06 | Contrastes | 4,5:1 texte normal, 3:1 éléments concernés, surfaces réelles |
| TEC-T07 | Carte 100 planètes | référence historique 55 FPS, ?demo=map&planetes=100 |
| TEC-T08 | Temps de frame | p50/p95, FPS, zoom et sélection, même matériel |
| TEC-T09 | Mémoire | cycles montage/démontage, ressources libérées, cache borné |
| TEC-T10 | HTML unique | taille brute et compressée, delta par police/asset/JS |
| TEC-T11 | file:// | chargement sans serveur ni CDN, hors ligne pour assets ; données live nécessitent réseau |
| TEC-T12 | Réseau | démo isolée sans accès externe, aucune nouvelle requête réelle |
| TEC-T13 | Mouvement réduit | préférences système et absence de perte d’information |
| TEC-T14 | Fallback | WebGL indisponible/perdu, valeurs et sélection conservées |
| TEC-T15 | Exports | chiffres, notes, couleurs, confidentialité, poids |
| TEC-T16 | Vitrine si touchée | npm run verifier:vitrine, aucune publication |
| TEC-T17 | Parité analytique | REC-05, mêmes entrées et valeurs |
| TEC-T18 | Latence | LCP/INP/CLS si mesurables, interactions locales et démarrage |

ODVS propose LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1, 60 FPS cible et 30 FPS seuil de dégradation à évaluer. Ne pas confondre avec le seuil historique 55 FPS à 100 planètes. Fixer budget poids au pilote T5 selon OPT. Protocole candidat : matériel/OS/navigateur/DPR, commit, fixture, mode énergie, cache froid/chaud, 3 répétitions minimum, durée et traces, médiane et dispersion. Démo de développement exclue du build : tester séparément le HTML produit, sans secrets ni accès Supabase. Captures déterministes, tolérances justifiées pour animations et rendu GPU.
