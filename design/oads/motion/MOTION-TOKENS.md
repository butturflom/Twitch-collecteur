# Motion Tokens — catalogue candidat
DA09.01 / DEC-047,057 / ODC-M05–06,09. Tous les nombres sont T, non approuvés. Ne pas les exporter en CSS de production avant OTR et validation.

| Rôle sémantique proposé | Durée candidate | Usage |
|---|---:|---|
| instant | 0 ms | réduction, état immédiat |
| press | 60–100 ms | pression |
| hover | 100–150 ms | feedback léger |
| filter | 150–200 ms | transition de présentation |
| menu | 150–250 ms | ouverture |
| card | 250–400 ms | composition |
| inspector | 250–400 ms | panneau |
| chart | 200–500 ms | transition non trompeuse |
| bean | 320–650 ms | prototype suspendu |
| bounce | 400–650 ms | prototype suspendu |
| planet | 400–800 ms | prototype suspendu |
| camera | 400–1500 ms | prototype suspendu |
| branding | 800–2000 ms | démonstration optionnelle |

| Famille | Règle de définition candidate |
|---|---|
| durée | rôle, plage, valeur testée |
| délai | zéro par défaut pour feedback ; ne pas retarder une action |
| easing | entrée/sortie/standard ; historique ease-out à comparer |
| ressort | masse/raideur/amortissement à tester, pas de rebond analytique |
| distance | dépend du contexte, zéro en réduit |
| scale | décor uniquement si ne change pas encodage ou cible |
| rotation | interaction explicite, aucune boucle planétaire par défaut |
| opacité | contraste et états maintenus |
| déformation | illustrative uniquement |
| stagger | borné, jamais attente pour lire les données |
| fréquence | limiter décor et mises à jour visuelles, pas les observations |
| intensité | M0–M5, selon fonction |
| vitesse | déplacement perceptible et contrôlable |
| amortissement | stabilisation sans oscillation gênante |
| interruption | annuler/repartir de l'état courant ou poser cible |
| reduced motion | alternative statique explicite |

Fiche OTR future : identifiant, rôle, primitive, unité, valeur candidate, profil, composant, propriété animée, alternative réduite, interruption, source DEC, preuve, version. Ne pas fixer ressorts, courbes ou budgets sans prototype. Le temps d'attente réseau n'est pas une durée d'animation.
