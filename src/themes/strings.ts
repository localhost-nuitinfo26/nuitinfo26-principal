import type { Lang } from '../config/i18n'
import type { Badge, ThemePlace, WorldId } from './types'

export interface WorldText {
  title: string
  subtitle: string
  /** NOUR's arrival narration (subtitled lines). */
  narration: string[]
  /** What the place looks like (audio description, text version). */
  arrival: string
  installation: { title: string; body: string }
  activity: { title: string; intro: string }
}

export interface ThemeStrings {
  hall: string
  hallSub: string
  hubIntro: string[]
  hubArrival: string
  moonTitle: string
  moonArrival: string
  moonNarration: string[]
  worlds: Record<WorldId, WorldText>
  badges: Record<Badge, { name: string; desc: string }>
  prompts: {
    portal: (w: string) => string
    hub: string
    atrium: string
    moonGate: string
    observatory: string
    habitat: string
    sample: string
    rover: string
    planet: (p: string) => string
    secondary: (t: string) => string
  }
  hud: { hall: string; atrium: string; badges: string; worlds: (n: number) => string; activity: string; second: string }
  travel: { toWorld: (w: string) => string; toHall: string; toMoon: string; toObservatory: string; arriving: (w: string) => string }
  unlocked: (b: string) => string
  speculative: string
  simulation: string
  exhibitionScale: string
  noMedical: string
  nav: { title: string; worlds: string; here: string; artifacts: string; activities: string }
  text: { title: string; intro: string; open3d: string; artifacts: string; activity: string }
  /* activities */
  knn: {
    lead: string
    steps: string[]
    classA: string
    classB: string
    addA: string
    addB: string
    clear: string
    sample: string
    train: string
    trained: (n: number) => string
    k: string
    test: string
    random: string
    predicted: (c: string) => string
    neighbours: (a: number, b: number) => string
    correct: string
    wrong: string
    isActually: string
    accuracy: (ok: number, n: number) => string
    compare: (before: string, after: string) => string
    biasTitle: string
    bias: string
    biasBtn: string
    oversight: string
    axisX: string
    axisY: string
    plotLabel: string
    needBoth: string
  }
  trust: {
    lead: string
    account: string
    methods: { password: string; mfa: string; bio: string }
    password: string
    code: string
    codeSent: (c: string) => string
    finger: string
    login: string
    attack: string
    attackLeak: string
    results: { ok: string; fail: string; leakPw: string; leakMfa: string; leakBio: string }
    lessons: string[]
    fictional: string
  }
  body: {
    lead: string
    organs: Record<string, { name: string; fn: string }>
    systems: Record<string, string>
    systemsTitle: string
    organsTitle: string
    rotate: string
    zoomIn: string
    zoomOut: string
    listen: string
    note: string
    explored: (n: number, t: number) => string
  }
  solar: {
    lead: string
    pause: string
    play: string
    bodies: Record<string, { name: string; fact: string }>
    scale: string
  }
  rover: {
    lead: string
    steps: string[]
    drive: string
    stop: string
    guided: string
    found: (n: number) => string
    collected: string
    back: string
    done: string
    controls: string
    sim: string
  }
  balance: {
    lead: string
    levers: Record<'energy' | 'water' | 'biodiversity' | 'agriculture', { name: string; low: string; high: string }>
    tradeTitle: string
    trade: (k: string) => string
    tradeoffs: Record<'energy' | 'water' | 'biodiversity' | 'agriculture', string>
    illustrative: string
    commit: string
    committed: string
    priorities: string
  }
}

