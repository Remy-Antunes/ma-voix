/*
 * Hiérarchie des phrases.
 *
 * Chaque liste contient 8 choix au plus : 4 à gauche, 4 à droite (accueil : 4 et 5).
 * Chaque geste garde une moitié : 8, puis 4, puis 2, puis 1.
 * Les 4 premiers de la liste vont à gauche, les 4 suivants à droite.
 *
 *   label    : texte court affiché (et lu à voix basse)
 *   say      : phrase complète prononcée
 *   children : sous-menu ; avec « say », la phrase est dite d'abord
 *   first    : dans ce cas, proposé tout de suite, en un seul geste
 *   icon     : nom du dessin (voir images.js)
 *   alert    : signal sonore, puis phrase répétée deux fois
 *   stay     : après la réponse, on revient à l'écran oui / non
 *   often    : souvent utilisé, donc placé sur un chemin plus court
 *   follow   : suite proposée après la phrase (voir FOLLOW)
 *   yesno    : ouvre l'écran oui / non
 *   spell    : ouvre l'épellation
 */
/* À augmenter dès que DEFAULT_MENU change : la tablette reprend alors le nouveau menu
 * et y remet les phrases ajoutées par la famille. Toute phrase supprimée va dans RETIRED. */
const MENU_VERSION = 15;

