import type { Artifact, Era } from './types.ts'

export const ERA_2046: Era = {
  id: '2046',
  year: 2046,
  kind: 'speculative',
  color: '#ffd27a',
  experience: '2046-priorities',
  artifacts: ['2046-health', '2046-education', '2046-energy', '2046-space', '2046-humanity'],
  text: {
    en: {
      title: 'The World We Could Build',
      subtitle: 'Imagined scenario — a hopeful civilisation of knowledge, nature and cooperation',
      narration: [
        'Welcome to 2046 — not the future as it must be, but the future as it could be.',
        'The greatest achievements of humanity are not simply faster computers, taller buildings, or more intelligent machines.',
        'They are the opportunities we create, the lives we improve, the knowledge we share, and the people we refuse to leave behind.',
      ],
      arrival:
        'A wide, sunlit terrace under a clear golden sky. Curved architecture of titanium and gold rises among gardens and reflecting pools; distant solar sails and wind turbines turn slowly. Holographic science installations float above pavilions. At the centre stands the Tree of Humanity, with golden roots and branches of light.',
      installation: {
        title: 'The Tree of Humanity',
        body: 'A monumental sculpture of metal and living forms. Its golden roots carry the achievements you saw in 2006, 2016 and 2026; its trunk stands for humanity’s shared knowledge; its six great branches are possible futures. Choose what humanity should prioritise, and the branches you choose will light up.',
      },
      experience: {
        title: 'Future priorities',
        intro: 'What should humanity prioritise over the next twenty years? Choose one or more. Your choices are stored only on this device, as part of your journey.',
      },
      summary:
        'Imagined scenario, not a prediction: a future where healthcare, education, clean energy, space science and cooperation are shared widely. It does not claim that technology solves every problem; it depends on human choices.',
    },
    fr: {
      title: 'Le monde que nous pourrions bâtir',
      subtitle: 'Scénario imaginé — une civilisation porteuse d’espoir, faite de savoir, de nature et de coopération',
      narration: [
        "Bienvenue en 2046 — non pas l'avenir tel qu'il doit être, mais l'avenir tel qu'il pourrait être.",
        "Les plus grandes réussites de l'humanité ne sont pas simplement des ordinateurs plus rapides, des bâtiments plus hauts ou des machines plus intelligentes.",
        'Ce sont les opportunités que nous créons, les vies que nous améliorons, les savoirs que nous partageons et les personnes que nous refusons de laisser de côté.',
      ],
      arrival:
        'Une vaste terrasse ensoleillée sous un ciel doré et limpide. Une architecture courbe de titane et d’or s’élève parmi les jardins et les bassins ; au loin, des voiles solaires et des éoliennes tournent lentement. Des installations scientifiques holographiques flottent au-dessus des pavillons. Au centre se dresse l’Arbre de l’Humanité, aux racines dorées et aux branches de lumière.',
      installation: {
        title: "L'Arbre de l'Humanité",
        body: 'Une sculpture monumentale de métal et de formes vivantes. Ses racines dorées portent les réalisations vues en 2006, 2016 et 2026 ; son tronc représente le savoir partagé de l’humanité ; ses six grandes branches sont des avenirs possibles. Choisissez ce que l’humanité devrait prioriser, et les branches choisies s’illumineront.',
      },
      experience: {
        title: 'Priorités pour l’avenir',
        intro: 'Que devrait prioriser l’humanité au cours des vingt prochaines années ? Choisissez une ou plusieurs réponses. Vos choix sont enregistrés uniquement sur cet appareil, dans votre parcours.',
      },
      summary:
        'Scénario imaginé, pas une prédiction : un avenir où la santé, l’éducation, l’énergie propre, la science spatiale et la coopération sont largement partagées. Il ne prétend pas que la technologie résout tous les problèmes ; il dépend des choix humains.',
    },
    ar: {
      title: 'العالم الذي يمكننا بناؤه',
      subtitle: 'سيناريو متخيَّل — حضارة يحدوها الأمل، قوامها المعرفة والطبيعة والتعاون',
      narration: [
        'مرحبًا بك في عام 2046 — ليس المستقبل كما يجب أن يكون، بل المستقبل كما يمكن أن يكون.',
        'إنّ أعظم إنجازات البشرية ليست مجرد حواسيب أسرع، أو مبانٍ أعلى، أو آلات أكثر ذكاءً.',
        'إنها الفرص التي نصنعها، والحياة التي نحسّنها، والمعرفة التي نتشاركها، والناس الذين نرفض أن نتركهم خلفنا.',
      ],
      arrival:
        'شرفة واسعة مشمسة تحت سماء ذهبية صافية. عمارة منحنية من التيتانيوم والذهب ترتفع بين الحدائق والأحواض العاكسة؛ وفي البعيد أشرعة شمسية وتوربينات رياح تدور ببطء. وتطفو منشآت علمية ثلاثية الأبعاد فوق الأجنحة. وفي الوسط تقف شجرة الإنسانية بجذورها الذهبية وأغصانها المضيئة.',
      installation: {
        title: 'شجرة الإنسانية',
        body: 'منحوتة ضخمة من المعدن والأشكال الحية. تحمل جذورها الذهبية الإنجازات التي رأيتها في 2006 و2016 و2026؛ ويرمز جذعها إلى المعرفة المشتركة للبشرية؛ وأغصانها الستة الكبرى مستقبلات ممكنة. اختر ما ينبغي أن تجعله البشرية أولوية، وستضيء الأغصان التي تختارها.',
      },
      experience: {
        title: 'أولويات المستقبل',
        intro: 'ما الذي ينبغي أن تجعله البشرية أولوية خلال العشرين عامًا القادمة؟ اختر إجابة واحدة أو أكثر. تُحفظ اختياراتك على هذا الجهاز فقط، ضمن رحلتك.',
      },
      summary:
        'سيناريو متخيَّل وليس تنبؤًا: مستقبل تُتقاسم فيه الرعاية الصحية والتعليم والطاقة النظيفة وعلوم الفضاء والتعاون على نطاق واسع. ولا يدّعي أن التكنولوجيا تحل كل المشكلات؛ فهو رهن بخيارات البشر.',
    },
  },
}