const EN: ThemeStrings = {
  hall: 'Hall of Knowledge',
  hallSub: 'Your Own Story',
  hubIntro: [
    'Humanity’s story is not limited to a single timeline.',
    'Every discovery opens a new world of possibilities.',
    'Follow your curiosity and explore the achievements that inspire you.',
  ],
  hubArrival:
    'A monumental circular hall of dark titanium and polished stone. Four tall portals stand around you, each crowned by a living sculpture: a glowing neural network, a turning DNA helix, a small planetary system and a green Earth wrapped in leaves. Lit paths lead from NOUR’s central platform to each portal.',
  moonTitle: 'Lunar research landscape',
  moonArrival:
    'Grey rolling ground under a black sky. Craters of every size, scattered boulders, a white research habitat with solar panels, and the blue Earth hanging low above the horizon. A small rover waits by the habitat.',
  moonNarration: [
    'Welcome to the Moon. This is an educational simulation, built from what missions have taught us.',
    'Three sample sites are marked by beacons. Drive the rover there, collect a sample, and bring it back to the station.',
  ],
  worlds: {
    nexus: {
      title: 'The Intelligence Nexus',
      subtitle: 'AI, robotics and cybersecurity',
      narration: [
        'Intelligence is not simply the ability to process information.',
        'It is also the ability to question, understand, and make responsible decisions.',
        'The challenge is to build intelligent technologies that serve humanity.',
      ],
      arrival:
        'A research laboratory of dark titanium, glass partitions and cyan light paths. Above its centre floats the Artificial Mind: a brain of hundreds of glowing nodes and moving signals. On the left a robotics workshop, on the right rows of servers and a digital trust centre.',
      installation: {
        title: 'The Artificial Mind',
        body: 'Each node is a small calculation; each line, a weighted connection. Signals travel through the layers like a prediction being made. Real neural networks are mathematics running on chips, not thinking beings: they learn patterns from examples chosen by people.',
      },
      activity: {
        title: 'Train Your AI',
        intro: 'Teach a real classifier to recognise two kinds of signals, then test it. Watch the Artificial Mind react as it learns.',
      },
    },
    frontier: {
      title: 'The Human Frontier',
      subtitle: 'Medicine and biotechnology',
      narration: [
        'Every scientific discovery about the human body brings new possibilities for improving lives.',
        'Medicine is one of the clearest examples of how knowledge can become compassion.',
      ],
      arrival:
        'A bright biomedical centre of soft white curves, glass laboratories and turquoise light. In the centre, a DNA double helix nine metres tall turns slowly above a round observation platform. Around it: an anatomy hall, medical technology, and a genetics laboratory.',
      installation: {
        title: 'The Code of Life',
        body: 'Two strands spiral around each other, joined by pairs of bases: A always faces T, and C always faces G. This pairing lets a cell copy its DNA. The model is enlarged millions of times; its colours are a teaching code, not real colours.',
      },
      activity: {
        title: 'Explore the Human Body',
        intro: 'Rotate and zoom the anatomical model, select organs, and switch body systems on and off. A simplified teaching model, not a medical reference.',
      },
    },
    cosmos: {
      title: 'Beyond Earth',
      subtitle: 'Space and astronomy',
      narration: [
        'For thousands of years, humanity looked toward the stars and wondered what existed beyond our world.',
        'Space exploration transformed those questions into scientific journeys.',
      ],
      arrival:
        'An observatory under a vast starry dome in midnight blue and violet. In the centre the Sun burns above a dark pool, with eight planets travelling along lit orbits. Spacecraft stand on platforms around the edge, and a glowing gateway leads to the Moon.',
      installation: {
        title: 'The Solar System',
        body: 'The Sun and its eight planets. Sizes, distances and orbital speeds are adjusted for the exhibition: at true scale the planets would be tiny dots far beyond these walls. Select a planet, or pause the motion to look closely.',
      },
      activity: {
        title: 'Lunar Research Mission',
        intro: 'Drive a small rover across the lunar landscape, collect three samples and bring them back to the station. An educational simulation.',
      },
    },
    planet: {
      title: 'The Living Planet',
      subtitle: 'Environment, energy and water',
      narration: [
        'Humanity’s future depends not only on what we invent, but also on what we protect.',
        'Our planet is not an unlimited resource.',
        'It is the foundation of every civilization, every discovery, and every possible future.',
      ],
      arrival:
        'A great glass biodome full of daylight. A forest with a stream on one side, golden dunes with solar fields and water tanks on the other, and wind turbines turning above an energy garden. In the centre, a living Earth wrapped in a soft atmosphere rises from the plants.',
      installation: {
        title: 'The Living Earth',
        body: 'Clouds, oceans and forests form one system. The rings show the water cycle: evaporation, clouds, rain, rivers. The lights on the base follow the choices you make in Balance the Planet: they illustrate ideas, they are not measurements.',
      },
      activity: {
        title: 'Balance the Planet',
        intro: 'Adjust four priorities and watch the biodome respond. An illustration of trade-offs, not a prediction.',
      },
    },
  },
  badges: {
    innovator: { name: 'The Innovator', desc: 'You trained and tested an AI, and questioned its limits.' },
    healer: { name: 'The Healer', desc: 'You explored the organs of the human body.' },
    explorer: { name: 'The Explorer', desc: 'You completed a research mission on the Moon.' },
    guardian: { name: 'The Guardian', desc: 'You balanced the needs of the living planet.' },
  },
  prompts: {
    portal: (w) => `Enter — ${w}`,
    hub: 'Return to the Hall of Knowledge',
    atrium: 'Return to the Grand Atrium',
    moonGate: 'Gateway to the Moon',
    observatory: 'Back to the observatory',
    habitat: 'Research station',
    sample: 'Collect the sample',
    rover: 'Drive the rover',
    planet: (p) => `Look at ${p}`,
    secondary: (t) => `Try — ${t}`,
  },
  hud: { hall: 'Hall of Knowledge', atrium: 'Grand Atrium', badges: 'Achievements', worlds: (n) => `${n}/4 worlds`, activity: 'Main activity', second: 'Digital Trust' },
  travel: {
    toWorld: (w) => `Destination: ${w}.`,
    toHall: 'Back to the Hall of Knowledge.',
    toMoon: 'Through the gateway, to the Moon.',
    toObservatory: 'Back to the observatory.',
    arriving: (w) => `Arriving — ${w}`,
  },
  unlocked: (b) => `Achievement unlocked: ${b}`,
  speculative: 'Imagined future — a possibility, not a prediction',
  simulation: 'Educational simulation',
  exhibitionScale: 'Sizes, distances and speeds adjusted for the exhibition',
  noMedical: 'Educational content only. No diagnosis or medical advice.',
  nav: { title: 'Go to', worlds: 'Worlds', here: 'In this world', artifacts: 'Exhibits', activities: 'Activities' },
  text: {
    title: 'The Thematic Worlds — text version',
    intro: 'Every world of Gate II, its exhibits and activities, as text.',
    open3d: 'Back to the 3D world',
    artifacts: 'Exhibits',
    activity: 'Activity',
  },
  knn: {
    lead: 'A k-nearest-neighbours classifier: to decide, it looks at the k closest examples you gave it and takes the majority.',
    steps: ['Place examples', 'Label them', 'Train', 'Test new signals', 'Change the data and compare'],
    classA: 'Calm signal',
    classB: 'Alert signal',
    addA: 'Add: calm',
    addB: 'Add: alert',
    clear: 'Clear all',
    sample: 'Load sample data',
    train: 'Train the model',
    trained: (n) => `Trained on ${n} examples.`,
    k: 'Neighbours considered (k)',
    test: 'Test',
    random: 'Test a random signal',
    predicted: (c) => `Prediction: ${c}`,
    neighbours: (a, b) => `Among its nearest neighbours: ${a} calm, ${b} alert.`,
    correct: 'Correct',
    wrong: 'Wrong',
    isActually: 'Actually:',
    accuracy: (ok, n) => `${ok} correct out of ${n} test signals.`,
    compare: (b, a) => `Before your change: ${b}. After: ${a}.`,
    biasTitle: 'Bias and limits',
    bias: 'A model only knows its examples. If one kind of signal is missing or mislabelled, its predictions become unfair: it is the data, chosen by people, that creates the bias.',
    biasBtn: 'Remove most “alert” examples (biased data)',
    oversight: 'That is why important decisions need human oversight: people who check the data, test the model and can overrule it.',
    axisX: 'Frequency →',
    axisY: 'Intensity →',
    plotLabel: 'Training examples and test signals on a chart of frequency and intensity. Click to place an example.',
    needBoth: 'Add examples of both kinds before training.',
  },
  trust: {
    lead: 'Log in to a fictional account three ways, then see what happens when its password leaks. Everything here is simulated.',
    account: 'Fictional account: nour.visitor@museum2046.example',
    methods: { password: 'Password only', mfa: 'Password + one-time code', bio: 'Biometric (concept)' },
    password: 'Password',
    code: 'One-time code',
    codeSent: (c) => `Simulated code sent to the visitor’s phone: ${c}`,
    finger: 'Place your finger (simulated)',
    login: 'Log in',
    attack: 'Simulate a password leak',
    attackLeak: 'An attacker now knows the password “museum2046”.',
    results: {
      ok: 'Access granted.',
      fail: 'Access refused.',
      leakPw: 'With only a password, the attacker gets in. The account is lost.',
      leakMfa: 'The attacker has the password but not the code on your phone: access refused.',
      leakBio: 'The attacker cannot fake your finger here, but remember: biometric data cannot be changed if it ever leaks.',
    },
    lessons: [
      'Use a different, long password for each service (a password manager helps).',
      'Turn on multi-factor authentication for email and banking.',
      'Biometrics are convenient but should stay on your device, encrypted.',
    ],
    fictional: 'Fictional account and data. Nothing is sent or stored.',
  },
  body: {
    lead: 'Select an organ to light it up in the model and hear NOUR explain its role.',
    organs: {
      brain: { name: 'Brain', fn: 'Controls movement, senses, language and memory, through billions of neurons.' },
      heart: { name: 'Heart', fn: 'A muscle that pumps blood around the body, about 100,000 times a day.' },
      lungs: { name: 'Lungs', fn: 'Bring oxygen into the blood and remove carbon dioxide.' },
      liver: { name: 'Liver', fn: 'Processes nutrients, stores energy and helps clean the blood.' },
      stomach: { name: 'Stomach', fn: 'Mixes food with acids and enzymes to begin digestion.' },
      kidneys: { name: 'Kidneys', fn: 'Filter the blood and produce urine to remove waste.' },
      intestines: { name: 'Intestines', fn: 'Absorb nutrients and water from digested food.' },
    },
    systems: { skeleton: 'Skeleton', circulation: 'Circulation', respiration: 'Respiration', nervous: 'Nervous system', digestion: 'Digestion' },
    systemsTitle: 'Body systems',
    organsTitle: 'Organs',
    rotate: 'Rotate',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    listen: 'Listen to NOUR',
    note: 'Simplified teaching model: shapes and positions are approximate.',
    explored: (n, t) => `${n} of ${t} organs explored.`,
  },
  solar: {
    lead: 'Select a body to look at it closely. Pause the orbits whenever you like.',
    pause: 'Pause the orbits',
    play: 'Resume the orbits',
    bodies: {
      sun: { name: 'The Sun', fact: 'A star made mostly of hydrogen and helium; it holds 99.8% of the Solar System’s mass.' },
      mercury: { name: 'Mercury', fact: 'The smallest planet and the closest to the Sun; a year there lasts 88 Earth days.' },
      venus: { name: 'Venus', fact: 'Covered by thick clouds; the hottest planet, hotter than Mercury.' },
      earth: { name: 'Earth', fact: 'The only world known to host life, with liquid water on its surface.' },
      mars: { name: 'Mars', fact: 'A cold desert with the largest volcano in the Solar System, Olympus Mons; rovers study it today.' },
      jupiter: { name: 'Jupiter', fact: 'The largest planet, a gas giant with a storm, the Great Red Spot, wider than Earth.' },
      saturn: { name: 'Saturn', fact: 'Famous for its bright rings of ice and rock.' },
      uranus: { name: 'Uranus', fact: 'An ice giant that spins on its side.' },
      neptune: { name: 'Neptune', fact: 'The farthest planet, with the fastest winds measured in the Solar System.' },
    },
    scale: 'Sizes, distances and orbital speeds are adjusted for the exhibition.',
  },
  rover: {
    lead: 'Mission: leave the station, find three sample sites (blue beacons), collect each sample, then return to the station.',
    steps: ['Leave the station', 'Cross the terrain', 'Find three sample sites', 'Collect the samples', 'Return to the station'],
    drive: 'Drive the rover',
    stop: 'Leave the rover',
    guided: 'Guided mission (no driving needed)',
    found: (n) => `${n}/3 samples collected`,
    collected: 'Sample collected.',
    back: 'All samples collected: return to the research station.',
    done: 'Mission complete. The samples are safe in the station.',
    controls: 'Drive with W A S D, Z Q S D or the arrows (left pad on touch screens). E collects a sample.',
    sim: 'Educational simulation: terrain and gravity are simplified.',
  },
  balance: {
    lead: 'Move each lever. The biodome responds: turbines and panels, water flows, forests and irrigation.',
    levers: {
      energy: { name: 'Renewable energy', low: 'mostly fossil', high: 'mostly renewable' },
      water: { name: 'Water conservation', low: 'wasteful', high: 'careful' },
      biodiversity: { name: 'Biodiversity protection', low: 'little protection', high: 'strong protection' },
      agriculture: { name: 'Sustainable agriculture', low: 'intensive', high: 'sustainable' },
    },
    tradeTitle: 'Trade-offs',
    trade: (k) => `About ${k}:`,
    tradeoffs: {
      energy: 'Solar and wind need land, materials and storage, and must be planned with local communities.',
      water: 'Saving water may need investment in pipes, drip irrigation and new habits; desalination uses energy.',
      biodiversity: 'Protected areas limit some land uses, so they work best when local people benefit too.',
      agriculture: 'Sustainable methods can need more knowledge and labour at first, while protecting soil and water for later.',
    },
    illustrative: 'Illustrative simulation: the biodome shows ideas, not real measurements or predictions.',
    commit: 'Save my priorities',
    committed: 'Your priorities are saved for the end of your visit.',
    priorities: 'Your future priorities',
  },
}

