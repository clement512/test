"""Plans d'attaque (étapes en français) partagés entre plusieurs HDV.

type : air | sol ; diff : 1 facile, 2 moyen, 3 difficile
modes : g = guerre, c = classé, b = butin
base : ce qui convient (+) ou gêne (-) : compacte, etalee, da_bord, da_centre, hdv_bord, hdv_centre
Dans les textes, {zap} = nombre de sorts de foudre par défense aérienne, calculé par l'appli.
"""
P = {}


def plan(cle, nom, type_, diff, modes, base, quand, eviter, *etapes):
    P[cle] = dict(nom=nom, type=type_, diff=diff, modes=modes, base=base, quand=quand,
                  eviter=eviter, etapes=[list(e) for e in etapes])


ENTONNOIR = ("Entonnoir", "Nettoie les bâtiments extérieurs des deux côtés de ton entrée. Attends qu'ils soient tombés avant d'envoyer l'armée.")

plan("barbares", "Vague de barbares", "sol", 1, "b", "+etalee", "Tes toutes premières attaques.", "Tout poser au même endroit, à portée d'un mortier.",
     ("Repérage", "Trouve le côté où il y a le moins de canons."),
     ("Test", "Pose 3 barbares pour voir quelles défenses tirent."),
     ("Assaut", "Déploie le reste en ligne large, pas en paquet, face au canon le plus proche."))
plan("geants_archeres", "Géants et archères", "sol", 1, "gb", "+compacte", "L'attaque de base : les géants encaissent, les archères tirent.", "Envoyer les archères avant que les géants soient ciblés.",
     ("Repérage", "Repère le mortier et la tour d'archères. Entre du côté qui en est le plus proche."),
     ("Tanks", "Pose tous les géants ensemble : ils foncent sur les défenses."),
     ("Murs", "Si tu as des sapeurs, envoie-les juste après, au même endroit."),
     ("Tir", "Étale les archères en ligne derrière les géants."),
     ("Finition", "Garde 5 archères pour les bâtiments isolés dans les coins."))
plan("ballons", "Ballons et archères", "air", 1, "gb", "+da_bord -da_centre", "Quand la défense aérienne est accessible.", "Envoyer tous les ballons avant que la défense aérienne soit détruite.",
     ("Repérage", "Trouve la défense aérienne : c'est la seule vraie menace."),
     ("Château", "Attire les troupes de château avec un barbare et élimine-les aux archères."),
     ("Défense aérienne", "Lance 6 ballons du côté le plus proche d'elle."),
     ("Tours", "Une fois qu'elle est tombée, envoie le reste sur les tours d'archères."),
     ("Finition", "Archères tout autour pour le nettoyage."))
plan("geants_sorciers", "Géants, sorciers et ballons", "sol", 1, "gb", "+da_bord", "Attaque mixte quand les ballons seuls ne passent plus.", "Regrouper les sorciers : un mortier les efface d'un tir.",
     ("Château", "Attire et élimine les troupes de château. Tes foudres peuvent aider."),
     ("Percée", "Géants puis sapeurs du côté de la défense aérienne."),
     ("Tir", "Sorciers en ligne derrière les géants jusqu'à la défense aérienne."),
     ("Ballons", "Dès qu'elle est tombée, ballons depuis le côté opposé."),
     ("Finition", "Archères sur les bâtiments restants."))
plan("geants_soin", "Géants soignés", "sol", 1, "gb", "+compacte", "Poussée au sol sûre à l'HDV 6.", "Lancer le soin avant que les géants soient blessés.",
     ("Château", "Attire les troupes de château et élimine-les aux archères et sorciers."),
     ENTONNOIR,
     ("Percée", "Géants devant, sapeurs juste après pour ouvrir deux compartiments."),
     ("Tir", "Sorciers derrière les géants, en ligne."),
     ("Soin", "Premier soin quand les géants arrivent sous les mortiers et tours de sorciers. Le second un peu plus loin sur leur trajet."),
     ("Finition", "Archères sur les bâtiments isolés."))
