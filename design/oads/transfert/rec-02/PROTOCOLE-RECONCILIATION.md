# REC-02 — Protocole de migration et contrôle

## Séquence proposée
1. Recevoir restitution T0/T1 et relever commit, branche, état des worktrees, preuves de sauvegarde. Comparer à 9a92b27 ; ne pas écraser les travaux locaux.
2. Consigner décisions A–D dans SUIVI, mapper DEC vers D17 existants ; synchroniser IDEES et registre CC dans la même PR selon D5.
3. Préparer DESIGN point d'entrée : cible, existant, version OADS, limites, migration par page. Garder v2 lisible et liens valides. Ne pas publier ressources privées/sous licence sans autorisation.
4. Aligner CLAUDE, PRODUCT et guides uniquement sur références concernées ; garder calculs, produit, sécurité et historique. Vérifier références dans orchestrateur/hooks lors de REC-07/08.
5. Attendre OADS complet et porte ATT-13, validation propriétaire et roadmap. Un lot réversible à la fois ; aucune refonte autorisée par ce dossier.
6. Contrôler diff, liens, autorités, registre, audit projet et non-régression. Toute anomalie documentée ; aucune correction hors périmètre.

## Critères proposés
| Contrôle | Preuve | État |
|---|---|---|
| Décisions uniques | Mapping DEC/D17 et SUIVI actualisé | Attendu |
| Référentiel unique | DESIGN renvoie à OADS ; aucune seconde source | Attendu |
| Anciennes règles | Chaque règle classée ; exceptions arbitrées | Matrice initiale |
| Archives | Inventaire et liens ; contenu conservé | Attendu |
| Sécurité | Protection Supabase effective vérifiée sans accès non autorisé | Bloquant |
| Suivi | SUIVI/IDEES/CC cohérents | Attendu |
| Non-régression | Référence T1 et comparaison future | Attendu |
| Diff | Aucun changement produit/collecteur/calculs non autorisé | Attendu |

## Limites
Lecture ciblée du dossier OPT §3–7, §13 et copies SUIVI, CLAUDE, DESIGN, PRODUCT ; pas de vérification exhaustive des 104 fichiers ni du dépôt live. Les lignes OPT décrivent un instant antérieur aux diffs de restitution. C-1 et C-4 ne doivent donc pas être traités comme entièrement nouveaux. T0/T1 transmis, exécution non confirmée. Les 10 identifiants DEC sont provisoires. Q9 reste conditionné à la sauvegarde et aux autorisations Git ; Q10 exige vérification effective, pas simple confiance dans une règle écrite. OSOS exclu.
