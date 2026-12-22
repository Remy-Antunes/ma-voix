/*
 * Hiérarchie des phrases.
 *
 * Chaque liste contient 8 choix au plus : 4 à gauche, 4 à droite.
 * Chaque geste garde une moitié : 8, puis 4, puis 2, puis 1.
 * Les 4 premiers de la liste vont à gauche, les 4 suivants à droite.
 *
 *   label    : texte court affiché (et lu à voix basse)
 *   say      : phrase complète prononcée
 *   children : sous-menu ; avec « say », la phrase est dite d'abord
 *   alert    : signal sonore, puis phrase répétée deux fois
 *   call     : appel sonore jusqu'à ce que quelqu'un touche l'écran
 *   stay     : après la réponse, on revient à l'écran oui / non
 *   often    : souvent utilisé, donc placé sur un chemin plus court
 *   follow   : suite proposée après la phrase (voir FOLLOW)
 *   yesno    : ouvre l'écran oui / non
 *   spell    : ouvre l'épellation
 */
/* À augmenter dès que DEFAULT_MENU change : la tablette reprend alors le nouveau menu
 * et y remet les phrases ajoutées par la famille. Toute phrase supprimée va dans RETIRED. */
const MENU_VERSION = 6;

const DEFAULT_MENU = [
  // À gauche : ce dont il a besoin le plus souvent, au plus près.
  { label: 'Glaires', icon: '💧', say: "J'ai des glaires. Il faut me les enlever.", follow: 'mucus' },

  { label: 'Ma bouche', icon: '👄', children: [
    { label: 'Bouche sèche', icon: '💦', say: "J'ai la bouche sèche. Il faut m'hydrater la bouche.", often: true, follow: 'care' },
    { label: "L'éponge", icon: '🧽', say: "Je voudrais l'éponge, pour nettoyer ma bouche.", follow: 'care' },
    { label: 'Du papier', icon: '🧻', say: "J'ai besoin de papier pour ma bouche." },
  ] },

  // Dit « J'ai mal » tout de suite, puis propose « Très fort » ou « Montrer où ».
  { label: "J'ai mal", icon: '⚡', say: "J'ai mal.", children: [
    { label: 'Tête', icon: '🤕', say: "J'ai mal à la tête.", follow: 'pain' },
    { label: 'Cou', icon: '🧣', say: "J'ai mal au cou.", follow: 'pain' },
    { label: 'Dos', icon: '🛏️', say: "J'ai mal au dos.", follow: 'pain' },
    { label: 'Ventre', icon: '🫃', say: "J'ai mal au ventre.", follow: 'pain' },
    { label: 'Bouche ou gorge', icon: '👄', say: "J'ai mal à la bouche ou à la gorge.", follow: 'pain' },
    { label: 'Bras ou jambe', icon: '💪', say: "J'ai mal au bras ou à la jambe. Montrez-moi lequel, je vous dirai.", follow: 'pain' },
    { label: 'Ailleurs', icon: '❓', say: "J'ai mal ailleurs. Montrez-moi les endroits un par un, je vous dirai.", follow: 'pain' },
    { label: 'Vertige', icon: '💫', say: 'La tête me tourne.' },
  ] },

  { label: 'Ma position', icon: '🛏️', children: [
    { label: 'Redresser', icon: '⬆️', say: 'Je voudrais redresser le dossier du lit.', often: true, follow: 'care' },
    { label: 'Abaisser', icon: '⬇️', say: 'Je voudrais abaisser le dossier du lit.', often: true, follow: 'care' },
    { label: 'Me tourner', icon: '🔄', say: "Je voudrais qu'on me tourne sur le côté.", follow: 'care' },
    { label: 'Me remonter', icon: '⏫', say: "J'ai glissé. Je voudrais qu'on me remonte.", follow: 'care' },
    { label: "L'oreiller", icon: '☁️', say: 'Mon oreiller me gêne. Il faudrait le replacer.', follow: 'care' },
    { label: 'Dormir', icon: '😴', say: 'Je suis fatigué. Je voudrais dormir.' },
  ] },

  // À droite : les thèmes.
  { label: 'Santé', icon: '🩺', children: [
    { label: 'Je respire mal', icon: '🫁', say: "J'ai du mal à respirer. Il faut m'aider tout de suite.", alert: true, often: true },
    { label: "Je m'étouffe", icon: '🆘', say: "Je m'étouffe. Il faut m'aider tout de suite.", alert: true, often: true },
    { label: 'Envie de vomir', icon: '🤢', say: "J'ai envie de vomir.", alert: true },
    { label: 'Angoissé', icon: '😟', say: "Je suis angoissé. J'ai besoin de quelque chose pour me calmer." },
    { label: 'Soulagé', icon: '🙂', say: "Je suis soulagé. Je n'ai pas besoin de plus de médicament." },
    { label: 'Soignants', icon: '🧑‍⚕️', children: [
      { label: "L'infirmière", icon: '🧑‍⚕️', say: "Je voudrais voir l'infirmière." },
      { label: 'Le médecin', icon: '🩺', say: 'Je voudrais parler au médecin.' },
      { label: 'Ça empire', icon: '📉', say: "Je me sens moins bien que d'habitude. Il faut prévenir l'infirmière ou le médecin." },
      { label: 'Expliquez-moi', icon: '❓', say: "Expliquez-moi ce qui se passe et ce que vous allez faire." },
      { label: 'Je ne veux pas', icon: '🙅', say: 'Je ne veux pas de ce soin maintenant.' },
      { label: 'Et la suite ?', icon: '🕊️', say: 'Je voudrais parler de la suite, et de ce que je souhaite.' },
    ] },
  ] },

  { label: 'Toilette', icon: '🚿', children: [
    { label: 'Crème', icon: '🧴', say: 'Ça me démange. Je voudrais de la crème. Demandez-moi où.', often: true, follow: 'care' },
    { label: 'Me gratter', icon: '🪶', say: 'Ça me démange. Grattez-moi, et demandez-moi où.', follow: 'care' },
    { label: 'Mes yeux', icon: '👁️', say: 'Mes yeux me gênent. Il faudrait les nettoyer ou les humidifier.', follow: 'care' },
    { label: 'Selles', icon: '👕', say: "J'ai besoin d'être changé." },
    { label: 'Ça gêne en bas', icon: '⚠️', say: 'Ça me gêne en bas. Il faut regarder.' },
    { label: 'Me laver', icon: '🚿', say: "Je voudrais qu'on me lave." },
    { label: 'Un massage', icon: '💆', say: 'Un petit massage me ferait du bien.', follow: 'care' },
  ] },

  { label: 'Ma chambre', icon: '🏠', children: [
    { label: 'Plus chaud', icon: '🥶', say: "J'ai froid. Mettez la clim plus chaude." },
    { label: 'Moins chaud', icon: '🥵', say: "J'ai chaud. Mettez la clim moins chaude." },
    { label: 'La fenêtre', icon: '🪟', say: "Je voudrais qu'on ouvre la fenêtre, ou qu'on la ferme si elle est ouverte." },
    { label: 'Film, musique', icon: '🎬', children: [
      { label: 'Projecteur', icon: '🎬', say: "Je voudrais regarder quelque chose au vidéoprojecteur." },
      { label: 'Musique', icon: '🎵', say: 'Je voudrais écouter de la musique.' },
      { label: 'Des photos', icon: '🖼️', say: 'Je voudrais voir des photos.' },
      { label: 'Éteindre', icon: '⏹️', say: "Vous pouvez éteindre, s'il vous plaît." },
    ] },
    { label: 'Plus de lumière', icon: '💡', say: 'Je voudrais plus de lumière.' },
    { label: 'Moins de lumière', icon: '🌙', say: 'Je voudrais moins de lumière.' },
    { label: 'Plus de son', icon: '🔊', say: 'Je voudrais un peu plus de son.' },
    { label: 'Moins de bruit', icon: '🤫', say: "Il y a trop de bruit. Parlez plus doucement, s'il vous plaît." },
  ] },

  { label: 'Famille, parler', icon: '❤️', children: [
    { label: "Je t'aime", icon: '❤️', say: "Je t'aime." },
    { label: 'Mariage', icon: '💍', children: [
      { label: 'Oui, je le veux', icon: '💍', say: 'Oui, je le veux.', often: true },
      { label: 'Embrasse-moi', icon: '💋', say: 'Embrasse-moi.' },
      { label: "L'alliance", icon: '💍', say: "Mets-moi l'alliance, s'il te plaît." },
      { label: 'Tu es magnifique', icon: '✨', say: 'Tu es magnifique.' },
      { label: 'Ma femme', icon: '❤️', say: "Je t'aime, ma femme." },
      { label: 'Plus beau jour', icon: '☀️', say: "C'est le plus beau jour de ma vie." },
      { label: 'Merci à tous', icon: '🙏', say: "Merci à tous d'être venus. Ça me touche beaucoup." },
      { label: 'Une pause', icon: '⏸️', say: "J'ai besoin d'une petite pause. On reprend dans un moment." },
    ] },
    { label: 'Prends ma main', icon: '🤝', say: 'Prends ma main.' },
    { label: 'Stop', icon: '🛑', say: "Stop. Arrêtez, s'il vous plaît.", alert: true },
    { label: 'Voir quelqu’un', icon: '👪', often: true, children: [
      { label: 'Ma copine', icon: '💞', say: 'Je voudrais voir ma copine.', often: true },
      { label: 'Maman', icon: '👩', say: 'Je voudrais voir maman.' },
      { label: 'Papa', icon: '👨', say: 'Je voudrais voir papa.' },
      { label: 'Mon frère', icon: '👦', say: 'Je voudrais voir mon frère.' },
      { label: 'Mamie', icon: '👵', say: 'Je voudrais voir mamie.' },
      { label: 'Mes amis', icon: '🧑‍🤝‍🧑', say: 'Je voudrais voir mes amis.' },
      { label: 'Appel vidéo', icon: '📱', say: 'Je voudrais faire un appel vidéo. Proposez-moi des prénoms.' },
    ] },
    { label: 'Discuter', icon: '💬', say: "J'ai envie de parler avec vous." },
    { label: 'Reste avec moi', icon: '🪑', say: 'Reste avec moi.' },
    { label: 'Autre chose', icon: '➡️', children: [
      { label: 'Épeler un mot', icon: '🔤', spell: true, often: true },
      { label: 'Important', icon: '❗', say: "J'ai quelque chose d'important à dire. Prenez le temps de m'écouter.", often: true },
      { label: "Merci d'être là", icon: '🤗', say: "Merci d'être là." },
      { label: 'Je suis triste', icon: '😢', say: 'Je suis triste.' },
      { label: 'Merci', icon: '🙏', say: 'Merci.' },
      { label: 'Je comprends', icon: '🧠', say: 'Je comprends tout. Parlez-moi directement, et laissez-moi le temps de répondre.' },
      { label: 'Raconte-moi', icon: '🗣️', say: "Raconte-moi ta journée. J'aime t'écouter." },
      { label: 'Être seul', icon: '🚪', say: 'Je voudrais être seul un moment. Tout va bien.' },
    ] },
  ] },
];

