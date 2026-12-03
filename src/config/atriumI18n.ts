import type { Lang } from './i18n'

export type Journey = 'guided' | 'personal' | 'free'
export const JOURNEYS: Journey[] = ['guided', 'personal', 'free']

export interface GateText {
  numeral: string
  inscription: string
  subtitle: string
  nour: string
  nourSimple: string
}

export interface AtriumStrings {
  location: string
  nourName: string
  nourRole: string
  intro: string[]
  introSimple: string[]
  welcomeBack: string[]
  personalizeAsk: string
  explorationHint: string
  explorationHintTouch: string
  coreTitle: string
  coreBody: string
  gates: Record<Journey, GateText>
  prompts: { core: string; nour: string; gate: (name: string) => string; exit: string; press: string; tap: string }
  controls: { continue: string; skip: string; replay: string; pause: string; resume: string; mute: string; unmute: string; ask: string; close: string }
  skipArrival: string
  ask: {
    title: string
    label: string
    placeholder: string
    send: string
    thinking: string
    suggestions: string[]
    sourceAi: string
    sourceScripted: string
    sourceNote: string
    empty: string
    voiceInput: string
    voiceListening: string
  }
  personalize: {
    title: string
    language: string
    modeLabel: string
    modes: Record<'text-voice' | 'text' | 'audio' | 'simple', string>
    access: string
    reducedMotion: string
    highContrast: string
    largeText: string
    captions: string
    audioDescriptions: string
    accessibleNav: string
    keyboardHints: string
    privacy: string
    begin: string
    defaults: string
    voiceNeedsSound: string
    turnSoundOn: string
    noVoice: string
  }
  gatePanel: { begin: string; notNow: string; destinationNote: string }
  pause: { title: string; resume: string; reset: string; replay: string; personalize: string; textVersion: string; exit: string; help: string }
  keys: { move: string; look: string; interact: string; pause: string; reset: string; touchMove: string; touchLook: string }
  nav: { title: string; core: string; nour: string; gate: (n: string) => string; exit: string; open: string }
  destination: { label: string; title: (name: string) => string; body: string; back: string }
  descriptions: { arrival: string; nour: string; core: string; gates: Record<Journey, string> }
  textVersion: { title: string; intro: string; transcript: string; journeys: string; choose: string; back: string }
  transition: string
  pointerLockHint: string
}

