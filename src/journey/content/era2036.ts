import type { Artifact, Era } from './types.ts'

const AT_REPORT = { label: 'Inspired by: WHO & UNICEF — Global report on assistive technology (2022)', url: 'https://www.who.int/publications/i/item/9789240049451' }

export const ERA_2036: Era = {
  id: '2036',
  year: 2036,
  kind: 'speculative',
  color: '#7fdc9a',
  experience: '2036-sim',
  artifacts: ['2036-health', '2036-cities', '2036-education', '2036-robotics', '2036-water'],
  text: {
    en: {
      title: 'The Great Transition',
      subtitle: 'Imagined scenario — a sustainable, accessible city district of 2036',
      narration: [
        'Imagine the year 2036.',
        'What if cities were designed not only to become smarter, but also to become more sustainable and accessible?',
        'What if technology helped communities use fewer resources, improve healthcare, and create better opportunities?',
        'This is one possible future — and its success depends on the choices humanity makes today.',
      ],
      arrival:
        'An imagined city district under a bright sky: terraced buildings covered in plants and solar roofs, a quiet electric tram gliding past, wide ramps and benches, a water channel and small monitoring posts. In the centre, a large model of the whole city on a round table.',
      installation: {
        title: 'A city that can be adjusted',
        body: 'A miniature imagined city: buildings, roads, a tram loop, solar and wind farms, a water reservoir, parks and step-free paths. Select a system to see how it works, then try the simulation to balance energy, transport and water.',
      },
      experience: {
        title: 'Balance the city',
        intro: 'You have a limited budget of effort. Share it between clean energy, public transport and water conservation, and watch the model city respond. The results come from a simple illustrative model, not a forecast: every choice has trade-offs.',
      },
      summary:
        'Imagined scenario, not a prediction. A district where buildings produce energy, transport is electric and accessible, water is recycled, and technology supports healthcare, education and independent living — inspired by today’s research and goals such as the UN Sustainable Development Goals.',
    },
    fr: {
      title: 'La grande transition',
      subtitle: 'Scénario imaginé — un quartier urbain durable et accessible en 2036',
      narration: [
        "Imaginez l'année 2036.",
        'Et si les villes étaient conçues non seulement pour devenir plus intelligentes, mais aussi plus durables et plus accessibles ?',
        'Et si la technologie aidait les communautés à consommer moins de ressources, à améliorer la santé et à créer de meilleures opportunités ?',
        "Ce n'est qu'un avenir possible — et sa réussite dépend des choix que l'humanité fait aujourd'hui.",
      ],
      arrival:
        'Un quartier imaginé sous un ciel lumineux : des immeubles en terrasses couverts de plantes et de toits solaires, un tramway électrique silencieux, de larges rampes et des bancs, un canal et de petites bornes de surveillance. Au centre, une grande maquette de toute la ville sur une table ronde.',
      installation: {
        title: 'Une ville que l’on peut ajuster',
        body: 'Une ville imaginée en miniature : bâtiments, rues, une boucle de tramway, des fermes solaires et éoliennes, un réservoir d’eau, des parcs et des cheminements sans marche. Sélectionnez un système pour voir comment il fonctionne, puis essayez la simulation pour équilibrer énergie, transport et eau.',
      },
      experience: {
        title: 'Équilibrer la ville',
        intro: 'Vous disposez d’un budget d’efforts limité. Répartissez-le entre énergie propre, transports publics et économies d’eau, et observez la réaction de la ville miniature. Les résultats proviennent d’un modèle illustratif simple, pas d’une prévision : chaque choix a ses compromis.',
      },
      summary:
        'Scénario imaginé, pas une prédiction. Un quartier où les bâtiments produisent de l’énergie, où les transports sont électriques et accessibles, où l’eau est recyclée, et où la technologie soutient la santé, l’éducation et l’autonomie — inspiré par la recherche actuelle et par des objectifs comme les Objectifs de développement durable des Nations unies.',
    },
    ar: {
      title: 'التحوّل الكبير',
      subtitle: 'سيناريو متخيَّل — حيّ حضري مستدام ومتاح للجميع في عام 2036',
      narration: [
        'تخيّل عام 2036.',
        'ماذا لو صُمّمت المدن لا لتصبح أذكى فحسب، بل لتصبح أيضًا أكثر استدامة وإتاحة للجميع؟',
        'ماذا لو ساعدت التكنولوجيا المجتمعات على استهلاك موارد أقل، وتحسين الرعاية الصحية، وخلق فرص أفضل؟',
        'هذا مستقبل واحد ممكن — ونجاحه يتوقف على الخيارات التي تتخذها البشرية اليوم.',
      ],
      arrival:
        'حيّ متخيَّل تحت سماء صافية: مبانٍ مدرّجة تكسوها النباتات وأسطح شمسية، وترام كهربائي هادئ يمرّ، ومنحدرات واسعة ومقاعد، وقناة ماء ونقاط رصد صغيرة. وفي الوسط مجسّم كبير للمدينة كلها على طاولة مستديرة.',
      installation: {
        title: 'مدينة يمكن ضبطها',
        body: 'مدينة متخيَّلة مصغّرة: مبانٍ وطرق، وحلقة ترام، ومزارع شمسية وريحية، وخزان ماء، وحدائق، وممرات بلا درجات. اختر نظامًا لترى كيف يعمل، ثم جرّب المحاكاة لتوازن بين الطاقة والنقل والمياه.',
      },
      experience: {
        title: 'وازِن المدينة',
        intro: 'لديك ميزانية محدودة من الجهد. وزّعها بين الطاقة النظيفة والنقل العام وترشيد المياه، وشاهد كيف تستجيب المدينة المصغّرة. النتائج صادرة عن نموذج توضيحي بسيط وليست تنبؤًا: لكل خيار مقايضاته.',
      },
      summary:
        'سيناريو متخيَّل وليس تنبؤًا. حيّ تنتج فيه المباني الطاقة، ويكون النقل كهربائيًا ومتاحًا للجميع، ويُعاد فيه تدوير المياه، وتدعم التكنولوجيا الصحة والتعليم والعيش المستقل — مستوحى من أبحاث اليوم ومن أهداف مثل أهداف الأمم المتحدة للتنمية المستدامة.',
    },
  },
}

