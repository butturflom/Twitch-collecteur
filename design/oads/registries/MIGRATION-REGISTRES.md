# Migration et contrôle des registres
## OPT-T4 (après G1)
1. Inventorier les consommateurs réels index.css, legacy.css, legacy.js, planet.ts, galaxy.tsx, share-dialog.tsx, report.ts, roster-report.ts, rapport-mensuel.mjs ; vérifier chemins et usages au commit courant.
2. Mapper les anciens tokens par rôle, conserver valeurs et alias ; les ~85 noms dérivés de valeur rapportés par OPT ne sont pas une liste vérifiée.
3. Comparer module partagé et génération statique CSS/JS ; choisir après prototype file://. Canvas reçoit une couleur résolue, SVG peut utiliser CSS ; exports Node ne dépendent pas du DOM.
4. Comparer captures et exports à OPT-T1 avant toute nouvelle palette. Ne pas publier captures privées. Vérifier contrastes sur verre, focus, couleurs de séries et thèmes.
5. Enrichir OMR par variante avec code, notes, filtres, seuils et tests ; aucun changement de formule. Réutiliser les 73 tests rapportés, sans les confondre avec les nouveaux tests.
6. Soumettre les écarts et choix à validation ; aucune suppression d'alias sans preuve et autorisation. Versionner source, consommateurs, impact, preuve et retour arrière.

## Contrôles candidats (tous NOT RUN sauf contrôles structurels indiqués dans le manifeste)
| ID | Vérification | Preuve attendue |
|---|---|---|
| RG01 | IDs uniques et références résolues | rapport de lint |
| RG02 | alias sans cycle | test graphe |
| RG03 | valeurs candidates exclues de production | test build |
| RG04 | parité CSS/Canvas/exports | fixtures et captures |
| RG05 | contraste surfaces réelles | mesures manuelles et automatiques |
| RG06 | identité communautaire préservée | comparaison avant/après |
| RG07 | reduced motion | test préférences |
| RG08 | HTML autonome | build et file:// |
| RG09 | variantes métriques distinctes | mapping code |
| RG10 | unités, populations et dénominateurs | fixtures |
| RG11 | périodes effectives et lacunes | fixtures Paris |
| RG12 | restrictions S4/D12-3 | tests UI et exports |
| RG13 | parité ODVS | mêmes valeurs et contexte |
| RG14 | inconnu distinct de zéro | fixtures |
| RG15 | estimations signalées | fixtures HLL |
| RG16 | retour arrière | restauration isolée |

## Gouvernance
Une demande visuelle charge OTR + document spécialisé ; une demande analytique charge OMR + CALCULS + étude si concernée ; une représentation charge les deux + ODVS. Pas de chargement intégral systématique. SUIVI et Control Center restent les outils de suivi existants. Aucun changement de code, GitHub ou Supabase par cette livraison.