/* En bas de l'écran d'accueil. Une confirmation évite les fausses alertes. */
const CALL = { label: 'Appeler', icon: '🔔', call: true, say: "Venez me voir, s'il vous plaît." };

/* Suites proposées en un seul geste après une phrase. */
const FOLLOW = {
  // Douleur : à quel point ? « Très fort » sert aussi après « J'ai mal ».
  pain: [
    { label: 'Un peu', icon: '🙂', say: "C'est supportable." },
    { label: 'Très fort', icon: '🆘', say: "C'est très fort. Il me faut quelque chose contre la douleur.", alert: true },
  ],
  // Pendant un geste de l'aidant : le guider sans repasser par les menus.
  care: [
    { label: 'Encore', icon: '➕', say: 'Encore un peu.', follow: 'care' },
    { label: "C'est bien", icon: '✋', say: "Stop. C'est bien comme ça." },
  ],
  mucus: [
    { label: 'Il en reste', icon: '💧', say: 'Il en reste encore.', follow: 'mucus' },
    { label: "C'est dégagé", icon: '🙂', say: "C'est bon, c'est dégagé. Merci." },
  ],
};

/* Écran ouvert par l'aidant avec le bouton « Question oui / non ». */
const YES_NO = [
  { label: 'Oui', icon: '👍', say: 'Oui.', stay: true },
  { label: 'Non', icon: '👎', say: 'Non.', stay: true },
];
const DONT_KNOW = { label: 'Je ne sais pas', icon: '🤷', say: 'Je ne sais pas.', stay: true };

/*
 * Écran ouvert par l'aidant au moment de la question, pendant la cérémonie.
 * Rien n'est lu à voix haute avant son choix, et il peut toujours refuser ou attendre.
 */
const WEDDING = [
  { label: 'Oui, je le veux', icon: '💍', say: 'Oui, je le veux.', stay: 8000, vows: true },
  { label: 'Non', icon: '👎', say: 'Non.', stay: 8000 },
];
const WAIT = { label: 'Un instant', icon: '⏳', say: "Un instant, s'il vous plaît.", stay: 4000 };

/* Lettres groupées de la plus fréquente à la plus rare en français. */
const LETTER_GROUPS = ['EAIS', 'NTRU', 'OLDC', 'MPVQ'];
const RARE_LETTERS = 'GBFHJXYZKW';

/* Phrases d'anciennes versions, retirées depuis : sert à reconnaître celles que la famille a ajoutées. */
const RETIRED = [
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
  'je tu il elle on nous vous ils le la les un une des de du dans sur avec pour pas plus et ou mais ' +
  'est suis es sont ai as a avons avez ont veux veut voudrais peux peut fais fait vais va aller venir ' +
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