export const ARTIFACTS_2036: Artifact[] = [
  {
    id: '2036-health',
    era: '2036',
    category: 'healthcare',
    kind: 'speculative',
    model: 'clinic2036',
    sources: [{ label: 'Inspired by: WHO — Global strategy on digital health 2020–2025', url: 'https://www.who.int/publications/i/item/9789240020924' }],
    text: {
      en: {
        title: 'Intelligent healthcare',
        period: 'Imagined, 2036',
        context:
          'Imagine a neighbourhood clinic where a nurse, supported by AI tools and portable diagnostic devices, can check for many conditions in a single visit — and where your health record follows you securely, under your control, from village to city.',
        why: 'Earlier detection could save lives and costs, especially for people who live far from hospitals or specialists.',
        impact:
          'Questions this future would have to answer: Who protects health data? Are there enough trained health workers? Would it be affordable for everyone? Technology alone would not make care fair.',
        narration: 'Imagine a clinic where one visit is enough to check many things, close to home. It would only be fair if everyone could afford it and if your data stayed yours.',
        access: 'An imagined compact clinic booth with a curved white canopy, a padded seat, a slim screen showing simple health icons, and a small portable scanner on a shelf.',
      },
      fr: {
        title: 'Une santé intelligente',
        period: 'Imaginé, 2036',
        context:
          'Imaginez un dispensaire de quartier où une infirmière, aidée d’outils d’IA et d’appareils de diagnostic portables, peut dépister de nombreuses affections en une seule visite — et où votre dossier médical vous suit en toute sécurité, sous votre contrôle, du village à la ville.',
        why: 'Un dépistage plus précoce pourrait sauver des vies et réduire les coûts, surtout pour les personnes éloignées des hôpitaux et des spécialistes.',
        impact:
          'Les questions qu’un tel avenir devrait résoudre : qui protège les données de santé ? Y aura-t-il assez de soignants formés ? Serait-ce abordable pour tous ? La technologie seule ne rendrait pas les soins équitables.',
        narration: 'Imaginez un dispensaire où une seule visite suffit pour vérifier beaucoup de choses, près de chez soi. Ce ne serait juste que si chacun pouvait se le permettre et si vos données restaient les vôtres.',
        access: 'Une cabine de soins compacte imaginée, avec un auvent blanc incurvé, un siège rembourré, un écran fin affichant des icônes de santé simples et un petit scanner portable sur une étagère.',
      },
      ar: {
        title: 'رعاية صحية ذكية',
        period: 'متخيَّل، 2036',
        context:
          'تخيّل عيادة في الحيّ يستطيع فيها ممرض، بمساعدة أدوات الذكاء الاصطناعي وأجهزة تشخيص محمولة، أن يفحص حالات كثيرة في زيارة واحدة — ويرافقك فيها سجلك الصحي بأمان، وتحت سيطرتك، من القرية إلى المدينة.',
        why: 'قد يُنقذ الكشف المبكر الأرواح ويخفّض التكاليف، لا سيما لمن يعيشون بعيدًا عن المستشفيات والأطباء المختصين.',
        impact:
          'أسئلة سيتعيّن على هذا المستقبل الإجابة عنها: من يحمي البيانات الصحية؟ هل سيكون هناك عدد كافٍ من العاملين الصحيين المدرَّبين؟ هل ستكون الكلفة في متناول الجميع؟ فالتكنولوجيا وحدها لن تجعل الرعاية عادلة.',
        narration: 'تخيّل عيادة قريبة من بيتك تكفي فيها زيارة واحدة لفحص أمور كثيرة. ولن يكون ذلك عادلًا إلا إذا استطاع الجميع تحمّل كلفته، وبقيت بياناتك ملكًا لك.',
        access: 'كشك عيادة صغير متخيَّل بمظلة بيضاء منحنية، ومقعد مبطّن، وشاشة رفيعة تعرض أيقونات صحية بسيطة، وجهاز فحص محمول صغير على رف.',
      },
    },
  },
  {
    id: '2036-cities',
    era: '2036',
    category: 'cities',
    kind: 'speculative',
    model: 'city2036',
    experience: '2036-sim',
    sources: [
      { label: 'Inspired by: UN DESA — World Urbanization Prospects', url: 'https://population.un.org/wup/' },
      { label: 'Inspired by: UN-Habitat', url: 'https://unhabitat.org/' },
    ],
    text: {
      en: {
        title: 'Sustainable cities',
        period: 'Imagined, 2036',
        context:
          'Imagine districts where buildings produce much of their own energy, sensors detect water leaks and dim street lights when streets are empty, and frequent electric trams and step-free paths make it easy to live without a car.',
        why: 'More than half of humanity already lives in cities (UN), and the share keeps growing — how cities are built shapes energy use, health and opportunity for billions.',
        impact:
          'Smart infrastructure must remain human-centred: designed with residents, respectful of privacy, and serving every neighbourhood, not only the richest ones.',
        narration: 'More than half of humanity lives in cities. Imagine them producing their own energy and making every street easy to walk, roll and breathe in.',
        access: 'An imagined miniature city on a round table: terraced towers with green roofs, solar panels, a tram loop, small wind turbines, a blue reservoir and park patches linked by light paths.',
      },
      fr: {
        title: 'Des villes durables',
        period: 'Imaginé, 2036',
        context:
          'Imaginez des quartiers où les bâtiments produisent une grande partie de leur énergie, où des capteurs détectent les fuites d’eau et baissent l’éclairage des rues vides, et où des tramways électriques fréquents et des cheminements sans marche permettent de vivre facilement sans voiture.',
        why: 'Plus de la moitié de l’humanité vit déjà en ville (ONU), et cette part continue d’augmenter — la manière de bâtir les villes façonne l’énergie, la santé et les opportunités de milliards de personnes.',
        impact:
          'Les infrastructures intelligentes doivent rester centrées sur l’humain : conçues avec les habitants, respectueuses de la vie privée et au service de tous les quartiers, pas seulement des plus riches.',
        narration: 'Plus de la moitié de l’humanité vit en ville. Imaginez des villes qui produisent leur propre énergie et où chaque rue est agréable à parcourir, à pied ou en fauteuil, et à respirer.',
        access: 'Une ville miniature imaginée sur une table ronde : tours en terrasses aux toits verts, panneaux solaires, boucle de tramway, petites éoliennes, réservoir bleu et parcs reliés par des chemins lumineux.',
      },
      ar: {
        title: 'مدن مستدامة',
        period: 'متخيَّل، 2036',
        context:
          'تخيّل أحياءً تنتج مبانيها جزءًا كبيرًا من طاقتها، وتكشف فيها أجهزة الاستشعار تسرّب المياه وتخفّض إنارة الشوارع حين تخلو، وتجعل فيها قطارات الترام الكهربائية المتكررة والممرات الخالية من الدرجات العيش دون سيارة أمرًا سهلًا.',
        why: 'يعيش أكثر من نصف البشرية في المدن بالفعل (الأمم المتحدة)، وتواصل هذه النسبة ارتفاعها — وطريقة بناء المدن تحدد استهلاك الطاقة والصحة والفرص لمليارات البشر.',
        impact:
          'يجب أن تبقى البنية التحتية الذكية متمحورة حول الإنسان: مصمّمة مع السكان، تحترم الخصوصية، وتخدم كل الأحياء لا أغناها فقط.',
        narration: 'يعيش أكثر من نصف البشرية في المدن. تخيّل مدنًا تنتج طاقتها بنفسها، ويسهل في كل شارع منها المشي والتنقل والتنفس.',
        access: 'مدينة مصغّرة متخيَّلة على طاولة مستديرة: أبراج مدرّجة بأسطح خضراء، وألواح شمسية، وحلقة ترام، وتوربينات رياح صغيرة، وخزان أزرق، وحدائق تربطها مسارات مضيئة.',
      },
    },
  },
  {
    id: '2036-education',
    era: '2036',
    category: 'education',
    kind: 'speculative',
    model: 'tablet2036',
    compare: 'cmp-education',
    sources: [{ label: 'Inspired by: UN Sustainable Development Goal 4 — Quality education', url: 'https://sdgs.un.org/goals/goal4' }],
    text: {
      en: {
        title: 'Education without boundaries',
        period: 'Imagined, 2036',
        context:
          'Imagine every learner able to reach good teachers and quality materials in their own language, with lessons that adapt to their pace, work offline when the connection drops, and come in sign language, audio, braille or simple language when needed.',
        why: 'Where you are born still shapes what you can learn. Lowering barriers of distance, cost, language and disability could open opportunity to millions.',
        impact:
          'Teachers would remain at the heart of learning; technology would support human relationships, not replace them. Devices, electricity and connectivity would have to reach everyone.',
        narration: 'Imagine a lesson that speaks your language, waits for you when you need time, and works even without a connection. Teachers would still be at its heart.',
        access: 'An imagined thin, flexible learning tablet on a reading stand, showing a lesson with a sign-language video window, large text and a row of language buttons.',
      },
      fr: {
        title: 'Une éducation sans frontières',
        period: 'Imaginé, 2036',
        context:
          'Imaginez chaque apprenant capable d’accéder à de bons enseignants et à des ressources de qualité dans sa propre langue, avec des leçons qui s’adaptent à son rythme, fonctionnent hors ligne quand la connexion tombe, et existent en langue des signes, en audio, en braille ou en langage simple si besoin.',
        why: 'Le lieu de naissance détermine encore ce que l’on peut apprendre. Réduire les obstacles de distance, de coût, de langue et de handicap pourrait ouvrir des perspectives à des millions de personnes.',
        impact:
          'Les enseignants resteraient au cœur de l’apprentissage ; la technologie soutiendrait les relations humaines sans les remplacer. Appareils, électricité et connexion devraient atteindre tout le monde.',
        narration: 'Imaginez une leçon qui parle votre langue, qui vous attend quand vous avez besoin de temps, et qui fonctionne même sans connexion. Les enseignants en resteraient le cœur.',
        access: 'Une tablette d’apprentissage imaginée, fine et souple, sur un pupitre, affichant une leçon avec une fenêtre vidéo en langue des signes, un texte agrandi et une rangée de boutons de langue.',
      },
      ar: {
        title: 'تعليم بلا حدود',
        period: 'متخيَّل، 2036',
        context:
          'تخيّل أن كل متعلّم يستطيع الوصول إلى معلّمين جيدين ومواد عالية الجودة بلغته، بدروس تتكيّف مع وتيرته، وتعمل دون اتصال حين ينقطع، وتتوفر بلغة الإشارة أو صوتيًا أو بطريقة برايل أو بلغة مبسّطة عند الحاجة.',
        why: 'لا يزال مكان الولادة يحدد ما يمكن للمرء أن يتعلّمه. وخفض حواجز المسافة والكلفة واللغة والإعاقة قد يفتح الفرص أمام الملايين.',
        impact:
          'سيبقى المعلّمون في قلب العملية التعليمية؛ وستدعم التكنولوجيا العلاقات الإنسانية لا أن تحلّ محلها. ويجب أن تصل الأجهزة والكهرباء والاتصال إلى الجميع.',
        narration: 'تخيّل درسًا يتحدث بلغتك، وينتظرك حين تحتاج إلى وقت، ويعمل حتى دون اتصال. وسيبقى المعلّمون في قلبه.',
        access: 'لوح تعليمي متخيَّل رقيق ومرن على حامل قراءة، يعرض درسًا فيه نافذة فيديو بلغة الإشارة، ونص كبير، وصف من أزرار اللغات.',
      },
    },
  },
  {
    id: '2036-robotics',
    era: '2036',
    category: 'robotics',
    kind: 'speculative',
    model: 'robot2036',
    sources: [AT_REPORT],
    text: {
      en: {
        title: 'Assistive robotics',
        period: 'Imagined, 2036',
        context:
          'Imagine affordable robots that help older people and people with disabilities live independently at home: lifting and fetching objects, opening doors, reminding about medicines — always directed by the person they serve.',
        why: 'Populations are ageing in many regions, and support for daily living is often scarce or expensive. Well-designed assistance could widen independence and dignity.',
        impact:
          'Questions to answer: Is it safe? Who pays? Does it respect privacy and dignity? Would it add to human care and contact, rather than replace them?',
        narration: 'Imagine a helper that fetches, lifts and reminds — but only when you ask, and never instead of the people who care about you.',
        access: 'An imagined friendly service robot with a rounded white body on wheels, a soft-lit face screen, and one padded arm holding a cup.',
      },
      fr: {
        title: 'La robotique d’assistance',
        period: 'Imaginé, 2036',
        context:
          'Imaginez des robots abordables qui aident les personnes âgées et les personnes handicapées à vivre de manière autonome chez elles : soulever et apporter des objets, ouvrir des portes, rappeler les médicaments — toujours sous la direction de la personne qu’ils servent.',
        why: 'Dans de nombreuses régions, la population vieillit et l’aide à la vie quotidienne est souvent rare ou coûteuse. Une assistance bien conçue pourrait élargir l’autonomie et la dignité.',
        impact:
          'Questions à résoudre : est-ce sûr ? Qui paie ? Est-ce respectueux de la vie privée et de la dignité ? Cela s’ajouterait-il aux soins et aux contacts humains, au lieu de les remplacer ?',
        narration: 'Imaginez un assistant qui apporte, soulève et rappelle — mais seulement quand vous le demandez, et jamais à la place des personnes qui tiennent à vous.',
        access: 'Un robot de service imaginé, à l’allure bienveillante, au corps blanc arrondi monté sur roues, avec un écran-visage doucement éclairé et un bras rembourré tenant une tasse.',
      },
      ar: {
        title: 'الروبوتات المساعدة',
        period: 'متخيَّل، 2036',
        context:
          'تخيّل روبوتات ميسورة الكلفة تساعد كبار السن والأشخاص ذوي الإعاقة على العيش باستقلالية في بيوتهم: ترفع الأشياء وتجلبها، وتفتح الأبواب، وتذكّر بمواعيد الدواء — دائمًا بتوجيه من الشخص الذي تخدمه.',
        why: 'يتقدّم السكان في السن في مناطق كثيرة، وكثيرًا ما يكون الدعم في الحياة اليومية نادرًا أو مكلفًا. ويمكن لمساعدة حسنة التصميم أن توسّع الاستقلالية وتصون الكرامة.',
        impact:
          'أسئلة تحتاج إلى إجابة: هل هي آمنة؟ من يدفع كلفتها؟ هل تحترم الخصوصية والكرامة؟ وهل ستضيف إلى الرعاية والتواصل الإنساني بدل أن تحلّ محلهما؟',
        narration: 'تخيّل مساعدًا يجلب ويرفع ويذكّر — لكن فقط حين تطلب، ولا يحلّ أبدًا محل الأشخاص الذين يهتمون بك.',
        access: 'روبوت خدمة متخيَّل ودود بجسم أبيض مستدير على عجلات، وشاشة وجه مضاءة بلطف، وذراع مبطّنة تحمل كوبًا.',
      },
    },
  },
  {
    id: '2036-water',
    era: '2036',
    category: 'water',
    kind: 'speculative',
    model: 'water2036',
    sources: [
      { label: 'Fact: OPEC Fund — Aftout Es-Saheli water supply project (Senegal River water for Nouakchott)', url: 'https://opecfund.org/operations/list/aftout-es-saheli-water-supply-project' },
      { label: 'Inspired by: WHO/UNICEF Joint Monitoring Programme for Water Supply, Sanitation and Hygiene', url: 'https://washdata.org/' },
    ],
    text: {
      en: {
        title: 'Water security',
        period: 'Imagined, 2036',
        context:
          'Imagine arid regions — from the Sahel to coastal Mauritania — combining solar-powered desalination, water recycling, leak-detecting pipe networks and fog-harvesting nets to make every drop count.',
        why: 'Water scarcity already shapes daily life for billions of people. Nouakchott, for example, has received drinking water piped from the Senegal River since the Aftout Es-Saheli project opened in 2010.',
        impact:
          'This scenario raises real questions: desalination needs energy and must manage its brine; water must stay affordable; and rivers and aquifers shared by several countries require cooperation.',
        narration: 'In dry lands, every drop matters. Imagine sun-powered plants turning seawater into drinking water, and networks that never let a leak go unnoticed.',
        access: 'An imagined compact desalination unit with solar panels on top, transparent tanks of blue water, a pipe network with small indicator lights and a fine mesh fog-catching net.',
      },
      fr: {
        title: 'La sécurité de l’eau',
        period: 'Imaginé, 2036',
        context:
          'Imaginez des régions arides — du Sahel à la côte mauritanienne — qui combinent dessalement alimenté à l’énergie solaire, recyclage des eaux, réseaux de canalisations détectant les fuites et filets capteurs de brouillard pour que chaque goutte compte.',
        why: 'La rareté de l’eau façonne déjà le quotidien de milliards de personnes. Nouakchott, par exemple, reçoit de l’eau potable acheminée depuis le fleuve Sénégal depuis la mise en service du projet Aftout Es-Saheli en 2010.',
        impact:
          'Ce scénario soulève de vraies questions : le dessalement consomme de l’énergie et doit gérer ses saumures ; l’eau doit rester abordable ; et les fleuves et nappes partagés entre plusieurs pays exigent une coopération.',
        narration: 'Dans les terres arides, chaque goutte compte. Imaginez des usines solaires qui transforment l’eau de mer en eau potable, et des réseaux qui ne laissent passer aucune fuite.',
        access: 'Une unité de dessalement compacte imaginée, surmontée de panneaux solaires, avec des réservoirs transparents d’eau bleue, un réseau de tuyaux à petits voyants et un filet fin capteur de brouillard.',
      },
      ar: {
        title: 'الأمن المائي',
        period: 'متخيَّل، 2036',
        context:
          'تخيّل مناطق قاحلة — من الساحل الأفريقي إلى الساحل الموريتاني — تجمع بين تحلية المياه بالطاقة الشمسية، وإعادة تدوير المياه، وشبكات أنابيب تكشف التسرّب، وشباك لحصاد الضباب، كي تُحسب كل قطرة.',
        why: 'تؤثر ندرة المياه بالفعل في الحياة اليومية لمليارات البشر. فنواكشوط مثلًا تتلقى مياه الشرب عبر أنابيب من نهر السنغال منذ افتتاح مشروع آفطوط الساحلي في عام 2010.',
        impact:
          'يطرح هذا السيناريو أسئلة حقيقية: فالتحلية تحتاج إلى الطاقة وعليها معالجة المياه المالحة الناتجة؛ ويجب أن يبقى الماء في متناول الجميع؛ والأنهار والمياه الجوفية المشتركة بين عدة دول تتطلب التعاون.',
        narration: 'في الأراضي الجافة، لكل قطرة قيمتها. تخيّل محطات تعمل بالشمس تحوّل ماء البحر إلى ماء للشرب، وشبكات لا يفوتها أي تسرّب.',
        access: 'وحدة تحلية مدمجة متخيَّلة تعلوها ألواح شمسية، فيها خزانات شفافة من الماء الأزرق، وشبكة أنابيب بأضواء مؤشرات صغيرة، وشبكة دقيقة لالتقاط الضباب.',
      },
    },
  },
]
