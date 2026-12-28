# Journal des versions

Notes de chaque version du collecteur et du tableau de bord, de la plus ancienne à la plus récente. Le mode d'emploi est dans [LISEZMOI.md](LISEZMOI.md) ; pour l'état actuel des chantiers, voir [SUIVI.md](SUIVI.md).

## Ce que mesure la version 1.1

- **Emotes 7TV, BTTV et FFZ** : reconnues comme des emotes (listes rechargées toutes les heures, API Twitch nécessaire pour celles propres à chaque chaîne). Elles ne polluent plus les « mots ».
- **Type de chaque message** (onglet Chat) : réaction, vague (même message repris par 3 personnes ou plus en 15 s), vers le streamer (question, tutoiement, @, réponse), entre viewers (réponse ou @ à un autre viewer), commentaire (4 mots ou plus), court, commande. Seuls les compteurs sont envoyés, jamais le texte.
- **Participation** (vue d'ensemble) : pendant les lives, part des viewers qui écrivent chaque minute et messages par minute pour 1 000 viewers, pour comparer des chaînes de tailles différentes.

## Ce que mesure la version 1.2

Tout vient de l'API Twitch (Client ID et secret dans `config.json`), relevé toutes les 15 minutes.

- **Followers** (vue d'ensemble) : relevés chaque heure. Le tableau « Audience et followers » donne le rapport viewers ÷ followers et l'évolution par jour (dès 24 h de relevés).
- **Clips** (onglets Chat et Chaîne) : les meilleurs clips de chaque chaîne (jusqu'à 100 sur 7 jours au démarrage, puis sur 3 jours), placés sur la minute exacte du live grâce à leur position dans le replay. Le tableau compare le chat pendant chaque clip à sa normale des 20 minutes d'avant. Seuls le titre du clip et son nombre de vues sont gardés, jamais le pseudo de la personne qui l'a créé.
- **Pub déclarée** (« contenu de marque »), **labels de contenu** et **tags** : relevés à chaque changement. Le tableau « Avec ou sans pub déclarée » compare le chat d'une même chaîne dans les deux cas.
- **Réglages du chat** : mode lent, abonnés seulement, emotes seulement, messages uniques, followers seulement. Une pastille « chat limité » apparaît dans le tableau de participation quand un de ces modes a été actif, car il fait baisser les messages sans refléter l'envie d'écrire.

Ces états sont des valeurs « du moment » : l'historique commence à la mise à jour du collecteur, il n'existe pas pour avant. La comparaison des clips avec le chat n'est possible que sur les périodes où le collecteur a écouté (le détail minute par minute est gardé 14 jours).

Après une mise à jour du collecteur, exécute aussi `schema.sql` dans le SQL Editor de Supabase : il ajoute ce qui manque sans rien effacer.

## Ce qui change avec la version 1.3

- **Liste des chaînes protégée** : il faut le code du tableau de bord pour ajouter ou retirer une chaîne (voir plus haut).
- **Connexion au chat plus fiable** : après une mise en veille ou une coupure silencieuse, le collecteur s'en rend compte et se reconnecte (au plus tard 6 minutes sans rien recevoir). Un message de viewer contenant le mot « RECONNECT » ne coupe plus la connexion.
- **Taille de la base surveillée**, et présences gardées 21 jours au lieu de 60.

Après la mise à jour, exécute `schema.sql` dans le SQL Editor de Supabase, puis relance le collecteur.

**Version 1.3.1**

- **Rien n'est compté deux fois.** Chaque envoi porte un identifiant. Si la réponse de Supabase se perd, le collecteur renvoie le même lot, et la base l'ignore s'il était déjà enregistré.
- **Arrêt propre** : `desinstaller-demarrage.bat` demande au collecteur de s'arrêter (fichier `arreter.flag`) et lui laisse jusqu'à 20 s pour envoyer ses dernières données. Il ne force l'arrêt que s'il ne répond pas.
- **Rien ne se perd pendant une coupure.** Tant que l'envoi échoue, les données en attente sont recopiées dans `en-attente.json` toutes les 30 s. Un arrêt brutal (Gestionnaire des tâches, coupure de courant) ne fait donc perdre que les dernières secondes.
- **Une seule instance**, même si Windows lance le collecteur deux fois au même moment.

**Version 1.3.2**

- **Icône « Twitch Overlap »** sur le Bureau et dans le menu Démarrer : elle ouvre le tableau de bord et relance le collecteur s'il était arrêté. Si tu déplaces le dossier, relance `creer-raccourci.bat`.
- **Mode « Ce navigateur »** : les pseudos sont aussi remplacés par une empreinte, comme avec le collecteur. Les données enregistrées avant sont converties à l'ouverture de la page.
- **Heure de Paris partout** dans le tableau de bord, comme dans le collecteur, quel que soit le fuseau de l'ordinateur.
- **Bots** : un pseudo en « …bot » n'est écarté que s'il est modérateur ou VIP de la chaîne. Un viewer qui s'appelle « talbot » compte maintenant.
- **Participation et temps de stream** : les relevés en plus (ajout d'une chaîne, redémarrage) ne gonflent plus la durée de live.
- **Mots et emotes** envoyés toutes les 5 minutes au lieu de 30 secondes : la base s'encombre beaucoup moins. Ils apparaissent donc dans la page avec jusqu'à 5 minutes de décalage.
- **Ménage quotidien** : il n'est plus refait à chaque redémarrage du collecteur.

## Ce qui change avec la version 1.4

- **Périodes sans écoute grisées** : sur les courbes de messages et d'ambiance, les moments où le collecteur n'écoutait pas une chaîne (PC éteint ou en veille, chat coupé, chaîne pas encore ajoutée) apparaissent en gris. Avant, on ne pouvait pas distinguer un chat calme d'un collecteur arrêté. Survole la zone grise pour voir l'heure de début, l'heure de fin et la durée. Rien n'est grisé avant la mise à jour : l'historique d'écoute commence avec la 1.4. Les coupures de moins de 3 minutes sont ignorées.
- Le mode « Ce navigateur » enregistre aussi ses périodes d'écoute.

Après la mise à jour, exécute `schema.sql` dans le SQL Editor de Supabase (il ajoute la table `ecoute`), puis relance le collecteur.

**Version 1.4.1**

- **Arrêt brutal sans perte de mots ni d'emotes** : `en-attente.json` est maintenant mis à jour à chaque envoi (toutes les 30 s), pas seulement en cas de panne. Il contient aussi les mots et emotes retenus jusqu'à 5 min. Ce fichier est donc presque toujours présent : c'est normal.
- **Tableau de bord** : une chaîne n'apparaît plus « LIVE » quand le collecteur est arrêté (son statut n'est montré que s'il a moins de 3 min). Recliquer sur **Connecter**, cliquer sur **Tout effacer** ou changer de mode pendant une synchronisation ne fait plus perdre de données. « Messages écrits par le top 10 % » ne dépasse plus 100 % sur 30 jours. **Restaurer une sauvegarde** reprend aussi les mots, emotes, VOD, followers, clips et périodes d'écoute ; en mode collecteur, elle ne modifie plus la liste des chaînes suivies.
- **`desinstaller-demarrage.bat`** ne force l'arrêt que si le processus est bien le collecteur.
- **Liens VOD plus fiables** : si le replay d'un live n'est pas trouvé du premier coup (erreur réseau, replay pas encore créé), le collecteur réessaie toutes les 2 minutes pendant 30 minutes.
- **Minute coupée par un redémarrage** : les deux morceaux sont fusionnés (emotes les plus utilisées et jeu compris), dans la base comme en mode « Ce navigateur ».
- **Vue d'ensemble** : la ligne « viewers actifs / viewers » devient « ont écrit pendant ce live ». Elle compte seulement les viewers qui ont écrit depuis le début du live en cours, au lieu de tous ceux de la période choisie (qui pouvaient donner plus de 100 % sur 7 ou 30 jours). Un live commencé la veille compte aussi ceux qui ont écrit avant minuit.
- **Bouton « Ignorer »** (chaînes ajoutées en mode « Ce navigateur ») : il masque la suggestion sans retirer ces chaînes de la liste de ce mode.
- **Mode « Ce navigateur »** : ajouter une chaîne puis cliquer aussitôt sur **Arrêter** ne provoque plus d'erreur.

Après la mise à jour, exécute `schema.sql` dans le SQL Editor de Supabase (il met à jour la fonction `ingest`, sans rien effacer).

**Version 1.4.2** (tableau de bord seulement)

La **Carte** est refaite :

- **Les noms ne se chevauchent plus.** Chaque nom se place là où il y a de la place autour de son rond, sans toucher un autre nom, un autre rond, les boutons, le bandeau « RADAR » ou le logo du centre. Quand la place manque (surtout sur téléphone), le nom est masqué, une ligne sous la carte l'indique, et il réapparaît en zoomant ou au survol. Deux ronds ne se recouvrent plus jamais.
- **Plus lisible** : les chaînes qui partagent très peu de viewers ne sont plus repoussées au bord (ce qui tassait toutes les autres dans un coin) ; un trait entre deux chaînes du même groupe prend la couleur du groupe ; sur téléphone, la carte est plus haute que large pour laisser plus de place aux noms.
- **Navigation** :
  - **clic gauche glissé** : toute la carte tourne autour du centre du radar, 2,5 fois moins vite que la souris pour garder la main (l'angle s'affiche en haut à gauche) ;
  - **clic droit glissé sur une icône** : déplace cette chaîne. Sa place est gardée dans ce navigateur ; le bouton ↺ remet toutes les chaînes déplacées à leur place calculée ;
  - **clic droit glissé sur un espace vide** (ou bouton du milieu, ou flèches du clavier) : déplace la carte ;
  - **zoom** : Ctrl + molette (⌘ sur Mac), pincement ou boutons + et − ; double-clic sur un endroit pour zoomer, sur une chaîne pour ouvrir sa fiche ; ⤢ pour tout réafficher sans rotation ;
  - **sur téléphone** : un doigt fait tourner la carte, deux doigts zooment et la déplacent (déplacer une chaîne demande une souris) ;
  - la liste « Aller à une chaîne… » la centre sur la carte, et les boutons **Groupe 1**, **Groupe 2**… cadrent un groupe en estompant les autres ;
  - sous la carte, chaque carte « Groupe » a un bouton **Voir sur la carte**, et cliquer un nom de chaîne la sélectionne sur la carte ;
  - au clavier (carte sélectionnée) : flèches, + et −, 0 pour tout afficher, Échap pour désélectionner.
- **Clic sur une chaîne** : elle et ses voisines restent nettes, le reste s'estompe, et les liens affichent la part de ses viewers actifs qu'on voit aussi chez l'autre. Une fiche sous la carte donne ses 6 liens les plus forts (cliquables) et un bouton pour ouvrir sa page. Avant, un simple clic ouvrait la fiche de la chaîne.
- **Plus stable** : les chaînes ne bougent plus à chaque rafraîchissement, et la page ne redessine pas la carte pendant qu'on l'explore (2 minutes après le dernier geste). Le zoom et la chaîne choisie sont gardés.
- **Fond radar** aux couleurs de l'application : écran violet avec le logo Twitch au centre (pivot de la rotation), et un écho de la couleur du groupe qui passe d'une chaîne à l'autre en faisant le tour de la carte toutes les 10 secondes (pas d'écho si l'ordinateur est réglé pour réduire les animations).

**Chevauchement : viewers qui changent de stream**

- **Filtre « Viewers »** en haut de l'onglet : **Tous**, **Sur 2 chaînes ou plus**, **Changent de stream** (au moins une fois) ou **Changent souvent** (3 fois ou plus), avec le nombre de viewers concernés sur chaque bouton. Tout l'onglet (tableau, paires, répartition) est alors calculé sur ces viewers seulement. Le choix est gardé dans ce navigateur.
- Un **changement de stream** = la même personne écrit chez une chaîne, puis chez une autre moins de 3 h après. En 1.4.2, il était estimé à partir des présences ; depuis la 1.5, il est compté message par message (voir plus bas).
- Nouvelle section **Viewers qui changent de stream** : combien bougent, combien bougent souvent, le nombre de changements par viewer ; puis, chaîne par chaîne, la part de son chat qui bouge et où ces viewers partent et d'où ils arrivent le plus ; enfin **les parcours les plus nomades**, viewer par viewer (anonymes : seul le début de l'empreinte est affiché, jamais le pseudo).

Autres corrections du tableau de bord :

- **Groupe 1, Groupe 2…** cadrent bien tout le groupe même quand la carte est tournée, quitte à dézoomer un peu. Le groupe mis en avant reste le même après un rafraîchissement, même si les groupes changent de numéro.
- **Réglages → Données** : le texte dépend maintenant du mode. En mode collecteur, il indique que les données sont dans Supabase et donne leurs vraies durées de conservation (il disait « tout reste dans ce navigateur » et « 60 jours »).
- Si la carte s'affiche avant que la police de la page soit chargée, elle se redessine une fois la police prête, pour que les noms ne se touchent pas.

Pas de mise à jour du collecteur ni de `schema.sql` : recharge simplement la page.

## Ce qui change avec la version 1.5

- **Changements de stream comptés message par message.** Pour chaque viewer (son empreinte, jamais son pseudo), le collecteur retient la chaîne de son dernier message. Si son message suivant arrive dans une autre chaîne moins de 3 h après, c'est un changement de stream, compté par jour et par sens (de A vers B) dans une nouvelle table `switches`. Les allers-retours entre deux lives en même temps sont maintenant vus : avant, la base ne gardait que le premier et le dernier message de la journée sur chaque chaîne, et quelqu'un qui alternait entre deux chats dans la soirée comptait 0 changement.
- **Onglet Chevauchement** : le filtre **Changent de stream / Changent souvent**, le tableau chaîne par chaîne et les parcours les plus nomades utilisent ces comptes exacts. Les jours d'avant la mise à jour gardent l'estimation (une note sous les chiffres indique depuis quand le compte est exact). Le mode « Ce navigateur » compte de la même façon.
- L'onglet **Flux** ne change pas : il montre toujours les départs d'un chat vers un autre (quelqu'un qui finit d'écrire chez A puis va chez B), avec leur délai.
- La table `switches` est gardée aussi longtemps que les présences (`joursPresence`, 21 jours par défaut). Elle reste petite : seuls les viewers qui changent de stream y figurent.

Après la mise à jour, exécute `schema.sql` dans le SQL Editor de Supabase (il ajoute la table `switches` et met à jour `ingest` et `cleanup`, sans rien effacer), puis relance le collecteur. Un collecteur 1.4 continue de marcher avec la nouvelle base, et l'inverse aussi (les changements sont alors simplement ignorés).


## Ce qui change avec la version 1.6

- **Bans et timeouts comptés par chaîne.** Twitch annonce chaque sanction dans le chat (message `CLEARCHAT`), y compris aux connexions anonymes comme celle du collecteur. Le collecteur compte les **bans**, les **timeouts** et les **chats vidés** (`/clear`), regroupés par chaîne et par minute dans la table `events` (types `ban`, `timeout`, `clear` ; `n` = nombre de sanctions). Ni le pseudo sanctionné ni le modérateur ne sont gardés. Toutes les sanctions comptent, qu'elles viennent d'un modérateur, d'un bot ou d'AutoMod : Twitch ne dit pas qui les a données.
- **Tableau de bord** : nouvelle section **Modération du chat** dans la vue d'ensemble (bans, timeouts, chats vidés et sanctions pour 1 000 messages, chaîne par chaîne), et une tuile **bans et timeouts** sur la fiche de chaque chaîne. Le mode « Ce navigateur » les relève aussi.
- Le relevé commence à la mise à jour : rien n'apparaît pour les jours d'avant.

Pas de mise à jour de `schema.sql` : la table `events` existante suffit. Relance simplement le collecteur.

**Version 1.6.1**

- **Messages supprimés comptés par chaîne.** Quand un modérateur ou un bot supprime un message, Twitch l'annonce dans le chat (message `CLEARMSG`). Le collecteur les compte comme les sanctions, par chaîne et par minute, dans la table `events` (type `del`). Le texte du message supprimé et son auteur, que Twitch fournit, sont ignorés. Un message bloqué par AutoMod avant d'être affiché n'est pas annoncé, donc pas compté.
- **Tableau de bord** : colonnes **Messages supprimés** et **Supprimés pour 1 000 messages** dans la section « Modération du chat », et une tuile **messages supprimés** sur la fiche de chaque chaîne.

Pas de mise à jour de `schema.sql`. Relance simplement le collecteur.

**Version 1.6.2** (tableau de bord seulement)

- **Lives en premier** : dans la vue d'ensemble, l'onglet « Par chaîne » et l'onglet « Chat », les chaînes en live passent devant, de la plus regardée à la moins regardée. La fiche ouverte par défaut est celle de la chaîne la plus regardée en live, et les courbes de la vue d'ensemble montrent ces chaînes en priorité.
- **Filtre Langue** à côté de la période : **Toutes**, **Francophones**, **Anglophones** (et **Autres** s'il y a d'autres langues), avec le nombre de chaînes. Il s'applique à tous les onglets : totaux, cartes, tableaux, carte, chevauchement. Le choix est gardé dans ce navigateur. La langue est celle que le streamer déclare pour son stream sur Twitch, relevée par le collecteur avec l'état de la chaîne. Une pastille **FR** ou **EN** apparaît aussi à côté du nom de chaque chaîne.

- **« Ont écrit pendant ce live » ne dépasse plus 100 %** sur les longs lives : les viewers qui ont écrit depuis le début du live sont comparés à la moyenne des viewers de ce live, et non plus aux viewers du moment. Sur un marathon de 24 h dont l'audience a chuté (kaicenat, 135 %), le chiffre devient interprétable (24 %).

Pas de mise à jour du collecteur ni de `schema.sql` : recharge simplement la page.

**Version 1.6.3** (tableau de bord seulement)

- **Carte vivante** : la carte bat au rythme réel des chats. Toutes les 10 secondes, elle relit les 6 dernières minutes de la base, même quand elle ne se redessine pas :
  - une chaîne **pulse** (elle saute, s'éclaire et un anneau de la couleur de son groupe s'étend) quand son chat écrit. Plus il y a de messages, plus elle pulse, mais pas en proportion stricte, pour qu'une grosse chaîne ne cache pas les petites (5 pulsations par seconde au plus sur toute la carte) ;
  - **+1** s'envole quand quelqu'un écrit pour la première fois de la journée chez cette chaîne ;
  - une **lumière part vers une chaîne voisine** quand la pulsation vient de viewers qu'on voit aussi chez elle ;
  - **♥** pour un abonnement (ou un abonnement offert), **◆** pour des bits, **RAID** pour un raid, chacun montré une seule fois quand il arrive ;
  - le bandeau « RADAR » indique le nombre de messages par minute sur les chaînes de la carte, ou **CALME** s'il n'y en a pas : sans live en cours, la carte reste calme.
- Comme l'écho du radar, rien ne bouge si l'ordinateur est réglé pour réduire les animations. Quand une chaîne est choisie, l'activité des chaînes estompées est estompée aussi.

Pas de mise à jour du collecteur ni de `schema.sql` : recharge simplement la page.

**Version 1.6.4** (tableau de bord seulement)

- **Nouveaux liens sur la Carte** : ils sont courbes, bombés vers l'extérieur du radar, pour moins se croiser au centre. Chaque lien passe de la couleur du groupe d'une chaîne à celle de l'autre, ce qui fait ressortir les ponts entre deux groupes (avant, ces liens étaient gris), et il a un léger halo lumineux. Les pourcentages affichés sur les liens d'une chaîne choisie suivent la courbe.
- **Liens éclairés par l'activité** : la lumière qui part vers une chaîne voisine suit maintenant la courbe du lien, et le lien s'illumine sur son passage.
- **Tracé à l'apparition** : quand on ouvre l'onglet Carte ou qu'on change de période ou de langue, les liens se dessinent du centre du radar vers l'extérieur, puis leur halo s'allume (environ 2 secondes). Pas pendant les rafraîchissements automatiques, et pas si l'ordinateur est réglé pour réduire les animations.

Pas de mise à jour du collecteur ni de `schema.sql` : recharge simplement la page.

**Version 1.6.5** (tableau de bord seulement)

- **Carte plus lisible, disposée automatiquement** :
  - chaque groupe a sa zone autour du logo, et les groupes qui partagent le plus de viewers sont placés côte à côte ;
  - les chaînes se placent en comptant la place de leur nom, avec de l'air entre les groupes, et toute la surface de la carte est utilisée, en largeur comme en hauteur, sans passer sous le bandeau « RADAR », le logo ou les boutons ;
  - chaque groupe reste groupé, et les chaînes isolées se placent à côté de la chaîne avec qui elles partagent le plus ;
  - les liens forts sont plus courts que les faibles, et deux chaînes d'un même groupe échangent leur place quand ça évite des croisements ;
  - 4 dispositions sont calculées à partir de départs différents, et la plus lisible est gardée (environ 200 ms, une seule fois) ;
  - un lien qui sortirait de la carte se courbe vers l'intérieur.
  
  Sur une vraie carte de 52 chaînes : 89 % des voisins proches d'une chaîne sont de son groupe (environ 60 % avant), moins de liens qui se croisent, et aucun nom masqué.
- **Bouton « Réorganiser »** au-dessus de la carte : recalcule toute la disposition et revient à la vue d'ensemble. Les chaînes déplacées à la main (clic droit) reprennent aussi leur place calculée : un seul clic remet toute la carte en ordre. (↺ remet seulement les chaînes déplacées à leur place, sans recalculer le reste.)
- Toujours stable : la disposition ne dépend que des données. Mêmes chaînes et mêmes liens donnent le même dessin, et un rafraîchissement ne fait qu'un léger réajustement.

Pas de mise à jour du collecteur ni de `schema.sql` : recharge simplement la page.

**Version 1.6.6** (tableau de bord seulement)

- **Trois vues pour la Carte**, au-dessus de la carte :
  - **Toutes les chaînes** (vue principale, par défaut) : toutes les chaînes suivies qui ont au moins un viewer actif sur la période, sans groupes affichés. Les ronds et les liens sont d'une seule couleur (violet). Les chaînes qui partagent beaucoup de viewers restent rangées ensemble ;
  - **Groupes** : la carte d'avant, avec une couleur par groupe détecté, les boutons Groupe 1, Groupe 2… et la liste des groupes sous la carte (chaînes d'au moins 5 viewers actifs) ;
  - **Ma sélection** : seulement les chaînes que tu coches. « Choisir les chaînes… » ouvre la liste de toutes les chaînes suivies, avec une recherche, « Tout cocher » (seulement les chaînes trouvées par la recherche) et « Tout décocher ». La sélection est gardée dans ce navigateur, et elle ne dépend pas du filtre de langue.
- **Langue** : le filtre Langue en haut de la page (**Toutes**, **Francophones**, **Anglophones**) s'applique aux vues « Toutes les chaînes » et « Groupes ».
- **Groupes plus aérés** : la carte prend la hauteur de la fenêtre (de 660 à 860 px au lieu de 660 au plus). Sur une vraie carte de 52 chaînes, il y a 65 % d'espace en plus entre les groupes, autant de croisements et aucun nom masqué.
- Chaque vue garde sa propre disposition, et « Réorganiser » recalcule celle de la vue affichée.
- Les chaînes gardent toujours une marge autour du logo Twitch du centre.

Pas de mise à jour du collecteur ni de `schema.sql` : recharge simplement la page.

**Version 1.6.7** (tableau de bord seulement)

- **La Carte prend toute la page** : toute la largeur de la fenêtre et toute la hauteur sous les onglets. La page ne défile plus, et la carte suit la taille de la fenêtre.
- **Les chaînes occupent tout le cadre** : une fois la disposition calculée, elle est agrandie depuis le centre jusqu'aux bords (au plus 2 fois, et pas plus de 35 % de plus en largeur qu'en hauteur, pour garder la forme). Plus d'espace entre les chaînes, moins de noms masqués.
- **Menu des filtres à gauche** : tout ce qui règle la carte y est regroupé :
  - **Période** et **Langue** (les mêmes que les filtres du haut des autres onglets, qui sont masqués sur la Carte) ;
  - **Vue** : Toutes les chaînes, Groupes, Ma sélection ;
  - avec Ma sélection, la liste **Chaînes cochées** (recherche, Tout cocher, Tout décocher) ;
  - **Aller à une chaîne** ;
  - avec la vue Groupes, la liste des **groupes** et de leurs chaînes (clic sur un groupe : il est cadré sur la carte ; clic sur une chaîne : sa fiche s'ouvre) ;
  - **Réorganiser la carte** ;
  - l'**aide** (lire et manipuler la carte), repliée.
- Le bouton **«** replie le menu en une fine barre « ☰ Filtres » : la carte prend alors aussi cette place. Le choix est gardé dans ce navigateur. Sur téléphone, le menu est replié au départ et s'ouvre par-dessus la carte.
- La **fiche de la chaîne choisie** s'affiche par-dessus la carte, en bas à gauche (× ou Échap pour la fermer).
- **La molette zoome directement**, sans Ctrl, puisque la page ne défile plus.
- **Recentrer sur la sélection** : le bouton **◎** (sous ⤢, et dans la fiche de la chaîne choisie) ou la touche **C** ramène la chaîne choisie au centre de la carte, même tournée (zoom gardé, au moins 1,6). Sans chaîne choisie, il recadre le groupe mis en avant. Sans rien de choisi, il ramène le centre de la carte (le logo) au milieu de l'écran, en gardant le zoom et la rotation. Le bouton est toujours actif.

Pas de mise à jour du collecteur ni de `schema.sql` : recharge simplement la page.

**Version 1.6.8** (collecteur seulement)

- **Envois bloqués par un emoji coupé.** Le titre d'un clip était coupé à 100 caractères, parfois au milieu d'un emoji. La moitié d'emoji restante rendait le lot refusé par Supabase (erreur `PGRST102 « Empty or invalid json »`), et comme le collecteur renvoie le même lot jusqu'à ce qu'il passe, plus rien n'était envoyé : tout s'accumulait dans `en-attente.json`. Les titres sont maintenant coupés sans casser d'emoji, et tout texte envoyé est remis en forme avant l'envoi (une moitié d'emoji isolée devient « � »). Le lot bloqué part au redémarrage, rien n'est perdu.
- **Gros lots envoyés en morceaux.** Après un blocage, ou quand de nouvelles chaînes arrivent avec tous leurs clips d'un coup, un lot pouvait compter des dizaines de milliers de lignes et dépasser le temps maximal d'une requête Supabase (erreur `57014 « statement timeout »`), puis être refusé à chaque essai. Il part maintenant en morceaux de 2 000 lignes au plus, chacun avec son propre identifiant : un morceau déjà enregistré n'est jamais compté deux fois.

Pas de mise à jour de `schema.sql` ni du tableau de bord. Relance simplement le collecteur.

**Version 1.6.9** (collecteur seulement)

- **Alerte quand les envois échouent.** Après **3 envois de suite refusés ou impossibles** (environ 1 min 30), le collecteur affiche une **notification Windows** : « Twitch Overlap : envois bloqués », avec depuis quand et la cause. Tant que ça dure, un rappel revient **toutes les 30 minutes**. Quand les envois repartent, une notification « envois rétablis » le confirme. Les données restent gardées sur le PC pendant ce temps (`en-attente.json`). Chaque alerte est aussi notée dans `collecteur.log`.
- Pour couper ces notifications, ajoute `"alertes": false` dans `config.json`.
- Si le collecteur lui-même est arrêté, il ne peut pas prévenir : c'est le tableau de bord qui l'indique (« Collecteur hors ligne depuis… »).

Pas de mise à jour de `schema.sql` ni du tableau de bord. Relance simplement le collecteur.

**Version 1.6.10** (collecteur et tableau de bord)

- **Envois bloqués par certains mots du chat.** Un mot comme « constructor » ou « toString » existe déjà dans tout objet JavaScript : le compteur de mots produisait alors « function Object() { [native code] }1 » au lieu d'un nombre, et Supabase refusait le lot (erreur `22P02 « invalid input syntax for type bigint »`). Les compteurs du collecteur et du tableau de bord ne se trompent plus sur ces mots, et un lot déjà abîmé est réparé à l'envoi (le mot retrouve son vrai compte).

Relance le collecteur et recharge le tableau de bord. Pas de mise à jour de `schema.sql`.

**Version 1.6.11** (collecteur, tableau de bord et base)

- **Historique court pour tenir dans l'offre gratuite.** Avec 86 chaînes, les viewers actifs ajoutent jusqu'à environ 19 Mo par heure aux heures de pointe : 500 Mo ne tiennent qu'environ 2 jours. Réglages dans `config.json` :
  - `joursPresence` : 1 (aujourd'hui et hier) ;
  - `joursDetailMinute` : 2 ;
  - `joursEvenements` : 2 (nouveau ; 60 par défaut) ;
  - `joursReleves` : 2 (nouveau, relevés de viewers ; 30 par défaut).
  Les périodes « 7 jours » et « 30 jours » du tableau de bord ne montrent donc que ces 2 jours.
- **Ménage toutes les heures** au lieu d'une fois par jour, pour que la base ne gonfle pas d'une journée entière entre deux ménages. Il n'est noté qu'une fois par jour dans `collecteur.log`.
- **Base** : la fonction `cleanup` accepte deux durées de plus (`days_events`, `days_snaps`). Déjà appliqué sur ta base ; `schema.sql` est à jour pour une nouvelle installation.
- **Tableau de bord** : sa copie locale suit les mêmes durées, et l'onglet Réglages les affiche.
- Une fois supprimées, les lignes ne font pas baisser tout de suite la taille annoncée par Supabase : la place libérée est réutilisée pour les nouvelles données.

Relance le collecteur et recharge le tableau de bord.

## Tableau de bord 2.0.0 (25/11/2026)

Rien à changer côté collecteur (version 1.6.13). **Rejoue `schema.sql` en entier dans le SQL Editor de Supabase** : il ajoute deux fonctions de lecture, `channel_stickiness` (fidélité du chat) et `channels_rhythm` (alertes de rythme). Rien n'est supprimé.

- **Page d'accueil** au premier chargement ; le bouton « Explorer l'observatoire » l'écarte pour de bon. `?accueil` à la fin de l'adresse la rouvre.
- **Barre latérale en quatre groupes** : Observatoire (Carte, Vue d'ensemble), Analyse et flux, Exploration, Configuration.
- **Par chaîne** : en tête, 5 indicateurs ; « Communauté et événements » se déplie au clic. Nouveau bloc **Son univers** (voisines, rang par taille, chaînes juste au-dessus). Dans **Historique**, la **fidélité du chat** : sur 100, la part des viewers actifs qui n'ont écrit chez aucune autre chaîne suivie juste après. Elle se compare aux chaînes de taille voisine ; en dessous de 200 viewers actifs, elle est donnée comme fragile.
- **Vue d'ensemble** : bloc **Rythme des chaînes** (celles qui décollent ou ralentissent). Il faut 14 journées agrégées : il le dit tant qu'elles manquent.
- **Rosters** : **Comparer des chaînes**, 2 à 4 côte à côte, avec l'audience nette du groupe et les viewers en commun.
- **Carte** : filtre **Jeu principal** à côté de la langue.
- **Ambiance spatiale** : un ciel étoilé discret derrière toutes les pages sauf la Carte, des panneaux « console » (légèrement translucides, halo violet très doux), des avatars en petites planètes et, en tête de **Recoupements**, une constellation des paires les plus proches. Aucun chiffre ne change.

## Tableau de bord 2.0.0 (26/11/2026)

Rien à changer côté collecteur (version 1.6.13). **Rejoue `schema.sql` en entier dans le SQL Editor de Supabase** : il ajoute la fonction de lecture `flows_by_day` (carte des migrations). Rien n'est supprimé. Si tu construis le tableau de bord toi-même, lance `npm install` dans `app/` avant `npm run build` (nouvelle dépendance `three`).

- **Intro animée** de 4 secondes avant la page d'accueil, une seule fois par navigateur. « Passer l'intro », Échap ou un clic la passent ; elle ne joue pas si les mouvements réduits sont activés. `?accueil` la rejoue.
- **Page d'accueil** : « viewers actifs » est défini (ceux qui écrivent dans le chat), le bouton principal s'appelle « Ouvrir le tableau de bord », meilleur affichage étroit et clavier. L'écran « Les données n'arrivent pas » propose de la revoir.
- **Planètes peintes** : chaque chaîne est une planète au motif propre à son nom, à la place de sa photo ; un anneau marque les 3 chaînes les plus fortes de la vue. Sur la Carte, les couleurs peuvent différer d'avant.
- **Flux** : à côté du Sankey, une **carte des migrations** montre les passages de viewers actifs jour par jour (elle n'apparaît que si la base est à jour). Le Sankey occupe toute la largeur.
- **Chiffres plus justes** : la fidélité du chat ne s'affiche qu'à partir de 200 viewers actifs ; « Écrivent aussi chez » donne un pourcentage à partir de 30 viewers ; la croissance est la médiane calculée sur les followers (« — » sous 100 followers au départ).
- **Rapport mensuel des agences** : même seuil de fidélité que le tableau de bord (200 viewers actifs, « — » en dessous). La mention « score fragile » et la colonne CSV « Fidélité fragile » disparaissent.
- **Textes** : l'onglet Rosters n'affiche plus son titre deux fois et tutoie comme le reste ; « 1 000 » ne se coupe plus sur deux lignes dans Par chaîne.

## Tableau de bord 2.0.1 (26/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n'est pas à rejouer.

- **Ajouter un streamer** : la recherche des Réglages ne partait jamais et affichait toujours « Recherche API Twitch non configurée ». Elle part maintenant toute seule pendant la frappe. Sans API dans le navigateur, on peut ajouter un pseudo exact ou une adresse `twitch.tv/…` ; les chaînes déjà suivies sont marquées « Suivie ».
- **API Twitch** : la section a de nouveau les champs Client ID et Client secret, et permet de générer un nouveau jeton quand l'ancien expire.
- Le bouton « Ajouter un streamer » de la barre latérale ouvre la recherche et y place le curseur.

## Tableau de bord 2.0.2 (26/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n'est pas à rejouer.

- **Chaînes suivies** : la liste entière s'affiche, avec un filtre. Chaque chaîne peut être retirée, après confirmation ; ses données déjà collectées restent.
- **Ajouter plusieurs** : colle une liste de pseudos ou d'adresses. Rien n'est retiré ; les pseudos invalides et ceux au-delà de la limite de 100 sont signalés et restent dans le champ.
- **Résultats de recherche** (avec l'API Twitch) : viewers en direct, langue quand Twitch la donne, chaînes en direct d'abord après le pseudo exact. Les flèches parcourent les résultats.

## Tableau de bord 2.0.3 (26/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n'est pas à rejouer.

- **Réglages, « Elles ont raidé tes chaînes »** : les chaînes non suivies qui ont envoyé des raids aux chaînes suivies sur 30 jours, classées par viewers envoyés, avec le nombre de raids, les chaînes visées et un bouton « Ajouter ». Il faut au moins 2 raids ou 20 viewers. Demande la base Supabase du collecteur.
- Un même raid enregistré deux fois à moins d'une minute n'est compté qu'une fois dans ce bloc.
- À 100 chaînes, la page le dit et rappelle d'en retirer une avant d'ajouter.

## Tableau de bord 2.0.4 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n’est pas à rejouer.

- **Les raids s’affichent de nouveau** avec la source « Collecteur 24h/24 » : « Dernier raid » de la Vue d’ensemble, Flux, Par chaîne et communautés investies. Le tableau les cherchait dans la table `events`, alors que le collecteur les écrit dans `raid_events`.
- Les raids encore en base sur 60 jours sont rechargés au premier lancement. Un même raid enregistré deux fois à moins d’une minute n’est compté qu’une fois.
- Flux : « Organiques » et « Raids » deviennent « Sans raid » et « Trajets raidés ». Ces deux chiffres comptent des migrations, pas des viewers de raid, et un trajet qui a connu un raid sur la période y est rangé en entier.

## Tableau de bord 2.0.5 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n’est pas à rejouer. Détail des calculs dans `CALCULS.md`. **Plusieurs chiffres changent**, parce que les anciens étaient faux ou mélangés.

- **Heures de stream** : les pauses entre deux lives ne comptent plus (environ trois fois moins en base).
- **« Tout », 7 et 30 jours** : tous les chiffres portent sur les mêmes jours, à partir du moment où messages, viewers et viewers actifs sont tous disponibles. La mention « N h de données », qui additionnait les durées de tous les viewers, est retirée.
- **Migrations** : une seule source, le compte du collecteur, sur toutes les pages. Un nombre = des personnes distinctes sur un trajet.
- **Raids** : plus de part « due aux raids » en nombres ; les trajets qui ont eu un raid portent la mention « raid ». Le filtre Organique / Raids de Flux est retiré.
- **Communautés investies** : classées par la part des viewers qui écrivent chaque minute, puis les messages pour 1 000 viewers (au moins 50 viewers en moyenne). Les raids ne sont plus additionnés aux subs.
- **Part en commun** : partout, la part des viewers actifs de la première chaîne aussi vus chez la seconde.

## Tableau de bord 2.0.6 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13). **`schema.sql` est à rejouer** pour que la correction prenne effet.

- **Fidélité du chat** : un viewer parti vers deux chaînes ne compte plus deux fois. La base garde chaque nuit le nombre de partants distincts (colonne `leavers` de `daily_streamer_rollup`).
- Les journées agrégées avant l’ajout gardent l’ancienne estimation ; l’écran dit combien. Sans `schema.sql` rejoué, rien ne change et l’écran le dit.

## Tableau de bord 2.0.7 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n'est pas à rejouer.

- **La Carte montre le direct** : seules les chaînes en direct sont affichées, et la taille d'une planète suit leurs viewers en ce moment.
- **Hors ligne sur demande** (Menu, Statut, « Avec les hors ligne ») : petites planètes éteintes.
- **Plus de période sur la Carte** : les traits, les groupes, les étoiles et les passages portent sur tout le détail gardé ; la date de début est écrite dans le bandeau, la légende et l'aide.
- **Filtres sur le direct** : « Jeu en cours » (le jeu du live) et « Audience minimale » (50, 200 ou 1 000 viewers en direct).
- Moins de 3 chaînes en direct : la Carte le dit et propose d'afficher les hors ligne.

## Tableau de bord 2.0.8 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n'est pas à rejouer.

- **« Aujourd'hui » par défaut.** Les blocs qui demandent plusieurs jours gardent leur échelle : historique, rythme, fidélité du chat, carte des migrations (toutes ses journées), « Viewers actifs fidèles » et « Avec ou sans pub » (tout le détail gardé, c'est écrit).
- **Viewers max** : à la place des viewers dans les cartes et les lignes de « Les chaînes » et dans les indicateurs de « Par chaîne ».
- **Bandeau des raids reçus** en tête de la Vue d'ensemble : pause au survol, au clavier ou au bouton, fixe si les mouvements sont réduits. Aucun raid aujourd'hui : les derniers relevés, et il le dit.
- **Recoupements** : la constellation passe au-dessus de la phrase, centrée.
- **Nouvel onglet Clip** : moments à clipper et clips, retirés de Chat et de Par chaîne (un lien y mène).
- **Par chaîne** : types de messages et ambiance de la chaîne, jeux en pastilles.
- **Chat** : les 3 emotes les plus utilisées en podium ; les tableaux chaîne par chaîne sont repliés.
- **Vue d'ensemble** : 5 chaînes hors ligne affichées, le reste à dérouler (la liste entière s'affichait malgré le bouton).
- **Par jeu** : « Trouver des streamers par catégorie » est retiré (l'ajout reste dans les Réglages).
- **Réglages** : nombre de chaînes suivies et limite de 100 en grand, avec une jauge.
- **Carte** : la légende quitte le dessin et passe dans l'aide (« ? », onglet « Lire »).

## Tableau de bord 2.0.9 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13). **`schema.sql` est à rejouer** : avant cela, les viewers actifs et le pic des journées passées affichent « — », et la page le dit.

- **Onglet « Audiences »** à la place de « Chevauchement » et « Flux » : une page, « En commun » puis « Qui va où ». Il ne porte que sur les chaînes suivies et affichées, tout comme les trajets du rapport PDF et CSV.
- **Chaînes retirées** : leurs données encore en base ne comptent plus dans les autres onglets ni dans le rapport (avant, elles comptaient sans filtre de langue) ; les journées passées de « Jour par jour » les gardent.
- **Carte des migrations** animée, journée en cours comprise. Le diagramme de flux (Sankey) est supprimé.
- **Paires** rangées sur le pourcentage affiché ; **« Chaîne par chaîne »** en un seul tableau.
- **Retirés** : « Changements par viewer qui bouge » (médiane, maximum), la colonne « Souvent », « Partent surtout vers » et « Arrivent surtout de ».
- **Vue d'ensemble** : l'activité de la période en tête (nombres annoncés par Twitch, puis le chat) ; « Jour par jour » (pic de viewers et viewers actifs séparés, 7, 30 ou 90 jours) remplace « Historique du réseau » ; bandeau des raids remonté ; « En ce moment » (« Les jeux du moment », « Les streamers montants ») au-dessus des chaînes.
- **Retirés avec « Historique du réseau »** : l'audience moyenne cumulée et sa courbe, le total des messages sur 30 et 90 jours.
- **Base** : nouvelle table `daily_network_rollup` (pic simultané par jour, non purgée) ; `network_history` renvoie aussi les viewers actifs, le pic et son heure. Le pic ne se remplit que si `joursReleves` vaut au moins 2.

## Tableau de bord 2.0.10 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13). **`schema.sql` est à rejouer** pour l’historique des lives : avant cela, la page le dit, et le bloc du jour marche quand même.

- **« Live du jour »** en tête de « Par chaîne » : viewers max (avec son heure), début et fin, viewers moyens, minimum après les 10 premières minutes, durée et jeux en pastilles. Les lives qui touchent aujourd’hui, même commencés la veille ; plusieurs lives le même jour, avec leur total ; sans live aujourd’hui, il le dit et montre le dernier connu. La période choisie ne le filtre pas.
- **Ce qui n’est pas observé est écrit** : « Premier relevé » quand le début n’a pas été vu, « fin non observée » quand le collecteur s’est interrompu.
- **Lives précédents** (30 jours) dans une liste repliée sous le bloc.
- **Sur « Aujourd’hui »**, la case « Viewers max » et le bloc « Jeux streamés » laissent leur place à ce bloc ; ils reviennent sur les autres périodes.
- **Base** : historique des lives (table `lives`, fonction `channel_lives`), rempli chaque nuit, non purgé.

## Tableau de bord 2.0.11 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n’est pas à rejouer.

- **« Par chaîne » n’est plus vide** quand la chaîne choisie est en direct (erreur « shown is not a function » dans les recommandations de raid, présente depuis l’import du projet le 24/11).
- **« Recommandations de raid » se remplit** : le calcul ne recevait que les viewers de la chaîne choisie, il ne trouvait donc jamais de cible.

## Tableau de bord 2.0.12 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n’est pas à rejouer.

- **« Recommandations de raid » hors direct** : le bloc dit qu’il ne calcule que pendant un direct, au lieu de « Pas assez de données ». Sans l’API Twitch, il le dit aussi.
- **Boutons « Copier la commande de raid »** à la taille de leur texte, sous le nom de la chaîne cible, qui est reprise dans leur libellé pour les lecteurs d’écran.

## Tableau de bord 2.0.13 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n’est pas à rejouer.

- **Nouvelles planètes** : la photo de profil de chaque chaîne remplit sa planète à facettes, sur la Carte comme dans les listes et les graphiques. La couleur de la chaîne reste au bord et en halo. Une chaîne hors ligne est grise et endormie ; sans photo, la planète garde sa couleur et son initiale.
- Cinq formes, choisies d’après le nom de la chaîne. La lumière ne suit plus l’étoile du système.
- La Carte est plus fluide à 100 planètes (mesure sur données fictives).
- Les photos sont maintenant téléchargées depuis Twitch pour toutes les chaînes affichées.

## Tableau de bord 2.0.14 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n’est pas à rejouer.

- **Planètes plus en relief** : les reflets ne sont plus adoucis, les facettes se détachent mieux. Les photos très claires sont un peu plus blanches du côté éclairé.

## Tableau de bord 2.0.15 (27/11/2026)

Rien à changer côté collecteur (version 1.6.13), `schema.sql` n’est pas à rejouer.

- **Planètes** : reflet des facettes éclairées réduit de moitié. Le relief reste, l’effet sur le blanchiment des photos claires est faible.

## Tableau de bord 2.0.16 (29/11/2026)

Côté collecteur : version 1.6.14 (voir ci-dessous). `schema.sql` n’est pas à rejouer.

- **La marque devient « Overlap »** (au lieu de « Twitch Overlap »), à cause de la marque Twitch : titre de la page, en-tête, barre latérale, accueil, rapports et exports. « Twitch » reste écrit quand il s’agit de la plateforme.
- **Icône du Bureau** : relance `creer-raccourci.bat` pour la mettre à jour. Il crée « Overlap » sur le Bureau et dans le menu Démarrer, puis retire l’ancienne icône.
- Les noms de fichiers ne changent pas (`twitch-overlap.html`, `ouvrir-twitch-overlap.vbs`…), les réglages et les données enregistrés dans le navigateur non plus.

## Collecteur 1.6.14 (29/11/2026)

`schema.sql` n’est pas à rejouer.

- Le nom « Overlap » dans les notifications et dans le journal au démarrage. Rien d’autre ne change. La tâche planifiée « TwitchOverlapCollecteur » garde son nom.
- Le nouveau nom apparaît au prochain démarrage du collecteur.

## Tableau de bord 2.0.17 (29/11/2026)

`schema.sql` n’est pas à rejouer : le tableau lit deux tables qui existent déjà.

- Rosters : nouveau bloc « Chevauchement sur la durée » dans chaque roster d’au moins 2 chaînes. Pour chaque paire, la part en commun par jour (viewers actifs de la plus petite des deux vus aussi chez l’autre), en médiane sur les journées où les deux ont au moins 20 viewers actifs, avec le nombre de journées, le minimum, le maximum et le nombre de viewers en commun par jour.
- Fenêtre : celle du sélecteur (7, 30 ou 90 jours) ; avec « Période affichée », 30 jours. Journées terminées, heure de Paris.
- Sous 7 journées agrégées, aucun chiffre ; une paire avec moins de 7 journées qui comptent est écartée, et le nombre de paires écartées est dit.
- Même bloc dans le PDF (10 paires) et le CSV (toutes) du roster, et dans le rapport mensuel des agences (`scripts/rapport-mensuel.mjs`).
- Formule et limites : `CALCULS.md`.

## Tableau de bord 2.0.18 (29/11/2026)

`schema.sql` n’est pas à rejouer : le tableau lit des tables qui existent déjà.

- Par chaîne : nouveau bloc « Échanges de raids », sous les recommandations. « L’ont raidée » (chaînes suivies ou non) et « Elle a raidé » (chaînes suivies) : nombre de raids, viewers annoncés, date du dernier, repère « dans les deux sens ». 30 derniers jours, quelle que soit la période. Seuls les raids reçus par une chaîne suivie sont relevés. Demande la base Supabase.
- Par chaîne : sous « Écrivent chaque minute », le rang de la chaîne dans « Communautés investies » (même calcul, même période, même filtre de langue), ou la raison pour laquelle elle n’est pas classée.
- Rosters, « Chevauchement sur la durée » : une paire sous 20 viewers en commun par jour (médiane) est marquée « peu de viewers en commun, chiffre fragile » et classée après les autres. Écran, PDF, CSV (colonne « Repère ») et rapport mensuel des agences (PDF et CSV).
- Rosters, mise en page : les boutons PDF et CSV ne débordent plus des cartes (1024 px), les cartes ne dépassent plus l’écran du téléphone (390 px), les noms longs passent à la ligne.
- Formules et limites : `CALCULS.md`.

## Tableau de bord 2.0.19 (29/11/2026)

**`schema.sql` doit être rejoué** en entier dans le SQL Editor de Supabase : nouvelle table `raid_bilan` et fonction `build_raid_bilan`. Sans cela, seul le nouveau bloc affiche un message ; le reste du tableau ne change pas.

- Base : chaque raid reçu par une chaîne suivie reçoit un bilan des viewers (avant, pic dans les 10 min, vers +30 min), calculé chaque nuit avant la purge du détail et jamais purgé. Aucune donnée de viewer. À l’exécution du script, les raids dont le détail est encore en base sont rattrapés.
- Par chaîne : nouveau bloc « Bilan des viewers après les raids reçus », sous « Échanges de raids ». Par raid : date, chaîne d’origine, viewers annoncés, les trois chiffres et un verdict en toutes lettres (« Hausse plus forte que d’habitude », « Pas assez de moments de comparaison », « Raid trop petit pour être isolé », « Pas distinguable des variations habituelles »). Messages par minute en second plan, autres raids de la même fenêtre signalés.
- Les raids sans bilan complet n’ont pas de chiffres : ils sont comptés par cause. C’est un constat sur le passé, pas une mesure de ce que le raid a causé.
- Les bilans commencent fin novembre ; les raids du jour apparaissent le lendemain. Demande la base Supabase.
- Formules et limites : `CALCULS.md`.

## Tableau de bord 2.0.20 (29/11/2026)

`schema.sql` n’est pas à rejouer.

- Bilan des raids : un raid de moins de 10 % de l’audience affiche « Raid trop petit pour être isolé », même quand la chaîne manque aussi de moments de comparaison.

## Tableau de bord 2.0.21 (29/11/2026)

`schema.sql` passe de nouveau sur une base neuve (`board_ok` défini plus tôt, `add_streamers_batch` facultative) ; un raid reçu deux fois à moins de 5 s n’est plus enregistré qu’une fois, les lignes déjà en base ne sont pas modifiées ; **`schema.sql` doit être rejoué** (sur une base existante, seule la fonction `ingest_raid` change).

- Vue d’ensemble, « Top des chaînes » : la carte « Viewers totaux » est retirée (somme de moyennes, ni simultanée ni unique).
- Changements de jeu (« Par chaîne » et « Par jeu ») : **calcul corrigé** du chat avant et après. Les messages étaient toujours divisés par 20 minutes, même quand le live venait de commencer ou s’arrêtait juste après le changement ; ils sont divisés par les minutes de live relevées (20 au plus). « Après » montre « — » quand le live compte moins de 3 relevés après le changement.
- « Actifs ÷ viewers » devient « Actifs de la période ÷ viewers moyens », et la note dit qu’il peut dépasser 100 %.
- « Subs pour 1 000 viewers » devient « Subs de la période pour 1 000 viewers moyens », avec une note : le chiffre grandit avec la durée de la période.
- « Par chaîne » : « msg/min en moyenne » devient « msg/min sur les minutes avec message ».
- Comparaison de chaînes et rapport mensuel des agences (PDF et CSV) : « Viewers moyens (moyenne des jours) » ; un jour court pèse autant qu’un long.
- Base ancienne sans les tables `chan_meta`, `clips`, `ecoute` ou `switches` : le tableau se charge sans elles, au lieu d’arrêter toute la synchronisation.
- Comparaison de chaînes, viewers en commun deux à deux : **chiffre faux retiré**. Il venait de la différence entre trois estimations (sous 100 communs réels, une erreur médiane de 100 % mesurée le 28/11). La liste est remplacée par le calcul exact des Rosters sur la durée choisie : médiane des communs **par jour** (pas les communs uniques de la période), paires « fragiles » sous 20, rien sous 7 journées.
- « Viewers comptés plusieurs fois » (comparaison) et « Cannibalisation » estimée (Rosters sur 7, 30 ou 90 jours, PDF, CSV, rapport mensuel) : « moins de 3 % » sous 3 %, et « ± 3 points environ » est écrit. Le calcul exact sur la période affichée ne change pas.
- Participation du chat, bouton « Partager » : la ligne « Perms/min », sans signification, est retirée.
- `CALCULS.md` : limite de données connue du 23/11 au 24/11 (deux écoutes en même temps).
- Côté collecteur : version 1.6.14, inchangée.
- Formules et limites : `CALCULS.md`.

## Tableau de bord 2.0.22 (02/12/2026)

- Pied de page des rapports (PDF du tableau de bord et rapport mensuel des agences) : « Données anonymisées » devient « Données pseudonymisées ». Les pseudos sont hachés avec un sel (SHA-256), donc pseudonymisés, comme l'écrit `CONFORMITE.md`.
- Aucun calcul ni donnée ne change.
- `schema.sql` : ne pas rejouer.
- Côté collecteur : version 1.6.14, inchangée.

## Tableau de bord 2.0.23 (30/11/2026)

`schema.sql` n’est pas à rejouer.

- Refonte « Y2K Dreamscape », LOT 00 et LOT 01 : documents de pilotage (`ART_DIRECTION.md`, `UI_DESIGN_SYSTEM.md`, `UI_REDESIGN_*.md`) et Overlap Art Lab (`?artlab`, en développement seulement). Rien ne change à l’écran.
- `twitch-overlap.html` ne contient plus les classes de l’Art Lab : Tailwind les ajoutait au fichier publié (9 Ko, 118 classes). `index.css` exclut `src/dev/art-lab/`, et `art-lab.css` produit ces classes, chargé avec `?artlab` seulement.
- Côté collecteur : version 1.6.14, inchangée.

## Tableau de bord 2.0.24 (02/12/2026)

`schema.sql` n’est pas à rejouer.

- Refonte « Y2K Dreamscape », lot 1 (socle et shell) : jetons de `DESIGN.md` ajoutés à `index.css` (marque, sombre, clair, quatre encres pour le texte sur fond clair, dégradés, deux lueurs `--glow-action` et `--glow-ambient`) et classe `.theme-light` scopée, qu’aucune page n’utilise encore. Les pages sombres ne changent pas d’apparence.
- En-tête : à 768 px le fil d’Ariane ne passe plus sous la pastille « Collecteur en ligne » (nom de la page seul sous 1 024 px). Sous 600 px, deux lignes : menu, nom de la page et deux boutons icône de 48 px, puis une barre d’état pleine largeur avec l’état en toutes lettres et l’heure du dernier signal du collecteur. À 320 px, la pastille n’est plus réduite à un point et le sélecteur de période ne dépasse plus le bord droit.
- Tiroir de navigation mobile : environ 84 % de la largeur, entrées et boutons de 48 px, toujours sombre. Cibles du shell : 48 px pour « Démarrer l’écoute » et sur mobile, 36 à 40 px sur ordinateur.
- Encart du menu : « Données anonymisées » devient « Données pseudonymisées ».
- Aucun calcul ni donnée ne change.
- Côté collecteur : version 1.6.14, inchangée.

## Tableau de bord 2.0.25 (02/12/2026)

`schema.sql` n’est pas à rejouer.

- Refonte, lot 2 (correctifs mobiles, thème inchangé) : « Jour par jour » sous 640 px s’affiche transposé, une ligne par journée avec les trois mesures en colonnes ; une journée sans donnée s’écrit une seule fois, sur toute la ligne. Ordinateur inchangé.
- « Raids reçus » : liste fixe à la place du bandeau défilant (plus d’animation, de fondu ni de barre de défilement). Deux colonnes sur ordinateur ; sur mobile, trois lignes et un bouton « Afficher les N autres raids ». Mêmes données et mêmes libellés.
- Audiences à 390 px : la page ne dépasse plus à droite. Les pastilles de chaînes de la matrice « Entre chaînes » et des tableaux (positionnées en absolu) échappaient au bloc défilant et élargissaient la page ; elles restent maintenant dans leur bloc. Le sélecteur « Top des chaînes / Communautés investies » ne dépasse plus à 320 px.
- Graphiques en courbes : une étiquette d’axe n’est dessinée que si elle est à 64 px au moins de la précédente (et ne la touche pas) ; on en saute plutôt que de les coller.
- Aucun calcul ni donnée ne change.
- Côté collecteur : version 1.6.14, inchangée.

## Tableau de bord 2.0.26 (02/12/2026)

`schema.sql` n’est pas à rejouer.

- Refonte, lot 4a (haut de la Vue d’ensemble, toujours en sombre) : le titre « Vue d’ensemble » passe en Bubble 3D (texte SVG gonflé, dégradé, reflet et ombre douce, rendu une fois, sans animation, sans police ni dépendance ajoutée ; composant réutilisable « components/ui/bubble-title.tsx » (retiré en 2.1.0), réservé aux titres de pages, pas à la Carte). Le vrai titre reste du texte pour les lecteurs d’écran, et un dégradé plat remplace l’effet si le filtre d’éclairage n’est pas pris en charge. Autres pages inchangées.
- En-tête de la Vue d’ensemble : ciel étoilé, petite composition décorative (planète à anneau, bulle, capsule, étoile, immobile, à partir de 1 320 px), sélecteur de période et « Aller à » sous le titre. Sur mobile, l’en-tête occupe toute la largeur. Les replis et le bouton « Aller à une section » viennent à l’étape 4b.
- KPI du jour en deux familles repérées par une couleur et leur libellé : « Sur Twitch · nombre annoncé » (cyan) et « Dans le chat · viewers actifs » (violet, messages en rose). Chiffres à 34 px. Mêmes indicateurs, libellés, unités, périodes et notes.
- Nouveau bloc « En direct » sous les KPI : chaînes en live sur chaînes suivies, heure du relevé, lien vers « En ce moment », et les raids reçus (liste fixe) déplacés du dessous de « Jour par jour » vers ce bloc. Mêmes données ; `raidsbande=0|2|anciens` fonctionne comme avant.
- Aucun calcul ni donnée ne change.
- Côté collecteur : version 1.6.14, inchangée.

## Tableau de bord 2.0.27 (03/12/2026)

`schema.sql` n’est pas à rejouer.

- Titres de pages en images « C1 » (lettrage laqué violet vers cyan, rendu dans Blender, police Leckerli One, SIL OFL 1.1) sur Vue d’ensemble, Par chaîne, Par jeu, Chat, Clip, Audiences, Réglages et Rosters. Elles remplacent le titre SVG de la 2.0.26 et les titres en texte des autres pages. La Carte ne change pas.
- Même échelle et même ligne de base pour tous les titres ; sous 468 px de large, ils rétrécissent ensemble avec l’écran.
- Le titre reste du texte dans le `h1` pour les lecteurs d’écran ; avec les couleurs forcées, ou si une image manque, il s’affiche en texte.
- Huit images WebP embarquées dans la page (environ 247 ko en base64), sans nouvelle dépendance ni requête réseau.
- Aucun calcul ni donnée ne change.
- Côté collecteur : version 1.6.14, inchangée.

## Tableau de bord 2.0.28 (03/12/2026)

`schema.sql` n’est pas à rejouer.

- Titres de pages : nouvelle série d’images, choisie par l’utilisateur, à face cyan unie (#75DFF5) et bords indigo (#3A22A8) avec des reflets discrets, à la place du dégradé violet vers cyan. Mêmes huit pages, même police (Leckerli One, SIL OFL 1.1), même échelle, toujours alignés à gauche. La Carte ne change pas.
- Aucun changement de mise en page : seules les dimensions et la ligne de base des images sont mises à jour.
- Huit images WebP embarquées dans la page (environ 254 ko en base64), sans nouvelle dépendance ni requête réseau.
- Aucun calcul ni donnée ne change.
- Côté collecteur : version 1.6.14, inchangée.

## Tableau de bord 2.0.29 (04/12/2026)

`schema.sql` n’est pas à rejouer.

- Vue d’ensemble, bloc « Activité » : sur 7 jours, 30 jours et Tout, les viewers actifs uniques et les messages viennent des rollups quotidiens (`network_history`, `period_reach`), qui ne sont jamais purgés. Avant, ils ne couvraient que les deux derniers jours gardés en détail. Aujourd’hui compte dans les messages, pas dans les uniques (estimation ± 2,3 %). Chaque chiffre affiche sa plage.
- Les « Actifs dans 2 chats ou plus » et les subs n’ont pas de rollup : affichés « — » sur ces fenêtres.
- Pas de changement pour « Aujourd’hui ». Les autres blocs (participation, recoupements, modération, courbes) restent au détail brut, et l’en-tête de période indique toujours la plage brute.
- Aucun calcul SQL ni donnée ne change. Côté collecteur : version 1.6.14, inchangée.

## Tableau de bord 2.0.30 (04/12/2026)

**`schema.sql` est à rejouer** dans le SQL Editor de Supabase. Sur la base du projet, les objets de cette version ont déjà été rejoués le 04/12 (rejeu partiel, avec la correction ci-dessous) ; les journées n'y sont pas encore remplies par `build_daily_participation`.

- Participation de la Vue d'ensemble sur 7 jours, 30 jours et Tout : « écrivent chaque minute », messages par minute pour 1 000 viewers, réactions et interactions viennent des rollups quotidiens (`daily_streamer_rollup`, nouvelles colonnes `live_*` et `kind_*`). « Actifs de la période » vient de `period_reach` : viewers distincts sur toute la fenêtre, par chaîne.
- Une minute compte comme « en live » avec la même règle que le détail brut : un relevé live entre 2 min 30 avant elle et 30 s après.
- Sur ces fenêtres, la participation porte sur les jours terminés (aujourd'hui exclu) et la pastille « chat limité » n'apparaît plus.
- Les journées pour lesquelles minutes et relevés ont déjà été purgés gardent null (ou leur valeur déjà calculée) et n'apparaissent pas dans les sommes. Correction avant tout rejeu (relecture du 04/12, entrée gardée dans 2.0.30 car la version n'est pas fusionnée) : `build_daily_participation` ne remet plus rien à zéro quand une journée n'a aucun relevé (colonnes `live_*`) ou aucun mot (colonnes `kind_*`) ; sans cela, un rattrapage ou `backfill_daily_rollup` sur des jours dont les relevés sont purgés aurait écrasé une participation correcte par des zéros. La nuit normale (veille, sources présentes) calcule les mêmes valeurs qu'avant.
- Nouvelles fonctions : `build_daily_participation(date)` (appelée chaque nuit et dans `run_daily_overlap_rollup`, même quand la présence est purgée) et `channel_participation(int)`.
- Non vérifié sur des chiffres réels : le SQL a été rejoué en base le 04/12 (objets présents, droits en place), mais aucune journée n'est encore calculée (remplissage fait ensuite le 04/12 pour le 01/12 et le 02/12, voir `SUIVI.md`). Pour remplir les journées récentes après le rejeu : `select build_daily_participation(date '2026-12-03');` puis la même chose pour chaque jour encore dans les relevés (3 jours) et les minutes (7 jours).
- Recoupements, trajets, modération et courbes ne changent pas.

## Tableau de bord 2.0.31 (04/12/2026)

**`schema.sql` change** : les fonctions `build_daily_participation` et `run_daily_overlap_rollup` sont à remplacer en base (fait sur la base du projet le 04/12, ces deux fonctions seulement). **Ne pas rejouer `schema.sql` en entier pour l'instant** : écart de sécurité entre la base et le fichier, voir `SUIVI.md`.

- Participation sur 7 jours, 30 jours et Tout : les « actifs de la période » partent désormais de la première journée qui a une participation, et non du début de la fenêtre (mesure du 04/12 sur 7 jours : 55 chaînes sur 56 touchées, actifs gonflés de 47 % en médiane). La note du bloc donne la plage couverte. Si elle ne peut pas être lue, ou si les actifs vont au-delà de sa dernière journée, le bloc revient au détail brut. Un trou au milieu de la plage n'est pas retranché.
- `build_daily_participation` n'écrit les `live_*` que si le détail de la journée est encore entier, et ne remplace jamais une journée calculée par un total plus petit. Un rattrapage après une purge partielle ne dégrade donc plus rien. Les journées jamais calculées et déjà entamées restent null (conditions et cas limites dans `schema.sql`).
- `run_daily_overlap_rollup` met à jour les lignes par chaîne au lieu de les supprimer puis réinsérer : les colonnes de participation survivent au recalcul.
- Essayé sur une base en mémoire (PGlite) et en démo ; sur la base du projet, les deux fonctions sont installées mais n'ont pas encore tourné. Collecteur 1.6.14, inchangé.

## Tableau de bord 2.0.32 (04/12/2026)

Refonte, lot 5 : le tour de la Carte (statut, commandes, fiche, légende, états). `schema.sql` : pas à rejouer. Collecteur inchangé. Le moteur de la Carte (disposition, zoom, rotation, Globe, glisser, ciel, raccourcis) ne change pas.

- **Statut sur une ligne** : « N chaînes en direct », l’activité des chats en petite étiquette, « liens depuis le … » et un bouton ⓘ qui explique ce que dit la planète (le présent) et ce que disent les liens (tout le détail gardé). Pause, mode Globe, rotation et noms masqués sont dits à côté ; le dernier passage a sa bulle, annoncée aux lecteurs d’écran. Sur petit écran, « liens depuis le … » est dans la bulle ⓘ et dans l’aide ; la langue, la vue, le jeu filtré et « hors ligne comprises » passent sur la ligne du dessous.
- **Commandes en quatre groupes**, en 40 px, avec une infobulle qui donne la touche (au survol et au focus clavier).
- **Fiche** plus compacte, avec le jeu en cours ; un fondu en bas dit qu’elle défile.
- **Légende** de retour sur la carte, en bas à droite : dépliée à la première visite, puis repliée en « Légende », et laissée comme on l’a mise. Elle reste aussi dans l’aide.
- **Sous 600 px** : les commandes passent sous la carte avec leur nom, + et − (et « Remettre les chaînes ») flottent sous le statut, la page ne défile plus et les rubriques du menu ne sont plus rognées.
- Préparation de la carte et « filtres trop stricts » dans le même style.
- Vérifié en démo avec Chrome (1440, 1024, 768, 390, 320) ; non vérifié sur de vraies données, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.33 (04/12/2026)

Titres de pages en Quantico Bold. `schema.sql` : pas à rejouer. Collecteur inchangé.

- Les huit titres (Vue d'ensemble, Audiences, Rosters, Par chaîne, Par jeu, Chat, Clip, Réglages) sont rendus en **Quantico Bold** (SIL OFL 1.1, police non embarquée), grande initiale et petites capitales, sans contour, avec la même finition laquée (face cyan #75DFF5, bords indigo #3A22A8). Remplace Leckerli One.
- Blancs entre les lettres repris à l'œil là où un trou se voyait (« Pa », « aî », « at », « Vu », l'apostrophe, entre « Par » et « jeu »).
- Même hauteur de capitale sur grand écran ; sur téléphone elle gagne environ 1 px. « Vue d'ensemble » tient à 320 px. Le contenu sous le titre descend de moins de 2 px sur téléphone et ne bouge pas sur grand écran.
- Images : 133 Ko pour les huit (190 Ko avant). Les anciennes `c1-*.webp` restent dans le dépôt et ne sont plus dans le build. La Carte n'a toujours pas de titre image.

## Tableau de bord 2.0.34 (04/12/2026)

Refonte, lot 4b : la Vue d'ensemble sur téléphone (sous 640 px). `schema.sql` : pas à rejouer. Collecteur inchangé. Aucun calcul ni donnée ne change ; à partir de 640 px, la page est la même.

- **« Aller à »** tient dans un bouton « Aller à une section (N) » qui ouvre la liste (cibles de 48 px, Échap ou appui ailleurs pour refermer). Viser une section repliée l'ouvre puis y défile.
- **Les chaînes** : cartes en live compactes, 3 visibles puis « Afficher les N autres ». Les lignes « Hors ligne » gardent leurs trois chiffres, sur une deuxième ligne.
- **Recoupements, Courbes, Participation, Classements et Rythme** sont repliables, avec une phrase qui dit ce qu'ils contiennent. « Recoupements » est ouvert par défaut ; « Partager » et les notes de méthode apparaissent au dépliage. Le choix est gardé le temps de la visite.
- Correction : le bouton « Afficher les analyses (3) » n'affichait qu'un chevron ; son texte est revenu.
- Vérifié en démo avec Chrome (1440, 768, 390, 320) ; non vérifié sur de vraies données, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.35 (04/12/2026)

Vue d'ensemble : cohérence de l'affichage des périodes (lot A). `schema.sql` : pas à rejouer. Collecteur inchangé. Aucun chiffre ni calcul ne change.

- **Ligne de période** : avec une base, sur 7 jours, 30 jours et Tout, elle dit que la plage dépend du bloc, et que les dates données sont celles du détail (recoupements, trajets, courbes, modération…). Les autres onglets et « Aujourd'hui » ne changent pas.
- **Bloc d'activité** sur ces périodes : le titre ne porte plus la plage du détail ; une phrase sépare ce qui vient des relevés détaillés (pic de viewers, chaînes passées en live) de ce qui vient des résumés quotidiens (viewers actifs uniques, messages). Les dates des viewers uniques s'arrêtent à la dernière journée comptée, plus à aujourd'hui, qui en est exclu.
- **Participation** sur ces périodes : la note précise « aujourd'hui exclu » et dit que le chat limité n'est pas pris en compte (pas de pastille).
- Démo : sur 7 jours, 30 jours et Tout, le détail ne couvre plus que 3 jours, comme en base ; `&histo=non` montre le cas sans résumés.
- Vérifié en démo avec Chrome (1440, 390, 320) ; non vérifié sur de vraies données, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.36 (04/12/2026)

Vue d'ensemble : modération en résumé quotidien (lot B). **SQL à rejouer, par `scripts/rejeu-partiel-moderation.sql` seulement, pas `schema.sql` en entier** (la base diffère du fichier sur la sécurité du code du tableau). Collecteur inchangé.

- **Objets SQL** : six colonnes `mod_ban`, `mod_timeout`, `mod_clear`, `mod_msgs`, `mod_del`, `mod_del_msgs` dans `daily_streamer_rollup` ; fonctions `build_daily_moderation` (calcul, réservée à la clé secrète) et `channel_moderation` (lecture, protégée par le code du tableau) ; `run_daily_overlap_rollup` remplacée pour appeler la modération chaque nuit, sans que son échec annule le reste. Retour arrière : `scripts/retour-arriere-moderation.sql`.
- **Bloc Modération sur 7 jours, 30 jours et Tout** : sanctions, chats vidés, messages supprimés et rapports pour 1 000 messages viennent des journées terminées résumées, avec les mêmes règles de comptage que sur le détail brut. La note écrit la plage réellement couverte ; la pastille « chat limité » n'y figure pas. « Aujourd'hui » ne change pas.
- **L'historique commence avec le résumé** : les événements ne sont gardés que quelques jours. Après le rejeu, seules les journées encore entières (la veille et l'avant-veille avec 3 jours de conservation) peuvent être remplies, à la main (requêtes en fin de script) ; les autres restent inconnues.
- Un recalcul après une purge, même partielle, ne remplace jamais une journée par des zéros ou par moins.
- **Base pas à jour ou aucune journée résumée** : le bloc garde le détail brut et dit qu'il peut ne pas couvrir toute la période. La ligne de période ne cite plus la modération parmi les blocs au détail.
- Démo : `&modroll=non|vide|plein|trou|sansdel`.
- Vérifié sur une base en mémoire (PGlite) avec des données fictives, et en démo avec Chrome (1440, 390, 320) ; rien n'est appliqué à la base du projet ; non vérifié sur de vraies données, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.37 (04/12/2026)

Vue d'ensemble : recoupements en personnes-jours (lot C). `schema.sql` : pas à rejouer (tables existantes, lecture seule). Collecteur inchangé.

- **Paires les plus proches sur 7 jours, 30 jours et Tout** (phrase en tête et dessin compris) : lues dans les résumés quotidiens (`daily_overlap_matrix`, `daily_streamer_rollup`), journées terminées, et comptées en **personnes-jours** : une personne commune à deux chaînes 3 jours différents compte 3. Ce n'est pas un nombre de personnes. La note l'explique et écrit la plage couverte et les journées manquantes.
- Une paire n'est retenue que si au moins une journée compte 10 personnes en commun.
- **Restent au relevé détaillé**, avec leur plage écrite : trajets les plus fréquents, dernier raid. « Aujourd'hui » ne change pas.
- **Pas de base, base pas à jour, aucune journée résumée ou lecture en échec** : le bloc garde le détail brut ; avec une base, il le dit.
- **Ligne de période** : elle ne cite plus les recoupements ; elle dit « trajets, courbes et tout bloc sans résumé ».
- Démo : `&recouproll=non|vide|erreur|trou|rien`.
- Vérifié en démo avec Chrome (1440, 390, 320) ; non vérifié sur de vraies données, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.38 (04/12/2026)

Carte : couture du ciel. `schema.sql` : pas à rejouer. Collecteur inchangé. Le moteur de la Carte et le ciel ne changent pas.

- **Démarcation horizontale dans le fond** : quand la fenêtre grandissait, le bas de la Carte restait plus clair, avec un bord net, jusqu'au redessin (200 ms après le dernier mouvement ; tout le temps qu'on tire le bord de la fenêtre). Le voile sombre du radar gardait la hauteur mesurée au dessin de la carte ; il suit maintenant la scène.
- La couture des captures du 02/12 à 1440 × 900 venait de la méthode de capture en ligne de commande (page dessinée sur une hauteur plus petite, puis agrandie pour la photo) ; elle y disparaît aussi.
- Pendant qu'on tire la fenêtre, les planètes et les traits gardent leur place jusqu'au redessin, comme avant.
- Vérifié en démo avec Chrome (1440, 1024, 390) ; non vérifié sur de vraies données, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.39 (04/12/2026)

Liste des chaînes : plus d'ajout ni de retrait annoncé sans avoir eu lieu. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Le défaut** : avec un mauvais code ou une adresse bloquée, la base répond « 0 » sans erreur ; le tableau de bord annonçait quand même l'ajout ou le retrait, et un enregistrement de la liste complète pouvait compter deux essais ratés.
- **Avant d'écrire**, le tableau de bord demande à la base si le code est accepté (`board_ok`, lecture seule, aucun essai compté). S'il est refusé, rien n'est envoyé et le message le dit : code incorrect, ou adresse bloquée 30 minutes après trop d'essais ratés.
- **Après écriture**, le message dit ce que la liste relue dans la base montre : ajoutée, retirée, déjà suivie, déjà absente, pas ajoutée (liste pleine quand c'est le cas), toujours suivie. Sans relecture possible, il dit que le résultat n'est pas vérifié.
- La liste affichée revient à celle de la base après un échec.
- **Ajouter plusieurs** : le bilan sous le champ dit « envoyée(s) à la base » ; le résultat s'affiche en haut du bloc.
- **Code refusé ou manquant** : la pastille d'état affiche de nouveau « Code du tableau refusé » avec son explication, y compris pour une adresse bloquée.
- Base sans `board_ok` : les erreurs restent celles d'avant.
- Vérifié avec le vrai `legacy.js` contre une base simulée et une capture Chrome (code refusé, 1280) ; non vérifié sur la vraie base, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.40 (05/12/2026)

Réglages, « Ajouter plusieurs » : la liste collée n'est plus perdue après un refus. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Le défaut** : avec la base, le champ se vidait des chaînes envoyées avant de connaître la réponse, même quand l'ajout était refusé ou échouait.
- **Pendant l'envoi**, le champ garde tout et ne se modifie pas, le bouton affiche « Envoi… » et ne renvoie rien.
- **Après la réponse**, le champ garde ce qui n'a pas été ajouté d'après la liste relue dans la base : tout si rien n'a été envoyé (code refusé ou manquant, adresse bloquée, réseau) ou si la liste n'a pas pu être relue ; seulement les manquantes après un ajout partiel (liste pleine, limite de 100). Les pseudos invalides y restent. Après une réussite complète, il se vide.
- **Le message sous le formulaire** donne le résultat et nomme les chaînes. Il n'est vert que si tout ce qui était demandé a été traité et au moins une chaîne ajoutée, sans erreur ni pseudo invalide.
- Fermer le panneau ou changer d'onglet, pendant l'envoi ou après un refus, ne perd plus la liste : rouvrir « Ajouter plusieurs » la retrouve avec son message. Recharger la page l'efface. Si la source des données change pendant l'envoi, la liste est gardée et le résultat est dit non vérifié.
- Sans base (mode local), rien ne change. La recherche, l'ajout d'un seul streamer et l'import ne changent pas.
- Vérifié avec le vrai `legacy.js` contre une base simulée et avec la page construite dans Chrome (base simulée, 1280 et 390 px) ; non vérifié sur la vraie base, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.41 (05/12/2026)

Plus de 30 chaînes : classement par taille complet, et un Net Reach partiel est annoncé comme tel. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Le défaut** : la base (`period_reach`) ne lit que 30 chaînes par appel, sans le signaler. Avec une liste plus longue, « Son univers » et la fidélité comparée aux chaînes de taille voisine laissaient les autres de côté.
- **Par chaîne** : les tailles sont lues par lots de 30, 2 à la fois, puis reclassées. Une même liste est réutilisée 10 minutes, et un changement d'ordre (direct) ne relance plus la lecture.
- **Un lot en échec** : « Son univers » n'affiche aucun classement et le dit ; la fidélité reste comparée à l'ensemble des chaînes suivies et le dit.
- **Rosters de plus de 30 chaînes, sur 7, 30 ou 90 jours** : Net Reach, audience brute, cannibalisation et détail ne portent que sur les 30 premières chaînes ajoutées. L'écran, le PDF et le CSV le disent. Les formules ne changent pas : une réunion d'audiences ne se recompose pas à partir de plusieurs lots. « Période affichée » et « Chevauchement sur la durée » ne sont pas concernés.
- **Rapport mensuel** (`scripts/rapport-mensuel.mjs`) : un roster de plus de 30 chaînes était coupé sans le dire ; le PDF, le CSV et la console l'annoncent et nomment les chaînes non comptées. Un lot de tailles en échec n'est plus ignoré : aucune comparaison aux voisines, et le rapport le dit.
- La Participation de la Vue d'ensemble utilise le même découpage (2 lots à la fois).
- Démo : `period_reach` simulée ne lit que 30 chaînes, comme la base.
- Vérifié avec une `period_reach` simulée qui tronque à 30 (77 chaînes, lot en échec), le rapport mensuel contre une base factice et la démo dans Chrome (1280 et 390 px) ; non vérifié sur la vraie base, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.42 (05/12/2026)

Rosters sur 7, 30 ou 90 jours : les chaînes qui ne sont plus suivies n'entrent plus dans le Net Reach. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Le défaut** : toutes les chaînes du roster étaient envoyées à la base (`period_reach`), qui garde l'historique des chaînes retirées. Elles comptaient dans le Net Reach, mais ni dans l'audience brute ni dans le détail : le net pouvait dépasser la brute et la cannibalisation tomber à « moins de 3 % ».
- **Désormais**, Net Reach, audience brute, cannibalisation, détail et chevauchement portent sur le même ensemble : les chaînes suivies du roster, y compris celles sans viewer sur la période affichée ou hors du filtre de langue. Les formules ne changent pas.
- **Plus de 30 chaînes** : les chaînes retirées ne prennent plus de place parmi les 30 lues. La mention devient « 30 chaînes sur N suivies », N étant le nombre de chaînes suivies du roster ; elle n'apparaît que si N dépasse 30.
- **Libellé** : « Plus suivie, donc non comptée » (au lieu de « donc sans données »). Le CSV nomme aussi ces chaînes, comme l'écran et le PDF.
- **Roster sans aucune chaîne suivie** : aucun chiffre et, sur 7, 30 ou 90 jours, aucune lecture de la base ; la carte le dit et nomme les chaînes, quelle que soit la fenêtre.
- Un résultat d'une autre fenêtre ou d'une autre liste de chaînes n'est plus montré, même un instant.
- La comparaison de chaînes et le rapport mensuel ne changent pas : leur réunion, leur somme et leur détail portent déjà sur les mêmes chaînes.
- Vérifié en démo dans Chrome, avant et après, avec une liste suivie simulée de 40 chaînes (écran, CSV, contenu du PDF ; capture à 1440 et 390 px) ; non vérifié sur la vraie base, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.43 (05/12/2026)

Défauts d'affichage (lot D1). Aucun chiffre ni calcul ne change. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Audiences, paires et trajets** : les noms de chaînes ne sont plus réduits à une ou deux lettres ni effacés. La seconde chaîne passe à la ligne quand la place manque, et dans un bloc de moins de 440 px la barre et les valeurs passent sous les noms.
- **Par chaîne, sur téléphone** : la barre des recommandations de raid garde au moins 80 px (13 px à 390, 0 à 320 auparavant) ; le texte à droite passe à la ligne.
- **En-tête, de 1024 à 1179 px** : le nom de la page n'est plus coupé, la période passe en dessous. Dès 1024 px, c'est la pastille d'état qui se resserre si un message est très long.
- **Page d'accueil sous 360 px** : le bouton de l'en-tête ne dépasse plus (marges resserrées).
- **Rosters sous 380 px** : les quatre fenêtres sur deux rangées, sans libellé coupé.
- **Vue d'ensemble sur téléphone** : « Jour par jour » tient sur une ligne, ses sélecteurs passent dessous.
- **Carte, première visite** : la légende est repliée sur tous les écrans (bouton « Légende » en bas à droite) ; dépliée, elle pouvait couvrir des planètes. Un choix déjà enregistré est gardé.
- **Rapport mensuel** (`scripts/rapport-mensuel.mjs`) : le titre « Chevauchement sur la durée » ne reste plus seul en bas de page, et le pied de page reste avec la dernière partie.
- Vérifié en démo dans Chrome sans fenêtre (écrans émulés de 320 à 1920 px de large) et le rapport mensuel contre une base factice (2 à 16 chaînes) ; non vérifié sur les vraies données, sur un vrai téléphone ni dans un autre navigateur.

## Tableau de bord 2.0.44 (05/12/2026)

Composants communs (lot D2), selon les choix du 05/12. Aucun chiffre, note ni calcul ne change. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Cartes** (chiffres, listes classées, tableaux, graphiques, réglages, rosters) : surface pleine, bord violet gris, rayon 16, sans reflet ni halo. Les voiles à la couleur de la chaîne (cartes de la Vue d'ensemble, bandeau et « Viewers max » de Par chaîne) disparaissent ; le filet de couleur en haut des cartes reste. Les gros chiffres « En direct » (Vue d'ensemble), Net Reach (Rosters) et nombre de chaînes suivies (Réglages) passent en Inter à chiffres tabulaires.
- **États vide, erreur, chargement** : un même gabarit (signe, texte, action). Une erreur a sa couleur et son signe et elle est annoncée aux lecteurs d'écran ; « Réessayer » reste là où il existait. Le chargement d'un onglet n'est plus fait de blocs clignotants ; au-delà de 10 s, « Les données n'arrivent pas » s'affiche en erreur.
- **Badge de direct unique**, « En direct » : il remplace « LIVE » (vert), « Live » et « En direct ». Son point bat lentement, sans lueur, et reste fixe avec les mouvements réduits ; « Hors ligne » est son pendant neutre. Sur le choix de chaîne, un point sur la planète, doublé d'un texte pour les lecteurs d'écran. Dans les recommandations de raid, le badge suit le nom. Sur les cartes de chaîne, le jeu passe sous le badge (sur téléphone, seulement quand la place manque).
- **Inchangés** : sélecteur de période, boutons, puces, boutons « i », notes de méthode posées sur le ciel, anneau de focus (pas encore tranché), Carte, page d'accueil, exports PDF et CSV. Écart connu : ces contrôles n'atteignent pas 48 px de haut sur mobile.
- **Audiences, « Qui va où »** : le libellé de la journée choisie est éclairci (il passait sous 4,5:1).
- Vérifié en démo dans Chrome sans fenêtre (1440, 390 et 320 px, mouvements réduits ; battement contrôlé sans cette préférence), certaines erreurs et le chargement d'onglet étant forcés dans la page ; non vérifié sur les vraies données, sur un vrai téléphone, au clavier, au lecteur d'écran ni dans un autre navigateur.

## Tableau de bord 2.0.45 (05/12/2026)

Page « Par chaîne » (lot D3), selon les choix du 05/12. Aucun chiffre, note ni calcul ne change. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Sur téléphone, blocs repliés** : restent ouverts la chaîne, le live du jour, les chiffres clés, les deux courbes et les recommandations de raid. « Activité selon l'heure », « Jeux streamés » (hors « Aujourd'hui »), « Types de messages et ambiance » (avec le lien des clips), « Changements de jeu », « Échanges de raids », « Bilan des viewers après les raids reçus », « Ses viewers actifs écrivent aussi chez », « Son univers » et « Historique » s'ouvrent depuis une barre qui décrit le contenu, sans chiffre. Le choix ouvert ou replié est gardé le temps de la visite. « Écrivent aussi chez » y passe avant « Son univers ».
- **Sur ordinateur** : page dépliée comme avant, avec des liens « Aller à » sous les chiffres (Audience et chat, Raids, Voisinage, Historique).
- **Changements de jeu, sur téléphone** : une liste, un bloc par changement avec ses quatre valeurs et leurs libellés, au lieu du tableau à faire glisser.
- **Listes classées** de la page (recommandations de raid, « écrivent aussi chez », « Où vont ses viewers », « D'où ils viennent ») : numéro de rang, barres de 6 px ; sur téléphone, la valeur passe sous la barre. Les listes des autres pages ne changent pas.
- **Échanges de raids, sur téléphone** : le pseudo s'affiche en entier, le nombre de viewers passe sur la ligne du dessous.

## Tableau de bord 2.0.46 (05/12/2026)

Bas de la Vue d'ensemble (lot D5) et complément du lot D3, selon les choix du 05/12. Aucun chiffre, note ni calcul ne change. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Par chaîne, sur téléphone** : « Échanges de raids » et « Bilan des viewers après les raids reçus » s'ouvrent d'eux-mêmes quand leur lecture échoue ou que la base la refuse. Refermé à la main, le bloc le reste pendant la visite. Sans erreur, rien ne change, et l'ordre des blocs est le même.
- **Vue d'ensemble, sous le haut de page** : « Paires les plus proches » et « Trajets les plus fréquents » en listes classées (numéro de rang, barres de 6 px) ; leurs colonnes vides et le message sur les journées passées de « Jour par jour » prennent les surfaces et les états communs. Sélecteurs, boutons, puces, boutons « i » et notes de méthode inchangés.
- **Jeux du moment et streamers montants** : sur téléphone, une liste classée, un bloc par ligne avec toutes les valeurs et leurs libellés, au lieu du tableau à faire glisser. Les deux tableaux ne sont côte à côte qu'à partir de 1200 px : en dessous, l'un sous l'autre, sans défilement horizontal à 1024.
- **Sans aucun relevé** sur la période, les quatre chiffres « Dans le chat » et les actifs et messages des cartes de chaîne affichent « — » au lieu de « 0 ». Dès qu'un relevé existe, un zéro reste « 0 ».
- **« Aller à » et « Voir « En ce moment » » sur ordinateur** : le titre visé n'arrive plus caché sous l'en-tête.
- Vérifié en démo dans Chrome sans fenêtre (écrans émulés de 320 à 1440 px, mouvements réduits) ; non vérifié sur les vraies données, sur un vrai téléphone, au clavier, au lecteur d'écran ni dans un autre navigateur.

## Tableau de bord 2.0.47 (05/12/2026)

Audiences et Rosters (lot D4, partie écran), selon les choix du 05/12. Aucun chiffre, note ni calcul ne change. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Audiences, filtre « Viewers »** : quand ses quatre choix ne tiennent pas sur une ligne (téléphone, fenêtre étroite), le libellé passe au-dessus et les choix se rangent en deux rangées de deux, au lieu de s'étaler en rangées inégales (trois à 390 et 320 px). Sous 390 px environ, le nombre passe sous son libellé.
- **Audiences, titres** : « En commun » et « Qui va où » au format des titres de section des autres pages, sans tuile d'icône ; les titres de leurs blocs sont un cran plus petits. « Carte des migrations » ne change pas.
- **Audiences, « Aller à » et liens venus de la Vue d'ensemble, sur téléphone** : le titre visé n'arrive plus caché sous l'en-tête.
- **Rosters** : dans le chevauchement (cartes et comparaison), « pas assez de journées agrégées » et « aucune paire », ainsi que « aucune chaîne ne correspond » (choix des chaînes) et « aucune chaîne suivie » (comparaison), prennent l'état vide commun, avec les mêmes phrases. L'erreur de chevauchement a l'état d'erreur commun depuis la 2.0.44 (contrôlé, inchangé). Taille des boutons inchangée.
- Vérifié en démo dans Chrome sans fenêtre (écrans émulés de 320 à 1440 px, mouvements réduits) ; non vérifié sur les vraies données, sur un vrai téléphone, au clavier, au lecteur d'écran ni dans un autre navigateur.

## Tableau de bord 2.0.48 (05/12/2026)

Graphique du chevauchement entre chaînes d'un roster (lot D4). Aucun chiffre, note ni calcul ne change ; les CSV sont inchangés. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Rosters et comparaison de chaînes, à l'écran** : la liste des paires porte une barre par paire, sur la part en commun par jour (médiane) déjà écrite à côté. Pas de seconde liste.
- **PDF du roster et rapport mensuel** : sous le tableau, les mêmes paires en barres (même ordre, 10 au plus), avec les noms, la part et le nombre en commun par jour écrits.
- **Échelle** : la barre la plus longue est la part la plus haute des paires montrées, et c'est écrit. Une paire fragile a une barre en contour, en plus de sa mention. Avec une seule paire (ou aucune part au-dessus de zéro), pas de barres.
- **PDF du roster** : « Synergies d'audience » (titre, tableau, note) et « Chevauchement sur la durée » (titre, journées couvertes, tableau) ne sont plus coupés par un saut de page. Les paragraphes de note ne sont plus coupés en deux, rapport mensuel compris.
- **Pages** : certains PDF gagnent une page (sur données fictives : roster de 6 à 8 chaînes sur « Période affichée », 3 pages au lieu de 2 ; rapport mensuel de 16 chaînes, 5 au lieu de 4).
- Vérifié en démo et sur une base factice dans Chrome sans fenêtre (écrans émulés de 320 à 1440 px) ; non vérifié sur les vraies données, sur un vrai téléphone, dans la boîte d'impression, sur papier ni dans un autre navigateur.

## Tableau de bord 2.0.49 (05/12/2026)

Par jeu, Chat, Clip et Réglages (lot D6, partie pages). Aucun chiffre, note ni calcul ne change ; aucune fonction retirée ni ajoutée. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Par jeu, sur téléphone** : les deux tableaux et le chevauchement entre jeux deviennent des listes classées, un bloc par jeu avec toutes les valeurs et leurs libellés, au lieu du tableau à faire glisser.
- **Clip, sous 1200 px** (téléphone, tablette, fenêtre étroite) : « Moments à clipper » et « Clips et chat » en listes classées, avec les noms et les titres écrits en entier ; les liens VOD et Clip sont en bas de chaque bloc. À partir de 1200 px, les tableaux restent.
- **Clip et Chat, tableaux** : la planète et le nom de la chaîne sont centrés dans la ligne.
- **Chat** : sur téléphone, les deux tableaux de comparaison des chaînes deviennent des listes (numéro de rang pour les types de messages, pas pour l'ambiance, dont l'ordre n'est pas un classement). Emotes après le podium (rangs 4 et suivants) et mots les plus utilisés en listes classées, barres de 6 px.
- **Réglages** : titres de section au format des autres pages (15 px, sans tuile d'icône), la description sous le titre et la carte dessous. Chaînes qui ont raidé : numéro de rang ; sur téléphone, « Ajouter » passe sous le texte. Recherche d'un streamer (attente, rien trouvé, échec), « aucune chaîne suivie » et filtre sans résultat : états communs, mêmes phrases.
- **Réglages, sur téléphone** : boutons et champs à 48 px de haut. Ordinateur, sélecteurs, puces, boutons « i » et notes inchangés.
- **Vue d'ensemble, « Les chaînes »** : les chaînes hors ligne (lignes compactes et cartes) ont leur planète endormie, comme sur la Carte : grisée, assombrie, sans halo, image fixe. Les chaînes en direct et celles dont l'état est inconnu (sans l'API Twitch) ne changent pas, ni les autres endroits ni les autres pages.
- Vérifié en démo dans Chrome sans fenêtre (écrans émulés de 320 à 1440 px, mouvements réduits) ; non vérifié sur les vraies données, sur un vrai téléphone, au clavier, au lecteur d'écran ni dans un autre navigateur.

## Tableau de bord 2.0.50 (06/12/2026)

Fin de la campagne design (retouches D6, lots D7, D8 et D9) et ajout des tests unitaires sur les calculs. Aucun chiffre, note ni calcul ne change. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **D6 (retouches responsive)** : `KindTable` (*Chat*) et `Games` (*Par jeu*) passent en `narrowList` (plus de défilement horizontal entre 640 et 1 024 px) ; largeur du titre de clip resserrée à `max-w-[180px] xl:max-w-[240px]` dans `Clips`.
- **D7 (logo Overlap, piste A3 version plat)** : composant `OverlapLogo` / `OverlapMark` (« app/src/components/ui/overlap-logo.tsx » (retiré en 2.1.0)) intégré dans la barre latérale et la page d'accueil (`OVERLAP` en capitales espacées).
- **D8 (intro d'accueil)** : nouvelle intro de 4 s (« app/src/components/intro/intro.tsx » (retiré en 2.1.0)) avec horizon de planète et deux orbes qui se rejoignent pour former le logo Overlap (poids du fichier HTML réduit d'environ 544 Ko en retirant Three.js de l'intro).
- **D9 (planète Y1 Soft 3D Glossy)** : `app/src/lib/planet.ts` passe au rendu lisse Soft 3D Glossy avec photo de profil fusionnée sur la sphère, bord coloré et reflet spéculaire Y2K (poids réduit d'environ 134 Ko supplémentaires).
- **Tests unitaires** : suite `app/src/lib/calculs.test.ts` (`npm test` dans `app/`, 13 tests via `node --test`) couvrant `overlap-days.ts`, `rhythm.ts`, `reach.ts`, `moderation.ts` et `format.ts`.

## Tableau de bord 2.0.51 (07/12/2026)

Corrections de la Carte issues de la PR #185. Aucun changement de données ni de fonction SQL ; `schema.sql` n'est pas à rejouer. Collecteur inchangé.

- **Carte** : orbites ralenties de moitié ; positions des planètes fondées sur leur part de viewers partagée avec l'étoile, avec un espacement minimal conservé selon le rang.

## Tableau de bord 2.0.52 (08/12/2026)

Réorganisation des onglets (plan validé le 05/12, `IDEES.md`) : une donnée, un seul foyer. Aucun calcul ne change. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Vue d'ensemble** : le bloc « En direct » ne porte plus le bandeau des raids (il renvoie vers *Audiences*). « En ce moment » et « Les chaînes » deviennent une seule section « En direct et chaînes » : mini-cartes pour les chaînes en direct (toute la carte ouvre *Par chaîne*), liste des chaînes hors ligne avec leur planète endormie, puis jeux du moment et streamers montants. « Recoupements » quitte la page. Le réglage « 2 premières hors ligne en cartes » est retiré.
- **Audiences** : nouvel ordre (répartition, raids avec le bandeau des derniers raids, carte des migrations en pleine largeur, trajets, puis « En commun » en fin de page) et sous-titre qui cite les raids. Sur 7 jours, 30 jours et Tout, « En commun » reprend les paires en personnes-jours lues dans les résumés quotidiens (mêmes formules et seuils, code déplacé dans `app/src/lib/rollup-pairs.ts`).
- **Par chaîne** : indicateurs en une seule grille dense ; « Son univers » et « Écrivent aussi chez » remontés et mis en avant ; types de messages et changements de jeu remplacés par des liens vers *Chat* (chaîne pré-sélectionnée) et *Par jeu* ; recommandations, échanges et bilan des raids réunis dans un seul bloc « Raids ». Une ligne de `legacy.js` change : un lien `data-chat` ouvre l'onglet *Chat* depuis les autres onglets.
- **Par jeu** : note du chevauchement corrigée (« Limité aux 8 jeux les plus suivis », comme le calcul).
- **Réglages** : « Elles ont raidé tes chaînes » est replié dans « Chaînes suivies ».
- **Ménage** (« oui ménage » du 08/12) : `overview/recoup.tsx` supprimé (sa constellation et sa phrase de synthèse disparaissent ; les paires vivent dans *Audiences*) et ancienne carte complète `ChannelCard` retirée de `channel-card.tsx`.
- Vérifié en démo (Chrome piloté, 1440, 390 et 320 px, sans débordement horizontal ; clics vers *Chat* et *Par jeu*) ; non vérifié sur les vraies données, un vrai téléphone, au clavier ni au lecteur d'écran.

## Tableau de bord 2.0.53 (08/12/2026)

Correctif de la Carte. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Carte : les planètes avaient disparu depuis la 2.0.51** (PR #185). Le placement selon la part de viewers partagée lisait `share` sur des numéros de planètes au lieu des objets qui la portent : la distance à l'étoile valait `NaN` et aucune planète n'était dessinée, seule l'étoile Twitch restait. La part partagée est maintenant transmise avec chaque système (`SYS[].share`) et lue par numéro. Le placement voulu par la 2.0.51 (60 % rang, 40 % part réelle) et les orbites ralenties sont gardés.
- Vérifié en démo (`?demo=map`, Chrome sans fenêtre, 1440 px) : sans le correctif, seule l'étoile Twitch s'affiche ; avec, toutes les planètes reviennent. Non vérifié sur les vraies données.

## Tableau de bord 2.0.54 (09/12/2026)

Correctif d'Audiences et précision de l'en-tête (audit du 08/12, AC-05 et AC-06). `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Audiences ne dépend plus de la Vue d'ensemble** (régression de la 2.0.52). Le bandeau des raids et les paires en personnes-jours (7 jours, 30 jours, Tout) lisaient l'événement `legacy:overview`, que seul le rendu de la Vue d'ensemble émet : après un changement de période, de langue ou de chaîne suivie sur Audiences, ces blocs restaient sur l'ancien état, et sans passage préalable par la Vue d'ensemble ils manquaient. Le rendu d'Audiences (`renderOverlap`) émet maintenant lui-même, dans `legacy:overlap` (champ `ctx`), les chaînes affichées, le jour en cours (clé du cache des paires), les seuils des paires et le bandeau des raids de la période, par les mêmes fonctions (`raidTickerData`, `shown`, `PAIR_MAX`, `PAIR_MIN`). Aucune formule ne change.
- **Vue d'ensemble, sur 7 jours, 30 jours et Tout** : la note sous le titre de l'activité dit que « Viewers actifs uniques » et « Messages » portent sur tout le réseau collecté, sans filtre de langue, chaînes retirées comprises (seuls les messages d'aujourd'hui se limitent aux chaînes suivies). Le calcul reste le même ; `CALCULS.md` le consigne.
- **Mode démo** : les données d'Audiences passent par la même source (`ctx`) ; `&raidsbande=…` pilote le bandeau d'Audiences, `&recouproll=…` les paires en personnes-jours. `&recoup=vide` n'a plus d'effet visible depuis le retrait du bloc Recoupements (2.0.52).
- Vérifié : `npm run build` et `npm test` (13 tests) ; en démo (Playwright, 1440 et 390 px, sans débordement) arrivée directe sur `?demo=audiences` (bandeau des raids, puis paires en personnes-jours sur 7 jours et 30 jours), `&recouproll=non` (retour au détail brut) et `&raidsbande=0` ; avec le vrai code d'Audiences (mode local, sans démo), `legacy:overlap` est réémis à chaque rendu avec les nouvelles chaînes (changement de langue), le nouveau raid et sans aucun événement `legacy:overview` ; note de la Vue d'ensemble sur 7 jours. Non vérifié sur les vraies données Supabase (paires en personnes-jours lues dans la base).
## Tableau de bord 2.0.55 (09/12/2026)

Retouche de texte. `schema.sql` : pas à rejouer. Collecteur inchangé.

- **Audiences, partie Raids** : le bandeau du haut s'appelle « Derniers raids » (il montre les plus récents, même hors période) ; le tableau de la période garde « Raids reçus ». Plus de double titre « Raids reçus » d'affilée, introduit par la réorganisation 2.0.52.

## Collecteur 1.6.15 (09/12/2026)

`schema.sql` n'est **pas** à rejouer : le collecteur envoie toujours ses quatre durées à `cleanup()`. Les défauts écrits dans `schema.sql` ont été alignés pour une nouvelle installation ou une prochaine exécution.

**À lire avant de redémarrer** : si ton `config.json` n'a pas les clés `joursDetailMinute`, `joursPresence`, `joursEvenements` ou `joursReleves`, le détail sera désormais effacé bien plus tôt, dès le premier ménage, sans retour possible. Pour garder les anciennes durées, écris ces clés avant de redémarrer (anciens défauts : 14, 21, 60 et 30 ; ils pèsent beaucoup plus sur les 500 Mo de l'offre gratuite).

- **Conservation** : défauts 7, 1, 3 et 3 jours (détail minute, présences, événements, relevés), au lieu de 14, 21, 60 et 30. Les mêmes dans `config.exemple.json`, `schema.sql` et la copie Docker. Les résumés quotidiens ne sont pas touchés ; avec 1 jour de présences, il faut que `scripts/cron_rollup.sql` soit en place pour qu'ils se calculent.
- **Alerte à 400 Mo** : elle ne conseille plus de baisser `joursPresence`, déjà au minimum, et renvoie à `LISEZMOI.md` §5 (moins de chaînes, index gonflés, offre payante).
- Le changement prend effet au prochain démarrage du collecteur.

## Tableau de bord 2.0.56 (09/12/2026)

Textes et durées par défaut. Aucun calcul ne change. `schema.sql` : pas à rejouer.

- **Base presque pleine** : même nouveau conseil que le collecteur, dans la pilule d'état et dans les Réglages.
- **Réglages** : tant que le collecteur n'a pas annoncé ses durées, la note cite 7, 1, 3 et 3 jours. Le mode « Ce navigateur » garde ses durées propres.
- **Clips** : le message d'absence de chat ne cite plus « 14 jours ».

## Collecteur 1.6.16 (09/12/2026)

Robustesse de l'envoi, de l'instance unique et du sel (audit du 08/12, AC-04, AC-12, AC-14). `schema.sql` n'est **pas** à rejouer : aucune fonction de la base ne change. La copie Docker `collecteur/` est alignée. Le changement prend effet au prochain démarrage ; un `en-attente.json` de la 1.6.15 est repris tel quel, avec les mêmes identifiants de lot.

- **Un morceau refusé ne bloque plus tout** : si la base refuse une donnée de façon définitive (codes SQL 21, 22, 23 et 54000, requête illisible, requête trop grosse), le morceau est écrit dans `lots-refuses/` et le reste continue. Avant, un essai est fait sans le détail des chaînes en direct (un titre abîmé ne doit pas écarter des données). Tout le reste est réessayé sans rien écarter : réseau, délai, 408, 429, 5xx, clé refusée, fonction ou schéma pas à jour. Après 5 morceaux écartés sans qu'aucun passe, plus rien n'est écarté. Ces fichiers contiennent des empreintes de viewers : ils sont supprimés au bout de 3 jours (tant que le collecteur tourne), les écritures inachevées aussi. Le dossier garde au plus 200 fichiers et 50 Mo ; au-delà les plus anciens partent plus tôt. Chaque suppression est écrite au journal. `CONFORMITE.md` est mis à jour.
- **Morceaux déjà acceptés** : ils sont notés dans le lot en attente et ne repartent plus (la base n'oublie les identifiants qu'après 3 jours).
- **Données en attente plafonnées** : 100 Mo, soit environ 8 à 9 heures de panne aux heures chargées avec 100 chaînes (estimation), davantage la nuit ou avec moins de chaînes. Au-delà sont retirés, dans cet ordre : clips (redemandés à Twitch), mots et emotes rares, puis les plus anciens événements, relevés, minutes, passages et présences. Chaque retrait est écrit au journal et signalé par une notification. Réglage : `attenteMaxMo`.
- **Une seule instance, même après une veille** : le verrou `collecteur.pid` est revérifié ; l'instance qui l'a perdu s'arrête d'elle-même sans rien envoyer ni écrire.
- **Sel jamais recréé en silence** : si `sel` manque alors que le collecteur a déjà servi (fichiers présents, `codeTableau` déjà là, ou base ayant déjà reçu des données), il s'arrête et dit quoi faire. Une installation neuve démarre comme avant, mais doit pouvoir joindre sa base au premier lancement.

## Collecteur 1.6.17 (09/12/2026)

Confidentialité (lot L8, décisions D2, D3 et D4). **`schema.sql` est à rejouer : oui**, pour la partie base du lot (arrondi dans `ingest`, code du tableau côté SQL, purge des mots rares) ; ce collecteur fonctionne avec l'ancien comme avec le nouveau. La copie Docker `collecteur/` reçoit exactement les mêmes changements. Prise en compte au prochain démarrage.

- **Horaires des présences arrondis à la minute** : le premier et le dernier message d'un viewer dans une chaîne (colonnes `f` et `l` de la table `presence`) sont arrondis à la minute inférieure, par la même fonction pour les deux. La milliseconde exacte ne quitte plus le PC pour les nouveaux messages. Le jour ne change pas, et les horaires des événements (`events.t`) non plus. Un viewer dont les deux messages tombent dans la même minute a `f` égal à `l`. Conséquence sur les chiffres : le délai médian des trajets peut varier d'une minute au plus, sans biais. Les lots déjà en attente d'avant la mise à jour gardent leurs millisecondes jusqu'à leur envoi.
- **Mots : filtres de forme** : ne sont plus comptés les mots qui contiennent un `@` (adresses e-mail), `://`, `www.` ou une adresse du genre `mot.com` (fins `com`, `fr`, `tv`, `net`, `org`, `io`, `gg`, `be`, `ch`, `ly`, `me`, `co`, `app`, `xyz`, `uk`, `de`, `es`, `it`, `us`, `ca`), un `#` suivi d'un chiffre (`nom#1234`), ni les mots de plus de 5 caractères qui mêlent lettres et chiffres (`fifa24`, `marie75`). Les formes courtes restent (`t1`, `7tv`, `20h`, `1v1`, `gta6`, `cs2`). Les emotes ne sont pas concernées. Les mots purement alphabétiques sont comptés comme avant. Le mode « Ce navigateur » du tableau garde son filtre actuel.
- **Code du tableau : plancher de 16 caractères, sans jamais casser une installation** : s'il n'y a pas de `codeTableau`, le collecteur en crée un de 16 caractères, comme avant. S'il en existe un de moins de 16 caractères, il est **gardé tel quel**, jamais régénéré ni réécrit (avant, un code de moins de 8 caractères était remplacé en silence, ce qui fermait les tableaux qui l'avaient, et en Docker, où `config.json` est en lecture seule, le collecteur s'arrêtait en boucle). À la place, le collecteur écrit un avertissement dans `collecteur.log` au démarrage et envoie au plus une notification Windows par jour : supprimer la ligne `codeTableau` de `config.json`, relancer, puis coller le nouveau code dans le tableau. Une fois `schema.sql` rejoué, la base refuse d'enregistrer un code de moins de 16 caractères : ce refus n'est écrit au journal qu'une fois par jour.

## Tableau de bord 2.0.57 (09/12/2026)

Calculs et libellés (lot L11, audit du 08/12). **`schema.sql` : pas à rejouer.** Un seul calcul change, la médiane ; le reste est du texte, des formats et des tests. Détail et formules : `CALCULS.md`.

- **Médiane : la vraie** (décision du 09/12) : pour un nombre pair de valeurs, la médiane du code historique est maintenant la moyenne des deux valeurs du milieu, comme dans les Rosters et le rapport mensuel. Avant, elle prenait la plus haute des deux. Concerne le délai médian des trajets (Audiences, Par chaîne, Carte), l'effet médian d'un changement de jeu (Par jeu), la base des moments à clipper et le score médian des clips (Chat pendant le clip). Les chiffres calculés sur peu de valeurs peuvent baisser un peu ; rien d'autre ne change.
- **Fidélité du chat en personnes-jours** : le seuil et la phrase d'explication disent maintenant « 200 personnes-jours minimum » et « % des personnes-jours de viewers actifs » (la formule, qui additionne les jours, et le seuil ne changent pas). Même vocabulaire dans la Comparaison et le rapport mensuel.
- **Par jeu** : la note de la matrice parle des « 8 jeux qui ont le plus de viewers actifs » (et non plus « les plus suivis »).
- **Viewers actifs uniques** : l'en-tête « Viewers uniques (≈) » devient « Viewers actifs uniques (≈) » dans les Rosters, le PDF, le CSV et le rapport mensuel. Dans le rapport mensuel, une chaîne sans estimation affiche « — » au lieu de « ≈ 0 » (l'écran et le PDF des Rosters omettent la chaîne).
- **Pourcentages** : un seul formateur, avec la garde « jamais 100 % s'il reste quelqu'un » : une part de 99,5 % ou plus qui s'arrondirait à 100 s'écrit « > 99 % » (« > 99,9 % » avec une décimale). Les chiffres en pourcentage de l'interface qui arrondissaient à « 100 % » à partir de 99,5 % sont concernés ; le nombre de décimales de chaque écran ne change pas.
- **Fenêtres et précision** : la note de période de la Vue d'ensemble et d'Audiences précise que « 7 jours » compte 6 journées terminées plus aujourd'hui (« 30 jours » : 29 plus aujourd'hui) ; les Rosters et la Comparaison disent qu'ils comptent des journées terminées, aujourd'hui exclu. La précision des esquisses est annoncée « ± 2,3 % en général, un peu plus entre 4 000 et 6 000 » dans les Rosters, la Comparaison, l'historique d'une chaîne, le PDF, le CSV et le rapport mensuel.
- **Tests** : `npm test` lance maintenant tous les fichiers `src/lib/*.test.ts`. Nouveau `parite.test.ts` : la médiane, le formateur de pourcentage, et la parité de `scripts/rapport-mensuel.mjs` avec le code de l'application (chevauchement sur 300 jeux à graine fixe, quartiles et voisines sur 500 tirages).

## Tableau de bord 2.0.58 (09/12/2026)

Accessibilité : structure et clavier (lot L6a, état des lieux du 09/12). **`schema.sql` : pas à rejouer.** Aucun changement visuel hors focus clavier.

- **Lien d'évitement « Aller au contenu »** : premier arrêt de tabulation du tableau de bord, invisible tant qu'il n'a pas le focus ; il apparaît alors en haut à gauche, au-dessus de la barre latérale et de l'en-tête (texte blanc sur fond presque noir, contour net, 44 px de haut). Entrée place le focus dans `main`, qui reçoit l'identifiant `contenu`.
- **Carte** : un titre de niveau 1 « Carte » masqué à l'œil (`sr-only`) la rend repérable par les lecteurs d'écran ; l'en-tête de page, lui, reste masqué comme avant et aucun titre en image n'y apparaît.
- **Fil d'Ariane** : le premier séparateur « / » est caché aux lecteurs d'écran (le second l'était déjà).
- **Zones qui défilent au clavier** : les tableaux, la matrice de « Par jeu » et la matrice « En commun » d'Audiences deviennent un arrêt de tabulation et une région nommée (« Tableau : <titre du bloc> », « Matrice des viewers actifs en commun entre chaînes »…) tant qu'ils défilent réellement ; sinon ils n'ajoutent rien. Les flèches les font alors défiler.
- **Focus visible de repli** : un contour de 2 px (couleur du jeton primaire, décalage 2 px) pour tout élément qui n'a pas d'indicateur propre ; les indicateurs existants restent prioritaires.

## Tableau de bord 2.1.0 (09/12/2026)

Phase 1 « Deep Space », lot 1 : socle visuel, barre supérieure, prototype de la Vue d'ensemble et Carte en ouverture (`DESIGN.md` v2.0, décisions D9-13 à D9-20). **`schema.sql` : rien à rejouer.** Aucun calcul, aucune donnée ni aucun appel à la base ne change ; le moteur de la Carte, son fond et le visuel des planètes sont inchangés. Seconde passe du même jour : choix de l'utilisateur appliqués (verre A, palette des données, un seul sélecteur de période, noms des onglets, premier écran sur téléphone, fichiers morts supprimés).

- **Jetons et fond** : fond #080918 ; texte #E6E8F5 / #AEB4D6 / #8189B3, accents cyan #75DFF5 et indigo #3A22A8, alertes #F87171 / #FBBF24 / #4ADE80 (`app/src/index.css`). La palette Y2K DREAMSCAPE (violet, rose, or, dégradés, lueurs, thème clair) est retirée de la couche commune ; les gris de Tailwind (zinc) sont teintés bleu nuit pour que les autres pages, inchangées dans leur mise en page, s'accordent au fond. Décor des pages (hors Carte) en CSS statique : nébuleuse indigo très faible et champ d'étoiles discret, sans canvas ni animation.
- **Verre sombre** : cartes, barre supérieure et barre latérale en `rgba(19, 21, 48, 0.65)` avec flou de 16 px et bordure `rgba(199, 210, 254, 0.12)` ; tableaux et matrices en surface dense (opaque 85 %, sans flou) ; repli opaque 85 % si le navigateur ne gère pas le flou. La variante A (0,65) est retenue par l'utilisateur ; la variante B (0,80) et sa bascule de développement `?verre=b` sont retirées. Contraste au point le plus clair de la nébuleuse (#100D2F) : texte discret 5,33:1, texte secondaire 8,91:1 sur le verre.
- **Barre supérieure** commune : titre de la page à gauche, filtres Période et Langue à droite en contrôles segmentés (un clic par choix) dès 1024 px, en tête de page en dessous ; état du relevé et commandes d'écoute inchangés. Les filtres de l'ancien code restent dans la page, cachés : ils gardent l'état, la barre les reflète. Le Hero de la Vue d'ensemble (décor Soft 3D) et les titres de page en image sont retirés ; le titre est un texte en Inter.
- **Vue d'ensemble** : KPI en grille Bento hiérarchisée à l'intérieur de chaque groupe par source (« Sur Twitch · nombre annoncé » : le pic domine ; « Dans le chat · viewers actifs » : les viewers actifs uniques dominent), groupes toujours séparés, mini-courbe des messages gardée. Le bloc « En direct » suit. Le reste est rangé en trois onglets internes, « Radar » (jour par jour, en direct et chaînes), « Trafic » (courbes, participation) et « Hall of Fame » (classements, rythme, analyses), sans retirer aucune section : rôles ARIA, flèches, Début et Fin au clavier, lien direct `?ensemble=radar|trafic|hall-of-fame` (qui ouvre la Vue d'ensemble ; les premiers noms `chaines`, `courbes`, `classements` restent acceptés). Tous les onglets restent montés ; la barre « Aller à » de la page est remplacée par les onglets.
- **Carte en ouverture** : le tableau de bord s'ouvre sur la Carte. Barre latérale en trois cercles : Carte ; Audiences, Rosters, Par jeu ; Par chaîne, Chat, Clip, Vue d'ensemble ; Réglages en bas.
- **« ⓘ »** (`components/ui/hint.tsx`) : s'ouvre au clic, au toucher et au clavier (Entrée, Espace ; Échap ferme), plus au survol ; bulle en verre dense. Le survol faisait qu'un clic de souris refermait la bulle qu'il venait d'ouvrir.
- **Logo et intro** : le mot « Overlap » en Inter remplace le logo aux deux orbes (barre latérale, page d'accueil) en attendant le nouveau logo ; l'intro « Bubble 3D » ne se joue plus.
- **Poids** : `twitch-overlap.html` passe de 1 449 500 à 1 256 092 octets (images des titres retirées du fichier).
- **Palette des données** (`DESIGN.md` §8, jetons `--data-*` et `--chart-*` dans `index.css`) : les violets et roses de l'ancienne charte quittent toutes les données. Une source, une teinte : azur #6B8FEA pour le nombre annoncé par Twitch, sarcelle #2EAD8E pour les viewers actifs comptés dans le chat, ardoise #B0B8DE pour les messages (pastilles des groupes de KPI, lignes de « Jour par jour », mini-courbe des messages). Séries seules et répartitions sur une rampe bleu nuit désaturée #C3CCEB / #8796C8 / #5D6CA3 (barres sous les valeurs des tableaux, cases des matrices, répartition 1 / 2 / 3 chaînes d'Audiences, médianes des Rosters, journées de la carte des migrations, jauge des chaînes suivies). Ratios sur le verre #0F1128 : 5,96, 6,62, 9,51, 11,63, 6,39 et 3,66:1. Les couleurs propres des chaînes et le fond de la Carte ne changent pas. Corrige au passage deux défauts de la première passe : la répartition d'Audiences avait deux segments du même cyan, et un badge plein pouvait écrire en blanc sur le cyan (le texte posé sur le cyan prend désormais le fond profond, 12,8:1).
- **Un seul sélecteur de période** : « Jour par jour » perd son choix 7 / 30 / 90 jours et suit la Période de la page : « Aujourd'hui » et « 7 jours » → 7 journées, « 30 jours » → 30, « Tout » → tout l'historique des résumés quotidiens (366 jours au plus, comme les autres blocs en « Tout »). Avec « Aujourd'hui », une ligne visible sous le titre dit que le bloc montre les 7 dernières journées. Aucun calcul ne change.
- **Premier écran sur téléphone** (390 × 844, « Aujourd'hui ») : le bloc « En direct » finit à 829 px, dans l'écran (1 100 px avant). Chiffre principal et premier secondaire côte à côte dans chaque groupe de KPI, marges resserrées, phrase de présentation et ligne de période masquées sous 640 px quand le titre du bloc d'activité redit déjà le jour, renvois courts dans « En direct ». Rien qui change la lecture d'un chiffre n'est masqué.
- **Fichiers supprimés** (devenus inutiles avec la charte Y2K) : app/src/components/ui/bubble-title.tsx, app/src/assets/titres/ (index et 16 images) et app/src/components/intro/intro.tsx. Les documents qui les citaient le disent en texte (« retiré en 2.1.0 »). Supprimés aussi, avec l'accord de l'utilisateur : le prototype app/src/dev/d8-intro/ et components/ui/overlap-logo.tsx (logo aux deux orbes).

## Tableau de bord 2.1.1 (09/12/2026)

Palette des données étendue aux rapports et aux Réglages. **`schema.sql` : rien à rejouer.** Aucun calcul ni aucune donnée ne change.

- **Rapport PDF d'un roster** (`app/src/lib/report.ts`) et **rapport mensuel** (`scripts/rapport-mensuel.mjs`, même style, gardé aligné) : barres du détail par chaîne, pistes du graphique de chevauchement (pleines ou en contour pour les paires fragiles) et repères des titres passent du violet #8B7CFF à la rampe bleu nuit `data-2` #8796C8 (série seule, `DESIGN.md` §8). Les deux rapports gardent leur fond sombre à l'impression ; ratios sur leurs fonds : 6,85:1 (#09090B), 6,43:1 (#121217), 6,20:1 (#16161C). Sous-partie « Impression (PDF, rapport mensuel) » ajoutée à `DESIGN.md` §8, avec les variantes de même teinte à reprendre si un rapport passe un jour sur fond blanc.
- **Réglages** : les planètes des chaînes trouvées par la recherche et des suggestions de raids (chaînes pas encore suivies, sans couleur propre) passent du même violet à #8796C8.

## Tableau de bord 2.1.2 (09/12/2026)

Phase 1 « Deep Space » : la Carte passe à la charte (décisions D9-16 et D9-18, `DESIGN.md` §6). **`schema.sql` : rien à rejouer.** Aucun calcul, aucune requête ni aucune donnée ne change ; la disposition des planètes (forces, orbites, systèmes) reste la même, seule leur taille change.

- **Fond** : espace profond #080918, nébuleuse indigo très subtile et étoiles discrètes (`components/map/galaxy.tsx`), à la place de la galaxie violette en volume. Le fond garde un canvas (seule page qui y a droit) mais deux images peintes une fois, qui suivent le zoom, le déplacement et le globe en légère parallaxe, sans animation propre.
- **Planètes agrandies, sans anneau ni décoration** : rayon de 16 à 68 px selon les viewers en direct, toujours en racine (avant 12 à 26), 11 px hors ligne (avant 8,5) ; sur téléphone, 11,2 à 47,6 px (même rapport, × 0,7). Sur une carte très chargée, les ronds rapetissent pour ne pas se recouvrir, chacun jamais sous sa taille d'avant 2.1.2. Les plus grosses planètes dépassent la planète Twitch (choix de l'utilisateur, seconde passe). Plus d'anneau des chaînes les plus fortes, de couronne et de lueur dorées des étoiles, de halo par couleur ni d'écho radar. L'étoile d'un système se reconnaît à son nom en gras (légende et aide le disent). Planète Twitch agrandie (rayon 48 px, 34 sur téléphone ; avant 38 et 28), sans halo ni liseré. La chaîne choisie a un disque cyan derrière sa planète.
- **Liens** : toujours entre deux chaînes, jamais vers Twitch (vérifié sur les captures : 0 lien sur 19 en démo, 0 sur 208 à 100 chaînes). Neutres de la rampe bleu nuit (#C3CCEB) ; ceux de la chaîne choisie en cyan, ceux d'une chaîne seulement survolée en clair neutre. Vue Groupes : couleur du groupe, inchangée.
- **Étiquettes** : en verre dense de la charte (85 %), texte primaire, liseré cyan pour la chaîne choisie. Dans un groupe serré, un nom sans place contre sa planète se pose plus à l'écart (22 puis 40 px), relié à elle par un trait fin ; jamais sur un autre nom ni sur une planète. Contraste au pire (pilule posée sur du blanc) : 9,36:1 ; sur le fond : 14,9:1.
- **Fiche au clic** (`components/map/sheet.tsx`) : le nom, les viewers en direct, la chaîne la plus proche (son lien le plus épais) avec la part de ses viewers actifs qui y écrivent aussi (communs ÷ viewers actifs de la chaîne choisie : le chiffre de l'étiquette du lien ; une seule convention de pourcentage à l'écran, l'épaisseur restant lue du côté de la plus petite des deux), et une micro-courbe des viewers relevés aujourd'hui (relevés déjà chargés, teinte « nombre annoncé par Twitch »). Le reste (place dans le système, voisines, passages, jeu en cours) est dans Par chaîne, derrière « Voir la chaîne ». La fiche n'est plus repliée sur téléphone.
- **Rien sous le HUD** (`DESIGN.md` §10) : le HUD de React donne au moteur ses zones (`[data-hud-zone]` : ligne de statut comptée sur deux lignes, colonne de commandes ou zoom du téléphone, légende, fiche). La vue d'ensemble, « Tout voir », le cadrage d'un groupe, « Recentrer » et les bornes du déplacement tiennent dans le cadre utile qui reste : la carte entière y est réduite d'un bloc, sans changer la disposition (échelle 0,82 sur bureau, 0,78 à 390 px en démo). Ouvrir la fiche depuis la vue d'ensemble recadre les chaînes, alors immobiles, hors de la fiche ; la fermer rend la vue d'ensemble. Les noms évitent aussi ces zones. Sous le zoom 1, les ronds rapetissent comme les distances (avant : comme la racine du zoom, ce qui les faisait se recouvrir une fois la carte réduite) : à l'écran, la plus grosse planète fait donc 56 px de rayon sur bureau et 37 à 390 px dans la vue d'ensemble. Vérifié sur les captures : aucune planète ni aucun nom sous le HUD ou la fiche (1440 × 900, 390 × 844, fiche ouverte, 100 chaînes sur 12 relevés).
- **Ouverture en deux temps** : la carte d'abord, le HUD (statut, commandes, légende) 0,9 s plus tard en fondu ; mouvements réduits : tout est posé tout de suite.
- **HUD** en verre sombre de la charte (verre dense, flou 16 px, bordure de la charte) ; bouton actif sur fond indigo avec liseré cyan.
- **Fluidité** (démo `?demo=map&planetes=100`, 1440 × 900, Chrome headless avec GPU, trois mesures de 5 s) : animation 138 à 144 images/s (avant 69 à 96), zoom à la molette 71 à 75 images/s (avant 33 à 38), planètes jusqu'à 68 px comprises. Le calque flou des halos n'est plus rendu au repos. À 100 chaînes, sur 12 relevés : 0 à 2 recouvrements passagers, aucune planète hors du cadre ni sous le HUD (avant 2.1.2 : 0 ou 1 recouvrement, 1 à 3 planètes au bord du cadre).
- **Poids** : `twitch-overlap.html` passe de 1 252 637 à 1 248 943 octets.
- Démo : `?demo=map&planetes=N` (jusqu'à 200 chaînes en direct) pour mesurer la Carte chargée ; relevés de viewers toutes les 4 min sur 3 h pour la micro-courbe.


## Tableau de bord 2.1.3 (09/12/2026)

Phase 1 « Deep Space », lot « Pages » : les sept pages de détail passent au socle de la 2.1.0 (verre sombre, KPI en Bento, onglets internes avec lien direct, notes de méthode dans des « ⓘ », notes qui changent la lecture d'un chiffre gardées en une ligne). Aucun calcul changé ; `schema.sql` n'est pas à rejouer ; collecteur inchangé.

- **Par chaîne** : choix de la chaîne par recherche (clavier), identité et KPI en tête, 10 indicateurs secondaires repliables, onglets Voisinage, Courbes, Lives et raids (`?profil=`).
- **Audiences** : onglets Migrations (carte en grand, trajet mis en avant au survol, au toucher et au clavier), En commun (matrice en carte de chaleur), Raids et parcours (`?audiences=`). Le test de fumée contrôle chaque onglet.
- **Chat** : onglets Ambiance (podium des emotes en texte, sans image), Comparaison, Participation (`?chat=`). **Les tableaux Participation du chat, Avec ou sans pub déclarée et Modération quittent la Vue d'ensemble pour l'onglet Participation** ; `legacy.js` envoie leurs données avec l'événement de Chat (calculs sortis tels quels de `renderOverview`, dans `partData` et `brandOf`). L'indicateur « Interactions » de Par chaîne dit « détail dans Chat ».
- **Clip** : KPI en tête, moments hors live masqués par défaut (une ligne les compte et les affiche), badges d'intensité sur « vs normal », clips triables (`?clip=`). Aucun seuil nouveau.
- **Par jeu** : 3 KPI, podium, Top 10 avec recherche, onglets Classement, Changements, Chevauchement (`?jeu=`).
- **Rosters** : onglets Mes rosters et Comparateur (`?rosters=`), état vide avec suggestions en un clic (Top de la période, duos qui partagent le plus), barre exclusifs / partagés par chaîne. PDF de roster inchangé (toutes ses sections, vérifié en démo).
- **Réglages** : sections Chaînes, Source et API, Données (`?reglages=`), en colonne à gauche dès 1024 px ; « Tout effacer » isolé dans une zone de danger (confirmation inchangée, bouton Annuler ajouté). Pas de jauge de taille de la base.
- Ménage : composants `Moments` et `Clips` de `shared/blocks.tsx` retirés (plus utilisés).

## Tableau de bord 2.2.0 (10/12/2026)

Phase 2, « Ma Constellation » (pilier B du référentiel) : chaque visiteur ancre la Carte autour de 1 à 3 streamers. **`schema.sql` : rien à rejouer** (lecture seule de `daily_overlap_matrix`, table existante). Collecteur inchangé ; aucun calcul existant ne change.

- **Champ « Explore ta constellation : choisis 1 à 3 streamers »** posé sur la Carte dès l'ouverture (`components/map/constellation.tsx`), en verre sombre : en haut à droite à côté des commandes, sous la ligne de statut si la carte fait moins de 1 000 px de large ou sur téléphone. Recherche parmi les chaînes suivies (celles de la carte d'abord), au clavier (flèches, Entrée, Échap, retour arrière retire la dernière) et au toucher (cibles de 44 px sur téléphone). Puces des chaînes choisies, bordées de cyan (l'actif), avec bouton de retrait ; « Effacer ». Le choix est gardé d'une visite à l'autre (`cfg.mapStars`) ; une chaîne qui n'est plus suivie est ignorée.
- **Calque de surbrillance, pas un filtre** : dans toutes les vues (Toutes, Groupes, Ma sélection), les chaînes choisies et leurs voisines reliées par un trait restent en avant, avec leurs traits ; le reste est atténué (opacité 0,28, jamais masqué). Les noms des chaînes choisies restent affichés, avec un liseré cyan. Le clic sur une planète (fiche), le survol et le groupe mis en avant passent par-dessus, comme avant. La carte n'est pas redessinée quand la constellation change. Une chaîne choisie absente de la carte (hors ligne non affichée, filtrée) est dite en une ligne.
- **Chaînes proches à découvrir** (jusqu'à 5) : lues dans `daily_overlap_matrix` en une requête par changement de constellation, sur la fenêtre des liens de la carte (« liens depuis le … »). Score = somme des viewers actifs du chat en commun avec les chaînes choisies, en **personnes-jours** ; une paire ne compte que si une de ses journées a au moins 10 en commun ; chaînes choisies exclues (`constellationRecs`, `app/src/lib/calculs.ts`, cinq tests dans `calculs.test.ts` ; règle dans `CALCULS.md`). Libellé : « N viewers actifs du chat en commun », avec la note visible « personnes-jours, depuis le … ». Rien à recommander : « Pas encore assez de recoupements pour recommander une chaîne », sans rien combler ; sans base ou lecture en échec, c'est dit (« Réessayer »). Un clic ajoute la chaîne à la constellation s'il reste de la place, sinon l'ouvre sur la carte.
- **Rien sous le HUD** : le bloc donne sa zone au moteur (`data-hud-zone="stars"`) ; la vue d'ensemble lui réserve le haut ou le côté, celui qui garde la plus grande échelle, et se recadre quand il change de taille (`api.zonesChanged`). Sur téléphone, les recommandations sont repliées d'office ; dépliées, elles passent par-dessus la carte (les noms les évitent) ; le bloc s'efface tant que la fiche d'une chaîne est ouverte. Aide de la carte : une ligne sur Ma constellation.
- **Fluidité** (démo `?demo=map&planetes=100`, 1440 × 900, Chrome headless, trois mesures de 5 s) : avant 128, 143 et 140 images/s ; après, sans constellation 127, 143 et 138 ; avec 3 chaînes choisies 124 à 134.
- Démo : recommandations calculées comme le résumé quotidien sur les présences fictives de `?demo=map` ; `&constellation=vide|non|erreur|lent` pour les autres états.
- Limite : avec les présences gardées 1 jour, la fenêtre des liens couvre en pratique la veille ; juste après minuit, tant que la veille n'est pas résumée (vers 4 h 30), il n'y a rien à recommander. Vérifié en démo seulement, pas sur les vraies données.

## Tableau de bord 2.2.1 (10/12/2026)

Audiences, onglet Migrations : la carte des migrations est couchée et la liste « Trajets de la journée » passe dessous, en largeur. **`schema.sql` : rien à rejouer.** Collecteur inchangé ; aucun calcul ni aucune donnée ne change.

- **Carte couchée** (`components/flows/flows-map.tsx`) dès 640 px de largeur de carte : les chaînes alignées de gauche à droite, dans le même ordre qu'avant (la plus active à gauche). Un arc de A vers B passe **au-dessus de la ligne si B est placé plus à droite, en dessous s'il est plus à gauche** ; la pointe marque l'arrivée (la règle d'avant, tournée d'un quart de tour, rappelée dans le « ⓘ » de la section). La hauteur des arcs suit l'écart entre les deux chaînes (170 px au plus de part et d'autre de la ligne) et la hauteur de la carte suit ce qui est dessiné. Les noms sont sous les planètes, sur deux rangs décalés quand deux voisins ne tiennent pas côte à côte (tronqués au-delà, nom entier au survol) ; les arcs du dessous partent sous les noms. Les nombres qui en gêneraient un autre s'écartent de leur arc, reliés à lui par un trait fin. Gardés : épaisseur sur une échelle commune à toutes les journées, nombre et « raid » écrits sur chaque arc, points animés (absents avec la réduction des mouvements), navigation entre journées, lecture automatique, curseur au clavier.
- **Écran étroit** : sous 640 px de largeur de carte (téléphone), ou quand les planètes seraient à moins de 40 px l'une de l'autre, la carte reste en colonne, comme avant.
- **« Trajets de la journée » sous la carte**, sur 1 à 3 colonnes selon la largeur (colonnes d'au moins 300 px ; sous 440 px, chaque ligne sur deux étages comme avant), lues de haut en bas puis de gauche à droite : l'ordre du plus gros au plus petit et l'ordre du clavier ne changent pas (`RankList`, option `columns`). Mise en avant synchronisée avec la carte au survol, au toucher et au clavier, comme avant ; la note « Délai médian… » reste visible.
- Vérifié en démo (`?demo=audiences`, et 14 chaînes et 12 trajets simulés) à 1440 × 900, 1024 × 768 et 390 × 844 ; pas sur les vraies données.

## Tableau de bord 2.3.0 (10/12/2026)

Phase 2, « Faits marquants » (pilier A du référentiel), **famille Raids seulement** : un bandeau discret sur la Carte raconte les raids marquants des 7 dernières journées résumées. **`schema.sql` : rien à rejouer** (lecture seule de `raid_bilan`, table existante). Collecteur inchangé ; aucun calcul existant ne change.

- **Règle** (`raidFacts`, `app/src/lib/calculs.ts`, la même que le prototype `scripts/prototypes/faits-marquants/03-raids-v2.sql` validé le 10/12 : 14 vrais sur 14) : bilan « lisible » de `raid_bilan` ; écarté si la hausse en 10 minutes (pic10 − avant) dépasse 1,5 fois la taille du raid ; une même paire à une minute ou moins ne compte qu'une fois ; le plus récent d'abord. Huit tests dans `calculs.test.ts`. Détail dans `CALCULS.md`. Migrations, pics de chat et changements de jeu : écartés, non construits.
- **Lecture** : `raidFactRows` (`legacy.js`), une requête sur `raid_bilan` (de minuit il y a 7 jours à minuit aujourd'hui, heure de Paris), clé publique et en-tête `x-board-code` (`board_ok()`), comme le bilan de Par chaîne ; gardée 10 minutes. Sans base, table absente ou accès refusé : pas de bandeau.
- **Bandeau** (`components/map/facts.tsx`), en verre sombre, en bas à gauche : un fait à la fois, « Hier, 23 h 10 : A a raidé B avec 2 688 viewers ; B est passé de 1 648 à 3 002 viewers en 10 minutes. » (nombres annoncés par Twitch, journée toujours écrite, jamais « en direct »). Précédent / suivant (boutons et flèches du clavier), compteur « 1 / 5 », titre qui ouvre l'explication (ⓘ : règle, constat et non cause, bilans de nuit) ; repliable en pastille « Faits marquants · 5 », choix gardé dans la configuration (`cfg.mapFacts`, `mapAction("facts")`). Aucun fait : une ligne sobre ; lecture en échec : « Réessayer ». Changement de fait en fondu court, coupé par `prefers-reduced-motion`.
- **Clic sur un fait** : la Carte met en avant les deux chaînes (le trait qui les relie s'il existe, liseré cyan sur leurs noms, le reste atténué) et les cadre (`api.pair`, nouvelle commande du moteur, zoom 1,6 au plus) ; un nouveau clic, un clic sur la carte, un groupe ou Échap l'effacent. Une chaîne absente est dite en une ligne (« … n'est pas sur la carte en ce moment (hors ligne ou filtrée) », ou « n'est pas une chaîne suivie »), avec « Afficher aussi les hors ligne » quand c'est la cause possible.
- **Rien sous le HUD** : le bandeau donne sa zone au moteur (`data-hud-zone="facts"`), la vue d'ensemble se recadre quand il paraît, change de taille ou s'efface ; il se rétrécit quand la légende est dépliée, s'efface pendant la fiche d'une chaîne et, sur téléphone, sous les recommandations dépliées de Ma Constellation (`onOver`). Téléphone : toute la largeur, cibles de 44 px ; à 320 px, les flèches passent à la ligne plutôt que de rogner le titre.
- **Fluidité** (démo `?demo=map&planetes=100`, 1440 × 900, Chrome headless, 5 s, bandeau déplié) : 144 et 145 images/s (2.2.0 : 124 à 143).
- Démo : `?demo=map` donne 9 bilans fictifs, dont 5 retenus (un à exactement 1,5 fois, un dont la cible est hors ligne, un venu d'une chaîne non suivie) et 4 écartés (un doublon à 40 s, un par la garde, un non lisible, un incomplet) ; `&faits=vide|ecartes|local|absent|refus|erreur|lent` pour les autres états.
- Limite : vérifié en démo seulement, pas sur les vraies données.

## Tableau de bord 2.4.0 (10/12/2026)

Phase 3, lot 3a, « Partager cette vue » sur la Carte (pilier C du référentiel ; décisions de l'utilisateur D10-1 et D10-2 du 10/12) : l'outil reste privé ; le partage est **une image PNG fabriquée dans la page**, à relire puis à télécharger (ou à copier si le navigateur le permet). **`schema.sql` : rien à rejouer.** Collecteur inchangé ; aucune requête nouvelle, aucune donnée nouvelle : l'image reprend ce que la Carte a déjà calculé.

- **Bouton « Partager »** dans les commandes de la Carte (colonne de droite ; barre du bas sur téléphone, 7 boutons tenus à 360 px), au clavier et au toucher. Il ouvre une fenêtre d'aperçu (`components/map/share-view.tsx`) : format **paysage 1600 × 900** ou **carré 1080 × 1080**, dessinés en 2× (3200 × 1800 et 2160 × 2160 px) ; « Télécharger l'image », « Copier l'image » (si le navigateur sait copier une image), Échap ferme et rend le focus au bouton. La scène est prise au moment du clic, la carte continue de tourner derrière.
- **Ce que montre l'image** : ce que la Carte met en avant, sinon toute la vue. Dans l'ordre du moteur : la chaîne choisie et ses voisines reliées (« Autour de X ») ; la paire d'un fait marquant (« A et B », avec ses viewers actifs du chat en commun) ; le groupe mis en avant ; Ma Constellation (« Ma constellation : A, B et C ») ; sinon la vue d'ensemble (« Carte des chaînes », filtres de langue, de jeu et « en direct » rappelés). Positions vues de face (globe et rotation compris, ni zoom ni déplacement), planètes écartées si elles se recouvrent, noms placés sans chevauchement en évitant les traits.
- **Composée sur un canvas 2D**, sans capture de la page ni dépendance nouvelle : le moteur donne sa scène (`api.scene()`, `legacy.js` : planètes `{nom, x, y, r, couleur}`, liens `{a, b, n}`, mise en avant) ; la logique pure est dans `app/src/lib/share-image.ts`. Planètes : sphère à la couleur de la chaîne et son initiale (`drawPlanet`, `lib/planet.ts`, même dessin que la Carte), **jamais de photo de profil** ; pas de planète Twitch ni de marque Twitch. Signature : le mot « Overlap » en texte (constante `SHARE_BRAND`, D9-15). Cartouche : titre, sous-titre, mode de lecture (« viewers actifs du chat en commun, liens depuis le … », jamais « audience », D9-18), notes, « Image du 10 décembre 2026 à 14 h 32 ».
- **Garde-fous (D10-2)** : liens de **moins de 10 viewers actifs en commun non dessinés**, et dits sur l'image ; une voisine qui ne garde aucun trait est retirée de l'image (sa présence dirait « moins de 10 en commun ») ; **chat partagé** (plus de 80 % de viewers actifs en commun, rapporté à la plus petite des deux chaînes) : trait **en pointillé**, d'épaisseur fixe, et une ligne de l'image le dit ; aucun chiffre pour une paire au chat partagé. **Rien qui mène à la base ni au PC** : noms filtrés (ni « : », « / », « \ », point), chaque texte vérifié avant le dessin contre les adresses, chemins (`file:`, `C:\`, `/Users/`), clés, et contre l'adresse de la base, la clé et le code du tableau de cette installation (`window.shareForbidden`) et l'adresse de la page : un seul texte suspect, et l'image n'est pas fabriquée ; PNG nettoyé de toute métadonnée (seuls IHDR, IDAT, IEND et les morceaux de couleur sont gardés) ; nom de fichier neutre `overlap-carte-AAAA-MM-JJ.png`.
- **Bouton texte « Partager » de la Vue d'ensemble et de Chat** (`components/share.tsx`) : l'adresse calculée depuis `window.location` (en `file://`, le chemin local `C:/Users/<nom>/…`), jamais copiée, est retirée ; `ShareLink`, inutilisé, qui la copiait, est supprimé. Le texte copié ne change pas.
- **Tests** : 13 nouveaux dans `app/src/lib/share-image.test.ts` (seuil de 10, règle du chat partagé à 80 % exactement, focus, textes, nom de fichier, textes interdits glissés dans un nom de chaîne ou un filtre, métadonnées PNG, disposition). Démo : `?demo=map` fait de domingo et antoinedaniel un chat partagé (92 % des viewers actifs de domingo) ; les liens dus au hasard entre groupes restent sous 10.
- **Poids** : HTML publié 1 324 854 → 1 345 270 octets (+20,4 Ko). Images : 0,4 à 0,9 Mo en démo.
- Vérifié en démo et dans le HTML publié ouvert en `file://` (présences fictives en mémoire) ; captures `overlap-archives/partager-carte-2026-12-10/`. Pas vu sur les vraies données. Limite : pas de note « données incomplètes » sur l'image (la Carte ne connaît pas les trous de collecte de sa fenêtre).

## Tableau de bord 2.5.0 (10/12/2026)

Phase 3, lot 3b, « Partager cette vue » sur les **Rosters (Net Reach)** et le **Comparateur (Versus)** (pilier C du référentiel ; décisions de l'utilisateur D10-1 et D10-2 du 10/12) : même principe que la Carte en 2.4.0, une image PNG fabriquée dans la page, à relire puis à télécharger ou copier. **`schema.sql` : rien à rejouer.** Collecteur inchangé ; aucune requête nouvelle : l'image reprend les chiffres déjà affichés. Le PDF et le CSV d'un roster ne changent pas.

- **Boutons « Partager »** : au pied de chaque carte de roster, à côté de PDF et CSV (actif dans les mêmes cas : Net Reach affiché, chevauchement lu) ; dans le Comparateur, à côté de la durée (actif quand la comparaison et les viewers en commun sont lus). Même fenêtre d'aperçu que la Carte : paysage 1600 × 900 ou carré 1080 × 1080 (dessinés en 2×), Échap ferme et rend le focus au bouton. Fichiers `overlap-roster-AAAA-MM-JJ.png` et `overlap-versus-AAAA-MM-JJ.png`.
- **Image d'un roster** : son nom (texte saisi : caractères de contrôle retirés, coupé proprement à 60 caractères, puis contrôlé comme tout texte de l'image), « Portée cumulée (Net Reach) · N chaînes », la fenêtre (période affichée, calcul exact ; ou N journées terminées, estimation à ± 2,3 %), le Net Reach en grand avec « viewers actifs uniques du chat » et sa définition courte, la somme des chaînes, la cannibalisation, « Sur 2 chaînes ou plus du roster » (calcul exact), et les chaînes en planètes de couleur (taille selon leurs viewers actifs) avec leur nom et leurs viewers actifs. Limites écrites sur l'image : plus de 30 chaînes suivies (chiffres sur les 30 premières), chaînes plus suivies non comptées, marges des estimations, chaînes non dessinées faute de place.
- **Image du Comparateur** : « A face à B » (ou « A, B et C face à face »), la durée et les journées agrégées, 5 des 6 lignes du tableau avec les mêmes libellés, formats et meilleure valeur en cyan et en gras qu'à l'écran (viewers moyens, pic, viewers actifs uniques ≈, messages par viewer actif, fidélité du chat ; le total de messages reste à l'écran), et les viewers actifs en commun par jour, deux à deux, comme la carte de la page. L'« audience nette du groupe » et les « viewers comptés plusieurs fois », différences d'estimations, n'y entrent pas. Lignes et règle de la meilleure valeur partagées entre l'écran et l'image (`VERSUS_ROWS`, `bestOf`).
- **Garde-fous (D10-2, identiques à la Carte)** : aucun chiffre de recoupement sous 10 viewers actifs en commun (« moins de 10 ») ; pour un roster sous ce seuil, ni somme, ni cannibalisation, ni viewers par chaîne (leur somme moins le Net Reach donnerait le recoupement), planètes de même taille ; **chat partagé** (plus de 80 % en commun, rapporté à la plus petite chaîne ; sur la médiane par jour en estimation et dans le Comparateur) nommé dans une note, jamais chiffré ; rien qui mène à la base ni au PC (textes vérifiés, PNG sans métadonnée) ; jamais le mot « audience » ; jamais de photo de profil. Règles dans `CALCULS.md`.
- **Socle commun** (`components/shared/share-dialog.tsx`) : fenêtre d'aperçu, toile 2×, ciel, cartouche, notes, signature « Overlap », date, PNG nettoyé, contrôle des textes, tirés de `components/map/share-view.tsx`. **L'image de la Carte est inchangée** : mêmes octets qu'en 2.4.0 en démo, horloge figée (vue d'ensemble paysage et carré, constellation).
- **Tests** : 12 nouveaux dans `app/src/lib/share-cards.test.ts` (chiffres et libellés, chat partagé exact et par jour, seuil des 10 pour le roster et les paires, plus de 30 chaînes, nom de roster long ou suspect, noms de fichier, lignes du Versus et meilleure valeur) ; 62 au total. Démo : `?demo=rosters` pose deux rosters (nom long avec le chat partagé domingo · antoinedaniel ; duo ponce · etoiles à 6 en commun), `&compare=antoinedaniel,domingo,ponce,etoiles` pour le Comparateur.
- **Poids** : HTML publié 1 345 270 → 1 358 372 octets (+13,1 Ko). Images : 0,3 à 0,7 Mo.
- Vérifié en démo et dans le HTML publié ouvert en `file://` (données fictives en mémoire) ; captures `overlap-archives/partager-rosters-versus-2026-12-10/`. Pas vu sur les vraies données.

## Collecteur 1.6.18 (11/12/2026)

Chat partagé de Twitch : les copies ne sont plus comptées deux fois. **`schema.sql` n'est pas à rejouer** : aucune fonction ni table de la base ne change, et rien n'est ajouté aux données envoyées. La copie Docker `collecteur/` reçoit exactement le même code. Prise en compte au prochain démarrage.

- **Ce qui change** : pendant une session de chat partagé, un message écrit dans la chaîne A est recopié dans le salon des autres chaînes de la session. Chaque message porte alors le tag `source-room-id` (salon d'origine) : égal à `room-id` sur l'original, différent sur une copie. Une copie est désormais ignorée en entier dans la chaîne qui la reçoit : ni présence, ni minutes et messages, ni mots et emotes, ni passages, ni événements (premiers messages, bits, subs, gifts), ni raid (`ingest_raid` n'enregistre plus un raid dans la mauvaise chaîne), ni modération si la commande porte le tag. L'original reste compté normalement dans sa chaîne si elle est suivie. Un message sans `room-id` est compté (rien ne prouve que c'est une copie). La détection de silence n'est pas touchée : une copie reçue prouve toujours que la connexion vit.
- **Journal** : toutes les 10 min, et à l'arrêt, une ligne « Chat partagé : N copie(s) venue(s) d'autres salons ignorée(s) — chaîne n, … » quand il y en a eu ; rien sinon. Le compteur reste en mémoire.
- **Mesure du 11/12** (écoute IRC réelle, `scripts/prototypes/chat-partage/`) : chez hiro_llol, 297 messages sur 524 étaient des copies, et 155 personnes sur 252 étaient comptées en trop. Les personnes, les messages et les recoupements entre chaînes d'une session étaient donc gonflés.
- **Le passé n'est pas corrigé** : les jours déjà collectés et les rollups quotidiens passés restent gonflés pour les chaînes qui étaient en chat partagé ; rien n'est réécrit.
- **Réserve** : le lien entre `source-id` et l'`id` du message d'origine n'a pas été vérifié ; la règle ne repose que sur la comparaison de `source-room-id` et `room-id`.
- **Test** : `node scripts/test-chat-partage.mjs` (sans dépendance) vérifie que les deux copies du collecteur ont le même bloc de détection et filtre des lignes IRC construites à la main (sans tag, original, copie, raid en copie, `room-id` absent).

## Tableau de bord 2.5.1 (11/12/2026)

Chat partagé de Twitch : les journées gonflées d'avant le collecteur 1.6.18 sont **signalées**, pas supprimées (règle décidée par l'utilisateur le 11/12). **`schema.sql` : rien à rejouer** : les colonnes `a_only` et `b_only` de `daily_overlap_matrix` existent déjà, elles sont maintenant lues. Collecteur inchangé.

- **Règle** (`isSharedChatLikely`, `app/src/lib/overlap-days.ts`) : une paire-jour est « chat partagé probable » si communs ÷ min(communs + a_only, communs + b_only) dépasse 0,5 (exactement 50 % : non), ce minimum étant d'au moins 10, et si le jour est avant le 12/12/2026 (`SHARED_CHAT_FIXED_FROM`, premier jour complet du collecteur 1.6.18). Mesure du 11/12 : les recoupements naturels plafonnent vers 45 % ; 27 paires-jours sur 14 190 dépassent 50 %, presque toutes des sessions de chat partagé.
- **Gardé et marqué** : Rosters et Comparateur (« dont N journée(s) en chat partagé probable » sous la paire, note datée, colonne « Repère » des CSV, PDF), Audiences (paires en personnes-jours ; paires du détail brut et astérisque dans la matrice), Carte (trait en pointillé, ligne de légende, mention dans la fiche, note dans « Ce que montre la carte » et l'aide). Images « Partager cette vue » de la Carte, des Rosters et du Comparateur : la même mention courte si une paire signalée y figure, rien sinon.
- **Exclu** : les recommandations de Ma Constellation ne comptent plus ces journées ; une paire sans journée valable n'est plus recommandée. Note datée sous la liste.
- **Rapport mensuel** (`scripts/rapport-mensuel.mjs`) : même règle recopiée, même mention dans le tableau du chevauchement, la note et le CSV.
- **Lectures** : `a_only` et `b_only` ajoutés aux lectures de `daily_overlap_matrix` ; nouvelle lecture `sharedChatRows` (legacy.js) pour le détail brut, seulement si la fenêtre commence avant le 12/12/2026 (aucune requête sinon).
- **Tests** : 11 nouveaux (seuil exactement 50 %, 51 %, base sous 10, date, a_only et b_only asymétriques, recommandations, images) ; la parité du rapport mensuel couvre la nouvelle colonne ; 73 au total. Démo : gotaga · kamet0 et antoinedaniel · domingo en chat partagé (`?demo=audiences&audiences=commun` puis 7 jours, `?demo=rosters`, `?demo=map` avec les chaînes hors ligne), `&partage=non` pour le détail brut sans signalement.
- **Poids** : HTML publié 1 358 372 → environ 1 364 800 octets (+6,4 Ko).
- Vérifié en démo (captures `overlap-archives/chat-partage-2026-12-11/`). Pas vu sur les vraies données ; limite : heuristique, 1 à 2 cas douteux possibles (dfg · zerator le 27/11 à 50,6 %). Détail dans `CALCULS.md`, « Chat partagé probable ».

## Tableau de bord 2.5.2 (11/12/2026)

Débit disque de Supabase (mail « your project is depleting its Disk IO budget », 11/12) : la fonction `period_reach` (viewers uniques d'une période : Rosters, Comparateur, Univers d'une chaîne, Participation) ne déborde plus sur le disque. Code du tableau de bord inchangé. **`schema.sql` : rejouer la seule fonction `period_reach`** (bloc `create or replace function period_reach…` et son `grant`) dans le SQL Editor ; le rejeu complet n'est pas nécessaire.

- **Cause mesurée** (lecture seule, `pg_stat_statements` depuis le 18/11) : 50 Go de fichiers temporaires en 557 appels, environ 90 Mo et 1 s par appel. L'ancienne version dépliait chaque esquisse HyperLogLog (chaîne × jour) sur ses 2 048 registres avant de les regrouper.
- **Correction** : les jours d'une chaîne sont fusionnés registre par registre dans un tableau de 2 048 entiers, une chaîne à la fois ; l'union prend le maximum sur les chaînes. Même résultat ; à égalité de viewers, les chaînes sont départagées par leur nom (ordre non défini avant).
- **Vérifié** : `scripts/test-period-reach.mjs` (PGlite, 120 jeux aléatoires, 0 écart avec l'ancienne version) ; sur la production, en lecture seule, avec la nouvelle requête lancée telle quelle sans rien créer : résultat identique à l'ancienne fonction pour 30 chaînes sur 30 jours (349 224 viewers uniques, détail par chaîne identique), 0,29 s et **aucun fichier temporaire**.
- **Pas traité** : la principale source d'écritures (les envois du collecteur, 94 % des écritures, mises à jour de `presence` sans mise à jour « HOT » car `rev` est indexé) est le lot IO-2, à part.

## Collecteur 1.6.19 (11/12/2026)

Débit disque de Supabase, suite (lot IO-2 ; IO-1 : tableau de bord 2.5.2). Les envois du collecteur faisaient 94 % des écritures disque de la base (130 Go sur 138 depuis le 18/11) : `presence` avait reçu 25,4 M mises à jour pour 5,1 M insertions, aucune « HOT » (la colonne `rev` change à chaque fois et elle est indexée, donc la ligne et ses 5 index sont réécrits). Une personne qui écrit souvent renvoyait sa ligne à chaque envoi de 30 s. **`schema.sql` : rien à rejouer.** Les deux copies du collecteur sont alignées.

- **Envois retenus** : les présences et les clips partent maintenant avec les mots, au plus toutes les 5 min (`RETAIN_MS`, un seul minuteur) ; les périodes d'écoute au plus toutes les minutes (`ECOUTE_MS`). Entre deux départs, ce qui arrive est fusionné dans le tampon (présences : premier et dernier message, nombre de messages additionné), jamais dans un lot déjà scellé ; ce qui est retenu est écrit dans `en-attente.json` (un arrêt brutal ne le perd pas) ; l'arrêt propre envoie tout. Les autres tables (détail minute, relevés, événements, passages, raids) gardent leur rythme de 30 s.
- **Écoute à 1 min, pas 5** : le tableau de bord prolonge une période d'écoute jusqu'à « maintenant » seulement si sa fin date de moins de 3 min (`listenGaps`) ; retenue 5 min, elle aurait fait apparaître un faux trou d'écoute et un début de live « non observé ».
- **Effet attendu** (estimation, pas une mesure) : environ −58 % de lignes de présence envoyées pour quelqu'un qui écrit toutes les 2 min, −84 % toutes les 30 s, −19 % toutes les 10 min ; écoute −50 %. Clips : aucun gain (relevés toutes les 15 min, une ligne n'est réécrite que si ses vues augmentent).
- **Contrepartie** : dans le tableau de bord, les viewers distincts du live en cours et les recoupements du jour arrivent avec jusqu'à 5 min 30 de retard (comme les mots déjà) ; le reste ne change pas. Le premier départ des tables retenues a lieu 5 min après le démarrage.
- **Test** : `scripts/test-envois-retenus.mjs` (45 vérifications : rythme, aucune perte ni double compte après un arrêt brutal ou un lot renvoyé, lots scellés jamais modifiés, deux copies identiques), ajouté à la CI. Collecteur non lancé ; baisse en production à mesurer dans `pg_stat_statements` après la mise en service.

## Tableau de bord 2.5.3 (11/12/2026)

Résumés quotidiens des événements et des followers (arbitrages A1 et A2 de `ETUDE-STATISTIQUE.md`, décidés le 11/12), plus la correction d'un plantage de la nuit (incident du 11/12). Code du tableau de bord et collecteur inchangés : les nouvelles données ne sont lues nulle part pour l'instant (la lecture viendra avec le lot S5). **`schema.sql` est à rejouer** (voir plus bas).

- **Événements par chaîne et par jour** : quatre colonnes de `daily_streamer_rollup`, `ev_sub` (abonnements et réabonnements), `ev_gift` (abonnements offerts, somme de `n`), `ev_bits` (somme des bits) et `ev_first` (premiers messages), écrites chaque nuit par la nouvelle fonction `build_daily_events`, sur le modèle de `build_daily_moderation` : seulement si la journée est terminée et encore entière dans le détail (minutes et événements d'avant le jour présents, durées annoncées par le collecteur respectées) ; jamais remplacée par moins (un seul compteur qui baisse suffit à garder la ligne) ; `null` = inconnu, `0` = mesuré à zéro ; appel isolé dans `run_daily_overlap_rollup` (son échec n'annule pas la nuit). Que des compteurs, aucune identité, jamais purgés. Limite : une chaîne sans aucune présence ce jour-là n'a pas de ligne (comme la modération).
- **Followers par chaîne et par jour** : nouvelle table `daily_followers (d, c, fol, t)`, le dernier relevé non nul du jour de Paris dans `chan_meta`, écrite par `build_daily_followers` (jamais la journée en cours, jamais un relevé plus ancien à la place d'un plus récent, pas de ligne si aucun relevé : on n'écrit jamais de zéro). Table à part, parce qu'une chaîne sans chat un jour donné a quand même des followers. Environ 100 lignes par jour, soit environ 6 Mo par an. Lecture par `board_ok()` seulement, aucune écriture pour la clé publique, comme les autres tables `daily_*`.
- **Rattrapage** : `backfill_daily_followers()` remplit en une seule lecture tous les jours de Paris déjà couverts par `chan_meta` (du 18/11/2026 à hier). Les relevés de followers sont purgés à 60 jours glissants, la première purge tombe le **17/01/2027** : l'historique depuis le 18/11 est donc **entièrement sauvé** si le rejeu est fait avant. `backfill_daily_events()` ne rattrape que ce qui existe encore : les événements ne sont gardés que 3 jours, soit au plus **les deux dernières journées entières** (la plus ancienne des trois est déjà entamée par la purge). Les journées d'avant restent `null` ; l'historique des événements commence à la création.
- **Correction** : `build_daily_participation` plantait (`cannot call jsonb_each_text on a non-object`) dès qu'une ligne de `words` avait une colonne `k` qui n'est pas un objet JSON (une ligne de test `c = 'test'`, `d = '2026-11-29'`, `k` = texte `"{}"`, existe en production) ; l'erreur n'étant pas isolée dans la routine de nuit, elle annulait la nuit entière. Seules les lignes dont `k` est un objet sont lues ; rien d'autre ne change, et la ligne de test n'est pas supprimée.
- **À rejouer dans le SQL Editor** : `schema.sql` en entier (comme d'habitude, rien n'est supprimé ; c'est le plus simple). Sinon, dans cet ordre : 1. la section « Résumés quotidiens des événements et des followers » **sans ses deux dernières lignes** (les quatre `alter table … ev_*`, `build_daily_events`, `backfill_daily_events`, la table `daily_followers` avec sa RLS, sa politique et ses droits, `build_daily_followers`, `backfill_daily_followers` et leurs `revoke`/`grant`) ; 2. la fonction `build_daily_participation` ; 3. la fonction `run_daily_overlap_rollup` (elle appelle les deux nouvelles fonctions) ; 4. les deux lignes de rattrapage, `select backfill_daily_followers();` puis `select backfill_daily_events();`.
- **Test** : `scripts/test-resumes-quotidiens.mjs` (PGlite, `schema.sql` chargé en entier deux fois puis rejoué avec des données ; 92 vérifications) : comptes exacts par type, chaîne et jour, bornes de minuit, journée purgée restée `null`, jamais remplacé par moins, rejeu identique, dernier relevé du jour de Paris (hiver et été, minuit), `fol` null ignoré, rattrapage multi-jours identique au calcul jour par jour, chaîne sans présence, droits et RLS, isolement des échecs dans la routine de nuit, `build_daily_participation` avec une ligne `k` de type texte (l'ancienne version plante, la nouvelle donne les mêmes `kind_*`). Pas lancé sur la base réelle.

## Tableau de bord 2.5.4 (11/12/2026)

Couverture d'écoute par chaîne et par jour (lot S2 de `ETUDE-STATISTIQUE.md`, §10). Code du tableau de bord et collecteur inchangés : **rien n'est lu par le tableau de bord avant le lot S5**. **`schema.sql` est à rejouer** (voir plus bas), de préférence **avant le 17/01/2027**.

- **Pourquoi** : la table brute `ecoute` (périodes pendant lesquelles le collecteur écoutait chaque chaîne) est purgée 60 jours après la fin de chaque période ; la première purge tombe vers le **17/01/2027**. Sans résumé, on ne saurait plus dire, pour une journée passée, quelle part de la journée était écoutée, donc si ses chiffres sont fiables.
- **Table `daily_coverage (d, c, listened_s, periods)`** : pour chaque chaîne écoutée un jour de Paris donné, les secondes écoutées (**union** des périodes de la chaîne, découpées sur le jour de Paris, plafonnée à la vraie durée du jour : 23, 24 ou 25 h aux changements d'heure) et le nombre de périodes qui touchent ce jour. Le cas du 29/11 (105,5 % en additionnant les périodes d'une même chaîne qui se chevauchent) donne 100 %. Pas de ligne = chaîne non écoutée ce jour-là (jamais un zéro écrit). Environ 100 lignes par jour, soit environ 5 Mo par an index compris. Aucune identité, jamais purgée. Lecture par `board_ok()` seulement, aucune écriture pour la clé publique, comme les autres tables `daily_*`.
- **Fonctions** : `build_daily_coverage(date)` (jamais la journée en cours ; une valeur n'est jamais remplacée par une plus petite, la purge d'`ecoute` peut raccourcir les données sans abaisser le résumé ; renvoie le nombre de lignes écrites) et `backfill_daily_coverage()` (tous les jours de Paris couverts par `ecoute`, hier compris, rejouable, renvoie le nombre de lignes écrites). Appel isolé dans `run_daily_overlap_rollup`, sur les deux chemins (avec et sans présences) : sa panne n'annule pas la nuit.
- **Règles de confiance (§10 de l'étude)** : quatre dimensions affichées séparément (couverture, complétude du traitement de nuit, volume, fraîcheur), pas de score composite ; tableau « chiffre → dimensions » ; seuils proposés pour la couverture d'une journée, **à valider par l'utilisateur** : complète à partir de 95 %, partielle de 80 % à 95 % exclu, lacunaire sous 80 % ; liste des journées à marquer (23, 24, 26 et 29/11, 01, 02 et 09/12, chat partagé jusqu'au 11/12).
- **À rejouer dans le SQL Editor** : `schema.sql` en entier (rien n'est supprimé ; c'est le plus simple). Sinon, dans cet ordre : 1. la section « Couverture d'écoute par chaîne et par jour » **sans sa dernière ligne** (la table `daily_coverage` avec sa RLS, sa politique et ses droits, `build_daily_coverage`, `backfill_daily_coverage` et leurs `revoke`/`grant`) ; 2. la fonction `run_daily_overlap_rollup` (elle appelle la nouvelle fonction) ; 3. le rattrapage : `select backfill_daily_coverage();` (renvoie le nombre de lignes écrites ; sans effet s'il est rejoué).
- **Test** : `scripts/test-couverture.mjs` (PGlite, `schema.sql` chargé en entier deux fois puis rejoué avec des données ; 121 vérifications) : union de périodes qui se chevauchent, période qui traverse minuit Paris, jours de 23 h et de 25 h, plafond, jour en cours exclu, jamais remplacé par moins, rejouable, rattrapage identique au calcul jour par jour, droits et RLS, isolement dans la routine de nuit, puis un essai des seuils sur des journées reconstituées reprenant les cas connus (02/12, 09/12, 24/11, 26/11, 23/11, 20/11 classés partielle ou lacunaire ; 99 % classé complète). Pas lancé sur la base réelle ; les journées de l'essai reprennent les pourcentages mesurés le 11/12, pas les données.

## Tableau de bord 2.6.0 (12/12/2026)

Vitrine publique « démo » : un second build, séparé, qui sert un jeu de données **entièrement fictif**, sans Supabase ni Twitch. Le tableau de bord normal ne change pas (même fichier `twitch-overlap.html`, mêmes comportements). **`schema.sql` n'est pas à rejouer** ; collecteur inchangé ; aucune donnée de Twitch.

- **Build** : `npm run build:vitrine` (mode Vite `vitrine`, dossier `app/dist-vitrine/`, jamais recopié vers `twitch-overlap.html`). Toutes les pages sauf Réglages ; aucun réglage de connexion lu ni écrit ; toute requête vers un autre hôte que le site lui-même est refusée par le navigateur ; la démo est retirée du build normal.
- **Contenu fictif** : douze chaînes au thème de l'espace (orbitale, perseide, cassiope, novae, ganymede, aldebar, pulsar_fm, quasar, zenith, borealis, lyrae, helios), jeux et emotes inventés, dates calculées d'après le jour. Mêmes douze chaînes sur la Carte, Audiences, Par chaîne, Rosters et la Vue d'ensemble (Par chaîne n'affiche plus de « NaN »). Page Rosters remplie dès l'arrivée.
- **Aucune marque ni lien de Twitch** : plus de lien « Ouvrir sur Twitch », de lien de clip ou de replay ; au centre de la Carte, le logo de Twitch est remplacé par deux cercles qui se recoupent ; la pilule d'état dit « Démo · données fictives » ; l'encart « Données pseudonymisées » de la barre latérale est masqué.
- **Bandeau et panneau** : bandeau permanent dans la barre supérieure (« Démo : données fictives, aucune donnée de Twitch ») et panneau « À propos de cette démo » (dialogue accessible, Échap, focus gardé). Aucun appel à l'action, aucune mesure d'audience.
- **Contrôle** : `npm run verifier:vitrine` (liste noire des vrais noms, jeux, emotes et liens dans le texte rendu de chaque page, bandeau et panneau au clavier, chaque chaîne de Par chaîne sans erreur, réseau, build normal sans démo, poids).

## Tableau de bord 2.6.1 (12/12/2026)

Chat → Participation : le tableau « Participation du chat pendant les lives » est trié par **viewers moyens en live** (du plus grand au plus petit), et plus par la part des viewers qui écrivent chaque minute. Après l'étude de robustesse (S4, décision D12-3), cette part ne sert plus à classer les chaînes. Toutes les colonnes et toutes les valeurs restent. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- « Aujourd'hui » et les périodes de plusieurs jours suivent le même ordre. Le tableau montre toujours 10 lignes avant dépliage : ce sont désormais les 10 chaînes les plus regardées.
- Inchangés : « Communautés les plus impliquées » (Vue d'ensemble) et le rang affiché dans « Par chaîne », toujours classés par cette part.

## Tableau de bord 2.6.2 (21/12/2026)

Couche de jetons et mécanisme de thème (lot OPT-T4). **Aucun changement visible** : le tableau de bord reste sombre, sans sélecteur de thème. Aucun calcul, aucune requête ni donnée modifiés. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Jetons de rôle** (`app/src/index.css` : surfaces, texte, bordures, actions, états) ; les anciens noms restent, en alias, et `legacy.css` pointe vers ces rôles. Canvas (planètes, ciel de la Carte, images de partage) et rapport PDF lisent `app/src/lib/jetons.ts` ; `scripts/rapport-mensuel.mjs` garde ses valeurs, dont la parité est testée.
- **Thème** (`app/src/lib/theme.ts`) : sombre, clair ou système, défaut voulu : celui du système (D21-2). Interrupteur coupé dans `app/src/main.tsx` : la production rend toujours le sombre et les valeurs claires, candidates et non validées à l'écran, ne sont pas dans `twitch-overlap.html`.
- **Démo** (`npm run dev`) : `?demo=…&theme=clair|sombre|systeme` pour les captures et les contrôles. Le clair est partiel : Carte (ciel), images de partage, rapports, couleurs de données et d'état, et classes écrites en dur dans les composants restent sombres.

## Tableau de bord 2.6.3 (22/12/2026)

Le thème clair « Vif » passe dans les vrais composants de la page Par chaîne, de la barre latérale et du haut de page (lot OPT-T6). **En production, rien ne change de couleur** : le tableau de bord reste sombre, sans sélecteur de thème, et les valeurs claires ne sont pas dans `twitch-overlap.html`. Aucun calcul, aucune requête ni donnée modifiés. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Mouvement réduit** : les chevrons « Afficher les autres » ne tournent plus en animation quand l'ordinateur demande moins de mouvement. C'est le seul changement visible en production.
- **Couleurs** : celles qui étaient écrites en dur dans ces composants sont devenues des rôles (`app/src/index.css`, mêmes valeurs qu'avant en sombre) que `app/src/themes/clair-candidat.css` redéfinit en clair. Les couleurs des chaînes sont assombries à l'affichage en clair seulement (`app/src/lib/teinte.ts`).
- **Clair** (en démo seulement, `?demo=channel&theme=clair`) : repris pour Par chaîne et le cadre. Les autres pages gardent des défauts de lisibilité ; la Carte garde son ciel sombre, mais ses panneaux ne sont pas encore au point en clair.

## Tableau de bord 2.6.4 (22/12/2026)

La page Audiences passe en clair « Vif » (premier lot d'OPT-T7). **En production, rien ne change à l'écran** : le tableau de bord reste sombre, sans sélecteur de thème, et les valeurs claires ne sont pas dans `twitch-overlap.html`. Aucun calcul, aucune requête ni donnée modifiés. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Audiences en clair** (en démo seulement, `?demo=audiences&theme=clair`) : les trois onglets, la carte des migrations, la matrice, les listes, le filtre de viewers, les bulles « ⓘ », les états vide, chargement et erreur. Les couleurs des chaînes sont assombries, les arcs de la carte pleins, et la matrice écrit ses chiffres en sombre (la case la plus « foncée » est la plus forte, et les textes d'aide le disent).
- **Couleurs** : celles qui étaient écrites en dur dans ces composants sont devenues des rôles (`app/src/index.css`, mêmes valeurs qu'avant en sombre), redéfinis par `app/src/themes/clair-candidat.css`.
- **Aussi en clair, hors Audiences** : sur le fond violet, les « ⓘ » des titres restent lisibles au survol et ouverts, et le texte d'un bloc « vide » ou « chargement » s'affiche en sombre sur sa carte blanche.
- Les autres pages (Rosters, Par jeu, Chat, Clip, Vue d'ensemble, Réglages, Carte) ne sont pas reprises.

## Tableau de bord 2.6.5 (22/12/2026)

La page Par jeu passe en clair « Vif » (deuxième lot d'OPT-T7). **En production, rien ne change à l'écran** : le tableau de bord reste sombre, sans sélecteur de thème, et les valeurs claires ne sont pas dans `twitch-overlap.html`. Aucun calcul, aucune requête ni donnée modifiés. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Par jeu en clair** (en démo seulement, `?demo=game&theme=clair`) : les trois onglets, le podium (la première marche en violet plein, chiffre blanc), la recherche, les tableaux et listes, la matrice (ordinateur et téléphone), les bulles « ⓘ », les états vide, chargement et erreur.
- **Couleurs** : celles qui étaient écrites en dur dans ces composants sont devenues des rôles (`app/src/index.css`, mêmes valeurs qu'avant en sombre), redéfinis par `app/src/themes/clair-candidat.css`. La marche de podium est désormais un composant commun à Par jeu et Chat (`components/shared/marche.tsx`) : le podium des emotes en profite, mais la page Chat n'est pas reprise.
- Les autres pages (Rosters, Chat, Clip, Vue d'ensemble, Réglages, Carte) ne sont pas reprises.

## Tableau de bord 2.6.6 (22/12/2026)

La page Clip passe en clair « Vif » (troisième lot d'OPT-T7). **En production, rien ne change à l'écran** : le tableau de bord reste sombre, sans sélecteur de thème, et les valeurs claires ne sont pas dans `twitch-overlap.html`. Aucun calcul, aucune requête ni donnée modifiés. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Clip en clair** (en démo seulement, `?demo=clip&theme=clair`) : indicateurs, moments à clipper, clips et chat, tri, sélecteur de chaîne, bulles « ⓘ », états vide, chargement et erreur.
- **Corrigé en clair** : le lien « Afficher le moment hors live » (violet sur violet) est blanc et souligné ; le tri Vues / Msg/min / vs normal est lisible, l'option choisie en violet plein ; les pastilles « ×2,9 » ont un chiffre sombre.
- Les autres pages (Rosters, Chat, Vue d'ensemble, Réglages, Carte) ne sont pas reprises.

## Tableau de bord 2.6.7 (22/12/2026)

La page Chat passe en clair « Vif » (quatrième lot d'OPT-T7). **En production, rien ne change à l'écran** : le tableau de bord reste sombre, sans sélecteur de thème, et les valeurs claires ne sont pas dans `twitch-overlap.html`. Aucun calcul, aucune requête ni donnée modifiés. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Chat en clair** (en démo seulement, `?demo=chat&theme=clair`) : les trois onglets (Ambiance, Comparaison, Participation), les courbes, le podium des emotes, les mots, les tableaux et listes, le sélecteur de chaîne, les bulles « ⓘ », les états vide, chargement et erreur.
- **Corrigé en clair** : le lien vers les clips en bas de page (violet sur violet) est blanc et souligné ; le bouton « Partager » est un bouton blanc au contour net ; les couleurs de la répartition des types de messages sont un peu plus soutenues, comme celles des courbes.
- Les autres pages (Rosters, Vue d'ensemble, Réglages, Carte) ne sont pas reprises.

## Tableau de bord 2.6.8 (22/12/2026)

La page Rosters passe en clair « Vif » (cinquième lot d'OPT-T7). **En production, rien ne change à l'écran** : le tableau de bord reste sombre, sans sélecteur de thème, et les valeurs claires ne sont pas dans `twitch-overlap.html`. Aucun calcul, aucune requête ni donnée modifiés. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Rosters en clair** (en démo seulement, `?demo=rosters&theme=clair`) : Mes rosters et Comparateur, cartes, portée cumulée et son détail, chevauchement sur la durée, fenêtres de création, de modification et de choix des chaînes, suggestions, bulles « ⓘ », états vide, chargement et erreur.
- **Corrigé en clair** : le bloc de chevauchement du Comparateur (texte blanc sur blanc) ; le bouton « Annuler » et l'anneau de focus dans les fenêtres ; les chaînes choisies, en violet plein ; le champ de recherche et le bouton « Nouveau roster » sur le fond violet ; les boutons violets au survol, qui passaient sous 4,5:1.
- En clair, le Comparateur dit « en violet et en gras » au lieu de « en cyan et en gras ».
- **Ne changent pas** : le rapport PDF, le CSV et l'image de partage. La fenêtre « Partager cette vue » reste sombre, autour de son image sombre. La confirmation de suppression est celle du navigateur.
- Les autres pages (Vue d'ensemble, Réglages, Carte) ne sont pas reprises.

## Tableau de bord 2.6.9 (22/12/2026)

La Vue d'ensemble passe en clair « Vif » (sixième lot d'OPT-T7). **En production, rien ne change à l'écran** : le tableau de bord reste sombre, sans sélecteur de thème, et les valeurs claires ne sont pas dans `twitch-overlap.html`. Aucun calcul, aucune requête ni donnée modifiés. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Vue d'ensemble en clair** (en démo seulement, `?demo&theme=clair`) : Radar, Trafic, Hall of Fame, jour par jour (graphique et tableau), direct et chaînes, cartes de chaînes, listes dépliées, infobulles, bulles « ⓘ », états vide, chargement et erreur, et la page d'accueil.
- **Corrigé en clair** : le choix « Top des chaînes / Communautés investies » (illisible) ; la page d'accueil (texte sombre sur violet) ; les barres « Ont écrit pendant ce live », plus soutenues ; le survol d'une carte de chaîne.
- **Corrigé en clair, partout** : le texte sélectionné (blanc sur lavande dans la fenêtre « Modifier le roster ») est blanc sur violet dans les cartes et les champs, violet sur blanc sur le fond et dans le cadre.
- Les Réglages et la Carte ne sont pas repris.

## Tableau de bord 2.6.10 (22/12/2026)

La page Réglages passe en clair « Vif » (septième et dernier lot d'OPT-T7). **En production, rien ne change à l'écran** : le tableau de bord reste sombre, sans sélecteur de thème, et les valeurs claires ne sont pas dans `twitch-overlap.html`. Aucun calcul, aucune requête ni donnée modifiés. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Réglages en clair** (en démo seulement, `?demo=settings&theme=clair`) : Chaînes, Source et API, Données, ajout d'un streamer ou de plusieurs, filtre, retrait, suggestions d'après les raids, sauvegardes, confirmations, états vide, chargement et erreur.
- **Corrigé en clair** : le titre « Zone de danger » (rouge sur violet) est rose clair ; la jauge des places a une piste visible ; les champs ont un anneau de focus net au clavier.
- Seule la Carte n'est pas reprise. Les rapports PDF, le CSV et les images de partage ne changent pas.

## Tableau de bord 2.7.0 (25/12/2026)

Le menu, l'en-tête et la Vue d'ensemble prennent le nouvel habillage « Playful Intelligence », d'après la version C (`design/oads/REFERENCE-VISUELLE-C.md`). C'est la première page faite d'après les maquettes validées ; les autres gardent leur contenu actuel dans le nouveau cadre. Aucune requête ni donnée modifiée, aucun calcul changé. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Menu** : logo, violet de nuit, élément choisi en violet vif. L'ordre des pages suit les maquettes (Carte, Audiences, Rosters, Par jeu, Par chaîne, Chat, Clip, Réglages). « Ajouter un streamer » et « Données pseudonymisées » sont en bas du menu.
- **En-tête** : grand titre, période, langue, état du collecteur et boutons d'écoute sur une ligne. Il défile avec la page au lieu de rester collé en haut.
- **Vue d'ensemble, Radar** : quatre chiffres clés en tête, communs aux trois onglets, avec les nombres annoncés par Twitch et ceux du chat dans deux groupes séparés ; jour par jour ; la scène « En direct » ; jeux du moment ; streamers montants ; repères ; cartes des chaînes.
- **Trafic** : quatre chaînes en couleur, les autres en gris violet ; un clic sur une chaîne la met en couleur ou l'éteint. Chaque graphique a son tableau.
- **Hall of Fame** : la première du classement sur le podium, trois ou quatre chiffres d'ensemble, puis le tableau complet.
- **Méthodes et plages** : elles passent dans les fenêtres « ⓘ » de chaque bloc. Ce qui manque (relevés incomplets, collecteur sans écoute) reste écrit sous les chiffres.
- **Nouveau** : la part des viewers actifs dans deux chats ou plus est affichée à côté de leur nombre (les deux nombres existaient déjà).
- **Lisibilité** : aucun texte sous 12 px, zones cliquables d'au moins 36 px, contrastes d'au moins 4,5:1 (3:1 pour les grands textes), de 320 à 2560 px de large.
- **Thème clair** : le menu, l'en-tête et la Vue d'ensemble existent aussi en clair d'après C, avec un choix Clair, Sombre ou Système en bas du menu. **Toujours désactivé en production** : le choix n'y apparaît pas, et ni les valeurs ni les images claires ne sont dans `twitch-overlap.html`. En démo : `?demo&theme=clair`.
- **Poids** : `twitch-overlap.html` passe de 1,37 à 1,89 Mo (images et polices Bricolage Grotesque et Manrope, sous licence OFL, embarquées dans le fichier).

## Tableau de bord 2.8.0 (25/12/2026)

La page Audiences prend le nouvel habillage « Playful Intelligence », d'après sa maquette validée (`design/oads/REFERENCE-VISUELLE-C.md`, §4 bis). Mêmes trois onglets (Migrations, En commun, Raids et parcours), mêmes chiffres : aucune requête ni donnée modifiée, aucun calcul changé. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **En tête, sur les trois onglets** : la part des viewers actifs qui n'écrivent que sur une chaîne et sa répartition, ceux qui ont changé de stream, ceux qui changent souvent, le délai médian ; à part, les raids reçus et les viewers apportés, qui sont des nombres annoncés par Twitch.
- **Migrations** : la carte devient le moment illustré de l'onglet (planètes des chaînes, arcs à la couleur de la chaîne de départ, petits marcheurs). Le nombre de personnes est écrit sur chaque arc. Le curseur des journées est sous la carte ; survoler un arc met son trajet en avant dans la liste, et inversement. Les soldes de « Chaîne par chaîne » ont une barre : à droite si la chaîne gagne des viewers, à gauche si elle en perd.
- **En commun** : le filtre se parcourt aussi aux flèches du clavier ; dans la grille, la case survolée désigne ses deux chaînes ; une échelle explique les teintes.
- **Raids et parcours** : le dernier raid est en scène, les quatre précédents à côté ; dessous, tous les raids de la période et les parcours les plus nomades. Les longues listes sont repliées.
- **Méthodes** : elles passent dans les fenêtres « ⓘ » de chaque bloc. Ce qui change la lecture d'un chiffre (journées manquantes, chat partagé, personnes-jours) reste écrit dessous.
- **Lisibilité** : aucun texte sous 12 px, zones cliquables d'au moins 36 px, contrastes d'au moins 4,5:1 (3:1 pour les grands textes), de 320 à 2560 px de large ; sur téléphone, la carte passe en colonne. Aucune animation si le système demande moins de mouvement.
- **Thème clair** : repris d'après C, toujours désactivé en production. En démo : `?demo=audiences&theme=clair`.
- **Poids** : `twitch-overlap.html` passe de 1,89 à 2,05 Mo (huit images de plus).
- **Contrôle de la vitrine** : `scripts/verifier-vitrine.mjs` ne cherche plus les mots interdits dans le contenu encodé des images intégrées, où « jtvnw » pouvait apparaître par hasard.

## Tableau de bord 2.9.0 (25/12/2026)

La page Rosters prend le nouvel habillage « Playful Intelligence », d'après sa maquette validée (`design/oads/REFERENCE-VISUELLE-C.md`, §4 ter). Mêmes deux onglets (Mes rosters, Comparateur), mêmes chiffres : aucune requête ni donnée modifiée, aucun calcul changé. Les rosters déjà créés sont repris tels quels. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Mes rosters** : la liste des rosters est à gauche, avec les planètes de leurs chaînes et leur nombre de viewers uniques ; le roster choisi est en scène à droite, avec son Net Reach en grand et ses commandes (choisir les chaînes, PDF, CSV, partager, modifier, supprimer). Il reste choisi quand on change de page et qu'on revient.
- **Détail de la portée** : l'audience brute, avec la part comptée en double sur une barre, la cannibalisation et les viewers présents sur deux chaînes ou plus. « Chaîne par chaîne » et « Chevauchement sur la durée » restent ouverts sous le roster choisi, au lieu d'être à déplier carte par carte.
- **Comparateur** : les chaînes choisies sont de grandes planètes, retirées d'une croix ; les places libres mènent au champ de recherche. Dans « Face à face », la meilleure valeur de chaque ligne est en gras sur fond violet. Les viewers en commun deux à deux passent sur trois colonnes.
- **Aucun roster** : une page d'accueil propre, avec les trois suggestions quand les chaînes suivies le permettent.
- **Fenêtres** : créer, modifier, choisir les chaînes, supprimer et partager prennent le même habillage. Après chaque action, le clavier revient au bon endroit. La fenêtre « Partager » de la Carte ne change pas.
- **Exports** : PDF, CSV et images de partage sont identiques à ceux de la 2.8.0 (comparés à l'octet près sur les données de démo).
- **Méthodes** : elles passent dans les fenêtres « ⓘ ». Ce qui change la lecture d'un chiffre (estimation, plage exacte, chiffre fragile, chat partagé, chaînes plus suivies) reste écrit.
- **Lisibilité** : aucun texte sous 12 px, zones cliquables d'au moins 36 px, contrastes d'au moins 4,5:1 (3:1 pour les grands textes), de 320 à 2560 px de large.
- **Thème clair** : repris d'après C, toujours désactivé en production. En démo : `?demo=rosters&theme=clair`.
- **Poids** : `twitch-overlap.html` passe de 2,05 à 2,25 Mo (quatre images de plus).

## Tableau de bord 2.10.0 (25/12/2026)

La page Par chaîne prend le nouvel habillage « Playful Intelligence », d'après sa maquette validée (`design/oads/REFERENCE-VISUELLE-C.md`, §4 quater). Mêmes trois onglets (Voisinage, Courbes, Lives et raids), mêmes chiffres : aucune requête ni donnée modifiée, aucun calcul changé. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **En tête** : la chaîne affichée est une grande planète, à ses couleurs, avec ses viewers du moment, son jeu et le titre du live ; hors ligne, la scène passe au repos et rappelle le dernier live. « Changer de chaîne » garde sa recherche, et le clavier revient sur ce bouton après un choix. Les autres indicateurs, repliés jusqu'ici, sont visibles à côté.
- **Chiffres clés** : rangés par source (Sur Twitch, Dans le chat), avec les sept dernières journées en mini-barres sous les viewers et les viewers actifs.
- **Voisinage** : les voisines tournent autour de la chaîne, plus près quand elles partagent plus de viewers actifs ; la liste à côté donne les parts et les nombres. « Chemin de croissance » et « Arrivées et départs » restent dans l'onglet.
- **Courbes** : messages et viewers partagent la même échelle de temps, avec les moments sans live ou sans écoute hachurés et nommés. Dans l'historique, une journée absente ou sans relevé laisse un trou au lieu d'un zéro. Chaque graphique a sa vue tableau et se parcourt au clavier.
- **Lives et raids** : le live du jour, les recommandations avec leur bouton « /raid », les lives précédents, les échanges et le bilan des raids sont tous ouverts. Le bilan des raids reçus passe en tableau, avec sa lecture en toutes lettres.
- **Courbes lissées** : une courbe ne dépasse plus les valeurs qu'elle relie (Par chaîne et Vue d'ensemble).
- **Lisibilité** : aucun texte sous 12 px, zones cliquables d'au moins 36 px, contrastes d'au moins 4,5:1 (3:1 pour les grands textes), de 320 à 2560 px de large.
- **Thème clair** : repris d'après C, toujours désactivé en production. En démo : `?demo=channel&theme=clair`.
- **Poids** : `twitch-overlap.html` passe de 2,25 à 2,41 Mo (trois images de plus).

## Tableau de bord 2.11.0 (25/12/2026)

La page Par jeu prend le nouvel habillage « Playful Intelligence », d'après sa maquette validée (`design/oads/REFERENCE-VISUELLE-C.md`, §4 quinquies). Mêmes trois onglets (Classement, Changements, Chevauchement), mêmes chiffres : aucune requête ni donnée modifiée, aucun calcul changé. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **En tête** : le podium des trois premières catégories, jusqu'ici dans le Classement, reste visible dans les trois onglets et porte le « N° 1 en audience ». À côté, le n° 1 en engagement du chat et le meilleur gain de viewers, chacun sous sa source.
- **Classement** : les chaînes d'un jeu sont de petites planètes, avec leurs noms au survol. La recherche et « Afficher les N autres catégories » n'ont pas changé.
- **Changements** : chaque effet médian est une barre qui part du milieu, à droite pour une hausse, à gauche pour une baisse, à la même échelle dans les deux colonnes. Le chiffre reste écrit.
- **Chevauchement** : une case survolée, touchée ou atteinte avec les flèches du clavier est lue en toutes lettres sous la grille. Sur téléphone, la grille défile avec le nom du jeu fixe, à la place de l'ancienne liste.
- **Corrections** : une baisse s'écrit comme une hausse (« −21 % » et non « -21,0 % »). Dans **Par chaîne**, les dates de la période (« 7 jours : du … au … »), disparues sous le titre avec la 2.10.0, sont remises.
- **Lisibilité** : aucun texte sous 12 px, zones cliquables d'au moins 36 px, contrastes d'au moins 4,5:1 (3:1 pour les grands textes), de 320 à 2560 px de large.
- **Thème clair** : repris d'après C, toujours désactivé en production. En démo : `?demo=game&theme=clair`.
- **Poids** : `twitch-overlap.html` passe de 2,41 à 2,61 Mo (cinq images de plus).

## Tableau de bord 2.12.0 (25/12/2026)

La page Chat prend le nouvel habillage « Playful Intelligence », d'après sa maquette validée (`design/oads/REFERENCE-VISUELLE-C.md`, §4 sexies). Mêmes trois onglets (Ambiance, Comparaison, Participation), mêmes chiffres : aucune requête ni donnée modifiée, aucun calcul changé. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **En tête** : trois personnages qui discutent, avec la planète de la chaîne derrière eux quand une seule est choisie, le nombre de messages analysés et le choix de la chaîne. À côté, les types de messages en une barre et trois familles, puis les quatre tonalités (rire, hype, négatif, questions). Ces blocs restent visibles dans les trois onglets.
- **Une couleur par famille**, la même dans la barre et les courbes : ambre pour les réactions et le rire, rose pour la hype, bleu canard pour les commentaires et le négatif, violet pour les interactions et les questions. Le nom et le chiffre restent toujours écrits.
- **Ambiance** : les deux courbes gardent leur lecture au clavier et leur tableau ; les trois premières emotes sont sur un podium, en texte.
- **Comparaison et Participation** : plus une case est soutenue, plus le chiffre pèse dans sa colonne. Sur téléphone, les tableaux défilent avec le nom de la chaîne fixe. « Chat limité » ouvre une fenêtre qui dit quel réglage était actif, au clavier et au toucher aussi.
- **Lisibilité** : aucun texte sous 12 px, zones cliquables d'au moins 36 px, contrastes d'au moins 4,5:1 (3:1 pour les grands textes), de 320 à 1672 px de large.
- **Ménage** : l'ancien graphique en courbes, l'ancien podium et quelques blocs que Chat était la dernière à utiliser sont retirés du code.
- **Thème clair** : repris d'après C, toujours désactivé en production. En démo : `?demo=chat&theme=clair`.
- **Poids** : `twitch-overlap.html` passe de 2,61 à 2,78 Mo (six images de plus).

## Tableau de bord 2.13.0 (25/12/2026)

La page Clip prend le nouvel habillage « Playful Intelligence », d'après sa maquette validée (`design/oads/REFERENCE-VISUELLE-C.md`, §4 septies). Mêmes moments, mêmes clips, mêmes chiffres : aucune requête ni donnée modifiée, aucun calcul changé. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **En tête** : une scène de tournage, avec la planète de la chaîne quand une seule est choisie, le nombre de clips relevés et le choix de la chaîne. À côté, la part des clips qui tombent sur un pic de chat (avec sa jauge) et le chat pendant le clip par rapport à la normale.
- **Moments à clipper** : les trois plus forts sont sur une bande de pellicule, avec le moment et l'habitude en deux barres ; à partir du quatrième, un tableau. L'habitude est celle qui servait déjà au multiplicateur (la médiane des 20 minutes d'avant). Les moments hors live restent masqués, avec un bouton pour les afficher.
- **Clips et chat** : même tri (vues, messages par minute, vs normal) ; plus le chat s'est emballé, plus la case est soutenue, et la plus forte de la liste ressort.
- **Lisibilité** : aucun texte sous 12 px, zones cliquables d'au moins 36 px, contrastes d'au moins 4,5:1 (3:1 pour les grands textes), de 320 à 1672 px de large. Sur téléphone, les tableaux défilent avec le nom de la chaîne fixe, à la place des anciennes listes.
- **Ménage** : les anciens tableaux, cartes de chiffres et badges que Clip était la dernière à utiliser sont retirés du code. Seuls Réglages et la Carte gardent l'ancien habillage.
- **Thème clair** : repris d'après C, toujours désactivé en production. En démo : `?demo=clip&theme=clair`.
- **Poids** : `twitch-overlap.html` passe de 2,78 à 2,93 Mo (quatre images de plus).

## Tableau de bord 2.14.0 (25/12/2026)

La page Réglages prend le nouvel habillage « Playful Intelligence », d'après sa maquette validée (`design/oads/REFERENCE-VISUELLE-C.md`, §4 septies). Mêmes réglages, mêmes données : aucun calcul ni requête modifié. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Chaînes** : en tête, un pupitre avec le nombre de chaînes suivies et les places libres (jauge sur 100). « Ajouter un streamer » et « Ajouter plusieurs » s'ouvrent à côté. La liste prend toute la largeur, en colonnes, avec les chaînes en direct ; retirer une chaîne demande toujours une confirmation. Les suggestions d'après les raids sont repliées sous la liste, dix par dix.
- **Source et API** : deux prises montrent l'état réel de la liaison (base et API Twitch), toujours écrit aussi en mots : reliée, en attente, en erreur, à configurer.
- **Données** : la copie de ce navigateur (sauvegarde, restauration, resynchronisation), son contenu en quatre chiffres, les rapports, et la zone de danger à part.
- **Corrigé** : quand le tableau de bord est en mode local, le formulaire de la base Supabase était caché et rien ne permettait plus de la relier depuis la page. Il est toujours affiché, et « Se connecter » passe sur la base. Les données locales restent à part ; « Revenir au mode local » est proposé tant que la base n'a jamais répondu.
- **Lisibilité** : aucun texte sous 12 px, zones cliquables d'au moins 36 px, contrastes d'au moins 4,5:1 (3:1 pour les grands textes), de 320 à 1672 px de large. Au clavier, le curseur ne se perd plus quand un bouton disparaît.
- **Ménage** : les états communs, cartes et onglets verticaux que Réglages était la dernière à utiliser sont retirés du code, avec le ciel étoilé des anciennes pages. Seule la Carte garde l'ancien habillage.
- **Thème clair** : repris d'après C, toujours désactivé en production. En démo : `?demo=settings&theme=clair`.
- **Poids** : `twitch-overlap.html` passe de 2,93 à 3,17 Mo (quatre images de plus).

## Tableau de bord 2.15.0 (25/12/2026)

La Carte prend le nouvel habillage « Playful Intelligence », d'après sa maquette validée (`design/oads/REFERENCE-VISUELLE-C.md`, §4 octies). C'est la dernière page. Mêmes données, même disposition, même moteur : aucun calcul ni requête modifié. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Ciel de nuit** dans les deux thèmes, avec les figurines des autres pages : la taille montre les viewers en direct, un halo doré marque l'étoile d'un groupe, un anneau d'or les trois chaînes les plus fortes de la vue. Au centre, une planète repère remplace le logo de Twitch.
- **Panneaux** : Menu, « Ma constellation », faits marquants, fiche et légende ne se recouvrent plus. Le dernier ouvert replie celui qu'il gêne, et la carte se cadre dans la place restée libre, au milieu de l'écran en largeur tant que ni le menu ni une fiche n'est ouvert. Les trois vues (Toutes les chaînes, Groupes, Ma sélection) sont en haut de la page.
- **Menu** en quatre rubriques : Filtres, Vue, Aller à (toutes les chaînes de la carte, avec une recherche) et Journal. « Réorganiser » et « Remettre en place » sont en bas du menu.
- **Clavier** : un bouton par chaîne, dans l'ordre des viewers, ouvre sa fiche sans la souris. M et ? répondent aussi quand la carte est vide. Le curseur revient à sa place quand un panneau se ferme.
- **Téléphone** : commandes nommées sous la carte, faits marquants repliés au départ, fiche plus courte, chaîne choisie gardée visible au-dessus de sa fiche.
- **Corrigé** : « Ma sélection » avec deux chaînes sans lien entre elles affichait une page en erreur ; un double-clic sur une planète n'ouvrait pas toujours Par chaîne, parce que la carte se recadrait au premier clic.
- **Lisibilité** : aucun texte sous 12 px, zones cliquables d'au moins 36 px, contrastes d'au moins 4,5:1 dans les panneaux (3:1 pour les grands textes), de 320 à 1920 px de large.
- **Mouvement** : la rotation lente est gardée, avec Pause, arrêt au survol et rien du tout si le système demande moins de mouvement.
- **Fluidité**, mesurée en démo dans un navigateur sans carte graphique, donc plus lente que sur un PC : 60 images par seconde à 40 chaînes (53 avant), 43 à 100 chaînes (49 avant). Le seuil de 55 images à 100 chaînes n'est pas vérifié sur un vrai PC.
- **Ménage** : l'ancien habillage de la Carte est retiré des feuilles de style, avec le globe à facettes et deux composants qu'elle était la dernière à utiliser. Il ne reste que l'accueil sans données. L'image de « Partager cette vue » ne change pas.
- **Thème clair** : repris d'après C, toujours désactivé en production. En démo : `?demo=map&theme=clair`.
- **Poids** : `twitch-overlap.html` reste à 3,18 Mo (3,17 avant ; trois images de plus, du code en moins).

## Tableau de bord 2.16.0 (26/12/2026)

Le thème clair est disponible, à la demande de l'utilisateur (D25-10). Rien d'autre ne change : aucun calcul ni requête modifié. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Choix du thème** : Clair, Sombre ou Système, en bas du menu, sur ordinateur et sur téléphone. Le choix est gardé dans ce navigateur.
- **Sombre au départ** : tant qu'on n'a rien choisi, le tableau de bord reste sombre, même sur un ordinateur réglé en clair (avant, il était prévu de suivre le système).
- **Ce qui reste sombre dans les deux thèmes** : le ciel de la Carte, les images de « Partager cette vue » et les rapports.
- **Contrôlé dans le fichier publié** : huit pages en sombre, sans données, identiques au pixel près à la 2.15.0, hors du menu ; toutes les pages ouvertes en clair sans erreur ; le thème choisi est posé avant le premier affichage du contenu, donc sans éclair sombre.
- **Outil** : `verifier:vitrine` cherchait un nom de démonstration disparu depuis la 2.14.0 et échouait à tort ; il cherche maintenant celui qui le remplace.
- **Poids** : `twitch-overlap.html` passe de 3,18 à 4,65 Mo (les illustrations du thème clair).

## Tableau de bord 2.17.0 (26/12/2026)

Deux suites de l'audit du 25/12 (D26-1). **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Corrigé, « Resync depuis le début »** (Réglages, Données) : le bouton relisait la base sans remplacer les relevés et les événements déjà dans le navigateur ; abonnements, bits et relevés comptaient alors deux fois. Ils sont maintenant remplacés d'un coup, une fois la lecture réussie. Une copie déjà doublée se répare en cliquant sur le bouton. Les journées que la base a déjà purgées restent, et une lecture qui échoue ne change plus rien.
- **Journées incomplètes signalées** : la part de chaque journée où le collecteur lisait le chat (table `daily_coverage`, déjà en base) est lue par le tableau de bord. « Jour par jour » (Vue d'ensemble) et l'historique de Par chaîne listent les journées écoutées à moins de 80 %, et celles entre 80 et 95 %. Un trait orange souligne les premières sur la courbe ; la vue tableau l'écrit aussi.
- **Rythme des chaînes** : un avertissement dit combien des 28 dernières journées ont été écoutées à moins de 80 %. Le calcul ne change pas.
- **Rien n'est corrigé ni estimé** : les chiffres restent ceux qui ont été mesurés, seul le trou est dit. Seuils de l'étude statistique (§10.3).
- **Tests** : `resync.test.ts` (4) et couverture (7). En démo : `?demo&ecoute=trous`.

## Tableau de bord 2.18.0 (26/12/2026)

Les images de « Partager cette vue » et les rapports prennent l'habillage « Playful Intelligence », d'après la maquette validée le 25/12 (D25-11). Mêmes chiffres, mêmes règles, mêmes garde-fous : aucun calcul ni requête modifié, les fichiers CSV sont identiques. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Images de la Carte, des Rosters et du Comparateur** : mêmes matières, polices, figurines et illustrations que les pages, en paysage et en carré. La date est écrite en toutes lettres, et la légende de la Carte n'explique que les signes présents sur l'image.
- **Sombre ou Clair** : un choix de plus dans la fenêtre de partage. Sombre à chaque ouverture, quel que soit le thème du tableau de bord ; la Carte garde son ciel de nuit dans les deux.
- **Rapport de roster et rapport général** : sur papier blanc au lieu du fond sombre, avec une couverture illustrée, des chiffres clés, des tableaux à barres et un encadré « Comment lire ce rapport ». Les pages sont numérotées ; un tableau long se coupe entre deux lignes et répète son en-tête. Avant, le texte touchait le haut de la feuille dès la deuxième page.
- **Chevauchement sur la durée** : le tableau et le graphique qui répétaient les mêmes paires ne font plus qu'un ; la barre est dans le tableau, en contour quand le chiffre est fragile.
- **Rapport mensuel** (`scripts/rapport-mensuel.mjs`) : même habillage, par le même fichier que l'application (`app/src/lib/rapport-papier.mjs`) au lieu d'une copie du style. Le groupe auquel la fidélité est comparée est écrit une fois dans l'encadré, plus sous chaque score.
- **Rapport général** : quand la liste des raids est coupée à 15, le rapport le dit.
- **Lisibilité** : aucun texte sous 9 pt (12 px) dans les rapports.
- **Poids** : images de 1,2 à 4,3 Mo selon la vue et le thème (0,5 à 0,7 avant) ; PDF de 0,8 à 1,8 Mo ; `twitch-overlap.html` passe de 4,65 à 4,67 Mo.

## Collecteur 1.6.20 (26/12/2026)

Suite de l'audit du 25/12 (D26-1). **`schema.sql` et `scripts/cron_rollup.sql`** : la partie alerte est déjà en place dans la base en service ; à rejouer seulement sur une autre base. Le tableau de bord ne change pas. À faire sur le PC : `git pull`, puis relancer le collecteur.

- **Sauvegarde hebdomadaire des résumés** (`sauvegarder.mjs`, lancée par le collecteur dans un processus à part) : résumés quotidiens, lives, raids et liste des chaînes, dans `sauvegardes/` ou dans `dossierSauvegarde` (`config.json`). Les 8 dernières sont gardées ; une lecture incomplète ou une base vide ne remplace rien. `--restaurer` remet les lignes qui manquent, sans en écraser. Aucune empreinte de viewer.
- **Alerte d'arrêt** (`schema.sql`, `check_collector_alert`, job `collector-alert` toutes les 10 min) : la base prévient un webhook Discord après 30 min sans signal du collecteur, puis à la reprise, avec un rappel par jour. Muette tant que `set_alert_url` n'a pas reçu d'adresse.
- **Docker** : données en attente, verrou et journal vont dans le volume conservé (`DOSSIER_DONNEES`) ; reconstruire le conteneur ne les efface plus. Node 24 pour l'image du tableau de bord, SQLite et le volume `collecteur-pid` retirés (inutiles), `deploy.sh` réécrit, `.env.example` supprimé (aucune de ses clés n'était lue). Images non construites ici : à essayer avant un passage sur un serveur.
- **Contrôles automatiques** : la fumée ouvre les neuf pages et leurs onglets (deux avant) ; les six tests SQL tournent à chaque PR.

## Tableau de bord 2.19.0 (26/12/2026)

Le filtre Langue est retiré, à la demande de l'utilisateur (D26-4) : presque toutes les chaînes suivies sont francophones. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé.

- **Toutes les chaînes suivies sont affichées**, sur toutes les pages. Le choix de langue disparaît de l'en-tête et du menu de la Carte ; il reste la période, et sur la Carte le statut, le jeu et l'audience.
- **Corrigé** : un choix « Anglophones » ou « Autres » gardé par le navigateur vidait toutes les pages quand aucune chaîne suivie ne parlait cette langue, avec un texte faux (« Aucune chaîne suivie »). Un choix enregistré avant cette version est ignoré, puis effacé.
- **Ce qui reste** : les pastilles de langue à côté des noms, et la langue dans la recherche d'une chaîne à ajouter.
- **Couleurs** : les huit couleurs vont toujours aux huit premières chaînes de la liste suivie ; elles ne changent plus avec un filtre.
- **Image de partage de la Carte** : le titre dit « 42 chaînes en direct », sans la langue.

## Tableau de bord 2.20.0 (26/12/2026)

Les périodes disent enfin la même chose que leur nom (D26-5). Avant, 7 jours, 30 jours et Tout donnaient presque partout les chiffres d'hier et d'aujourd'hui, parce que les présences ne sont gardées qu'un jour. **`schema.sql` n'est pas à rejouer** ; collecteur inchangé ; durées de conservation inchangées.

- **Chiffres sur la vraie période** : cartes des chaînes, Top des chaînes, communautés et rang, indicateurs de Par chaîne, abonnements, pic et chaînes passées en live de la Vue d'ensemble viennent des résumés quotidiens, plus aujourd'hui. Les viewers actifs uniques excluent aujourd'hui (± 2,3 %). Sans résumé (lecture en cours, échec, base pas à jour), le détail reste, avec son étiquette.
- **Chaque bloc lit sa fenêtre** : raids sur 60 jours (les caches sont relus une fois), mots et clips sur 30 jours, minutes sur 7, courbes et jeux d'une chaîne sur les relevés gardés. Un clip plus ancien que les minutes gardées est listé avec « — ».
- **Activité selon l'heure** : hors « Aujourd'hui », c'est une moyenne par jour et non plus un cumul.
- **Étiquettes de dates** : là où le détail ne couvre pas la période, une pastille le dit (« Hier et aujourd'hui », « Depuis le 23 déc. »…), et l'en-tête de page ne se contredit plus. Le badge « Données incomplètes » s'affiche aussi sur « Tout ».
- **Chiffres qui ne couvrent qu'une partie de la période** : quand un résumé ne porte un chiffre que depuis une date (abonnements, bits, viewers moyens…), cette date est écrite à côté.
- **Page restée ouverte la nuit** : entre 00 h et 07 h, les résumés sont relus toutes les 10 minutes, sans rechargement ; l'ancien chiffre reste affiché en attendant. Une lecture en échec est refaite de la même façon, à toute heure.
- **Jour par jour** : les viewers uniques de la fenêtre portent sur les mêmes journées terminées que le chiffre du haut.
- « Aujourd'hui » et le mode « Ce navigateur » ne changent pas, sauf les raids, gardés 60 jours.

## Tableau de bord 2.21.0 (26/12/2026)

Tous les blocs suivent la période choisie (D26-6 à D26-8). La 2.20.0 disait quand un bloc ne couvrait pas la période ; ici, la base garde chaque nuit de quoi la couvrir. **`schema.sql` et `scripts/cron_rollup.sql`** : déjà en place dans la base en service depuis le 26/12 ; à rejouer seulement sur une autre base. Collecteur inchangé, durées de conservation inchangées, rien n'est supprimé.

- **90 jours** : une période de plus, entre 30 jours et Tout.
- **Le pas suit la période** : heure par heure sur « Aujourd'hui », jour par jour sur 7 jours, semaine par semaine sur 30 jours, mois par mois sur 90 jours et Tout. Une semaine ou un mois montre la moyenne par journée terminée ; un pic reste un pic. Courbes, mini-barres et carte des migrations suivent la même règle.
- **Blocs qui s'arrêtaient à hier et qui suivent maintenant la période** : actifs dans 2 chats ou plus, messages du top 10 %, voisines et « écrivent aussi chez », arrivées et départs, paires, matrice et filtres d'Audiences, trajets et délais, Par jeu en entier, ambiance et types de messages, effet de la pub déclarée, moments à clipper, activité selon l'heure, modération, échanges et bilan des raids, lives précédents, suggestions de rosters.
- **« Le même jour »** : deux chaînes ont un viewer en commun s'il a écrit chez les deux la même journée. Les pourcentages sont donc plus bas qu'en réunissant toute la période, et les nombres sont des moyennes par jour ; c'est écrit sur chaque bloc.
- **« Reviennent le lendemain »** remplace la part de fidèles dans Par chaîne : combien des viewers actifs d'une journée réécrivent le lendemain.
- **Date de départ** : un résumé ne remonte pas avant les données qui existaient encore le 26/12. Chaque bloc concerné dit depuis quand il compte ; l'écart se comble tout seul, jour après jour.
- **Mots et clips** : au-delà de 30 jours, un résumé par mois des mots et emotes les plus fréquents, et les titres des trois clips les plus vus par chaîne et par jour (D26-8, `CONFORMITE.md`).
- **La nuit** : la journée d'hier reste comptée sur toutes les pages en attendant son résumé, et une page restée ouverte relit les résumés jusqu'à 8 h.
- **Téléphone** : les cinq périodes tiennent sur une ligne à partir de 360 px.
- **Restent au détail** : les parcours nomades d'Audiences (les garder plus longtemps demanderait de conserver des empreintes de viewers) et la Carte.
- **Place** : 6 Mo au départ, puis de 60 à 90 Mo par an environ (estimation).

## Tableau de bord 2.22.0 (26/12/2026)

La carte des migrations d'Audiences suit la durée choisie (D26-9). `schema.sql` n'est pas à rejouer, collecteur inchangé.

- **Aujourd'hui** : la carte du jour seulement, sans les journées passées ni le curseur de date.
- **7 jours** : une carte par jour, les six journées passées et aujourd'hui. Entre minuit et le résumé de la nuit, la veille vient du détail ; une journée sans passage garde sa place.
- **30 jours** : quatre semaines qui se suivent et finissent aujourd'hui (8, 8, 7 et 7 jours), au lieu de cinq semaines de calendrier dont deux coupées. Toujours en moyenne par journée terminée, et sur tous les trajets de chaque journée : avant, seuls les 12 premiers de chaque jour comptaient, ce qui sous-estimait un peu les trajets moyens.
- **90 jours et Tout** : une seule carte, le condensé des 12 trajets les plus empruntés de toute la période, au lieu d'une carte par mois. Les personnes de chaque journée sont additionnées, comme dans « Chaîne par chaîne » ; la part de ces 12 trajets dans le total est écrite sous la carte.
- **Téléphone** : les boutons de la carte restent à côté de la date quand elle passe sur deux lignes.

## Tableau de bord 2.23.0 (26/12/2026)

Les chemins entre les planètes de la carte des migrations deviennent plus discrets, à la demande de l'utilisateur. Aucun calcul ne change ; `schema.sql` n'est pas à rejouer, collecteur inchangé.

- **Trait fin** à la place du tube en relief et de son liseré : à peine marqué au départ, plus net à l'arrivée, avec une petite pointe. L'épaisseur suit toujours le nombre de viewers, sur une plage plus étroite.
- **Couleur adoucie** : celle de la chaîne de départ, fondue dans le violet de la carte, dans les deux thèmes.
- **Nombres** plus petits, sans contour coloré.
- **Personnages** plus petits, deux au plus par trajet au lieu de quatre.
- **Au survol**, le trajet s'épaissit et les autres s'effacent, comme avant.

## Tableau de bord 2.23.1 (27/12/2026)

Dans Audiences, les pourcentages de répartition et les effectifs moyens portent désormais sur les mêmes journées terminées disponibles. La journée en cours reste visible avec « Aujourd’hui ». Le collecteur et la base restent inchangés.

## Tableau de bord 2.24.0 (26/12/2026)

Prépare les places d'écoute tournantes (D26-11, ticket 3). Rien ne change à l'écran tant que le collecteur ne fait pas tourner les places. Collecteur inchangé. `schema.sql` n'est pas à rejouer : ses parties nouvelles (`ecoute_pause`, `ingest`, `cleanup`, `daily_coverage`) sont déjà en base.

- **Couverture d'écoute** : le temps où une chaîne hors ligne n'est pas écoutée exprès ne compte plus comme un manque. Un live entièrement écouté donne 100 %, une panne pendant le live reste signalée.
- **Base** : table `ecoute_pause` (périodes de pause, 60 jours, aucune identité) et colonne `paused_s` dans `daily_coverage`.

## Tableau de bord 2.24.1 (27/12/2026)

Intégration du correctif A1 de la 2.23.1 avec la couverture d’écoute de la 2.24.0. Aucun changement de schéma.

## Tableau de bord 2.24.2 (27/12/2026)

- Audiences indique le chargement des résumés de la période choisie. Les chiffres « hier et aujourd’hui » ne s’affichent plus pendant cette attente. Un message précise si les résumés sont absents ou indisponibles.
- Les changements de période regroupent les rafraîchissements proches et réutilisent les calculs communs. Les formules restent inchangées.

## Tableau de bord 2.24.3 (27/12/2026)

- Le statut « Collecteur en ligne » affiche en dessous la version transmise par le collecteur, lorsqu’elle est connue.
- La synchronisation des mots et emotes lit 250 lignes à la fois et réessaie deux fois en cas d’erreur temporaire, après 0,5 puis 1 seconde.
- Si la lecture échoue, l’en-tête signale une synchronisation incomplète jusqu’à la reprise. Un diagnostic technique limité à la session de l’onglet aide à identifier la cause.

## Tableau de bord 2.24.4 (28/12/2026)

- Dans Par chaîne, Chat et Clip, le sélecteur montre la chaîne active dès sa réouverture, même en bas de liste. La sélection reste attachée à la chaîne quand l’ordre des directs change.

## Tableau de bord 2.24.5 (28/12/2026)

- Vue d’ensemble — les changements de période réutilisent les calculs journaliers et regroupent les mises à jour. Trafic et Hall of Fame effectuent leurs calculs à l’ouverture.
- Un état de chargement remplace les anciennes valeurs pendant le calcul. Un message signale les chiffres provisoires ou un historique incomplet.
