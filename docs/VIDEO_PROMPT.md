# Prompt — vidéo de présentation Frost en motion design

À coller tel quel dans une session Claude Code ouverte à la racine de ce repo, sur le MacBook Pro.

---

Tu vas produire **une vidéo de présentation en motion design** du produit **Frost**, rendue en local sur ce MacBook Pro, en un fichier `video/out/frost-demo.mp4`. Travaille seul jusqu'au fichier final : ne me pose pas de question, prends la décision la plus simple à chaque doute et note-la à la fin.

## 0. Avant toute chose

1. Charge le skill `motion-design` et lis-le **en entier**, y compris ses dossiers `director/` (philosophie, cadre de décision, structure narrative, chorégraphie, principes Disney, émotion, personnalité du mouvement, adaptation au contexte), `patterns/` (entrées et sorties, multi-éléments, retours d'état, mouvement ambiant continu) et `reference/`. Applique sa liste de contrôle en 8 étapes à **chaque scène** et écris tes choix (émotion visée, personnalité, propriété principale, durée, famille de courbe) en commentaire au-dessus de la scène. Si d'autres skills de motion, de vidéo ou de design sont installés sur cette machine, charge-les aussi et sers-t'en.
2. Lis `README.md` (le produit, le parcours), `docs/CLAIMS.md` (les seuls chiffres autorisés) et `packages/ui/theme.ts` (les couleurs).
3. Regarde le produit en vrai : https://kaoly-hack.vercel.app (aucune connexion). Écrans : `/` (accueil), `/call` (appeler Kelvin), `/bureau` (Console du bureau), `/map` (carte du jour), `/labo` (Brain), `/ceo` (Cockpit du dirigeant), `/terrain` (application du technicien, format téléphone).

## 1. Le produit, pour que tu racontes la bonne histoire

Brévane est une entreprise fictive de dépannage en froid commercial et cuisine professionnelle, avec deux agences : Paris, déjà outillée, et Lyon, encore au papier. Frost lui donne **une seule mémoire pour les deux agences**.

Le parcours, dans l'ordre où la vidéo le montre :

1. Un restaurateur appelle. **Kelvin**, l'assistant vocal, décroche, comprend la panne, pose la question qui manque (« laquelle des deux chambres froides ? »), trouve la cause probable et propose un créneau avec un technicien.
2. Le bureau voit la demande dans la **Console** et l'approuve d'un geste. Rien n'est planifié sans un humain.
3. La **carte** montre les interventions du jour à Paris et à Lyon.
4. Le technicien ouvre son **application** : il voit la dernière visite sur la machine, filme la réparation, envoie.
5. Le **Brain** répond aux questions de l'entreprise à partir de ses propres écrits, avec les sources, et dit « je ne sais pas » quand il n'a pas de source.
6. Le **Cockpit** montre au dirigeant où part l'argent, agence par agence.
7. Chaque panne confirmée réentraîne le modèle de diagnostic.

Phrase d'accroche du produit (en anglais, c'est la langue de l'interface et de la vidéo) : **« One memory for Paris and Lyon. »**

## 2. Règles qui ne se discutent pas

- **Les écrans montrés sont de vraies captures de la production**, jamais une interface redessinée ou inventée. Capture-les toi-même avec Playwright (Chromium), en 1920 × 1080 à l'échelle 2, après avoir attendu la fin du chargement des données et de la carte ; pour `/terrain`, une fenêtre de téléphone de 390 × 844 à l'échelle 3. Pour les moments animés (bascule Paris office → Lyon office, question posée au Brain et réponse qui arrive avec ses sources), enregistre une vraie séquence vidéo avec Playwright. Range tout dans `video/captures/`. Tu peux ensuite recadrer, zoomer, incliner, masquer, mettre en profondeur : le contenu de l'écran, lui, ne se retouche pas.
- **Ne clique sur aucun bouton qui écrit en base** pendant les captures : ni Approve, ni Reject, ni Retrain, ni l'envoi d'un rapport dans l'application terrain, ni le démarrage d'un appel. Lecture seule ; poser une question au Brain est permis.
- **Aucun chiffre hors de la liste du paragraphe 3.** Pas d'arrondi flatteur, pas de « jusqu'à », pas de pourcentage inventé, pas de promesse de gain.
- **Ne montre pas** : WhatsApp, des lunettes connectées, un téléphone réel filmé, des visages photoréalistes, des logos de clients, de faux témoignages, de faux journaux d'exécution, de fausses barres de chargement.
- Les noms de clients visibles dans les captures viennent d'un jeu de données fictif : ils peuvent rester à l'écran, ne les mets pas en avant.
- Aucun code technique à l'écran (pas d'identifiant d'intervention, pas de code panne, pas de nom de table).
- Aucun secret, aucune clé, aucun fichier `.env` dans les captures ni dans le dossier `video/`.
- Aucune musique ni image sous droits. Pas de téléchargement de morceau. Voir le paragraphe 7 pour le son.

## 3. Les seuls chiffres autorisés (tous vérifiés dans `docs/CLAIMS.md` ou vus en production)

- **93,113** calls in two years · **13,795** never answered (15 %).
- **17,527** calls were only « where is my technician? ».
- Job → invoice : **3 days** in Paris, **15 days** in Lyon.
- Margin on service work : **48 %** in Paris, **29 %** in Lyon.
- **2,874** of **12,942** Lyon job sheets cannot be attributed to a technician.
- **54,085** texts from the company indexed in the Brain.
- Diagnosis model : **83.4 %** right on **1,163** jobs it had never seen.
- Kelvin's phone number : **+1 201 875 1724**.
- Adresse du produit : **kaoly-hack.vercel.app**.

## 4. Direction artistique

- **Verre dépoli clair sur glace pastel.** Fond : `design/assets/frost-backdrop-pastel.jpg` (variante `frost-backdrop-pastel-alt.jpg`), et pour l'ouverture et la fin `design/assets/frost-glacier-sans-logo-4K.png`. Le fond bouge toujours un peu : dérive lente, léger parallaxe, jamais figé.
- **Panneaux de verre** : blanc à 55 %, flou d'arrière-plan 24 px, liseré blanc 1 px, coins 28 px, ombre très douce et large. Les captures d'écran vivent dans ces panneaux, comme des fenêtres posées sur la glace.
- **Couleurs** (reprises de `packages/ui/theme.ts`) : encre `#0c0c0d`, gris `#76777d`, vert `#a3d385` (ce qui vit, ce qui avance), pêche `#fbd2b4`, bleu glace `#eaf4fe`, disque noir `#353434`, rouge d'alerte `#dd2d37` réservé à la scène du problème. Rien d'autre : pas de violet, pas de néon, pas de dégradé arc-en-ciel.
- **Typographie : Urbanist uniquement**, graisses 300, 400 et 500, jamais de gras. Installe-la en local dans le projet vidéo (paquet `@fontsource/urbanist`). Grands chiffres en 300, très grands, interlettrage serré ; légendes en 400. Une idée par plan, **six mots au plus** à l'écran en même temps, tout en anglais.
- **Logo** : `design/assets/logo/frost-logo-ink.svg` et `frost-symbol-ink.svg` (versions blanches à côté). Ne le redessine pas, ne le recolore pas.
- **Des graphiques plutôt que des nombres seuls** : jauges en arc de 270°, barres, anneaux, pistes fines, tracés qui se dessinent. Un chiffre arrive toujours avec la forme qui lui donne son sens, et il compte jusqu'à sa valeur.
- **Icônes** : traits simples, fins, une seule épaisseur. Aucun emoji.
- **Personnalité du mouvement : Premium, calme, précis.** Entrées en décélération longue, sorties courtes en accélération, ressorts très amortis, aucun rebond de dessin animé. Le flou et l'opacité accompagnent chaque déplacement. Décalages de 40 à 80 ms entre éléments d'un même groupe. Chaque coupe est motivée par un mouvement (le zoom d'un plan devient l'entrée du suivant, une forme se transforme en la suivante). Aucune coupe sèche sauf entre la scène 2 et la scène 3, où elle est voulue.
- Interdits de style : texte qui tape lettre à lettre partout, particules décoratives, reflets de lentille, fausses lignes de code qui défilent, maquettes de téléphone ou d'ordinateur photoréalistes (un simple cadre arrondi en verre suffit).

## 5. Déroulé — 75 secondes, 1920 × 1080, 60 images par seconde

Les durées sont des cibles ; garde le total entre 70 et 80 secondes.

**Scène 1 — Le téléphone sonne (0 → 6 s).** Fond glacier sombre et froid, presque immobile. Une icône de téléphone au trait pulse, des anneaux partent et s'éteignent, trois fois, personne ne décroche. Texte : « 93,113 calls in two years. » puis le compteur d'une seconde barre fine en rouge : « 13,795 never answered. » Émotion : tension retenue.

**Scène 2 — Deux agences, deux vitesses (6 → 17 s).** Écran coupé en deux colonnes de verre, « Paris » et « Lyon ». Trois comparaisons se succèdent, chacune en graphique qui se dessine : deux pistes de durée (« 3 days » contre « 15 days », sous-titre « Job to invoice »), deux jauges en arc (« 48 % » contre « 29 % », « Margin »), puis côté Lyon une pile de fiches papier dont une partie se grise : « 2,874 of 12,942 job sheets: no technician name. » La colonne Lyon est toujours en retard d'un temps sur celle de Paris : le retard se voit dans le mouvement lui-même.

**Scène 3 — Frost (17 → 22 s).** Coupe sèche vers le fond pastel lumineux. Le symbole se forme, le mot Frost le suit, puis « One memory for Paris and Lyon. » Respiration : c'est le seul plan presque vide du film.

**Scène 4 — Kelvin décroche (22 → 34 s).** Le téléphone de la scène 1 revient, cette fois il est pris à la première sonnerie : l'anneau devient une onde de voix verte. À côté, capture de `/call` dans un panneau de verre. Trois bulles sobres se suivent, texte exact : « My cold room won't go below 8 °C. » — « Which of your two cold rooms? » — « 8 to 10, with a technician. The office confirms. » Sous l'onde, le numéro : « +1 201 875 1724 ». Légende finale : « Kelvin answers every call. »

**Scène 5 — Le bureau approuve (34 → 42 s).** La dernière bulle glisse et devient une ligne dans la capture de `/bureau`. Zoom lent sur la demande et sur le bouton Approve, mis en valeur par un halo vert (un halo dessiné par-dessus, pas un clic réel). Légende : « One tap. A human decides. »

**Scène 6 — La carte (42 → 49 s).** Le panneau s'ouvre sur la capture de `/map` à Paris, léger déplacement latéral, puis la séquence enregistrée de la bascule vers Lyon office. Légende : « Today's jobs, both cities. »

**Scène 7 — Le technicien (49 → 56 s).** Un cadre de téléphone en verre monte du bas avec la capture de `/terrain`, la carte « Last visit » mise en avant, puis l'écran de prise de vue. Légende : « He sees the last visit. He films the fix. »

**Scène 8 — Le Brain (56 → 65 s).** Séquence enregistrée sur `/labo` avec le rôle CEO : la question « Pourquoi la marge de Lyon est plus basse ? » puis la réponse et ses trois sources. Les sources se détachent une à une du panneau et restent en orbite un instant. Compteur : « 54,085 company texts, indexed. » Puis une seconde ligne, plus discrète : « No source? It says: I don't know. »

**Scène 9 — Le Cockpit et l'apprentissage (65 → 71 s).** Capture de `/ceo` : les deux jauges de marge de la scène 2 réapparaissent, cette fois à l'intérieur du produit — c'est la boucle visuelle du film. Puis un anneau se remplit : « 83.4 % right on 1,163 unseen jobs. » Légende : « Every confirmed fault trains it. »

**Scène 10 — Fin (71 → 75 s).** Les panneaux se rangent, le fond glacier revient, clair cette fois. Logo, « One memory for Paris and Lyon. », puis « kaoly-hack.vercel.app » et « Call Kelvin: +1 201 875 1724 ». Tenue de deux secondes, fondu.

## 6. Fabrication

- Crée le projet dans `video/` (rien ailleurs dans le repo ; ne touche à aucun fichier existant). Utilise **Remotion** (React, TypeScript), une composition par scène plus une composition `FrostDemo` qui les enchaîne avec des transitions, sauf si un de tes skills impose un autre outil de rendu local : dans ce cas suis le skill.
- Un fichier `video/src/theme.ts` pour les couleurs, les courbes, les durées et les ressorts, réutilisé partout. Un composant par objet graphique (panneau de verre, jauge en arc, piste, anneau, compteur, bulle, cadre de téléphone, légende).
- Script de capture : `video/scripts/capture.ts` (Playwright), relançable, qui produit toutes les images et séquences du paragraphe 5 à partir de la production.
- Rendu final : H.264, 1920 × 1080, 60 i/s, qualité élevée (CRF 16 environ), accélération matérielle du Mac si disponible, dans `video/out/frost-demo.mp4`. Produis aussi `video/out/frost-demo-poster.png` (l'image de la scène 3).
- Ajoute `video/out/`, `video/captures/` et `video/node_modules/` à un `.gitignore` placé dans `video/`.

## 7. Son

Pas de voix off. Si tu peux fabriquer le son toi-même sans rien télécharger (synthèse dans le code : nappe douce, sonnerie de la scène 1, clic feutré à l'approbation, montée légère sur le logo), fais-le et mixe-le bas. Sinon rends la vidéo muette : elle doit se comprendre sans le son, grâce aux légendes.

## 8. Contrôle avant de me rendre la main

1. Extrais une image toutes les deux secondes et **regarde-les toutes** : texte lisible, rien de coupé, rien qui déborde, aucune capture vide ou encore en chargement, aucune carte grise, six mots au plus par plan, Urbanist partout, aucun gras.
2. Relis chaque chiffre à l'écran contre le paragraphe 3. Un chiffre absent de la liste se retire.
3. Vérifie la durée (70 à 80 s), la fluidité des transitions, et qu'aucun plan ne reste figé plus d'une seconde.
4. Corrige et rends à nouveau tant qu'un de ces points échoue.

Termine par : le chemin du fichier, sa durée et son poids, l'outil de rendu utilisé, les décisions que tu as prises seul, et ce que tu n'as pas pu vérifier.