plan("barch", "Barbares, archères et gobelins", "sol", 1, "b", "+etalee", "Butin facile : collecteurs et réservoirs au bord du village.", "Viser les étoiles. Ici seul le butin compte, passe au village suivant dès qu'il est pris.",
     ("Choix", "Cherche un village avec des collecteurs pleins près du bord. Sinon, « Suivant »."),
     ("Devant", "Petits groupes de barbares devant chaque collecteur."),
     ("Derrière", "Archères juste derrière chaque groupe."),
     ("Gobelins", "Gobelins droit sur les réservoirs dès que les défenses sont occupées."))
plan("gobelins", "Gobelins furtifs", "sol", 1, "b", "+hdv_bord", "Farmer vite : les gobelins furtifs sont invisibles les premières secondes.", "Les poser trop loin de la cible : l'invisibilité ne dure que quelques secondes.",
     ("Choix", "Cherche un village avec réservoirs ou collecteurs pleins, accessibles depuis le bord."),
     ("Collecteurs", "3 ou 4 gobelins furtifs par collecteur ou réservoir extérieur."),
     ("Ouverture", "Séisme, sapeurs ou saut pour ouvrir le compartiment des réservoirs."),
     ("Réservoirs", "Envoie 10 à 15 gobelins d'un coup dans l'ouverture, avec une rage."),
     ("HDV", "S'il est près du bord, 8 gobelins furtifs dessus : l'étoile donne le bonus de victoire."))
plan("zap_dragons", "Dragons et foudre", "air", 1, "gc", "+da_bord +etalee -da_centre", "Quand deux défenses aériennes sont proches de ton entrée. L'attaque la plus simple.", "Étaler les dragons sur tout un côté : ils tournent autour du village.",
     ("Repérage", "Regarde vers où souffle le propulseur d'air et attaque dans son dos."),
     ("Foudre", "Détruis les défenses aériennes gênantes. À ton niveau : {zap} foudres par défense aérienne, moins si tu ajoutes un séisme."),
     ("Entonnoir", "Un dragon ou un héros à chaque coin de ton entrée. Attends que les bords soient propres."),
     ("Dragons", "Tous les dragons en ligne serrée entre les deux coins."),
     ("Ballons", "Ballons derrière les dragons, engin de siège au milieu s'il y en a un."),
     ("Cœur", "Rage et pouvoirs des héros quand l'armée atteint l'HDV. Garde le gel pour la défense qui fait le plus mal."))
plan("cochons", "Cochons soignés", "sol", 2, "gc", "+etalee", "Quand les défenses forment un anneau facile à suivre.", "Oublier les bombes géantes : deux ensemble effacent les cochons. Teste le trajet.",
     ("Château", "Attire et élimine les troupes de château. Le poison aide beaucoup."),
     ("Entrée", "Tanks et héros détruisent un côté, avec les sorciers en soutien."),
     ("Test", "2 ou 3 cochons en éclaireurs là où tu soupçonnes des bombes géantes."),
     ("Cochons", "Déploie-les en ligne depuis le côté déjà ouvert."),
     ("Soins", "Pose chaque soin un peu en avant du groupe, surtout près des tours de sorciers."),
     ("Finition", "Sorciers et archères sur les bâtiments restants."))
plan("gowipe", "Golems, sorciers et P.E.K.K.A", "sol", 2, "gc", "+compacte +hdv_centre", "Percer un village compact jusqu'à l'HDV.", "Lâcher les P.E.K.K.A avant que l'entonnoir soit fait : ils partent sur les côtés.",
     ("Tanks", "Un golem de chaque côté de l'entrée."),
     ("Entonnoir", "4 sorciers derrière chaque golem pour nettoyer les bords."),
     ("Murs", "Sapeurs par petits groupes sur le compartiment d'entrée."),
     ("Cœur", "P.E.K.K.A et héros au centre, le reste des sorciers derrière."),
     ("Sorts", "Rage à l'entrée du cœur, soin sous les tours de sorciers, poison sur le château."))