const DEFAULT_MENU = [
  // À gauche : ce dont il a besoin le plus souvent, au plus près.
  { label: 'Ma bouche', icon: 'bouche', often: true, children: [
    { label: 'Glaires', icon: 'glaires', say: "J'ai des glaires. Il faut me les enlever.", often: true, follow: 'mucus' },
    { label: 'Bouche sèche', icon: 'seche', say: "J'ai la bouche sèche. Il faut m'hydrater la bouche.", often: true, follow: 'care' },
    { label: "L'éponge", icon: 'eponge', say: "Je voudrais l'éponge, pour nettoyer ma bouche.", follow: 'care' },
    { label: 'Du papier', icon: 'papier', say: "J'ai besoin de papier pour ma bouche." },
  ] },

  // Dit « J'ai mal » tout de suite, puis propose « Plus de morphine » ou « Montrer où ».
  { label: "J'ai mal", icon: 'mal', say: "J'ai mal.", often: true, children: [
    { label: 'Plus de morphine', icon: 'antidouleur', say: "Je voudrais plus de morphine, s'il vous plaît.", alert: true, first: true },
    { label: 'Tête', icon: 'tete', say: "J'ai mal à la tête.", follow: 'pain' },
    { label: 'Cou', icon: 'cou', say: "J'ai mal au cou.", follow: 'pain' },
    { label: 'Dos', icon: 'dos', say: "J'ai mal au dos.", follow: 'pain' },
    { label: 'Ventre', icon: 'ventre', say: "J'ai mal au ventre.", follow: 'pain' },
    { label: 'Bouche ou gorge', icon: 'gorge', say: "J'ai mal à la bouche ou à la gorge.", follow: 'pain' },
    { label: 'Bras ou jambe', icon: 'membre', say: "J'ai mal au bras ou à la jambe. Montrez-moi lequel, je vous dirai.", follow: 'pain' },
    { label: 'Ailleurs', icon: 'ailleurs', say: "J'ai mal ailleurs. Montrez-moi les endroits un par un, je vous dirai.", follow: 'pain' },
    { label: 'Vertige', icon: 'vertige', say: 'La tête me tourne.' },
  ] },

  { label: 'Ma position', icon: 'position', children: [
    { label: 'Redresser', icon: 'redresser', say: 'Je voudrais redresser le dossier du lit.', often: true, follow: 'care' },
    { label: 'Abaisser', icon: 'abaisser', say: 'Je voudrais abaisser le dossier du lit.', often: true, follow: 'care' },
    { label: 'Lever les jambes', icon: 'jambes', say: "Je voudrais qu'on me lève les jambes.", follow: 'care' },
    { label: 'Me remonter', icon: 'remonter', say: "J'ai glissé. Je voudrais qu'on me remonte.", follow: 'care' },
    { label: "L'oreiller", icon: 'oreiller', say: 'Mon oreiller me gêne. Il faudrait le replacer.', follow: 'care' },
    { label: 'Dormir', icon: 'dormir', say: 'Je suis fatigué. Je voudrais dormir.' },
  ] },

  { label: 'Épeler un mot', icon: 'epeler', spell: true }, // aussi dans « Autre chose »

  // À droite : les thèmes.
  { label: 'Santé', icon: 'sante', often: true, children: [
    { label: 'Je respire mal', icon: 'respire', say: "J'ai du mal à respirer. Il faut m'aider tout de suite.", alert: true, often: true },
    { label: "Je m'étouffe", icon: 'etouffe', say: "Je m'étouffe. Il faut m'aider tout de suite.", alert: true, often: true },
    { label: 'Envie de vomir', icon: 'vomir', say: "J'ai envie de vomir.", alert: true },
    { label: 'Angoissé', icon: 'angoisse', say: 'Je suis angoissé.', children: [
      { label: "Plus d'anxiolytique", icon: 'calmant', say: "Je voudrais plus d'anxiolytique, s'il vous plaît.", alert: true, first: true },
      { label: 'Rassure-moi', icon: 'main', say: 'Reste près de moi et rassure-moi.' },
    ] },
    { label: 'Soulagé', icon: 'soulage', say: "Je suis soulagé. Je n'ai pas besoin de plus de médicament." },
    { label: 'Soignants', icon: 'soignants', children: [
      { label: "L'infirmière", icon: 'soignants', say: "Je voudrais voir l'infirmière." },
      { label: 'Le médecin', icon: 'medecin', say: 'Je voudrais parler au médecin.' },
      { label: 'Ça empire', icon: 'empire', say: "Je me sens moins bien que d'habitude. Il faut prévenir l'infirmière ou le médecin." },
      { label: 'Expliquez-moi', icon: 'expliquer', say: "Expliquez-moi ce qui se passe et ce que vous allez faire." },
      { label: 'Je ne veux pas', icon: 'refus', say: 'Je ne veux pas de ce soin maintenant.' },
      { label: 'Il arrive quand ?', icon: 'arrive', say: 'Il arrive quand ?' },
    ] },
  ] },

  { label: 'Toilette', icon: 'toilette', children: [
    { label: 'Crème', icon: 'creme', say: 'Ça me démange. Je voudrais de la crème. Demandez-moi où.', often: true, follow: 'care' },
    { label: 'Me gratter', icon: 'gratter', say: 'Ça me démange. Grattez-moi, et demandez-moi où.', follow: 'care' },
    { label: 'Mes yeux', icon: 'yeux', say: 'Mes yeux me gênent. Il faudrait les nettoyer ou les humidifier.', follow: 'care' },
    { label: 'Selles', icon: 'selles', say: "J'ai besoin d'être changé." },
    { label: 'Ça gêne en bas', icon: 'bas', say: 'Ça me gêne en bas. Il faut regarder.' },
    { label: 'Me laver', icon: 'laver', say: "Je voudrais qu'on me lave." },
    { label: 'Un massage', icon: 'massage', say: 'Un petit massage me ferait du bien.', follow: 'care' },
  ] },

  { label: 'Ma chambre', icon: 'chambre', children: [
    { label: 'Plus chaud', icon: 'chaud', say: "J'ai froid. Mettez la clim plus chaude." },
    { label: 'Moins chaud', icon: 'froid', say: "J'ai chaud. Mettez la clim moins chaude." },
    { label: 'Fenêtre, volets', icon: 'fenetre', children: [
      { label: 'La fenêtre', icon: 'fenetre', say: "Je voudrais qu'on ouvre la fenêtre, ou qu'on la ferme si elle est ouverte.", often: true },
      { label: 'Ouvrir les volets', icon: 'volets_ouverts', say: "Je voudrais qu'on ouvre les volets." },
      { label: 'Fermer les volets', icon: 'volets_fermes', say: "Je voudrais qu'on ferme les volets." },
    ] },
    { label: 'Film, musique', icon: 'film', children: [
      { label: 'Projecteur', icon: 'projecteur', say: "Je voudrais regarder quelque chose au vidéoprojecteur." },
      { label: 'Musique', icon: 'musique', say: 'Je voudrais écouter de la musique.' },
      { label: 'Des photos', icon: 'photos', say: 'Je voudrais voir des photos.' },
      { label: 'Éteindre', icon: 'eteindre', say: "Vous pouvez éteindre, s'il vous plaît." },
    ] },
    { label: 'Plus de lumière', icon: 'clair', say: 'Je voudrais plus de lumière.' },
    { label: 'Moins de lumière', icon: 'sombre', say: 'Je voudrais moins de lumière.' },
    { label: 'Plus de son', icon: 'son', say: 'Je voudrais un peu plus de son.' },
    { label: 'Moins de bruit', icon: 'calme', say: "Il y a trop de bruit. Parlez plus doucement, s'il vous plaît." },
  ] },

  { label: 'Mon humeur', icon: 'humeur', children: [
    { label: 'La flemme', icon: 'flemme', say: "J'ai la flemme." },
    { label: 'Motivé', icon: 'motive', say: 'Je suis motivé. On y va !' },
    { label: 'Heureux', icon: 'heureux', say: 'Je suis heureux.' },
    { label: 'Serein', icon: 'serein', say: 'Je me sens bien, je suis serein.' },
    { label: 'Triste', icon: 'triste', say: 'Je suis triste.' },
    { label: "J'ai peur", icon: 'peur', say: "J'ai peur." },
    { label: 'En colère', icon: 'colere', say: 'Je suis en colère.' },
    { label: 'Autre humeur', icon: 'autre', children: [
      { label: "J'en ai marre", icon: 'marre', say: "J'en ai marre." },
      { label: "Je m'ennuie", icon: 'ennui', say: "Je m'ennuie." },
      { label: 'Seul', icon: 'solitude', say: 'Je me sens seul.' },
      { label: 'Frustré', icon: 'frustre', say: 'Je suis frustré.' },
      { label: 'Amoureux', icon: 'amoureux', say: 'Je suis amoureux.' },
      { label: 'Fier', icon: 'fier', say: 'Je suis fier.' },
      { label: 'Envie de rire', icon: 'rire', say: "J'ai envie de rire." },
      { label: 'Ému', icon: 'emu', say: 'Je suis ému.' },
    ] },
  ] },

  { label: 'Famille, parler', icon: 'famille', children: [
    { label: "Je t'aime", icon: 'aime', say: "Je t'aime." },
    { label: 'Mariage', icon: 'mariage', children: [
      { label: 'Oui, je le veux', icon: 'oui_mariage', say: 'Oui, je le veux.', often: true },
      { label: 'Embrasse-moi', icon: 'bisou', say: 'Embrasse-moi.' },
      { label: "L'alliance", icon: 'alliance', say: "Mets-moi l'alliance, s'il te plaît." },
      { label: 'Tu es magnifique', icon: 'magnifique', say: 'Tu es magnifique.' },
      { label: 'Ma femme', icon: 'femme', say: "Je t'aime, ma femme." },
      { label: 'Plus beau jour', icon: 'jour', say: "C'est le plus beau jour de ma vie." },
      { label: 'Merci à tous', icon: 'merci', say: "Merci à tous d'être venus. Ça me touche beaucoup." },
      { label: 'Une pause', icon: 'pause', say: "J'ai besoin d'une petite pause. On reprend dans un moment." },
    ] },
    { label: 'Prends ma main', icon: 'main', say: 'Prends ma main.' },
    { label: 'Stop', icon: 'stop', say: "Stop. Arrêtez, s'il vous plaît.", alert: true },
    { label: 'Voir quelqu’un', icon: 'amis', often: true, children: [
      // Les prénoms s'ajoutent sur la tablette, par un lien privé : jamais ici.
      // Ordre étudié : Maman, Papa, frère et mamie en un geste de moins que la vidéo.
      { label: 'Ma copine', icon: 'copine', say: 'Je voudrais voir ma copine.', often: true },
      { label: 'Appel vidéo', icon: 'video', say: 'Je voudrais faire un appel vidéo. Proposez-moi des prénoms.' },
      { label: 'Tontons, tatas', icon: 'tontons', children: [
        { label: 'Tous ensemble', icon: 'tontons', say: 'Je voudrais voir mes tontons et mes tatas.' },
      ] },
      { label: 'Mon frère', icon: 'frere', say: 'Je voudrais voir mon frère.' },
      { label: 'Maman', icon: 'maman', say: 'Je voudrais voir maman.' },
      { label: 'Papa', icon: 'papa', say: 'Je voudrais voir papa.' },
      { label: 'Mamie', icon: 'mamie', say: 'Je voudrais voir mamie.' },
      { label: 'Cousins', icon: 'cousins', children: [
        { label: 'Tous mes cousins', icon: 'cousins', say: 'Je voudrais voir mes cousins.' },
      ] },
    ] },
    { label: 'Discuter', icon: 'discuter', say: "J'ai envie de parler avec vous." },
    { label: 'Reste avec moi', icon: 'reste', say: 'Reste avec moi.' },
    { label: 'Autre chose', icon: 'autre', children: [
      { label: 'Épeler un mot', icon: 'epeler', spell: true, often: true },
      { label: 'Important', icon: 'important', say: "J'ai quelque chose d'important à dire. Prenez le temps de m'écouter.", often: true },
      { label: "Merci d'être là", icon: 'merci', say: "Merci d'être là." },
      { label: 'Merci', icon: 'merci', say: 'Merci.' },
      { label: 'Je comprends', icon: 'comprends', say: 'Je comprends tout. Parlez-moi directement, et laissez-moi le temps de répondre.' },
      { label: 'Raconte-moi', icon: 'raconte', say: "Raconte-moi ta journée. J'aime t'écouter." },
      { label: 'Être seul', icon: 'seul', say: 'Je voudrais être seul un moment. Tout va bien.' },
    ] },
  ] },
];

