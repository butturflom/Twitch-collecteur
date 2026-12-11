# Prototype : chat partagé (Shared Chat)

## But

Avec le chat partagé de Twitch, plusieurs chaînes partagent leur chat : un même message apparaît dans le salon de chacune, et le collecteur compte la même personne sur toutes. Ce script vérifie, par une simple écoute anonyme, si Twitch marque les messages repris d'une autre chaîne (« échos ») avec les tags `source-room-id` (chaîne d'origine) et `source-id` (message d'origine), pour que le collecteur puisse un jour les écarter.

## Commande

Depuis la racine du dépôt (Node 22 ou plus, aucune dépendance) :

```bash
node scripts/prototypes/chat-partage/ecoute.mjs [minutes=10] chaine1 chaine2 ...
```

Sans chaîne : `littlebigwhale dfg florence ultia`. Ctrl+C arrête plus tôt ; le rapport est écrit quand même.

Le rapport s'affiche dans la console et est écrit dans `resultats/ecoute-<date>.json` (dossier ignoré par git). Par salon : messages, annonces (USERNOTICE), messages avec `source-room-id`, échos (`source-room-id` ≠ `room-id`), personnes distinctes brutes et en ne comptant que les messages d'origine. Pour l'ensemble : clés `source-*` observées, `source-id` vus dans plusieurs salons, paires de salons en session, doublons sans tag.

## Critère go/no-go (calculé par le script)

- **GO** : au moins un écho observé, et au moins 95 % des échos vérifiables ont un `source-id` qui correspond à l'`id` d'un message original vu dans le salon `source-room-id`. Un écho n'est vérifiable que si son salon d'origine est écouté.
- **NON CONCLUANT** : aucun écho (pas de session de chat partagé pendant l'écoute), ou des échos dont aucun salon d'origine n'était écouté.
- **NO-GO** : aucun écho marqué mais au moins 3 doublons évidents sans tag `source-*` (même personne, deux salons, moins de 2 s d'écart) ; ou des échos marqués dont moins de 95 % renvoient au message original.

## Ce que le script ne fait pas

- Pas de base, pas de Supabase, pas de clé, pas de `config.json` : IRC anonyme seulement, comme le collecteur.
- Le texte des messages n'est ni gardé ni écrit. Les pseudos sont hachés en SHA-256 avec un sel aléatoire tiré au lancement, jamais écrit : les empreintes ne servent qu'à compter et ne sont pas comparables d'une écoute à l'autre. Le rapport ne contient que des compteurs et les identifiants publics des chaînes.
- Il ne modifie pas le collecteur.

## Le lancer pendant un live en chat partagé

1. Repérer une session en cours : sur Twitch, le chat affiche « Chat partagé » et les avatars des chaînes participantes.
2. Lancer le script avec **toutes** les chaînes de la session (sinon les échos ne sont pas vérifiables), par exemple 10 minutes :
   `node scripts/prototypes/chat-partage/ecoute.mjs 10 chaine_a chaine_b chaine_c`
3. Lire le verdict en fin de console, puis le JSON dans `resultats/`.
