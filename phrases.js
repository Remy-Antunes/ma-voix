/*
 * Hiérarchie des phrases.
 *
 * L'ordre compte : les choix sont présentés deux par deux (gauche, droite),
 * donc les premiers de chaque liste sont les plus rapides à atteindre.
 * « Retour » est ajouté automatiquement à la fin de chaque sous-menu.
 *
 *   label    : texte court affiché (et lu à voix basse)
 *   say      : phrase complète prononcée
 *   children : sous-menu
 *   alert    : signal sonore, puis phrase répétée deux fois
 *   call     : appel sonore jusqu'à ce que quelqu'un touche l'écran
 *   stay     : après la phrase, on reste sur le même écran (oui / non)
 *   pain     : après la phrase, on propose de préciser l'intensité
 *   spell    : ouvre l'épellation
 */
const DEFAULT_MENU = [
  { label: 'Ça ne va pas', icon: '😣', children: [
    { label: "J'ai mal", icon: '⚡', children: [
      { label: 'Très mal', icon: '🆘', say: "J'ai très mal. Il me faut quelque chose contre la douleur.", alert: true },
      { label: 'À la tête', icon: '🤕', say: "J'ai mal à la tête.", pain: true },
      { label: 'Au cou', icon: '🧣', say: "J'ai mal au cou.", pain: true },
      { label: 'Au dos', icon: '🛏️', say: "J'ai mal au dos.", pain: true },
      { label: 'Au ventre', icon: '🫃', say: "J'ai mal au ventre.", pain: true },
      { label: 'Bras ou jambe', icon: '💪', children: [
        { label: 'Bras gauche', icon: '💪', say: "J'ai mal au bras gauche.", pain: true },
        { label: 'Bras droit', icon: '💪', say: "J'ai mal au bras droit.", pain: true },
        { label: 'Jambe gauche', icon: '🦵', say: "J'ai mal à la jambe gauche.", pain: true },
        { label: 'Jambe droite', icon: '🦵', say: "J'ai mal à la jambe droite.", pain: true },
      ] },
      { label: 'Bouche, gorge', icon: '👄', say: "J'ai mal à la bouche ou à la gorge.", pain: true },
      { label: 'Ailleurs', icon: '❓', say: "J'ai mal ailleurs. Montrez-moi les endroits un par un, je vous dirai.", pain: true },
    ] },
    { label: 'Je respire mal', icon: '🫁', say: "J'ai du mal à respirer. Il faut m'aider tout de suite.", alert: true },
    { label: "Je m'étouffe", icon: '🆘', say: "Je m'étouffe. Il faut m'aider tout de suite.", alert: true },
    { label: 'Envie de vomir', icon: '🤢', say: "J'ai envie de vomir.", alert: true },
    { label: 'Trop de salive', icon: '💧', say: "J'ai trop de salive. Il faut m'aider à vider ma bouche." },
    { label: 'La tête me tourne', icon: '💫', say: 'La tête me tourne.' },
    { label: 'Je suis angoissé', icon: '😟', say: "Je suis angoissé. J'ai besoin de quelqu'un près de moi." },
    { label: 'Pire que d’habitude', icon: '📉', say: "Je me sens moins bien que d'habitude. Il faut prévenir l'infirmière ou le médecin." },
  ] },

  { label: "J'ai besoin", icon: '✋', children: [
    { label: 'Changer de position', icon: '🛏️', children: [
      { label: 'Relever la tête', icon: '⬆️', say: "Je voudrais qu'on me relève la tête." },
      { label: "M'allonger", icon: '⬇️', say: "Je voudrais être allongé." },
      { label: 'Me tourner', icon: '🔄', say: "Je voudrais qu'on me tourne sur le côté." },
      { label: 'Me remonter', icon: '⏫', say: "J'ai glissé. Je voudrais qu'on me remonte." },
      { label: "Bouger l'oreiller", icon: '☁️', say: "Mon oreiller me gêne. Il faudrait le replacer." },
      { label: "M'asseoir", icon: '💺', say: "Je voudrais m'asseoir." },
    ] },
    { label: 'Toilettes', icon: '🚽', children: [
      { label: 'Uriner', icon: '💧', say: "J'ai besoin d'uriner." },
      { label: 'Selles', icon: '🚽', say: "J'ai besoin d'aller à la selle." },
      { label: 'Être changé', icon: '👕', say: "J'ai besoin d'être changé." },
    ] },
    { label: 'Boire, manger', icon: '🥤', children: [
      { label: "J'ai soif", icon: '🥤', say: "J'ai soif." },
      { label: 'Bouche sèche', icon: '👄', say: "J'ai la bouche sèche. Je voudrais qu'on l'humidifie." },
      { label: "J'ai faim", icon: '🍲', say: "J'ai faim." },
      { label: "C'est assez", icon: '✋', say: "C'est assez, je n'en veux plus." },
    ] },
    { label: 'Me reposer', icon: '😴', say: 'Je suis fatigué. Je voudrais me reposer.' },
    { label: 'Ma chambre', icon: '🌡️', children: [
      { label: "J'ai chaud", icon: '🥵', say: "J'ai trop chaud." },
      { label: "J'ai froid", icon: '🥶', say: "J'ai froid. Je voudrais une couverture." },
      { label: 'Moins de lumière', icon: '🌙', say: 'Il y a trop de lumière.' },
      { label: 'Moins de bruit', icon: '🤫', say: 'Il y a trop de bruit.' },
      { label: 'Aérer', icon: '🪟', say: "Je voudrais un peu d'air frais." },
    ] },
    { label: 'Mon confort', icon: '🧴', children: [
      { label: 'Mes yeux', icon: '👁️', say: "Mes yeux me gênent. Il faudrait les nettoyer ou les humidifier." },
      { label: 'Essuyer ma bouche', icon: '🧻', say: "Je voudrais qu'on m'essuie la bouche." },
      { label: 'Ça me démange', icon: '🪶', say: 'Ça me démange. Demandez-moi où.' },
      { label: 'Un massage', icon: '💆', say: 'Un petit massage me ferait du bien.' },
      { label: 'Me rafraîchir', icon: '🚿', say: "Je voudrais qu'on me rafraîchisse le visage." },
    ] },
    { label: 'De la compagnie', icon: '🪑', say: "Je voudrais que quelqu'un reste avec moi." },
    { label: 'Être seul', icon: '🚪', say: "Je voudrais être seul un moment. Tout va bien." },
  ] },

  { label: 'Appeler', icon: '🔔', call: true, say: "Venez me voir, s'il vous plaît." },

  { label: 'Répondre', icon: '💬', children: [
    { label: 'Oui', icon: '👍', say: 'Oui.', stay: true },
    { label: 'Non', icon: '👎', say: 'Non.', stay: true },
    { label: 'Je ne sais pas', icon: '🤷', say: 'Je ne sais pas.', stay: true },
    { label: 'Attends un peu', icon: '⏳', say: "Attends, laisse-moi un peu de temps.", stay: true },
    { label: 'Tu as mal compris', icon: '🔁', say: "Ce n'est pas ce que je voulais dire." },
    { label: 'Merci', icon: '🙏', say: 'Merci.' },
  ] },

  { label: 'À mes proches', icon: '❤️', children: [
    { label: "Je t'aime", icon: '❤️', say: "Je t'aime." },
    { label: "Merci d'être là", icon: '🤗', say: "Merci d'être là." },
    { label: 'Prends ma main', icon: '🤝', say: 'Prends-moi la main.' },
    { label: 'Raconte-moi', icon: '🗣️', say: "Raconte-moi ta journée. J'aime t'écouter." },
    { label: 'Voir quelqu’un', icon: '👪', children: [
      { label: 'La famille', icon: '👪', say: 'Je voudrais voir la famille.' },
      { label: 'Mes amis', icon: '🧑‍🤝‍🧑', say: 'Je voudrais voir mes amis.' },
      { label: 'Un appel vidéo', icon: '📱', say: "Je voudrais faire un appel vidéo. Proposez-moi des prénoms." },
    ] },
    { label: 'Je suis triste', icon: '😢', say: 'Je suis triste.' },
    { label: 'Je pense à toi', icon: '💭', say: 'Je pense à toi.' },
    { label: 'Chose importante', icon: '❗', say: "J'ai quelque chose d'important à dire. Prenez le temps de m'écouter." },
  ] },

  { label: 'Mes soins', icon: '🩺', children: [
    { label: 'Stop, arrêtez', icon: '🛑', say: "Stop. Arrêtez, s'il vous plaît.", alert: true },
    { label: 'Je comprends tout', icon: '🧠', say: "Je comprends tout. Parlez-moi directement, et laissez-moi le temps de répondre." },
    { label: 'Mon médicament', icon: '💊', say: "Est-ce que c'est l'heure de mon médicament ?" },
    { label: "L'infirmière", icon: '🧑‍⚕️', say: "Je voudrais voir l'infirmière." },
    { label: 'Le médecin', icon: '🩺', say: 'Je voudrais parler au médecin.' },
    { label: 'Expliquez-moi', icon: '❓', say: "Expliquez-moi ce qui se passe et ce que vous allez faire." },
    { label: 'Je ne veux pas', icon: '🙅', say: 'Je ne veux pas de ce soin maintenant.' },
    { label: 'Parler de la suite', icon: '🕊️', say: 'Je voudrais parler de la suite, et de ce que je souhaite.' },
  ] },

  { label: 'Me changer les idées', icon: '🎵', children: [
    { label: 'Musique', icon: '🎵', say: 'Je voudrais écouter de la musique.' },
    { label: 'Télévision', icon: '📺', say: 'Je voudrais regarder la télévision.' },
    { label: 'Lis-moi un livre', icon: '📖', say: "Je voudrais qu'on me fasse la lecture." },
    { label: 'Voir des photos', icon: '🖼️', say: 'Je voudrais voir des photos.' },
    { label: 'Prendre l’air', icon: '🌳', say: 'Je voudrais prendre un peu l’air.' },
    { label: 'Éteindre', icon: '⏹️', say: "Vous pouvez éteindre, s'il vous plaît." },
  ] },

  { label: 'Épeler un mot', icon: '🔤', spell: true },
];

/* Proposé après une phrase « j'ai mal à… ». */
const PAIN_LEVELS = [
  { label: 'Un peu', icon: '🙂', say: "C'est supportable." },
  { label: 'Très fort', icon: '🆘', say: "C'est très fort. Il me faut quelque chose contre la douleur.", alert: true },
];

/* Écran ouvert par l'aidant avec le bouton « Question oui / non ». */
const YES_NO = [
  { label: 'Oui', icon: '👍', say: 'Oui.', stay: true },
  { label: 'Non', icon: '👎', say: 'Non.', stay: true },
  { label: 'Je ne sais pas', icon: '🤷', say: 'Je ne sais pas.', stay: true },
  { label: 'Répète', icon: '🔁', say: 'Tu peux répéter la question ?', stay: true },
];

/* Lettres groupées de la plus fréquente à la plus rare en français. */
const LETTER_GROUPS = ['EAIS', 'NTRU', 'OLDC', 'MPVQ', 'GBFH', 'JXYZKW'];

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