/* Suites proposées en un seul geste après une phrase. */
const FOLLOW = {
  // Douleur : à quel point ?
  pain: [
    { label: 'Un peu', icon: 'peu', say: "C'est supportable." },
    { label: 'Très fort', icon: 'fort', say: "C'est très fort. Il me faut quelque chose contre la douleur.", alert: true },
  ],
  // Pendant un geste de l'aidant : le guider sans repasser par les menus.
  care: [
    { label: 'Encore', icon: 'encore', say: 'Encore un peu.', follow: 'care' },
    { label: "C'est bien", icon: 'oui', say: "Stop. C'est bien comme ça." },
  ],
  mucus: [
    { label: 'Il en reste', icon: 'glaires', say: 'Il en reste encore.', follow: 'mucus' },
    { label: "C'est dégagé", icon: 'oui', say: "C'est bon, c'est dégagé. Merci." },
  ],
};

/* Écran ouvert par l'aidant avec le bouton « Question oui / non ». */
const YES_NO = [
  { label: 'Oui', icon: 'oui', say: 'Oui.', stay: true },
  { label: 'Non', icon: 'non', say: 'Non.', stay: true },
];
const DONT_KNOW = { label: 'Je ne sais pas', icon: 'question', say: 'Je ne sais pas.', stay: true };