plan("witch_slap", "Golems et sorcières", "sol", 1, "gc", "+etalee", "Très régulier : les squelettes noient les défenses.", "Entrer par un angle : prends un côté plat et large.",
     ("Repérage", "Choisis un côté plat, loin des tours de sorciers regroupées."),
     ("Tanks", "Golems en ligne, bien espacés sur toute la largeur."),
     ("Sorcières", "Une sorcière toutes les deux cases derrière les golems."),
     ("Murs", "Sapeurs au centre, puis sorts de saut vers le cœur."),
     ("Héros", "Héros et château derrière le groupe central."),
     ("Sorts", "Rage et soin au cœur, gel sur la défense de zone la plus dangereuse."))
plan("zap_sorcieres", "Sorcières et foudre", "sol", 1, "gc", "+etalee", "Quand les tours de l'enfer à cibles multiples te bloquent.", "Garder les foudres pour plus tard : elles ouvrent l'attaque.",
     ("Foudre", "Détruis une ou deux tours de l'enfer à cibles multiples avec foudres et séismes."),
     ("Tanks", "Golems espacés sur un côté plat."),
     ("Sorcières", "Sorcières en ligne derrière. Elles créent l'entonnoir toutes seules."),
     ("Cœur", "Super sapeurs, héros et engin de siège au centre, vers l'aigle artilleur."),
     ("Gardien", "Pouvoir du grand gardien dès que l'aigle artilleur tire sur le groupe."),
     ("Poison", "Poison sur les troupes de château regroupées."))
plan("hybride", "Reine et hybride cochons-mineurs", "sol", 3, "g", "+hdv_bord +da_bord", "Quand la reine peut atteindre l'HDV ou une tour de l'enfer depuis un bord.", "Lancer l'hybride avant d'avoir tué les troupes de château.",
     ("Éclaireur", "Un ballon devant la reine pour déclencher les mines aériennes."),
     ("Reine", "Reine et guérisseuses vers l'HDV ou une tour de l'enfer à cible unique. Ouvre avec un sapeur."),
     ("Château", "Poison sur les troupes de château et laisse la reine finir."),
     ("Danger", "Si une tour de l'enfer la verrouille : rage, puis gel."),
     ("Autre côté", "Roi et engin de siège sur le bord opposé pour fermer l'entonnoir."),
     ("Hybride", "Mineurs et cochons en ligne, tous ensemble mais pas sur un seul point."),
     ("Soins", "Premier soin à la première zone dangereuse, puis pouvoir du gardien, puis second soin."))
plan("electro", "Électro-dragons", "air", 1, "gc", "+compacte +da_centre", "L'attaque qui pardonne le plus, même sur un village inconnu.", "Les étaler : lents, ils finissent à court de temps.",
     ("Entonnoir", "Reine d'un côté, engin de siège ou bébé dragon de l'autre."),
     ("Dragons", "Tous les électro-dragons au milieu, serrés entre les deux bords."),
     ("Rage tôt", "Première rage dès l'entrée, avec les ballons derrière."),
     ("Cœur", "Pouvoir du gardien et du prince en arrivant à l'HDV."),
     ("Gel", "Gel sur les défenses aériennes et tours de l'enfer que les dragons n'atteignent pas encore."),
     ("Finition", "Championne ou derniers ballons sur le côté le plus faible."))
plan("dragbat", "Dragons et chauves-souris", "air", 3, "gc", "+compacte", "Quand les défenses de zone sont au cœur du village.", "Lancer les chauves-souris quand une tour de sorciers est encore debout sur leur trajet.",
     ("Entonnoir", "Un dragon et un héros à chaque coin."),
     ("Dragons", "Dragons en ligne droit vers le cœur, engin de siège au milieu."),
     ("Objectif", "Leur mission : tours de sorciers et tours de l'enfer à cibles multiples."),
     ("Chauves-souris", "Lance les sorts un par un depuis l'extérieur, du côté encore debout."),
     ("Gel", "Gèle chaque tour de sorciers ou de l'enfer quand les chauves-souris arrivent dessus."))