const FR: ThemeStrings = {
  hall: 'Salle du Savoir',
  hallSub: 'Votre propre histoire',
  hubIntro: [
    'L’histoire de l’humanité ne se limite pas à une seule ligne du temps.',
    'Chaque découverte ouvre un nouveau monde de possibles.',
    'Suivez votre curiosité et explorez les réussites qui vous inspirent.',
  ],
  hubArrival:
    'Une salle circulaire monumentale de titane sombre et de pierre polie. Quatre hauts portails vous entourent, chacun couronné d’une sculpture vivante : un réseau de neurones lumineux, une hélice d’ADN qui tourne, un petit système planétaire et une Terre verte entourée de feuillages. Des chemins lumineux relient la plateforme centrale de NOUR à chaque portail.',
  moonTitle: 'Paysage de recherche lunaire',
  moonArrival:
    'Un sol gris et ondulé sous un ciel noir. Des cratères de toutes tailles, des blocs de roche, une station de recherche blanche avec ses panneaux solaires, et la Terre bleue suspendue bas au-dessus de l’horizon. Un petit rover attend près de la station.',
  moonNarration: [
    'Bienvenue sur la Lune. Ceci est une simulation pédagogique, construite à partir de ce que les missions nous ont appris.',
    'Trois sites d’échantillonnage sont signalés par des balises. Conduisez le rover jusqu’à eux, prélevez un échantillon, et rapportez-le à la station.',
  ],
  worlds: {
    nexus: {
      title: 'Le Nexus de l’Intelligence',
      subtitle: 'IA, robotique et cybersécurité',
      narration: [
        'L’intelligence n’est pas seulement la capacité de traiter l’information.',
        'C’est aussi la capacité de questionner, de comprendre, et de prendre des décisions responsables.',
        'Le défi est de construire des technologies intelligentes au service de l’humanité.',
      ],
      arrival:
        'Un laboratoire de recherche en titane sombre, aux cloisons de verre et aux chemins de lumière cyan. Au-dessus de son centre flotte l’Esprit artificiel : un cerveau de centaines de nœuds lumineux parcourus de signaux. À gauche un atelier de robotique, à droite des rangées de serveurs et un centre de confiance numérique.',
      installation: {
        title: 'L’Esprit artificiel',
        body: 'Chaque nœud est un petit calcul ; chaque ligne, une connexion pondérée. Les signaux traversent les couches comme une prédiction en train de se faire. Les vrais réseaux de neurones sont des mathématiques qui tournent sur des puces, pas des êtres pensants : ils apprennent des régularités à partir d’exemples choisis par des humains.',
      },
      activity: {
        title: 'Entraînez votre IA',
        intro: 'Apprenez à un vrai classifieur à reconnaître deux types de signaux, puis testez-le. Regardez l’Esprit artificiel réagir pendant qu’il apprend.',
      },
    },
    frontier: {
      title: 'La Frontière humaine',
      subtitle: 'Médecine et biotechnologies',
      narration: [
        'Chaque découverte scientifique sur le corps humain ouvre de nouvelles possibilités pour améliorer des vies.',
        'La médecine est l’un des plus beaux exemples de savoir devenu compassion.',
      ],
      arrival:
        'Un centre biomédical lumineux aux courbes blanches, aux laboratoires vitrés et à la lumière turquoise. Au centre, une double hélice d’ADN haute de neuf mètres tourne lentement au-dessus d’une plateforme d’observation ronde. Autour : une salle d’anatomie, la technologie médicale et un laboratoire de génétique.',
      installation: {
        title: 'Le Code de la vie',
        body: 'Deux brins s’enroulent l’un autour de l’autre, reliés par des paires de bases : A fait toujours face à T, et C à G. Cet appariement permet à la cellule de copier son ADN. Le modèle est agrandi des millions de fois ; ses couleurs sont un code pédagogique, pas de vraies couleurs.',
      },
      activity: {
        title: 'Explorez le corps humain',
        intro: 'Faites tourner et zoomez le modèle anatomique, sélectionnez des organes et affichez ou masquez les systèmes du corps. Un modèle pédagogique simplifié, pas une référence médicale.',
      },
    },
    cosmos: {
      title: 'Au-delà de la Terre',
      subtitle: 'Espace et astronomie',
      narration: [
        'Pendant des milliers d’années, l’humanité a levé les yeux vers les étoiles en se demandant ce qui existait au-delà de notre monde.',
        'L’exploration spatiale a transformé ces questions en voyages scientifiques.',
      ],
      arrival:
        'Un observatoire sous un immense dôme étoilé bleu nuit et violet. Au centre, le Soleil brille au-dessus d’un bassin sombre, et huit planètes parcourent des orbites lumineuses. Des engins spatiaux se dressent sur des plateformes autour, et une passerelle lumineuse mène à la Lune.',
      installation: {
        title: 'Le Système solaire',
        body: 'Le Soleil et ses huit planètes. Tailles, distances et vitesses orbitales sont adaptées pour l’exposition : à l’échelle réelle, les planètes seraient de minuscules points bien au-delà de ces murs. Sélectionnez une planète ou mettez le mouvement en pause pour l’observer.',
      },
      activity: {
        title: 'Mission de recherche lunaire',
        intro: 'Conduisez un petit rover sur le paysage lunaire, prélevez trois échantillons et rapportez-les à la station. Une simulation pédagogique.',
      },
    },
    planet: {
      title: 'La Planète vivante',
      subtitle: 'Environnement, énergie et eau',
      narration: [
        'L’avenir de l’humanité dépend non seulement de ce que nous inventons, mais aussi de ce que nous protégeons.',
        'Notre planète n’est pas une ressource illimitée.',
        'Elle est le fondement de chaque civilisation, de chaque découverte et de chaque avenir possible.',
      ],
      arrival:
        'Un grand biodôme de verre baigné de lumière. D’un côté une forêt traversée d’un ruisseau, de l’autre des dunes dorées avec des champs solaires et des réservoirs d’eau, et des éoliennes qui tournent au-dessus d’un jardin de l’énergie. Au centre, une Terre vivante entourée d’une douce atmosphère s’élève parmi les plantes.',
      installation: {
        title: 'La Terre vivante',
        body: 'Nuages, océans et forêts forment un seul système. Les anneaux montrent le cycle de l’eau : évaporation, nuages, pluie, rivières. Les lumières du socle suivent vos choix dans « Équilibrez la planète » : elles illustrent des idées, ce ne sont pas des mesures.',
      },
      activity: {
        title: 'Équilibrez la planète',
        intro: 'Réglez quatre priorités et regardez le biodôme réagir. Une illustration des compromis, pas une prédiction.',
      },
    },
  },
  badges: {
    innovator: { name: 'L’Innovateur', desc: 'Vous avez entraîné et testé une IA, et questionné ses limites.' },
    healer: { name: 'Le Soignant', desc: 'Vous avez exploré les organes du corps humain.' },
    explorer: { name: 'L’Explorateur', desc: 'Vous avez accompli une mission de recherche sur la Lune.' },
    guardian: { name: 'Le Gardien', desc: 'Vous avez équilibré les besoins de la planète vivante.' },
  },
  prompts: {
    portal: (w) => `Entrer — ${w}`,
    hub: 'Retour à la Salle du Savoir',
    atrium: 'Retour au Grand Atrium',
    moonGate: 'Passerelle vers la Lune',
    observatory: 'Retour à l’observatoire',
    habitat: 'Station de recherche',
    sample: 'Prélever l’échantillon',
    rover: 'Conduire le rover',
    planet: (p) => `Observer ${p}`,
    secondary: (t) => `Essayer — ${t}`,
  },
  hud: { hall: 'Salle du Savoir', atrium: 'Grand Atrium', badges: 'Distinctions', worlds: (n) => `${n}/4 mondes`, activity: 'Activité principale', second: 'Confiance numérique' },
  travel: {
    toWorld: (w) => `Destination : ${w}.`,
    toHall: 'Retour à la Salle du Savoir.',
    toMoon: 'Par la passerelle, vers la Lune.',
    toObservatory: 'Retour à l’observatoire.',
    arriving: (w) => `Arrivée — ${w}`,
  },
  unlocked: (b) => `Distinction obtenue : ${b}`,
  speculative: 'Futur imaginé — une possibilité, pas une prédiction',
  simulation: 'Simulation pédagogique',
  exhibitionScale: 'Tailles, distances et vitesses adaptées pour l’exposition',
  noMedical: 'Contenu pédagogique uniquement. Aucun diagnostic ni conseil médical.',
  nav: { title: 'Aller à', worlds: 'Mondes', here: 'Dans ce monde', artifacts: 'Objets exposés', activities: 'Activités' },
  text: {
    title: 'Les mondes thématiques — version texte',
    intro: 'Chaque monde de la Porte II, ses objets et ses activités, en texte.',
    open3d: 'Retour au monde en 3D',
    artifacts: 'Objets exposés',
    activity: 'Activité',
  },
  knn: {
    lead: 'Un classifieur des k plus proches voisins : pour décider, il regarde les k exemples les plus proches que vous lui avez donnés et suit la majorité.',
    steps: ['Placer des exemples', 'Les étiqueter', 'Entraîner', 'Tester de nouveaux signaux', 'Modifier les données et comparer'],
    classA: 'Signal calme',
    classB: 'Signal d’alerte',
    addA: 'Ajouter : calme',
    addB: 'Ajouter : alerte',
    clear: 'Tout effacer',
    sample: 'Charger des données d’exemple',
    train: 'Entraîner le modèle',
    trained: (n) => `Entraîné sur ${n} exemples.`,
    k: 'Voisins pris en compte (k)',
    test: 'Tester',
    random: 'Tester un signal au hasard',
    predicted: (c) => `Prédiction : ${c}`,
    neighbours: (a, b) => `Parmi ses plus proches voisins : ${a} calmes, ${b} d’alerte.`,
    correct: 'Juste',
    wrong: 'Faux',
    isActually: 'En réalité :',
    accuracy: (ok, n) => `${ok} bonnes réponses sur ${n} signaux de test.`,
    compare: (b, a) => `Avant votre modification : ${b}. Après : ${a}.`,
    biasTitle: 'Biais et limites',
    bias: 'Un modèle ne connaît que ses exemples. Si un type de signal manque ou est mal étiqueté, ses prédictions deviennent injustes : ce sont les données, choisies par des humains, qui créent le biais.',
    biasBtn: 'Retirer la plupart des exemples « alerte » (données biaisées)',
    oversight: 'C’est pourquoi les décisions importantes demandent une supervision humaine : des personnes qui vérifient les données, testent le modèle et peuvent le contredire.',
    axisX: 'Fréquence →',
    axisY: 'Intensité →',
    plotLabel: 'Exemples d’entraînement et signaux de test sur un graphique fréquence-intensité. Cliquez pour placer un exemple.',
    needBoth: 'Ajoutez des exemples des deux types avant d’entraîner.',
  },
  trust: {
    lead: 'Connectez-vous à un compte fictif de trois façons, puis voyez ce qui se passe quand son mot de passe fuit. Tout est simulé.',
    account: 'Compte fictif : nour.visiteur@museum2046.example',
    methods: { password: 'Mot de passe seul', mfa: 'Mot de passe + code à usage unique', bio: 'Biométrie (concept)' },
    password: 'Mot de passe',
    code: 'Code à usage unique',
    codeSent: (c) => `Code simulé envoyé au téléphone du visiteur : ${c}`,
    finger: 'Posez votre doigt (simulé)',
    login: 'Se connecter',
    attack: 'Simuler une fuite du mot de passe',
    attackLeak: 'Un attaquant connaît maintenant le mot de passe « museum2046 ».',
    results: {
      ok: 'Accès autorisé.',
      fail: 'Accès refusé.',
      leakPw: 'Avec un simple mot de passe, l’attaquant entre. Le compte est perdu.',
      leakMfa: 'L’attaquant a le mot de passe mais pas le code de votre téléphone : accès refusé.',
      leakBio: 'L’attaquant ne peut pas imiter votre doigt ici, mais attention : une donnée biométrique ne se change pas si elle fuit un jour.',
    },
    lessons: [
      'Utilisez un mot de passe long et différent pour chaque service (un gestionnaire de mots de passe aide).',
      'Activez l’authentification à plusieurs facteurs pour la messagerie et la banque.',
      'La biométrie est pratique mais doit rester sur votre appareil, chiffrée.',
    ],
    fictional: 'Compte et données fictifs. Rien n’est envoyé ni conservé.',
  },
  body: {
    lead: 'Sélectionnez un organe pour l’allumer dans le modèle et entendre NOUR expliquer son rôle.',
    organs: {
      brain: { name: 'Cerveau', fn: 'Commande les mouvements, les sens, le langage et la mémoire, grâce à des milliards de neurones.' },
      heart: { name: 'Cœur', fn: 'Un muscle qui fait circuler le sang dans tout le corps, environ 100 000 fois par jour.' },
      lungs: { name: 'Poumons', fn: 'Font entrer l’oxygène dans le sang et rejettent le dioxyde de carbone.' },
      liver: { name: 'Foie', fn: 'Transforme les nutriments, stocke de l’énergie et aide à nettoyer le sang.' },
      stomach: { name: 'Estomac', fn: 'Mélange les aliments aux acides et aux enzymes pour commencer la digestion.' },
      kidneys: { name: 'Reins', fn: 'Filtrent le sang et produisent l’urine pour éliminer les déchets.' },
      intestines: { name: 'Intestins', fn: 'Absorbent les nutriments et l’eau des aliments digérés.' },
    },
    systems: { skeleton: 'Squelette', circulation: 'Circulation', respiration: 'Respiration', nervous: 'Système nerveux', digestion: 'Digestion' },
    systemsTitle: 'Systèmes du corps',
    organsTitle: 'Organes',
    rotate: 'Tourner',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    listen: 'Écouter NOUR',
    note: 'Modèle pédagogique simplifié : formes et positions approximatives.',
    explored: (n, t) => `${n} organes explorés sur ${t}.`,
  },
  solar: {
    lead: 'Sélectionnez un astre pour l’observer de près. Mettez les orbites en pause quand vous voulez.',
    pause: 'Mettre les orbites en pause',
    play: 'Reprendre les orbites',
    bodies: {
      sun: { name: 'Le Soleil', fact: 'Une étoile faite surtout d’hydrogène et d’hélium ; elle concentre 99,8 % de la masse du Système solaire.' },
      mercury: { name: 'Mercure', fact: 'La plus petite planète et la plus proche du Soleil ; une année y dure 88 jours terrestres.' },
      venus: { name: 'Vénus', fact: 'Couverte d’épais nuages ; la planète la plus chaude, plus encore que Mercure.' },
      earth: { name: 'La Terre', fact: 'Le seul monde connu qui abrite la vie, avec de l’eau liquide à sa surface.' },
      mars: { name: 'Mars', fact: 'Un désert froid qui porte le plus grand volcan du Système solaire, Olympus Mons ; des rovers l’étudient aujourd’hui.' },
      jupiter: { name: 'Jupiter', fact: 'La plus grande planète, une géante gazeuse dont la tempête, la Grande Tache rouge, est plus large que la Terre.' },
      saturn: { name: 'Saturne', fact: 'Célèbre pour ses anneaux brillants de glace et de roche.' },
      uranus: { name: 'Uranus', fact: 'Une géante de glace qui tourne couchée sur le côté.' },
      neptune: { name: 'Neptune', fact: 'La planète la plus lointaine, avec les vents les plus rapides mesurés dans le Système solaire.' },
    },
    scale: 'Tailles, distances et vitesses orbitales adaptées pour l’exposition.',
  },
  rover: {
    lead: 'Mission : quittez la station, trouvez trois sites d’échantillonnage (balises bleues), prélevez chaque échantillon, puis revenez à la station.',
    steps: ['Quitter la station', 'Traverser le terrain', 'Trouver trois sites', 'Prélever les échantillons', 'Revenir à la station'],
    drive: 'Conduire le rover',
    stop: 'Descendre du rover',
    guided: 'Mission guidée (sans conduite)',
    found: (n) => `${n}/3 échantillons prélevés`,
    collected: 'Échantillon prélevé.',
    back: 'Tous les échantillons sont prélevés : revenez à la station de recherche.',
    done: 'Mission accomplie. Les échantillons sont à l’abri dans la station.',
    controls: 'Conduisez avec W A S D, Z Q S D ou les flèches (pavé gauche sur écran tactile). E prélève un échantillon.',
    sim: 'Simulation pédagogique : terrain et gravité simplifiés.',
  },
  balance: {
    lead: 'Déplacez chaque curseur. Le biodôme réagit : éoliennes et panneaux, circulation de l’eau, forêts et irrigation.',
    levers: {
      energy: { name: 'Énergies renouvelables', low: 'surtout fossiles', high: 'surtout renouvelables' },
      water: { name: 'Économie de l’eau', low: 'gaspillage', high: 'sobriété' },
      biodiversity: { name: 'Protection de la biodiversité', low: 'faible protection', high: 'forte protection' },
      agriculture: { name: 'Agriculture durable', low: 'intensive', high: 'durable' },
    },
    tradeTitle: 'Compromis',
    trade: (k) => `À propos de ${k} :`,
    tradeoffs: {
      energy: 'Le solaire et l’éolien demandent des terrains, des matériaux et du stockage, et doivent être planifiés avec les habitants.',
      water: 'Économiser l’eau peut demander d’investir dans les canalisations, le goutte-à-goutte et de nouvelles habitudes ; le dessalement consomme de l’énergie.',
      biodiversity: 'Les aires protégées limitent certains usages des terres : elles fonctionnent mieux quand les populations locales en bénéficient aussi.',
      agriculture: 'Les méthodes durables peuvent demander plus de savoir-faire et de travail au début, tout en protégeant le sol et l’eau pour l’avenir.',
    },
    illustrative: 'Simulation illustrative : le biodôme montre des idées, pas des mesures ni des prédictions réelles.',
    commit: 'Enregistrer mes priorités',
    committed: 'Vos priorités sont enregistrées pour la fin de votre visite.',
    priorities: 'Vos priorités pour l’avenir',
  },
}

