# Overlap — maintenance de sécurité Supabase (30/11/2026)

## Objectif

Renforcer la protection de l'accès au tableau Overlap et limiter les tentatives de saisie incorrecte du code du tableau, tout en préservant les accès nécessaires à son fonctionnement.

## Protections mises en place

- Révocation des droits d'exécution hérités de `PUBLIC` et des utilisateurs authentifiés sur les fonctions sensibles `add_channels`, `remove_channels`, `board_ok` et `flows_by_day`. L'accès `anon` nécessaire au tableau est conservé.
- Ajout d'un mécanisme anti-brute-force fondé sur la table `public.board_code_attempts`, protégée par RLS et sans privilèges publics.
- Les adresses IP ne sont pas stockées en clair dans ce mécanisme : une empreinte SHA-256 est utilisée.
- Limite : 10 tentatives invalides dans la fenêtre de suivi (15 minutes), puis blocage temporaire de 30 minutes. Seules les tentatives passées par les fonctions d'administration sont comptées (voir les limites). Une validation correcte dans ces fonctions réinitialise le suivi.
- Les fonctions de contrôle conservent leurs validations et limites d'arguments (notamment la plage de dates et le nombre de résultats de `flows_by_day`).

## Correction du problème d'accès (30/11/2026)

La première implémentation du suivi des tentatives effectuait des écritures depuis `check_board_code()`. Cette fonction était également appelée lors de requêtes analytiques en lecture seule, ce qui provoquait l'erreur PostgreSQL `25006` (« cannot execute DELETE in a read-only transaction ») et pouvait empêcher le chargement du tableau.

La correction sépare les responsabilités :

- `check_board_code(code)` est une validation en lecture seule, qui vérifie le code et l'état de blocage.
- `record_board_code_attempt(code)` est la fonction dédiée aux écritures du suivi des tentatives, réservée à l'exécution interne par les fonctions d'administration.
- `board_ok()` et `flows_by_day()` utilisent les contrôles de validation sans effectuer d'écriture dans les requêtes analytiques.
- `add_channels` et `remove_channels` utilisent le mécanisme de validation et de suivi adapté aux opérations d'administration.

## Vérifications réalisées

- Simulation de tentatives incorrectes : le seuil et le blocage temporaire ont été vérifiés.
- Après la correction, des appels de contrôle avec un code invalide ont été testés dans une transaction simulée : ils ne provoquaient plus l'erreur de transaction en lecture seule.
- Les données du collecteur et les chaînes suivies n'ont pas été modifiées pendant cette intervention.
- Le collecteur a été vérifié séparément : son état était OK, l'API répondait et les ingestions continuaient.

## Limites et précautions

- Le code réel du tableau n'a pas été testé dans le navigateur pendant cette intervention ; le rétablissement a été confirmé par l'utilisateur.
- Le mécanisme dépend des en-têtes réseau utilisés pour déterminer l'origine des requêtes. En fonction de la configuration du proxy, la fiabilité de cette identification doit être considérée dans une future revue.
- Cette note décrit les changements de configuration et fonctions réalisés dans Supabase. Elle ne contient aucun code secret, code d'accès, IP en clair ni empreinte d'IP.
- Ajout du 04/12/2026 (relevé en lecture seule) : la protection est partielle. Les vérifications faites par la lecture (`board_ok()`, `flows_by_day()`) ne comptent pas les échecs ; elles refusent seulement une adresse déjà bloquée. Sans en-tête d'adresse, ce refus ne s'applique pas à la lecture (reproduit en local, effet en production non vérifié). L'empreinte d'adresse n'est pas salée et la table n'est pas purgée.
- Ces objets et leurs droits sont écrits dans `schema.sql` depuis le 04/12/2026 (lot M, essais locaux ; aucun rejeu réel en production). Voir `SUIVI.md` §6 bis.

## Périmètre

Maintenance SQL et sécurité du projet Supabase d'Overlap. Aucun changement au collecteur Twitch (version 1.6.14) ni aucune modification des données analytiques n'a été effectuée dans cette intervention.