plan("sui_lalo", "Sacrifice puis ballons", "air", 3, "gc", "+da_bord", "Quand un coin contient l'aigle artilleur, une tour de l'enfer et des défenses aériennes.", "Un sacrifice trop court qui n'atteint ni l'aigle ni une tour de l'enfer.",
     ("Coin", "Choisis le coin le plus chargé en défenses clés."),
     ("Tanks", "Golem et golem de glace d'abord."),
     ("Héros", "Roi, reine et engin de siège derrière : aigle artilleur, tour de l'enfer, défenses aériennes."),
     ("Protection", "Sort squelettique si une tour de l'enfer à cible unique verrouille un héros."),
     ("Ballons", "Molosses puis ballons groupés, en suivant le L qui reste autour du village."),
     ("Rythme", "Précipitation devant les ballons, gel sur les défenses de zone, grimoire du gardien à l'HDV."))
plan("feu_sorcieres", "Boule de feu et super sorcières", "sol", 2, "gc", "+compacte +hdv_centre", "Village compact avec plusieurs défenses collées les unes aux autres.", "Tirer la boule de feu sur une défense isolée.",
     ("Cible", "Choisis un groupe de défenses serrées atteignable par le gardien."),
     ("Boule de feu", "Le tir part sur la défense la plus proche : rends invisibles celles que tu ne veux pas toucher, puis pouvoir du gardien."),
     ("Séismes", "Achève la zone avec les séismes."),
     ("Entonnoir", "Reine et engin de siège de l'autre côté."),
     ("Sorcières", "Super sorcières, golem de glace et guérisseuses dans l'ouverture."),
     ("Saut tardif", "Saut seulement au mur intérieur, puis rage dans le cœur."),
     ("Finition", "Roi puis championne pour nettoyer l'arrière. Surveille le temps."))
plan("pekka", "P.E.K.K.A et boulistes", "sol", 2, "gc", "+compacte +hdv_centre", "Traverser le centre en ligne droite.", "Sauter la marche du gardien : les P.E.K.K.A partent vers l'extérieur.",
     ("Gardien", "Fais marcher le gardien le long d'un côté. Squelettes sur les tours de l'enfer."),
     ("Autre côté", "Reine et caserne de siège sur le bord opposé."),
     ("Assaut", "Golem de glace, P.E.K.K.A, boulistes, guérisseuses et roi au centre."),
     ("Cœur", "Saut puis rage, et grimoire du gardien au pic de dégâts."),
     ("Finition", "Championne tard, sur les compartiments latéraux."))
plan("cr_dragons", "Championne puis dragons", "air", 2, "gc", "+etalee +da_bord -da_centre", "Quand un côté permet à la championne d'aller vers l'intérieur.", "La faire tourner sur le bord : son trajet décide de toute l'attaque.",
     ("Côté", "Trouve le coin qui la pousse vers l'HDV et les défenses aériennes."),
     ("Championne", "Pose-la et utilise tout de suite son pouvoir."),
     ("Invisibilité", "Une invisibilité toutes les 4 secondes sur la défense qu'elle attaque, jamais devant elle. Avec le renard spirituel, toutes les 10 secondes suffisent."),
     ("Guidage", "Ballons à propulsion à côté d'elle pour corriger sa route."),
     ("Second bord", "Reine ou duc de l'autre côté. Laisse le duc seul : un allié volant à moins de 6 cases annule son bonus."),
     ("Dragons", "Dragons en ligne avec gardien et engin de siège."),
     ("Cœur", "Grimoire éternel à l'HDV, orbe sombre du prince à l'arrière."))
plan("feu_titans", "Boule de feu et électro-titanides", "sol", 1, "gc", "+compacte +hdv_centre", "La plus indulgente de l'HDV 14, bonne première armée à apprendre.", "Étaler les titanides sur le bord : elles entrent ensemble.",
     ("Entonnoir", "Gardien d'un côté, reine et caserne de siège de l'autre."),
     ("Boule de feu", "Sur une tour de l'enfer, l'aigle artilleur ou un compartiment du cœur."),
     ("Titanides", "Titanides, guérisseuses et golem de glace ensemble, droit au centre."),
     ("Murs", "Super sapeurs puis saut devant elles."),
     ("Cœur", "Rage au cœur, roi et championne sur les côtés."))