const AR: ThemeStrings = {
  hall: 'قاعة المعرفة',
  hallSub: 'قصتك الخاصة',
  hubIntro: ['قصة البشرية لا تقتصر على خط زمني واحد.', 'كل اكتشاف يفتح عالمًا جديدًا من الإمكانات.', 'اتبع فضولك واستكشف الإنجازات التي تلهمك.'],
  hubArrival:
    'قاعة دائرية ضخمة من التيتانيوم الداكن والحجر المصقول. تحيط بك أربع بوابات شاهقة، تعلو كلًّا منها منحوتة حيّة: شبكة عصبية مضيئة، ولولب حمض نووي يدور، ومجموعة كوكبية صغيرة، وأرض خضراء تلفّها الأوراق. وتربط ممرات مضيئة منصة نور المركزية بكل بوابة.',
  moonTitle: 'مشهد البحث القمري',
  moonArrival:
    'أرض رمادية متموّجة تحت سماء سوداء. فوهات بكل الأحجام، وصخور متناثرة، ومحطة بحث بيضاء بألواحها الشمسية، والأرض الزرقاء معلّقة منخفضة فوق الأفق. ومركبة صغيرة تنتظر قرب المحطة.',
  moonNarration: [
    'مرحبًا بك على القمر. هذه محاكاة تعليمية مبنية على ما تعلّمناه من البعثات.',
    'ثلاثة مواقع للعيّنات تحددها منارات. قُد المركبة إليها، واجمع عيّنة، وأعدها إلى المحطة.',
  ],
  worlds: {
    nexus: {
      title: 'رابطة الذكاء',
      subtitle: 'الذكاء الاصطناعي والروبوتات والأمن السيبراني',
      narration: ['الذكاء ليس مجرد القدرة على معالجة المعلومات.', 'إنه أيضًا القدرة على التساؤل والفهم واتخاذ قرارات مسؤولة.', 'والتحدي هو بناء تقنيات ذكية تخدم الإنسانية.'],
      arrival:
        'مختبر أبحاث من التيتانيوم الداكن بفواصل زجاجية وممرات ضوء سماوي. فوق وسطه يطفو العقل الاصطناعي: دماغ من مئات العُقد المضيئة تعبرها الإشارات. إلى اليسار ورشة روبوتات، وإلى اليمين صفوف خوادم ومركز للثقة الرقمية.',
      installation: {
        title: 'العقل الاصطناعي',
        body: 'كل عقدة حساب صغير، وكل خط وصلة موزونة. تعبر الإشارات الطبقات كأنها تنبّؤ يتكوّن. الشبكات العصبية الحقيقية رياضيات تعمل على رقائق، لا كائنات مفكّرة: إنها تتعلّم أنماطًا من أمثلة يختارها البشر.',
      },
      activity: { title: 'درّب ذكاءك الاصطناعي', intro: 'علّم مصنِّفًا حقيقيًا التمييز بين نوعين من الإشارات، ثم اختبره. وشاهد العقل الاصطناعي يتفاعل وهو يتعلّم.' },
    },
    frontier: {
      title: 'الحدود الإنسانية',
      subtitle: 'الطب والتقنيات الحيوية',
      narration: ['كل اكتشاف علمي عن جسم الإنسان يفتح إمكانات جديدة لتحسين الحياة.', 'والطب من أوضح الأمثلة على أن المعرفة يمكن أن تصبح رحمة.'],
      arrival:
        'مركز طبي حيوي مضيء بمنحنيات بيضاء ومختبرات زجاجية وضوء فيروزي. في الوسط لولب مزدوج للحمض النووي بارتفاع تسعة أمتار يدور ببطء فوق منصة مراقبة دائرية. وحوله: قاعة التشريح، والتقنيات الطبية، ومختبر الوراثة.',
      installation: {
        title: 'شيفرة الحياة',
        body: 'شريطان يلتفّان أحدهما حول الآخر، تصل بينهما أزواج من القواعد: A تقابل T دائمًا، وC تقابل G. هذا التزاوج يتيح للخلية نسخ حمضها النووي. النموذج مكبَّر ملايين المرات، وألوانه رمز تعليمي لا ألوان حقيقية.',
      },
      activity: { title: 'استكشف جسم الإنسان', intro: 'أدِر النموذج التشريحي وكبّره، واختر الأعضاء، وأظهر أجهزة الجسم أو أخفها. نموذج تعليمي مبسّط، لا مرجع طبي.' },
    },
    cosmos: {
      title: 'ما وراء الأرض',
      subtitle: 'الفضاء وعلم الفلك',
      narration: ['لآلاف السنين نظرت البشرية إلى النجوم متسائلة عمّا يوجد وراء عالمنا.', 'وحوّل استكشاف الفضاء تلك الأسئلة إلى رحلات علمية.'],
      arrival:
        'مرصد تحت قبة نجمية واسعة بالأزرق الليلي والبنفسجي. في الوسط تتوهج الشمس فوق حوض داكن، وتسير ثمانية كواكب في مدارات مضيئة. وتقف مركبات فضائية على منصات حول الحافة، وتقود بوابة مضيئة إلى القمر.',
      installation: {
        title: 'المجموعة الشمسية',
        body: 'الشمس وكواكبها الثمانية. عُدّلت الأحجام والمسافات وسرعات الدوران لأجل المعرض: فبالمقياس الحقيقي ستكون الكواكب نقاطًا صغيرة بعيدة جدًا وراء هذه الجدران. اختر كوكبًا، أو أوقف الحركة لتتأمله.',
      },
      activity: { title: 'بعثة بحث قمرية', intro: 'قُد مركبة صغيرة عبر المشهد القمري، واجمع ثلاث عيّنات وأعدها إلى المحطة. محاكاة تعليمية.' },
    },
    planet: {
      title: 'الكوكب الحي',
      subtitle: 'البيئة والطاقة والمياه',
      narration: ['مستقبل البشرية لا يتوقف على ما نخترعه فحسب، بل أيضًا على ما نحميه.', 'كوكبنا ليس موردًا لا ينفد.', 'إنه أساس كل حضارة، وكل اكتشاف، وكل مستقبل ممكن.'],
      arrival:
        'قبة حيوية زجاجية كبيرة يغمرها ضوء النهار. في جانب غابة يعبرها جدول، وفي الآخر كثبان ذهبية بحقول شمسية وخزانات مياه، وتوربينات رياح تدور فوق حديقة للطاقة. وفي الوسط أرض حيّة يلفّها غلاف جوي ناعم ترتفع بين النباتات.',
      installation: {
        title: 'الأرض الحيّة',
        body: 'الغيوم والمحيطات والغابات نظام واحد. تُظهر الحلقات دورة الماء: التبخّر، والغيوم، والمطر، والأنهار. وتتبع أضواء القاعدة اختياراتك في «وازن الكوكب»: إنها توضّح أفكارًا، وليست قياسات.',
      },
      activity: { title: 'وازن الكوكب', intro: 'اضبط أربع أولويات وشاهد القبة الحيوية تتفاعل. توضيح للمفاضلات، لا تنبّؤ.' },
    },
  },
  badges: {
    innovator: { name: 'المبتكر', desc: 'درّبت ذكاءً اصطناعيًا واختبرته وتساءلت عن حدوده.' },
    healer: { name: 'المداوي', desc: 'استكشفت أعضاء جسم الإنسان.' },
    explorer: { name: 'المستكشف', desc: 'أتممت بعثة بحث على القمر.' },
    guardian: { name: 'الحارس', desc: 'وازنت بين حاجات الكوكب الحي.' },
  },
  prompts: {
    portal: (w) => `ادخل — ${w}`,
    hub: 'العودة إلى قاعة المعرفة',
    atrium: 'العودة إلى البهو الكبير',
    moonGate: 'البوابة إلى القمر',
    observatory: 'العودة إلى المرصد',
    habitat: 'محطة البحث',
    sample: 'اجمع العيّنة',
    rover: 'قُد المركبة',
    planet: (p) => `تأمّل ${p}`,
    secondary: (t) => `جرّب — ${t}`,
  },
  hud: { hall: 'قاعة المعرفة', atrium: 'البهو الكبير', badges: 'الأوسمة', worlds: (n) => `${n}/4 عوالم`, activity: 'النشاط الرئيسي', second: 'الثقة الرقمية' },
  travel: {
    toWorld: (w) => `الوجهة: ${w}.`,
    toHall: 'العودة إلى قاعة المعرفة.',
    toMoon: 'عبر البوابة، إلى القمر.',
    toObservatory: 'العودة إلى المرصد.',
    arriving: (w) => `الوصول — ${w}`,
  },
  unlocked: (b) => `حصلت على وسام: ${b}`,
  speculative: 'مستقبل متخيَّل — احتمال لا تنبّؤ',
  simulation: 'محاكاة تعليمية',
  exhibitionScale: 'الأحجام والمسافات والسرعات معدّلة لأجل المعرض',
  noMedical: 'محتوى تعليمي فقط. لا تشخيص ولا نصيحة طبية.',
  nav: { title: 'انتقل إلى', worlds: 'العوالم', here: 'في هذا العالم', artifacts: 'المعروضات', activities: 'الأنشطة' },
  text: { title: 'العوالم الموضوعية — نسخة نصية', intro: 'كل عوالم البوابة الثانية، بمعروضاتها وأنشطتها، نصًّا.', open3d: 'العودة إلى العالم ثلاثي الأبعاد', artifacts: 'المعروضات', activity: 'النشاط' },
  knn: {
    lead: 'مصنِّف الجيران الأقرب: ليقرّر، ينظر إلى أقرب k أمثلة أعطيتها له ويتبع الأغلبية.',
    steps: ['ضع أمثلة', 'صنّفها', 'درّب', 'اختبر إشارات جديدة', 'غيّر البيانات وقارن'],
    classA: 'إشارة هادئة',
    classB: 'إشارة إنذار',
    addA: 'أضف: هادئة',
    addB: 'أضف: إنذار',
    clear: 'امسح الكل',
    sample: 'حمّل بيانات نموذجية',
    train: 'درّب النموذج',
    trained: (n) => `تدرّب على ${n} مثالًا.`,
    k: 'عدد الجيران المعتبرين (k)',
    test: 'اختبر',
    random: 'اختبر إشارة عشوائية',
    predicted: (c) => `التنبّؤ: ${c}`,
    neighbours: (a, b) => `بين أقرب جيرانها: ${a} هادئة و${b} إنذار.`,
    correct: 'صحيح',
    wrong: 'خطأ',
    isActually: 'في الحقيقة:',
    accuracy: (ok, n) => `${ok} إجابات صحيحة من ${n} إشارة اختبار.`,
    compare: (b, a) => `قبل تعديلك: ${b}. بعده: ${a}.`,
    biasTitle: 'التحيّز والحدود',
    bias: 'لا يعرف النموذج إلا أمثلته. فإذا غاب نوع من الإشارات أو صُنّف خطأً، صارت تنبّؤاته غير عادلة: البيانات التي يختارها البشر هي التي تصنع التحيّز.',
    biasBtn: 'احذف معظم أمثلة «الإنذار» (بيانات متحيّزة)',
    oversight: 'لهذا تحتاج القرارات المهمة إلى إشراف بشري: أشخاص يتحققون من البيانات ويختبرون النموذج ويستطيعون نقض قراره.',
    axisX: 'التردد ←',
    axisY: 'الشدة ←',
    plotLabel: 'أمثلة التدريب وإشارات الاختبار على رسم للتردد والشدة. انقر لوضع مثال.',
    needBoth: 'أضف أمثلة من النوعين قبل التدريب.',
  },
  trust: {
    lead: 'سجّل الدخول إلى حساب وهمي بثلاث طرق، ثم شاهد ما يحدث حين تتسرّب كلمة مروره. كل شيء هنا محاكاة.',
    account: 'حساب وهمي: nour.visitor@museum2046.example',
    methods: { password: 'كلمة المرور وحدها', mfa: 'كلمة المرور + رمز لمرة واحدة', bio: 'القياسات الحيوية (مفهوم)' },
    password: 'كلمة المرور',
    code: 'رمز لمرة واحدة',
    codeSent: (c) => `رمز محاكى أُرسل إلى هاتف الزائر: ${c}`,
    finger: 'ضع إصبعك (محاكاة)',
    login: 'تسجيل الدخول',
    attack: 'حاكِ تسرّب كلمة المرور',
    attackLeak: 'يعرف مهاجم الآن كلمة المرور «museum2046».',
    results: {
      ok: 'تم السماح بالدخول.',
      fail: 'تم رفض الدخول.',
      leakPw: 'بكلمة مرور وحدها يدخل المهاجم، ويضيع الحساب.',
      leakMfa: 'لدى المهاجم كلمة المرور لكن ليس الرمز الذي على هاتفك: رُفض الدخول.',
      leakBio: 'لا يستطيع المهاجم تقليد إصبعك هنا، لكن تذكّر: البيانات البيومترية لا تتغيّر إن تسرّبت يومًا.',
    },
    lessons: ['استخدم كلمة مرور طويلة ومختلفة لكل خدمة (يساعدك مدير كلمات المرور).', 'فعّل التحقق متعدد العوامل للبريد والبنك.', 'القياسات الحيوية عملية، لكن يجب أن تبقى على جهازك مشفّرة.'],
    fictional: 'حساب وبيانات وهمية. لا يُرسل شيء ولا يُحفظ.',
  },
  body: {
    lead: 'اختر عضوًا ليضيء في النموذج وتسمع نور تشرح دوره.',
    organs: {
      brain: { name: 'الدماغ', fn: 'يتحكّم في الحركة والحواس واللغة والذاكرة عبر مليارات الخلايا العصبية.' },
      heart: { name: 'القلب', fn: 'عضلة تضخّ الدم في الجسم كله، نحو مئة ألف مرة يوميًا.' },
      lungs: { name: 'الرئتان', fn: 'تُدخلان الأكسجين إلى الدم وتطردان ثاني أكسيد الكربون.' },
      liver: { name: 'الكبد', fn: 'يعالج المغذيات ويخزّن الطاقة ويساعد على تنقية الدم.' },
      stomach: { name: 'المعدة', fn: 'تمزج الطعام بالأحماض والإنزيمات لتبدأ الهضم.' },
      kidneys: { name: 'الكليتان', fn: 'تُرشّحان الدم وتنتجان البول للتخلص من الفضلات.' },
      intestines: { name: 'الأمعاء', fn: 'تمتص المغذيات والماء من الطعام المهضوم.' },
    },
    systems: { skeleton: 'الهيكل العظمي', circulation: 'الدورة الدموية', respiration: 'التنفس', nervous: 'الجهاز العصبي', digestion: 'الهضم' },
    systemsTitle: 'أجهزة الجسم',
    organsTitle: 'الأعضاء',
    rotate: 'تدوير',
    zoomIn: 'تكبير',
    zoomOut: 'تصغير',
    listen: 'استمع إلى نور',
    note: 'نموذج تعليمي مبسّط: الأشكال والمواضع تقريبية.',
    explored: (n, t) => `استكشفت ${n} من ${t} أعضاء.`,
  },
  solar: {
    lead: 'اختر جرمًا لتتأمله عن قرب. وأوقف المدارات متى شئت.',
    pause: 'أوقف المدارات',
    play: 'استأنف المدارات',
    bodies: {
      sun: { name: 'الشمس', fact: 'نجم مكوّن أساسًا من الهيدروجين والهيليوم، ويضم 99.8% من كتلة المجموعة الشمسية.' },
      mercury: { name: 'عطارد', fact: 'أصغر الكواكب وأقربها إلى الشمس، وسنته 88 يومًا أرضيًا.' },
      venus: { name: 'الزهرة', fact: 'تغطيها غيوم كثيفة، وهي أشد الكواكب حرارة، أكثر من عطارد.' },
      earth: { name: 'الأرض', fact: 'العالم الوحيد المعروف بأنه يحتضن الحياة، وعلى سطحه ماء سائل.' },
      mars: { name: 'المريخ', fact: 'صحراء باردة فيها أكبر بركان في المجموعة الشمسية، أوليمبوس مونس، وتدرسه المركبات اليوم.' },
      jupiter: { name: 'المشتري', fact: 'أكبر الكواكب، عملاق غازي فيه عاصفة، البقعة الحمراء العظيمة، أعرض من الأرض.' },
      saturn: { name: 'زحل', fact: 'مشهور بحلقاته اللامعة من الجليد والصخر.' },
      uranus: { name: 'أورانوس', fact: 'عملاق جليدي يدور مائلًا على جانبه.' },
      neptune: { name: 'نبتون', fact: 'أبعد الكواكب، وفيه أسرع رياح قيست في المجموعة الشمسية.' },
    },
    scale: 'الأحجام والمسافات وسرعات الدوران معدّلة لأجل المعرض.',
  },
  rover: {
    lead: 'المهمة: غادر المحطة، وجِد ثلاثة مواقع للعيّنات (منارات زرقاء)، واجمع كل عيّنة، ثم عُد إلى المحطة.',
    steps: ['غادر المحطة', 'اعبر الأرض', 'جِد ثلاثة مواقع', 'اجمع العيّنات', 'عُد إلى المحطة'],
    drive: 'قُد المركبة',
    stop: 'انزل من المركبة',
    guided: 'مهمة موجَّهة (دون قيادة)',
    found: (n) => `جُمعت ${n}/3 عيّنات`,
    collected: 'جُمعت العيّنة.',
    back: 'جُمعت كل العيّنات: عُد إلى محطة البحث.',
    done: 'اكتملت المهمة. العيّنات في أمان داخل المحطة.',
    controls: 'قُد بالمفاتيح W A S D أو Z Q S D أو الأسهم (اللوحة اليسرى على الشاشات اللمسية). المفتاح E يجمع العيّنة.',
    sim: 'محاكاة تعليمية: الأرض والجاذبية مبسّطتان.',
  },
  balance: {
    lead: 'حرّك كل مؤشر. تتفاعل القبة الحيوية: التوربينات والألواح، وجريان الماء، والغابات، والري.',
    levers: {
      energy: { name: 'الطاقة المتجددة', low: 'أحفورية غالبًا', high: 'متجددة غالبًا' },
      water: { name: 'ترشيد المياه', low: 'هدر', high: 'ترشيد' },
      biodiversity: { name: 'حماية التنوع الحيوي', low: 'حماية ضعيفة', high: 'حماية قوية' },
      agriculture: { name: 'الزراعة المستدامة', low: 'مكثّفة', high: 'مستدامة' },
    },
    tradeTitle: 'المفاضلات',
    trade: (k) => `بخصوص ${k}:`,
    tradeoffs: {
      energy: 'تحتاج الطاقة الشمسية والريحية إلى أراضٍ ومواد وتخزين، ويجب تخطيطها مع السكان المحليين.',
      water: 'قد يتطلب ترشيد المياه استثمارًا في الأنابيب والري بالتنقيط وعادات جديدة، والتحلية تستهلك الطاقة.',
      biodiversity: 'تحدّ المحميات من بعض استخدامات الأرض، وتنجح أكثر حين يستفيد منها السكان المحليون أيضًا.',
      agriculture: 'قد تتطلب الأساليب المستدامة معرفة وجهدًا أكبر في البداية، مع حماية التربة والماء للمستقبل.',
    },
    illustrative: 'محاكاة توضيحية: تُظهر القبة الحيوية أفكارًا، لا قياسات ولا تنبّؤات حقيقية.',
    commit: 'احفظ أولوياتي',
    committed: 'حُفظت أولوياتك لنهاية زيارتك.',
    priorities: 'أولوياتك للمستقبل',
  },
}

export const THEME_UI: Record<Lang, ThemeStrings> = { en: EN, fr: FR, ar: AR }

/** Name of a place of Part 04, in the visitor's language. */
export function placeTitle(t: ThemeStrings, p: ThemePlace) {
  if (p === 'hub') return t.hall
  if (p === 'moon') return t.moonTitle
  return t.worlds[p].title
}
