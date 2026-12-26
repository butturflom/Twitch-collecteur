# OADS v1.0 dans le dépôt — note d'intégration (OPT-T3)

18/12/2026. Ce fichier n'appartient pas à la livraison OADS (il n'est pas dans `MANIFESTE.json`). Il dit comment lire l'OADS dans Overlap et où trouver l'état actuel. Les 66 fichiers livrés sont copiés **tels quels** : ne pas les réécrire ; une correction passe par une nouvelle version de l'OADS ou par cette note.

## Statut
- **Recevable sous réserves** (décision de l'utilisateur du 18/12/2026, D17-14 de `SUIVI.md`) : validation **documentaire**, pas validation de l'implémentation artistique, fonctionnelle ou technique.
- Point d'entrée : [`DESIGN.md`](../../DESIGN.md) (Partie I). Hiérarchie des sources : `CLAUDE.md` à la racine.
- Intégrité : les 65 fichiers listés dans [`MANIFESTE.json`](MANIFESTE.json) ont leur SHA-256 et leur taille vérifiés à l'intégration (`sha256sum` équivalent : `python3 -I` sur le manifeste). Ne pas modifier un fichier listé sans mettre à jour le manifeste par une nouvelle version.

## Référence visuelle C (22/12/2026, D22-9)
Les valeurs de l'OADS étaient candidates. La version C de la maquette « Vue d'ensemble », validée par l'utilisateur sur le plan artistique, fixe désormais l'apparence à viser. Elle est décrite dans [`REFERENCE-VISUELLE-C.md`](REFERENCE-VISUELLE-C.md), complément hors manifeste, comme cette note : les fichiers livrés ne sont pas réécrits. Pour un sujet visuel, lire la section de l'OADS **puis** sa ligne dans la table de correspondance (§7 du complément) : FND-02 à FND-10, OUI-01 à OUI-06, OUI-09, OUI-10 et ODVS-01 sont concernées. Là où les valeurs diffèrent, C gagne ; pour ce que C ne traite pas (immersion, inspecteurs, mouvement), l'OADS reste seul. Le catalogue OTR ne change pas (0 jeton validé).

## Chemins de l'archive d'export
Certains fichiers de `transfert/` citent des chemins de l'archive d'export OPT (dossiers « 01-resultats-opt » et « 02-documentation »). Dans le dépôt, un fichier du dossier « 02-documentation » correspond au fichier du même nom à la racine, et le dossier OPT de « 01-resultats-opt » correspond à `DOSSIER-OPT-TRANSITION-PLAYFUL.md` à la racine. Ces mentions sont conservées telles quelles (fichiers livrés) ; `scripts/audit-projet.mjs` les signale comme introuvables (9 avertissements attendus, tous dans `transfert/`).

## Archives privées (hors dépôt)
Les 124 références artistiques (`OADS-v1.0-REFERENCES-PRIVEES.zip`) et les 64 captures OPT-T1 (`reference-t1-captures.zip`) **ne sont pas dans le dépôt public** et ne doivent pas y entrer. Elles sont gardées dans le dossier privé du projet. Seuls leurs index (`references/VRR-INDEX.json`, `references/OPT-T1-INDEX.json`) et empreintes sont ici. Aucune image n'est normative.

## Lire selon la mission (chargement contextuel)
| Palier | Quoi | Quand |
|---|---|---|
| C0 | `DESIGN.md` Partie I, `02-MASTER-SPECIFICATION.md` | toute question d'apparence |
| C1 | `REFERENCE-VISUELLE-C.md`, les sections utiles | dessiner, déplacer ou comparer un écran |
| C1 | décisions pertinentes de `SUIVI.md` §4 ; cette note | avant d'agir |
| C2 | un domaine par `03-MASTER-INDEX.md` (`foundations/`, `ui/`, `odvs/`, `motion/`, `analytics/`, `registries/`, `validation/`, `implementation/`) | selon le lot |
| C3 | `references/`, `transfert/` | preuve ou historique, au besoin |

Ne jamais charger tout l'OADS, ni les JSON d'index en entier (OMR 56 Ko, VRR 70 Ko). Le routage des agents et des hooks relève d'ENV-B : toute modification de `.claude/` passe par sa propre validation.

## Décisions : alias DEC ↔ SUIVI
Les 84 `DEC-xxx` de [`transfert/REGISTRE-DECISIONS.md`](transfert/REGISTRE-DECISIONS.md) sont des **alias de transfert**. `SUIVI.md` §4 fait foi. Correspondances établies par la recette OPT-T2 (aucune approbation inventée) :
- DEC-001 à 009 → D17-1, D17-3 à D17-5, D17-11, D5, D9-15, SUIVI §4 ; DEC-075 à 084 → D17-5 à D17-8, D17-12.
- DEC-010 et DEC-011, notés P dans l'OADS, sont **validés** par D17-5 (orchestrateur existant ; OADS sans registre concurrent).
- DEC-012 (pause des questionnaires et planches) : décision de conversation non consignée dans `SUIVI.md` ; règle ODC-G11 associée.
- Q5, Q9, Q11 → D17-9, D17-10, D17-11 (formulations de `SUIVI.md` plus précises que l'addendum DEC).
- DEC-013 à 060 restent O, P ou T ; DEC-061 à 074 restent **S** (suspendus).
- Statuts V, O, P, T, criticités R0 à R3, maturité et autorisation : définis une seule fois dans [`DESIGN.md` §I.2](../../DESIGN.md) (une orientation O guide la conception ; une criticité R n'autorise rien ; seuls les niveaux N0 à N3 et un lot autorisé ouvrent une modification).

## État au 26/12/2026
La refonte d'après la version C est en service : neuf pages, images de partage, rapports, thème clair au choix (OPT-T4 à OPT-T9 clos ou livrés, `SUIVI.md` D22-1 à D26-2). Reste la page d'accueil (OPT-T10, non autorisée) et la clôture (OPT-T11). ENV-C est clos sous réserves (21/12) ; ENV-D n'est pas lancé. Les chantiers DEC-061 à 074 restent suspendus. Le tableau ci-dessous garde l'état du 18/12, à la date de l'intégration.

## États au 18/12/2026 (réserve R2)
L'OADS décrit des états de référence (constats techniques sur le commit `9a92b27`). L'état actuel est dans `SUIVI.md` et le Control Center ; résumé à la date de l'intégration :

| Sujet | État de référence dans l'OADS | État actuel |
|---|---|---|
| Code | constats sur `9a92b27` | `app/`, collecteur, `schema.sql` inchangés jusqu'à `7d6be68` : constats techniques toujours valables |
| OPT-T0, OPT-T1 | « en revue », tags non confirmés | clos (D17-6, D17-7, D17-12) ; 14 tags `archive/*` publiés ; anomalies OPT-A1 à A3 ouvertes |
| Q5, Q9, Q11 | confirmation absente | tranchées : D17-9 à D17-11 |
| C12 (règle `ask` Supabase) | à démontrer | configurée (`mcp__claude_ai_Supabase`, `mcp__Supabase`) ; jamais observée en action : ENV-B |
| ENV-A | correction B02 proposée | fait (PR #249, ENV-A.2, D17-13) ; cible −15 % brut non atteinte, consignée |
| ENV-B, ENV-C | non commencés | ENV-B fait (PR #253, D17-15) ; ENV-C : C-1 à C-3 faits (PR #256, #257), C-4 en revue, C-5 non autorisé (D17-16) ; actualisé le 18/12 |
| ENV-D | « suspendu » (`implementation/ROADMAP-INDEX.csv`) | **à faire, inventaire seulement** (D17-10, D17-13) : la mention « suspendu » est erronée |
| OPT-T2 / G1 | bloqué | fait ; G1 franchie (D17-14) |
| Chantiers suspendus DEC-061 à 074 | S | toujours S ; suivis au registre par SUS-061 à SUS-074, sans réactivation (D17-16) ; actualisé le 18/12 |
| OPT-T3 | bloqué | fait : PR #252 fusionnée le 18/12 (`decba5f`) |

`implementation/ROADMAP-INDEX.csv` est une vue de transfert, **pas un registre** : ne pas l'importer dans `control-center/`.

## Réserves ouvertes
R1 thème (levée le 20/12, `SUIVI.md` D20-2 : clair et sombre au choix de l'utilisateur), R2 états (traitée ici, à tenir à jour par `SUIVI.md`), R3 validation à l'écran (comparaison à la version C depuis le 22/12, D22-9 ; levée page par page les 25 et 26/12, ouverte pour la page d'accueil, un vrai téléphone et un lecteur d'écran). Détail : `DESIGN.md` §I.4.