plan("yetis", "Super yétis en force", "sol", 2, "gc", "+compacte +hdv_centre", "HDV dans un cœur dense, atteignable en ligne droite.", "Envoyer les yétis avant que les deux bords soient propres.",
     ("Premier bord", "Gardien ou duc sur un côté, avec le bébé dragon."),
     ("Second bord", "Reine de l'autre côté, pouvoir utilisé tôt sur une défense clé."),
     ("Assaut", "Super yétis et engin de siège au milieu, guérisseuses derrière."),
     ("Murs", "Bottes sismiques du roi et saut pour garder le groupe serré."),
     ("Cœur", "Rage, puis grimoire du gardien quand les dégâts sont au maximum."),
     ("Finition", "Dernier héros et sorts restants sur l'arrière."))
plan("cr_racines", "Championne puis cavalières sylvestres", "sol", 3, "gc", "+compacte +etalee", "Passe-partout : fonctionne sur la plupart des villages.", "La rappeler trop tard : morte, elle ne nettoie plus rien.",
     ("Championne", "Pose-la du côté qui la pousse vers l'intérieur, pouvoir immédiat."),
     ("Invisibilité", "Toutes les 4 secondes environ. Ballons à propulsion pour la guider."),
     ("Rappel", "Sort de rappel quand l'entonnoir est fait ou les invisibilités finies."),
     ("Assaut", "Golem de glace, cavalières, valkyries, gardien, championne et engin de siège."),
     ("Second bord", "Roi et reine à l'opposé, flèche géante tôt."),
     ("Floraison", "Première floraison pour diriger l'armée, la seconde sur l'arrière."),
     ("HDV", "Garde le grimoire éternel pour le poison de l'HDV."))
plan("reine_boulistes", "Reine puis super boulistes", "sol", 3, "g", "+compacte +hdv_bord", "HDV et château proches d'un même bord.", "Un trajet de reine qui rate l'HDV ou le château.",
     ("Reine", "Reine et 5 guérisseuses du côté le plus proche de l'HDV et du château."),
     ("Château", "Poison sur les troupes, golem de glace devant elle."),
     ("Danger", "Tour de l'enfer sur les guérisseuses : invisibilité immédiate."),
     ("Rappel", "Entonnoir ouvert ? Rappelle la reine."),
     ("Assaut", "Golem de glace, super boulistes, gardien et reine ensemble. Roi et championne en face."),
     ("Cœur", "Rage et pouvoir du gardien au même moment, totems près du monolithe."))
plan("jetpack_dragons", "Duc jetpack et chevaucheurs de dragon", "air", 3, "gc", "+da_bord +etalee", "Deux groupes de défenses serrées à effacer au début.", "Déclencher le jetpack trop tôt : attends que le duc soit collé à la cible.",
     ("Duc", "Pose-le seul d'un côté. La méduse le pousse vers les défenses."),
     ("Jetpack", "Un séisme sur le groupe visé, puis son pouvoir quand il est tout près."),
     ("Foudre", "Les deux autres séismes et les 3 foudres sur la ligne suivante."),
     ("Championne", "De l'autre côté pour élargir l'entonnoir."),
     ("Assaut", "Chevaucheurs, dragons de l'enfer, gardien, prince et fourgon céleste."),
     ("Cœur", "Gel sur l'aigle artilleur, pouvoir du gardien pour l'HDV, floraison s'il est inatteignable."))
plan("feu_ruines", "Boule de feu et sorcières des ruines", "sol", 2, "gc", "+compacte", "Un groupe de défenses à portée du gardien, et des bâtiments serrés.", "Mettre les sorcières devant : chacune qui meurt emporte ses futurs chevaliers.",
     ("Boule de feu", "Gardien et une seule sorcière d'un côté. Invisibilité sur les défenses à épargner, pouvoir, puis séismes."),
     ("Ouverture", "Golem de glace, reine et super sapeur."),
     ("Sorcières", "Toutes les sorcières des ruines et les guérisseuses derrière les tanks."),
     ("Championne", "Son pouvoir sur les défenses pour creuser l'entonnoir."),
     ("Cœur", "Pouvoir du roi, rage, puis pouvoir de la reine. Totems un par un."),
     ("Fin", "Dernières invisibilités sur l'armée, les chevaliers encaissent."))