export const ATRIUM: Record<Lang, AtriumStrings> = {
  en: {
    location: 'Grand Atrium',
    nourName: 'NOUR',
    nourRole: 'Intelligent Museum Guide',
    intro: [
      'Welcome, Time Traveler.',
      'My name is NOUR, and I will be your guide through the Museum of Humanity.',
      'You are standing in the year 2046.',
      'Behind us lies forty years of discoveries, inventions, challenges, and extraordinary human achievements.',
      'From the technologies that changed our everyday lives to the ideas that helped us imagine a better world, every discovery has a story.',
      'But this museum is different.',
      'Here, you do not simply observe history. You experience it. You question it.',
      'And perhaps, you will help shape what comes next.',
      'Before we begin, tell me: how would you like to explore humanity’s story?',
    ],
    introSimple: [
      'Welcome, Time Traveler. I am NOUR, your guide.',
      'This museum shows forty years of human progress, from 2006 to 2046.',
      'Here you can look, ask questions, and choose your own path.',
      'How would you like to explore?',
    ],
    welcomeBack: ['Welcome back, Time Traveler.', 'The museum remembered you. Where shall we go today?'],
    personalizeAsk: 'Every visitor experiences knowledge differently. Let us make this journey yours.',
    explorationHint: 'Three journeys wait around this hall. Walk toward a gate, or ask me anything.',
    explorationHintTouch: 'Three journeys wait around this hall. Move with the left pad, look by dragging, or ask me anything.',
    coreTitle: 'The Humanity Core',
    coreBody:
      'Forty years of discoveries, challenges, and human imagination. Every achievement is part of a larger story — the story of humanity.',
    gates: {
      guided: {
        numeral: 'I',
        inscription: 'The Guided Journey',
        subtitle: 'Follow humanity through time.',
        nour: 'I will accompany you through the most important moments of humanity’s transformation.',
        nourSimple: 'I will walk with you through the key moments, year by year.',
      },
      personal: {
        numeral: 'II',
        inscription: 'Your Own Story',
        subtitle: 'Discover what inspires you.',
        nour: 'Choose the subjects that inspire you, and I will create a journey around your curiosity.',
        nourSimple: 'Pick the topics you like. I will build a visit around them.',
      },
      free: {
        numeral: 'III',
        inscription: 'Beyond the Known',
        subtitle: 'Explore without boundaries.',
        nour: 'The museum is yours to discover. Follow your curiosity wherever it takes you.',
        nourSimple: 'Go anywhere you like. There is no fixed path.',
      },
    },
    prompts: {
      core: 'Explore the Humanity Core',
      nour: 'Talk to NOUR',
      gate: (n) => `Approach: ${n}`,
      exit: 'Return to the entrance',
      press: 'Press E',
      tap: 'Tap',
    },
    controls: { continue: 'Continue', skip: 'Skip', replay: 'Replay', pause: 'Pause', resume: 'Resume', mute: 'Mute voice', unmute: 'Unmute voice', ask: 'Ask NOUR', close: 'Close' },
    skipArrival: 'Skip introduction',
    ask: {
      title: 'Ask NOUR',
      label: 'Your question',
      placeholder: 'Where am I?',
      send: 'Ask',
      thinking: 'NOUR is thinking…',
      suggestions: ['Where am I?', 'What is this museum?', 'Who are you?', 'What happened between 2006 and 2046?', 'How can I explore the museum?', 'Is this future real?'],
      sourceAi: 'Live AI answer',
      sourceScripted: 'Scripted answer',
      sourceNote: 'Live AI is not connected here, so NOUR answers from the museum’s prepared texts.',
      empty: 'Type a question first.',
      voiceInput: 'Speak your question',
      voiceListening: 'Listening…',
    },
    personalize: {
      title: 'Make this journey yours',
      language: 'Language',
      modeLabel: 'How NOUR speaks to you',
      modes: { 'text-voice': 'Text and voice', text: 'Text only', audio: 'Audio narration', simple: 'Simplified explanations' },
      access: 'Comfort and access',
      reducedMotion: 'Reduce motion',
      highContrast: 'High contrast',
      largeText: 'Larger text',
      captions: 'Captions',
      audioDescriptions: 'Audio descriptions',
      accessibleNav: 'Guided navigation (no walking needed)',
      keyboardHints: 'Show keyboard hints',
      privacy: 'Saved on this device only. Nothing is sent anywhere.',
      begin: 'Begin exploring',
      defaults: 'Use defaults',
      voiceNeedsSound: 'NOUR’s voice needs sound.',
      turnSoundOn: 'Turn sound on',
      noVoice: 'No voice for this language on this device — subtitles only.',
    },
    gatePanel: { begin: 'Begin this journey', notNow: 'Not now', destinationNote: 'Opens in the next chapter' },
    pause: {
      title: 'Paused',
      resume: 'Resume',
      reset: 'Reset position',
      replay: 'Replay NOUR’s introduction',
      personalize: 'Personalize',
      textVersion: 'Text version of the atrium',
      exit: 'Return to the entrance',
      help: 'Controls',
    },
    keys: {
      move: 'W A S D, Z Q S D or arrows — move',
      look: 'Click the view, then move the mouse — look',
      interact: 'E or Enter — interact',
      pause: 'Esc — pause',
      reset: 'R — reset position',
      touchMove: 'Left pad — move',
      touchLook: 'Drag — look',
    },
    nav: { title: 'Go to', core: 'The Humanity Core', nour: 'NOUR', gate: (n) => n, exit: 'The entrance', open: 'Destinations' },
    destination: {
      label: 'Development placeholder',
      title: (n) => n,
      body: 'Your choice is saved. This gallery is built in the next chapter of MUSEUM 2046.',
      back: 'Return to the Grand Atrium',
    },
    descriptions: {
      arrival:
        'You step out of the portal into a vast circular hall. Dark stone floor, tall titanium columns, a balcony ring, and a ceiling of golden concentric rings around a luminous opening. In the centre, a holographic Earth turns above a pedestal.',
      nour: 'To your left, a woman made of soft cyan light forms on a round platform: dark midnight-blue coat, gold collar, hair in a low bun. She smiles and raises her hand in welcome.',
      core: 'A five-metre holographic Earth: continents drawn in dots of light, thin lines of connection between cities, and three slow rings carrying the years 2006 to 2046.',
      gates: {
        guided: 'Gate I, on the left: a tall gold archway crowned by clock-like rings, a floating timeline from 2006 to 2046.',
        personal: 'Gate II, straight ahead: a cyan archway with a slowly turning network of light and five symbols: science, medicine, technology, education, environment.',
        free: 'Gate III, on the right: an open ivory passage with a compass rose on the floor and a long lit corridor beyond.',
      },
    },
    textVersion: {
      title: 'The Grand Atrium — text version',
      intro: 'Everything in the 3D atrium, as plain text.',
      transcript: 'NOUR’s welcome',
      journeys: 'Choose a journey',
      choose: 'Choose',
      back: 'Back to the 3D atrium',
    },
    transition: 'Crossing into the Grand Atrium…',
    pointerLockHint: 'Click the view to look around. Esc to release.',
  },

  fr: {
    location: 'Grand Atrium',
    nourName: 'NOUR',
    nourRole: 'Guide intelligente du musée',
    intro: [
      'Bienvenue, voyageur du temps.',
      'Je m’appelle NOUR, et je serai votre guide à travers le Musée de l’Humanité.',
      'Vous vous trouvez en l’an 2046.',
      'Derrière nous s’étendent quarante années de découvertes, d’inventions, de défis et de réussites humaines extraordinaires.',
      'Des technologies qui ont changé notre quotidien aux idées qui nous ont aidés à imaginer un monde meilleur, chaque découverte a une histoire.',
      'Mais ce musée est différent.',
      'Ici, vous n’observez pas seulement l’histoire. Vous la vivez. Vous l’interrogez.',
      'Et peut-être aiderez-vous à façonner la suite.',
      'Avant de commencer, dites-moi : comment souhaitez-vous explorer l’histoire de l’humanité ?',
    ],
    introSimple: [
      'Bienvenue, voyageur du temps. Je suis NOUR, votre guide.',
      'Ce musée montre quarante ans de progrès humain, de 2006 à 2046.',
      'Ici, vous pouvez regarder, poser des questions et choisir votre chemin.',
      'Comment voulez-vous explorer ?',
    ],
    welcomeBack: ['Bon retour, voyageur du temps.', 'Le musée se souvient de vous. Où allons-nous aujourd’hui ?'],
    personalizeAsk: 'Chaque visiteur vit le savoir à sa manière. Faisons de ce voyage le vôtre.',
    explorationHint: 'Trois voyages vous attendent autour de cette salle. Avancez vers une porte, ou posez-moi une question.',
    explorationHintTouch: 'Trois voyages vous attendent. Déplacez-vous avec le pavé gauche, regardez en glissant, ou posez-moi une question.',
    coreTitle: 'Le Cœur de l’Humanité',
    coreBody:
      'Quarante années de découvertes, de défis et d’imagination humaine. Chaque réussite fait partie d’une histoire plus grande — l’histoire de l’humanité.',
    gates: {
      guided: {
        numeral: 'I',
        inscription: 'Le Voyage Guidé',
        subtitle: 'Suivez l’humanité à travers le temps.',
        nour: 'Je vous accompagnerai à travers les moments les plus importants de la transformation de l’humanité.',
        nourSimple: 'Je vous montrerai les moments clés, année après année.',
      },
      personal: {
        numeral: 'II',
        inscription: 'Votre Propre Histoire',
        subtitle: 'Découvrez ce qui vous inspire.',
        nour: 'Choisissez les sujets qui vous inspirent, et je créerai un voyage autour de votre curiosité.',
        nourSimple: 'Choisissez vos sujets préférés. Je construirai une visite autour d’eux.',
      },
      free: {
        numeral: 'III',
        inscription: 'Au-delà du Connu',
        subtitle: 'Explorez sans limites.',
        nour: 'Le musée est à vous. Suivez votre curiosité, où qu’elle vous mène.',
        nourSimple: 'Allez où vous voulez. Il n’y a pas de chemin imposé.',
      },
    },
    prompts: {
      core: 'Explorer le Cœur de l’Humanité',
      nour: 'Parler à NOUR',
      gate: (n) => `S’approcher : ${n}`,
      exit: 'Revenir à l’entrée',
      press: 'Touche E',
      tap: 'Toucher',
    },
    controls: { continue: 'Continuer', skip: 'Passer', replay: 'Rejouer', pause: 'Pause', resume: 'Reprendre', mute: 'Couper la voix', unmute: 'Activer la voix', ask: 'Demander à NOUR', close: 'Fermer' },
    skipArrival: 'Passer l’introduction',
    ask: {
      title: 'Demander à NOUR',
      label: 'Votre question',
      placeholder: 'Où suis-je ?',
      send: 'Demander',
      thinking: 'NOUR réfléchit…',
      suggestions: ['Où suis-je ?', 'Qu’est-ce que ce musée ?', 'Qui êtes-vous ?', 'Que s’est-il passé entre 2006 et 2046 ?', 'Comment explorer le musée ?', 'Ce futur est-il réel ?'],
      sourceAi: 'Réponse de l’IA en direct',
      sourceScripted: 'Réponse préparée',
      sourceNote: 'L’IA en direct n’est pas connectée ici : NOUR répond avec les textes préparés du musée.',
      empty: 'Écrivez d’abord une question.',
      voiceInput: 'Dicter votre question',
      voiceListening: 'Écoute…',
    },
    personalize: {
      title: 'Faites de ce voyage le vôtre',
      language: 'Langue',
      modeLabel: 'Comment NOUR vous parle',
      modes: { 'text-voice': 'Texte et voix', text: 'Texte seulement', audio: 'Narration audio', simple: 'Explications simplifiées' },
      access: 'Confort et accès',
      reducedMotion: 'Réduire les animations',
      highContrast: 'Contraste élevé',
      largeText: 'Texte plus grand',
      captions: 'Sous-titres',
      audioDescriptions: 'Audiodescription',
      accessibleNav: 'Navigation guidée (sans marcher)',
      keyboardHints: 'Afficher les raccourcis clavier',
      privacy: 'Enregistré uniquement sur cet appareil. Rien n’est envoyé.',
      begin: 'Commencer l’exploration',
      defaults: 'Réglages par défaut',
      voiceNeedsSound: 'La voix de NOUR nécessite le son.',
      turnSoundOn: 'Activer le son',
      noVoice: 'Aucune voix pour cette langue sur cet appareil — sous-titres seulement.',
    },
    gatePanel: { begin: 'Commencer ce voyage', notNow: 'Pas maintenant', destinationNote: 'Ouvre au prochain chapitre' },
    pause: {
      title: 'Pause',
      resume: 'Reprendre',
      reset: 'Revenir au point de départ',
      replay: 'Revoir l’introduction de NOUR',
      personalize: 'Personnaliser',
      textVersion: 'Version texte de l’atrium',
      exit: 'Revenir à l’entrée',
      help: 'Commandes',
    },
    keys: {
      move: 'Z Q S D, W A S D ou flèches — se déplacer',
      look: 'Cliquez sur la vue puis bougez la souris — regarder',
      interact: 'E ou Entrée — interagir',
      pause: 'Échap — pause',
      reset: 'R — revenir au départ',
      touchMove: 'Pavé gauche — se déplacer',
      touchLook: 'Glisser — regarder',
    },
    nav: { title: 'Aller à', core: 'Le Cœur de l’Humanité', nour: 'NOUR', gate: (n) => n, exit: 'L’entrée', open: 'Destinations' },
    destination: {
      label: 'Espace en développement',
      title: (n) => n,
      body: 'Votre choix est enregistré. Cette galerie sera construite au prochain chapitre de MUSÉE 2046.',
      back: 'Revenir au Grand Atrium',
    },
    descriptions: {
      arrival:
        'Vous sortez du portail dans une immense salle circulaire. Sol de pierre sombre, hautes colonnes de titane, un balcon circulaire et un plafond d’anneaux dorés autour d’une ouverture lumineuse. Au centre, une Terre holographique tourne au-dessus d’un piédestal.',
      nour: 'À votre gauche, une femme faite de lumière cyan se forme sur une plateforme ronde : long manteau bleu nuit, col doré, cheveux en chignon bas. Elle sourit et lève la main pour vous accueillir.',
      core: 'Une Terre holographique de cinq mètres : continents dessinés en points de lumière, fines lignes reliant les villes, et trois anneaux lents portant les années 2006 à 2046.',
      gates: {
        guided: 'Porte I, à gauche : une haute arche dorée couronnée d’anneaux d’horloge et d’une frise chronologique de 2006 à 2046.',
        personal: 'Porte II, en face : une arche cyan avec un réseau de lumière qui tourne lentement et cinq symboles : science, médecine, technologie, éducation, environnement.',
        free: 'Porte III, à droite : un passage ouvert ivoire, une rose des vents au sol et un long couloir éclairé.',
      },
    },
    textVersion: {
      title: 'Le Grand Atrium — version texte',
      intro: 'Tout l’atrium 3D, en texte simple.',
      transcript: 'L’accueil de NOUR',
      journeys: 'Choisir un voyage',
      choose: 'Choisir',
      back: 'Revenir à l’atrium 3D',
    },
    transition: 'Passage vers le Grand Atrium…',
    pointerLockHint: 'Cliquez sur la vue pour regarder autour. Échap pour libérer.',
  },

  ar: {
    location: 'البهو الكبير',
    nourName: 'نور',
    nourRole: 'المرشدة الذكية للمتحف',
    intro: [
      'مرحبًا بك يا مسافر الزمن.',
      'اسمي نور، وسأكون مرشدتك في متحف الإنسانية.',
      'أنت تقف الآن في عام 2046.',
      'خلفنا أربعون عامًا من الاكتشافات والاختراعات والتحديات والإنجازات الإنسانية الاستثنائية.',
      'من التقنيات التي غيّرت حياتنا اليومية إلى الأفكار التي ساعدتنا على تخيّل عالم أفضل، لكل اكتشاف قصة.',
      'لكن هذا المتحف مختلف.',
      'هنا، لا تكتفي بمشاهدة التاريخ. بل تعيشه. وتسائله.',
      'وربما تساعد في رسم ما سيأتي بعده.',
      'قبل أن نبدأ، أخبرني: كيف تودّ أن تستكشف قصة الإنسانية؟',
    ],
    introSimple: [
      'مرحبًا يا مسافر الزمن. أنا نور، مرشدتك.',
      'يعرض هذا المتحف أربعين عامًا من التقدّم الإنساني، من 2006 إلى 2046.',
      'هنا يمكنك أن تشاهد وتسأل وتختار طريقك.',
      'كيف تودّ أن تستكشف؟',
    ],
    welcomeBack: ['أهلًا بعودتك يا مسافر الزمن.', 'المتحف يتذكّرك. إلى أين نذهب اليوم؟'],
    personalizeAsk: 'كل زائر يعيش المعرفة على طريقته. لنجعل هذه الرحلة رحلتك.',
    explorationHint: 'ثلاث رحلات تنتظرك حول هذه القاعة. تقدّم نحو إحدى البوابات، أو اسألني ما تشاء.',
    explorationHintTouch: 'ثلاث رحلات تنتظرك. تحرّك باللوحة اليسرى، وانظر بالسحب، أو اسألني ما تشاء.',
    coreTitle: 'قلب الإنسانية',
    coreBody: 'أربعون عامًا من الاكتشافات والتحديات والخيال الإنساني. كل إنجاز جزء من قصة أكبر — قصة الإنسانية.',
    gates: {
      guided: {
        numeral: 'I',
        inscription: 'الرحلة المرشدة',
        subtitle: 'اتبع الإنسانية عبر الزمن.',
        nour: 'سأرافقك عبر أهم لحظات تحوّل الإنسانية.',
        nourSimple: 'سأمشي معك عبر اللحظات المهمة، سنة بعد سنة.',
      },
      personal: {
        numeral: 'II',
        inscription: 'قصتك الخاصة',
        subtitle: 'اكتشف ما يلهمك.',
        nour: 'اختر المواضيع التي تلهمك، وسأصمّم رحلة حول فضولك.',
        nourSimple: 'اختر المواضيع التي تحبها، وسأبني زيارة حولها.',
      },
      free: {
        numeral: 'III',
        inscription: 'ما وراء المعروف',
        subtitle: 'استكشف بلا حدود.',
        nour: 'المتحف لك لتكتشفه. اتبع فضولك أينما قادك.',
        nourSimple: 'اذهب حيث تشاء. لا يوجد مسار محدّد.',
      },
    },
    prompts: {
      core: 'استكشف قلب الإنسانية',
      nour: 'تحدّث إلى نور',
      gate: (n) => `اقترب: ${n}`,
      exit: 'العودة إلى المدخل',
      press: 'اضغط E',
      tap: 'المس',
    },
    controls: { continue: 'متابعة', skip: 'تخطٍّ', replay: 'إعادة', pause: 'إيقاف مؤقت', resume: 'استئناف', mute: 'كتم الصوت', unmute: 'تشغيل الصوت', ask: 'اسأل نور', close: 'إغلاق' },
    skipArrival: 'تخطَّ المقدمة',
    ask: {
      title: 'اسأل نور',
      label: 'سؤالك',
      placeholder: 'أين أنا؟',
      send: 'اسأل',
      thinking: 'نور تفكّر…',
      suggestions: ['أين أنا؟', 'ما هذا المتحف؟', 'من أنتِ؟', 'ماذا حدث بين 2006 و2046؟', 'كيف أستكشف المتحف؟', 'هل هذا المستقبل حقيقي؟'],
      sourceAi: 'إجابة مباشرة من الذكاء الاصطناعي',
      sourceScripted: 'إجابة مُعدّة مسبقًا',
      sourceNote: 'الذكاء الاصطناعي المباشر غير متصل هنا، لذا تجيب نور من نصوص المتحف المُعدّة.',
      empty: 'اكتب سؤالًا أولًا.',
      voiceInput: 'قل سؤالك',
      voiceListening: 'أستمع…',
    },
    personalize: {
      title: 'اجعل هذه الرحلة رحلتك',
      language: 'اللغة',
      modeLabel: 'كيف تخاطبك نور',
      modes: { 'text-voice': 'نص وصوت', text: 'نص فقط', audio: 'سرد صوتي', simple: 'شروح مبسّطة' },
      access: 'الراحة وإمكانية الوصول',
      reducedMotion: 'تقليل الحركة',
      highContrast: 'تباين عالٍ',
      largeText: 'نص أكبر',
      captions: 'الترجمة النصية',
      audioDescriptions: 'الوصف الصوتي',
      accessibleNav: 'تنقّل موجَّه (دون مشي)',
      keyboardHints: 'إظهار اختصارات لوحة المفاتيح',
      privacy: 'تُحفظ على هذا الجهاز فقط. لا يُرسل أي شيء.',
      begin: 'ابدأ الاستكشاف',
      defaults: 'الإعدادات الافتراضية',
      voiceNeedsSound: 'صوت نور يحتاج إلى تشغيل الصوت.',
      turnSoundOn: 'تشغيل الصوت',
      noVoice: 'لا يوجد صوت لهذه اللغة على هذا الجهاز — نص فقط.',
    },
    gatePanel: { begin: 'ابدأ هذه الرحلة', notNow: 'ليس الآن', destinationNote: 'تُفتح في الفصل القادم' },
    pause: {
      title: 'إيقاف مؤقت',
      resume: 'استئناف',
      reset: 'العودة إلى نقطة البداية',
      replay: 'إعادة تقديم نور',
      personalize: 'تخصيص',
      textVersion: 'النسخة النصية للبهو',
      exit: 'العودة إلى المدخل',
      help: 'التحكّم',
    },
    keys: {
      move: 'W A S D أو Z Q S D أو الأسهم — التحرّك',
      look: 'انقر على المشهد ثم حرّك الفأرة — النظر',
      interact: 'E أو Enter — التفاعل',
      pause: 'Esc — إيقاف مؤقت',
      reset: 'R — العودة إلى البداية',
      touchMove: 'اللوحة اليسرى — التحرّك',
      touchLook: 'السحب — النظر',
    },
    nav: { title: 'انتقل إلى', core: 'قلب الإنسانية', nour: 'نور', gate: (n) => n, exit: 'المدخل', open: 'الوجهات' },
    destination: {
      label: 'مساحة قيد التطوير',
      title: (n) => n,
      body: 'تم حفظ اختيارك. ستُبنى هذه القاعة في الفصل القادم من متحف 2046.',
      back: 'العودة إلى البهو الكبير',
    },
    descriptions: {
      arrival:
        'تخرج من البوابة إلى قاعة دائرية واسعة. أرضية من حجر داكن، وأعمدة عالية من التيتانيوم، وشرفة دائرية، وسقف من حلقات ذهبية متحدة المركز حول فتحة مضيئة. في الوسط، أرض هولوغرافية تدور فوق قاعدة.',
      nour: 'إلى يسارك، تتشكّل امرأة من ضوء سماوي هادئ على منصة دائرية: معطف طويل بلون أزرق ليلي، وياقة ذهبية، وشعر مرفوع. تبتسم وترفع يدها للترحيب.',
      core: 'أرض هولوغرافية بقطر خمسة أمتار: قارات مرسومة بنقاط من الضوء، وخطوط رفيعة تصل المدن، وثلاث حلقات بطيئة تحمل السنوات من 2006 إلى 2046.',
      gates: {
        guided: 'البوابة الأولى، على اليسار: قوس ذهبي عالٍ تعلوه حلقات تشبه الساعة وخط زمني من 2006 إلى 2046.',
        personal: 'البوابة الثانية، أمامك: قوس سماوي مع شبكة ضوئية تدور ببطء وخمسة رموز: العلوم، الطب، التقنية، التعليم، البيئة.',
        free: 'البوابة الثالثة، على اليمين: ممرّ مفتوح بلون عاجي، وردة رياح على الأرض، وممرّ طويل مضاء.',
      },
    },
    textVersion: {
      title: 'البهو الكبير — النسخة النصية',
      intro: 'كل ما في البهو ثلاثي الأبعاد، كنص بسيط.',
      transcript: 'ترحيب نور',
      journeys: 'اختر رحلة',
      choose: 'اختر',
      back: 'العودة إلى البهو ثلاثي الأبعاد',
    },
    transition: 'العبور إلى البهو الكبير…',
    pointerLockHint: 'انقر على المشهد للنظر حولك. Esc للتحرير.',
  },
}