/*
 * Écran ouvert par l'aidant au moment de la question, pendant la cérémonie.
 * Rien n'est lu à voix haute avant son choix, et il peut toujours refuser ou attendre.
 */
const WEDDING = [
  { label: 'Oui, je le veux', icon: 'oui_mariage', say: 'Oui, je le veux.', stay: 8000, vows: true },
  { label: 'Non', icon: 'non', say: 'Non.', stay: 8000 },
];
const WAIT = { label: 'Un instant', icon: 'instant', say: "Un instant, s'il vous plaît.", stay: 4000 };

/*
 * Dossier privé, ouvert depuis les réglages seulement. Humour d'adulte, en mots uniquement.
 * Ces phrases ne vont ni dans « Souvent », ni dans les favoris, ni dans la liste à modifier.
 * {elle} : le prénom de sa copine s'il est enregistré dans la tablette, sinon « Ma chérie ».
 */
const SECRET = { label: 'Math et Dessins', items: [
  { label: 'Un film de paf', icon: 'projecteur', say: 'Je veux voir un film de paf.' },
  { label: 'Tu sais ce que je veux', icon: 'copine', say: '{elle}, tu sais ce que je veux.' },
  { label: 'Montre tes fesses', icon: 'magnifique', say: "{elle}, montre-moi tes fesses. C'est bon pour mon moral." },
  { label: 'Strip-tease', icon: 'musique', say: "{elle}, un petit strip-tease ? Moi, je suis déjà allongé." },
  { label: 'Sortez tous', icon: 'seul', say: 'Sortez tous et fermez la porte. On a des maths à réviser.' },
  { label: 'Plus bas', icon: 'massage', say: 'Un massage, oui. Mais plus bas. Encore plus bas.' },
  { label: 'À ton tour', icon: 'rire', say: 'Moi, je suis déjà presque à poil. À ton tour.' },
  { label: 'Nuit de noces', icon: 'redresser', say: 'Vivement la nuit de noces. En plus, mon lit monte et descend tout seul.' },
] };