export const ARTIFACTS_2046: Artifact[] = [
  {
    id: '2046-health',
    era: '2046',
    category: 'healthcare',
    kind: 'speculative',
    model: 'health2046',
    sources: [{ label: 'Inspired by: WHO — Universal health coverage', url: 'https://www.who.int/health-topics/universal-health-coverage' }],
    text: {
      en: {
        title: 'Future healthcare',
        period: 'Imagined, 2046',
        context:
          'Imagine medicine tailored to each person, early-warning monitoring that catches illness before it becomes serious, and treatments developed faster through open, shared science — available to everyone, not only to the wealthy.',
        why: 'Health shapes every other opportunity: learning, work, family life. A future worth building would close the gaps in life expectancy between and within countries.',
        impact: 'It would demand consent and privacy for intimate data, fair prices, and health workers trained and paid in every region.',
        narration: 'Imagine care that knows you, warns you early and costs you no more than you can pay. The hardest part would not be the technology — it would be fairness.',
        access: 'An imagined floating hologram of a slowly turning double helix surrounded by soft rings of light, above a white pavilion with a heart symbol.',
      },
      fr: {
        title: 'La santé de demain',
        period: 'Imaginé, 2046',
        context:
          'Imaginez une médecine adaptée à chaque personne, une surveillance capable de repérer une maladie avant qu’elle ne s’aggrave, et des traitements mis au point plus vite grâce à une science ouverte et partagée — accessibles à tous, pas seulement aux plus riches.',
        why: 'La santé conditionne toutes les autres possibilités : apprendre, travailler, vivre en famille. Un avenir digne d’être bâti réduirait les écarts d’espérance de vie entre les pays et en leur sein.',
        impact: 'Cela exigerait le consentement et la confidentialité pour des données intimes, des prix justes, et des soignants formés et rémunérés dans chaque région.',
        narration: 'Imaginez des soins qui vous connaissent, vous alertent tôt et ne coûtent pas plus que ce que vous pouvez payer. Le plus difficile ne serait pas la technologie, mais l’équité.',
        access: 'Un hologramme imaginé : une double hélice qui tourne lentement, entourée d’anneaux de lumière douce, au-dessus d’un pavillon blanc orné d’un cœur.',
      },
      ar: {
        title: 'الرعاية الصحية في المستقبل',
        period: 'متخيَّل، 2046',
        context:
          'تخيّل طبًا مصمّمًا لكل شخص، ورصدًا مبكرًا يكتشف المرض قبل أن يشتد، وعلاجات تُطوَّر بسرعة أكبر بفضل علم مفتوح ومشترك — متاحة للجميع لا للأثرياء وحدهم.',
        why: 'تؤثر الصحة في كل فرصة أخرى: التعلّم والعمل والحياة الأسرية. والمستقبل الجدير بالبناء هو الذي يضيّق الفجوات في متوسط العمر بين البلدان وداخلها.',
        impact: 'وسيتطلب ذلك الموافقة وحماية خصوصية البيانات الشخصية الحساسة، وأسعارًا عادلة، وعاملين صحيين مدرَّبين ومأجورين في كل منطقة.',
        narration: 'تخيّل رعاية تعرفك، وتنبّهك مبكرًا، ولا تكلّفك أكثر مما تستطيع. ولن تكون التكنولوجيا أصعب ما في الأمر، بل العدالة.',
        access: 'صورة ثلاثية الأبعاد متخيَّلة لحلزون مزدوج يدور ببطء تحيط به حلقات من ضوء ناعم، فوق جناح أبيض عليه رمز قلب.',
      },
    },
  },
  {
    id: '2046-education',
    era: '2046',
    category: 'education',
    kind: 'speculative',
    model: 'education2046',
    sources: [{ label: 'Inspired by: UNESCO — Education', url: 'https://www.unesco.org/en/education' }],
    text: {
      en: {
        title: 'Future education',
        period: 'Imagined, 2046',
        context:
          'Imagine a world where knowledge is available to anyone, anywhere, in any language and any format — sign language, audio, braille or simple language — and where learning continues throughout life as a right.',
        why: 'Talent is everywhere; opportunity is not. Removing barriers of geography and physical ability would let far more people contribute their ideas.',
        impact: 'Open knowledge would still need teachers, mentors and communities, and protection against misinformation and against the loss of local languages.',
        narration: 'Imagine a library with no walls, open in every language and every format, for every age. Knowledge grows when it is shared.',
        access: 'An imagined open pavilion where floating panels of light display text, symbols and sign-language figures, arranged like the pages of a giant open book.',
      },
      fr: {
        title: "L'éducation de demain",
        period: 'Imaginé, 2046',
        context:
          'Imaginez un monde où le savoir est accessible à tous, partout, dans toutes les langues et sous toutes les formes — langue des signes, audio, braille ou langage simple — et où apprendre tout au long de la vie est un droit.',
        why: 'Le talent est partout ; les opportunités, non. Supprimer les obstacles géographiques et physiques permettrait à bien plus de personnes d’apporter leurs idées.',
        impact: 'Un savoir ouvert aurait toujours besoin d’enseignants, de mentors et de communautés, et de protections contre la désinformation et la disparition des langues locales.',
        narration: 'Imaginez une bibliothèque sans murs, ouverte dans toutes les langues et sous toutes les formes, à tous les âges. Le savoir grandit quand on le partage.',
        access: 'Un pavillon ouvert imaginé où flottent des panneaux de lumière affichant textes, symboles et figures en langue des signes, disposés comme les pages d’un livre géant ouvert.',
      },
      ar: {
        title: 'التعليم في المستقبل',
        period: 'متخيَّل، 2046',
        context:
          'تخيّل عالمًا تكون فيه المعرفة متاحة لأي شخص، في أي مكان، بأي لغة وبأي صيغة — لغة الإشارة أو الصوت أو طريقة برايل أو اللغة المبسّطة — ويكون فيه التعلّم مدى الحياة حقًا للجميع.',
        why: 'الموهبة موجودة في كل مكان؛ أما الفرص فلا. وإزالة حواجز الجغرافيا والقدرة الجسدية ستتيح لعدد أكبر بكثير من الناس أن يسهموا بأفكارهم.',
        impact: 'وستظل المعرفة المفتوحة بحاجة إلى معلّمين ومرشدين ومجتمعات، وإلى حماية من المعلومات المضللة ومن اندثار اللغات المحلية.',
        narration: 'تخيّل مكتبة بلا جدران، مفتوحة بكل اللغات وبكل الصيغ ولكل الأعمار. فالمعرفة تنمو حين نتقاسمها.',
        access: 'جناح مفتوح متخيَّل تطفو فيه ألواح من الضوء تعرض نصوصًا ورموزًا وأشكالًا بلغة الإشارة، مرتّبة كصفحات كتاب عملاق مفتوح.',
      },
    },
  },
  {
    id: '2046-energy',
    era: '2046',
    category: 'energy',
    kind: 'speculative',
    model: 'energy2046',
    compare: 'cmp-energy',
    sources: [
      { label: 'Inspired by: IEA — Net Zero Roadmap (2023 update)', url: 'https://www.iea.org/reports/net-zero-roadmap-a-global-pathway-to-keep-the-15-0c-goal-in-reach' },
      { label: 'Inspired by: IRENA — International Renewable Energy Agency', url: 'https://www.irena.org/' },
    ],
    text: {
      en: {
        title: 'Future energy',
        period: 'Imagined, 2046',
        context:
          'Imagine clean power systems linking deserts, coasts and cities: solar fields, offshore wind, long-duration storage and clean fuels such as green hydrogen. In this imagined scenario, Mauritania’s sunshine and Atlantic winds power desalination plants and clean-fuel exports, with jobs and training for local communities.',
        why: 'Energy that is clean, affordable and reliable underpins health, education and livelihoods — and limits climate change.',
        impact: 'Questions remain: land and water use, fair sharing of benefits with host communities, recycling of materials, and reaching the people who still have no electricity.',
        narration: 'Imagine the desert’s sun and the ocean’s wind powering cities, factories and clean water — and the people who live there sharing the benefits.',
        access: 'An imagined landscape of tall, sail-shaped solar collectors and slender offshore wind turbines along a coastline, connected by glowing lines to a small coastal city.',
      },
      fr: {
        title: "L'énergie de demain",
        period: 'Imaginé, 2046',
        context:
          'Imaginez des systèmes électriques propres reliant déserts, côtes et villes : champs solaires, éolien en mer, stockage de longue durée et carburants propres comme l’hydrogène vert. Dans ce scénario imaginé, le soleil et les vents atlantiques de la Mauritanie alimentent des usines de dessalement et des exportations de carburants propres, avec des emplois et des formations pour les communautés locales.',
        why: 'Une énergie propre, abordable et fiable soutient la santé, l’éducation et les moyens de subsistance — et limite le changement climatique.',
        impact: 'Des questions demeurent : usage des terres et de l’eau, partage équitable des bénéfices avec les communautés d’accueil, recyclage des matériaux, et accès pour les personnes encore privées d’électricité.',
        narration: 'Imaginez le soleil du désert et le vent de l’océan alimentant villes, usines et eau potable — et les habitants de ces régions partageant les bénéfices.',
        access: 'Un paysage imaginé de hauts capteurs solaires en forme de voiles et de fines éoliennes en mer le long d’une côte, reliés par des lignes lumineuses à une petite ville côtière.',
      },
      ar: {
        title: 'الطاقة في المستقبل',
        period: 'متخيَّل، 2046',
        context:
          'تخيّل أنظمة كهرباء نظيفة تربط الصحاري بالسواحل والمدن: حقول شمسية، وطاقة رياح بحرية، وتخزين طويل الأمد، ووقود نظيف مثل الهيدروجين الأخضر. وفي هذا السيناريو المتخيَّل، تزوّد شمس موريتانيا ورياحها الأطلسية محطات التحلية وصادرات الوقود النظيف بالطاقة، مع وظائف وتدريب للمجتمعات المحلية.',
        why: 'الطاقة النظيفة الميسورة الموثوقة ركيزة للصحة والتعليم وسبل العيش — وهي تحدّ من تغيّر المناخ.',
        impact: 'وتبقى أسئلة قائمة: استخدام الأراضي والمياه، والتقاسم العادل للمنافع مع المجتمعات المضيفة، وإعادة تدوير المواد، والوصول إلى من لا يزالون محرومين من الكهرباء.',
        narration: 'تخيّل شمس الصحراء ورياح المحيط تمدّ المدن والمصانع ومياه الشرب بالطاقة — ويتقاسم سكان تلك المناطق منافعها.',
        access: 'مشهد متخيَّل لمجمّعات شمسية طويلة على شكل أشرعة وتوربينات رياح بحرية رشيقة على امتداد ساحل، تربطها خطوط مضيئة بمدينة ساحلية صغيرة.',
      },
    },
  },
  {
    id: '2046-space',
    era: '2046',
    category: 'science',
    kind: 'speculative',
    model: 'space2046',
    sources: [
      { label: 'Inspired by: NASA — Artemis programme', url: 'https://www.nasa.gov/humans-in-space/artemis/' },
      { label: 'Inspired by: ESA — Human and robotic exploration', url: 'https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration' },
    ],
    text: {
      en: {
        title: 'Future space exploration',
        period: 'Concept, 2046',
        context:
          'Concept: international research stations on the Moon, robotic and crewed missions toward Mars, and telescopes searching the atmospheres of distant planets for signs of life — built through cooperation between many nations.',
        why: 'Exploring space expands scientific knowledge, inspires young people and produces technologies useful on Earth.',
        impact: 'It raises questions of cost, safety, environmental protection in space and on Earth, and who decides — space belongs to all humanity.',
        narration: 'This is a concept, not a promise: a Moon base shared by many nations, and telescopes looking for life among the stars.',
        access: 'An imagined model of a domed lunar research station half-buried in grey regolith, with solar panels and a small rover, beneath a hologram of Mars and its orbiting moons.',
      },
      fr: {
        title: "L'exploration spatiale de demain",
        period: 'Concept, 2046',
        context:
          'Concept : des stations de recherche internationales sur la Lune, des missions robotiques et habitées vers Mars, et des télescopes qui scrutent l’atmosphère de planètes lointaines à la recherche de signes de vie — construits grâce à la coopération de nombreuses nations.',
        why: 'Explorer l’espace élargit le savoir scientifique, inspire les jeunes et produit des technologies utiles sur Terre.',
        impact: 'Cela soulève des questions de coût, de sécurité, de protection de l’environnement dans l’espace et sur Terre, et de gouvernance — l’espace appartient à toute l’humanité.',
        narration: 'Ceci est un concept, pas une promesse : une base lunaire partagée par de nombreuses nations, et des télescopes qui cherchent la vie parmi les étoiles.',
        access: 'Une maquette imaginée de station de recherche lunaire à dômes, à demi enfouie dans un régolithe gris, avec des panneaux solaires et un petit rover, sous un hologramme de Mars et de ses lunes.',
      },
      ar: {
        title: 'استكشاف الفضاء في المستقبل',
        period: 'مفهوم، 2046',
        context:
          'مفهوم: محطات بحثية دولية على سطح القمر، وبعثات آلية ومأهولة نحو المريخ، وتلسكوبات تفتّش أجواء الكواكب البعيدة بحثًا عن علامات الحياة — تُبنى بالتعاون بين دول كثيرة.',
        why: 'يوسّع استكشاف الفضاء المعرفة العلمية، ويلهم الشباب، وينتج تقنيات مفيدة على الأرض.',
        impact: 'ويطرح أسئلة حول الكلفة والسلامة وحماية البيئة في الفضاء وعلى الأرض، وحول من يقرّر — فالفضاء ملك للبشرية جمعاء.',
        narration: 'هذا مفهوم وليس وعدًا: قاعدة على القمر تتقاسمها دول كثيرة، وتلسكوبات تبحث عن الحياة بين النجوم.',
        access: 'مجسّم متخيَّل لمحطة بحث قمرية ذات قباب مطمورة جزئيًا في تربة رمادية، مع ألواح شمسية ومركبة جوّالة صغيرة، تحت صورة ثلاثية الأبعاد للمريخ وقمريه.',
      },
    },
  },
  {
    id: '2046-humanity',
    era: '2046',
    category: 'humanity',
    kind: 'speculative',
    model: 'humanity2046',
    sources: [{ label: 'Inspired by: United Nations — Sustainable Development Goals', url: 'https://sdgs.un.org/goals' }],
    text: {
      en: {
        title: 'Future humanity',
        period: 'Imagined, 2046',
        context:
          'Imagine progress measured by people: cooperation between nations, respect for cultural diversity, ethical technology, accessibility as standard, and equal opportunity regardless of where someone is born.',
        why: 'Every achievement in this journey — the phone, the network, the cure, the telescope — was the work of many people building on each other’s ideas.',
        impact: 'None of this happens automatically. It depends on choices, institutions and everyday actions — including yours.',
        narration: 'Of all the futures in this museum, this one matters most: a humanity that cooperates, respects its differences, and leaves no one behind.',
        access: 'An imagined circle of tall, slender figures of light standing hand in hand around a small glowing Earth, each figure a different colour.',
      },
      fr: {
        title: "L'humanité de demain",
        period: 'Imaginé, 2046',
        context:
          'Imaginez un progrès mesuré à l’aune des personnes : coopération entre les nations, respect de la diversité culturelle, technologies éthiques, accessibilité par défaut et égalité des chances quel que soit le lieu de naissance.',
        why: 'Chaque réalisation de ce parcours — le téléphone, le réseau, le traitement, le télescope — est l’œuvre de nombreuses personnes s’appuyant sur les idées des autres.',
        impact: 'Rien de tout cela n’arrive automatiquement. Cela dépend de choix, d’institutions et de gestes quotidiens — y compris les vôtres.',
        narration: 'De tous les avenirs de ce musée, celui-ci compte le plus : une humanité qui coopère, respecte ses différences et ne laisse personne de côté.',
        access: 'Un cercle imaginé de grandes silhouettes fines faites de lumière, se tenant par la main autour d’une petite Terre lumineuse, chacune d’une couleur différente.',
      },
      ar: {
        title: 'الإنسانية في المستقبل',
        period: 'متخيَّل، 2046',
        context:
          'تخيّل تقدّمًا يُقاس بالناس: تعاون بين الدول، واحترام للتنوع الثقافي، وتكنولوجيا أخلاقية، وإتاحة للجميع بوصفها قاعدة، وتكافؤ في الفرص أيًّا كان مكان الولادة.',
        why: 'كل إنجاز في هذه الرحلة — الهاتف، والشبكة، والعلاج، والتلسكوب — كان ثمرة عمل كثيرين بنى بعضهم على أفكار بعض.',
        impact: 'لا شيء من ذلك يحدث تلقائيًا. إنه رهن بالخيارات والمؤسسات والأفعال اليومية — بما فيها أفعالك.',
        narration: 'من بين كل المستقبلات في هذا المتحف، هذا هو الأهم: بشرية تتعاون، وتحترم اختلافاتها، ولا تترك أحدًا خلفها.',
        access: 'دائرة متخيَّلة من أشكال طويلة رشيقة من الضوء متشابكة الأيدي حول كرة أرضية صغيرة مضيئة، ولكل شكل لون مختلف.',
      },
    },
  },
]