plan("feu_yetis", "Boule de feu et super yétis", "sol", 2, "gc", "+compacte +hdv_centre", "Cœur compact. Supporte bien les petites erreurs.", "Saut trop tôt : garde-le pour le mur qui bloque l'accès au cœur.",
     ("Boule de feu", "Gardien vers les défenses serrées, invisibilité sur les plus proches à épargner, pouvoir, puis séismes."),
     ("Entonnoir", "Bébé dragon d'un côté, reine de l'autre."),
     ("Assaut", "Golem de glace, super yétis, guérisseuses et roi dans l'ouverture."),
     ("Cœur", "Saut pour guider, rage au plus fort des dégâts, totems un par un."),
     ("Monolithe", "Sort squelettique dessus si tu l'as."),
     ("Finition", "Championne quand l'armée est au milieu."))
plan("duc_boulistes", "Duc puis super boulistes", "sol", 2, "gc", "+compacte -da_bord", "Village compact ou conçu contre l'aérien.", "Poser un volant près du duc : à moins de 6 cases, il perd son bonus de dégâts.",
     ("Duc", "Pose-le dans un coin, seul, loin de l'HDV et du château."),
     ("Invisibilité", "Toutes les 10 secondes tant que le renard vit, toutes les 4 secondes ensuite."),
     ("Attends", "Laisse-le nettoyer tout son côté avant d'engager l'armée."),
     ("Assaut", "Golems de glace, super boulistes, guérisseuses, gardien. Super sapeur sur le premier mur."),
     ("Second bord", "Reine et autre héros à l'opposé."),
     ("Cœur", "Première rage avec le pouvoir du gardien, la seconde plus loin."),
     ("Résurrection", "Ranime le duc quand l'armée l'a rejoint. Gel sur le monolithe."))
plan("cyclopes", "Gardien puis cyclopes", "sol", 1, "gc", "+compacte +da_centre", "Trois étoiles régulières, sur tout type de défenses.", "Envoyer les cyclopes avant le golem de glace.",
     ("Éclaireur", "Un ballon devant pour repérer les pièges."),
     ("Gardien", "Gardien et fournaises sur un bord qui mène au cœur."),
     ("Assaut", "Golem de glace, tous les cyclopes et guérisseuses, lance-bûches juste derrière."),
     ("Côtés", "Roi à l'extérieur, championne tôt avec son pouvoir."),
     ("Totems", "Un totem à la fois, sur la défense qui fait le plus mal."),
     ("Cœur", "Rage au cœur, gel sur l'artillerie de l'enfer, squelettes sur le monolithe."))
plan("duc_hydre", "Duc puis chevaucheurs de dragon", "air", 2, "gc", "+da_bord +etalee -da_centre", "Quand le duc peut vider un côté et la reine toucher les défenses aériennes de l'autre.", "Lâcher l'armée volante trop près du duc : il perd son bonus.",
     ("Duc", "Pose-le dans un coin, loin des héros ennemis et du château."),
     ("Invisibilité", "Toutes les 10 secondes avec le renard, toutes les 4 secondes sans. Couvre les deux."),
     ("Reine", "Dans le coin opposé, flèche géante tôt sur les défenses aériennes."),
     ("Assaut", "Tank volant d'abord si tu en as un, puis chevaucheurs, dragons de l'enfer, gardien, prince et fourgon."),
     ("Cœur", "Pouvoir du gardien au cœur, celui du prince juste après. Totems sur les héros ennemis."),
     ("Résurrection", "Ranime le duc vers l'arrière et finis aux ballons à propulsion."))
plan("jetpack_cyclopes", "Duc jetpack et cyclopes", "sol", 3, "g", "+compacte", "Un groupe serré à effacer avec 3 foudres et le jetpack.", "Rater la cible de départ : tout le plan en dépend.",
     ("Duc", "Vers le groupe visé. Quand il est collé : un séisme, puis son pouvoir."),
     ("Foudre", "Second séisme et 3 foudres sur la ligne suivante."),
     ("Assaut", "Golem de glace, puis tous les cyclopes et guérisseuses."),
     ("Côtés", "Championne près de l'armée, reine à l'opposé avec son pouvoir."),
     ("Murs", "Super sapeur sur le premier compartiment, lance-bûches vers l'HDV."),
     ("Floraison", "Pour resserrer le passage et garder les cyclopes groupés."),
     ("Fin", "Ranime le duc au niveau de l'armée. Gel et totems sur le gardien de l'HDV."))