/* Lettres groupées de la plus fréquente à la plus rare en français. */
const LETTER_GROUPS = ['EAIS', 'NTRU', 'OLDC', 'MPVQ'];
const RARE_LETTERS = 'GBFHJXYZKW';

/* Clavier à toucher : trois lignes par page. */
const KEYS = {
  abc: ['A Z E R T Y U I O P', 'Q S D F G H J K L M', "W X C V B N ' É È À Ç"],
  num: ['1 2 3 4 5', '6 7 8 9 0', ', . : / + - = % € °'],
  pun: ['. , ? ! …', ": ; ' - \"", '( ) @ & /'],
  smi: ['😀 😂 😍 😘 🥰', '😉 😎 😢 😭 😡', '👍 👎 🙏 😴 💕'],
};
/* Les trois options du bas ; celle qui est ouverte devient « ABC ». */
const KEY_PAGES = [['num', '123', 'Chiffres'], ['pun', '? ! ,', 'Ponctuation'], ['smi', '😀', 'Smileys']];
/* Un smiley n'est pas lu au milieu d'une phrase ; envoyé seul, il est dit avec ces mots. */
const SMILEYS = {
  '😀': 'Je souris.', '😂': 'Je rigole.', '😍': 'Je suis amoureux.', '😘': 'Bisou.', '🥰': 'Je suis plein d’amour.',
  '😉': 'Clin d’œil.', '😎': 'Trop cool.', '😢': 'Je suis triste.', '😭': 'Je pleure.', '😡': 'Je suis en colère.',
  '👍': 'D’accord.', '👎': 'Pas d’accord.', '🙏': 'Merci.', '😴': 'J’ai sommeil.', '💕': 'Je t’aime.',
};