plan("cr_meteores", "Championne puis golems météoriques", "sol", 3, "g", "+compacte +hdv_centre", "Cœur très défendu où il faut des tanks solides.", "Arriver à la tour de la vengeance sans sort : elle est plus forte en fin d'attaque.",
     ("Championne", "Dans un coin, invisibilité toutes les 10 secondes avec le renard, toutes les 4 secondes sans."),
     ("Rappel", "Rappelle-la quand l'entonnoir est fait."),
     ("Assaut", "Golem de glace, golems météoriques, guérisseuses, gardien, lance-troupes et championne."),
     ("Second bord", "Roi et reine dans le coin opposé, super sapeur."),
     ("Cœur", "Pouvoir du gardien avec la rage, totems sur les héros ennemis."),
     ("Arrière", "Floraison pour choisir le passage, gel sur la tour de la vengeance."))
plan("brigade_pekka", "Reine et brigades P.E.K.K.A titanide", "sol", 2, "gc", "+compacte +hdv_bord", "L'armée la plus recommandée à l'HDV 19 pour l'instant.", "Sort héroïque et torche héroïque en même temps : leurs effets ne se cumulent pas.",
     ("Repérage", "Repère les 2 tours épineuses (elles renvoient les coups) et les 2 tours d'artifices."),
     ("Reine", "Reine et brigade de guérisseuses sur un bord, brigade de sapeurs pour ouvrir."),
     ("Second bord", "Catapulte d'esprits ou caserne de siège à l'opposé, avec le duc."),
     ("Brigades", "Brigades P.E.K.K.A titanide derrière la reine, une par une, avec roi et gardien."),
     ("Sort héroïque", "À l'entrée du cœur : l'armée traverse les murs."),
     ("Torche", "Pouvoir du gardien quand le sort héroïque est terminé, puis les rages."),
     ("Guérisseuses", "Garde-les loin des tours d'artifices, leurs étincelles partent derrière la cible."))
plan("brigade_dragons", "Brigades de dragons", "air", 2, "gc", "+da_bord +etalee -da_centre", "Défenses aériennes près du bord. Attention, il y en a 5 à l'HDV 19.", "Geler une défense que tes dragons vont détruire : gèle celle qu'ils n'atteignent pas.",
     ("Repérage", "Compte les 5 défenses aériennes, choisis le côté où tu peux en retirer deux."),
     ("Reine", "Flèche géante sur défense aérienne et propulseur alignés."),
     ("Duc", "Depuis l'autre côté, jetpack sur une ou deux défenses aériennes. Championne en soutien."),
     ("Floraison", "Sur la zone d'entrée : l'armée doit arriver juste quand elle se termine."),
     ("Dragons", "Brigades et dragons en ligne, fourgon céleste et gardien derrière."),
     ("Seconde moitié", "Rage et gels pour l'autre moitié du village."))
plan("brigade_golems", "Brigades golems et sorcières", "sol", 3, "gc", "+etalee", "Quand les défenses de zone sont à portée de ta boule de feu.", "Envoyer un golem sur une tour épineuse : elle renvoie jusqu'à 9 % de ses points de vie à chaque coup.",
     ("Boule de feu", "Gardien et duc jetpack effacent une zone avant tout déploiement."),
     ("Séismes", "3 séismes pour une tour d'artifices, le 4e sur l'HDV ou une autre défense."),
     ("Brigades", "Les 4 brigades espacées sur tout un côté."),
     ("Soutien", "Reine, championne, guérisseuses et lance-troupes derrière."),
     ("Cœur", "Sort héroïque pour passer les murs, puis rage."),
     ("Zone", "Flocon de givre ou gel sur les défenses de zone qui restent."))