/* Phrases d'anciennes versions, retirées depuis : sert à reconnaître celles que la famille a ajoutées. */
const RETIRED = [
  "Je voudrais qu'on me tourne sur le côté.",
  "Je voudrais parler de la suite, et de ce que je souhaite.",
  "Venez me voir, s'il vous plaît.",
  "Je voudrais voir mes amis.",
  "Je suis angoissé. J'ai besoin de quelque chose pour me calmer.",
  "Oui.",
  "Non.",
  "Attends, laisse-moi un peu de temps.",
  "C'est assez, je n'en veux plus.",
  "Ce n'est pas ce que je voulais dire.",
  "Est-ce que c'est l'heure de mon médicament ?",
  "Il y a trop de bruit.",
  "Il y a trop de lumière.",
  "J'ai besoin d'aller à la selle.",
  "J'ai besoin d'uriner.",
  "J'ai faim.",
  "J'ai froid. Je voudrais une couverture.",
  "J'ai la bouche sèche. Je voudrais qu'on l'humidifie.",
  "J'ai la peau sèche. Je voudrais qu'on me mette de la crème.",
  "J'ai mal au bras droit.",
  "J'ai mal au bras gauche.",
  "J'ai mal à la jambe droite.",
  "J'ai mal à la jambe gauche.",
  "J'ai soif.",
  "J'ai trop chaud.",
  "J'ai trop de salive. Il faut m'aider à vider ma bouche.",
  "J'ai très mal. Il me faut quelque chose contre la douleur.",
  "Je pense à toi.",
  "Je suis angoissé. J'ai besoin de quelqu'un près de moi.",
  "Je suis fatigué. Je voudrais me reposer.",
  "Je voudrais m'asseoir.",
  "Je voudrais prendre un peu l’air.",
  "Je voudrais qu'on m'essuie la bouche.",
  "Je voudrais qu'on m'essuie ou qu'on me nettoie la bouche.",
  "Je voudrais qu'on me fasse la lecture.",
  "Je voudrais qu'on me rafraîchisse le visage.",
  "Je voudrais qu'on me relève la tête.",
  "Je voudrais que quelqu'un reste avec moi.",
  "Je voudrais quelque chose de salé.",
  "Je voudrais quelque chose de sucré.",
  "Je voudrais regarder la télévision.",
  "Je voudrais un peu d'air frais.",
  "Je voudrais une boisson chaude.",
  "Je voudrais une boisson fraîche.",
  "Je voudrais voir la famille.",
  "Je voudrais voir quelqu'un d'autre. Proposez-moi des prénoms.",
  "Je voudrais être allongé.",
  "Pas maintenant. Est-ce qu'on peut le faire plus tard ?",
  "Plus doucement, s'il vous plaît.",
  "Prends-moi la main.",
  "Tu peux répéter la question ?",
  "Ça me démange. Demandez-moi où.",
  "Ça me gratte. Demandez-moi où.",
];

/* Mots proposés pendant l'épellation, du plus probable au moins probable. */
const WORDS = (
  'ça je tu il elle on nous vous ils le la les un une des de du dans sur avec pour pas plus et ou mais ' +
  'est être même suis es sont ai as a avons avez ont veux veut voudrais peux peut fais fait vais va aller venir ' +
  'maman papa frère sœur cousin cousine enfant enfants famille ami amis bébé chat chien ' +
  'mal douleur tête cou dos ventre bras jambe pied main bouche gorge yeux nez oreille dent peau ' +
  'eau café thé jus soupe manger boire glace compote chocolat pain ' +
  'dormir reposer lever asseoir lit fauteuil oreiller couverture chambre maison jardin dehors fenêtre porte ' +
  'lumière bruit musique télé téléphone tablette photo film livre radio foot match chanson ' +
  'infirmière médecin docteur hôpital médicament piqûre soin kiné ' +
  'aujourd’hui demain hier matin midi soir nuit heure maintenant après avant bientôt toujours jamais encore ' +
  'merci pardon bonjour bonsoir oui non bien bon bonne content triste peur fatigué seul froid chaud ' +
  'aime aimer aide aider appelle appeler arrête attends besoin beaucoup comme comment combien pourquoi quand ' +
  'où qui que quoi quel quelle cette ce ces mon ma mes ton ta tes son sa ses notre votre ' +
  'dire dis parler parle écouter regarder voir savoir sais comprends penser pense donner donne mettre prendre ' +
  'rester reste rentrer sortir ouvrir fermer changer chercher trouver laver visite voiture argent papiers ' +
  'important question réponse chose rien tout tous très trop peu moins mieux ici là ' +
  'noël anniversaire week-end semaine jour lundi mardi mercredi jeudi vendredi samedi dimanche'
).split(' ');
