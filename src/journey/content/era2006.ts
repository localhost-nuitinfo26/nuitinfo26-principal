import type { Artifact, Era } from './types.ts'

const ITU_STATS = { label: 'ITU — ICT statistics (mobile subscriptions, internet use)', url: 'https://www.itu.int/en/ITU-D/Statistics/Pages/stat/default.aspx' }

export const ERA_2006: Era = {
  id: '2006',
  year: 2006,
  kind: 'historical',
  color: '#e3a65c',
  experience: '2006-sms',
  artifacts: ['2006-pc', '2006-mobile', '2006-media', '2006-learning'],
  text: {
    en: {
      title: 'The Digital Awakening',
      subtitle: 'A computer lab, an internet café and a classroom, as they looked in 2006',
      narration: [
        'Welcome to 2006.',
        'The digital revolution was already underway, but many technologies that would later transform everyday life were still developing.',
        'Computers were becoming increasingly important, mobile communication was expanding, and the internet was connecting more people around the world.',
        'Yet access to these technologies remained deeply unequal.',
      ],
      arrival:
        'A warm, slightly dusty room lit by fluorescent tubes and afternoon sun through venetian blinds. Wooden desks carry beige computers with bulky CRT monitors. To one side, an internet café counter; to the other, a classroom with a blackboard, books and a printed world map. In the centre, a single workstation stands on a low platform.',
      installation: {
        title: 'A 2006 workstation',
        body: 'A beige desktop tower, a 17-inch CRT monitor, a wired keyboard and optical mouse, two small speakers, a spindle of blank CDs and a mobile phone with a keypad. The screen shows an early-web page: slow to load, mostly text and small images.',
      },
      experience: {
        title: 'Send a text, 2006-style',
        intro: 'Type a short message the way people did on a keypad phone: press a key several times to cycle through its letters (multi-tap). Nothing is sent — this phone is a museum simulation.',
      },
      summary:
        'In 2006 fewer than one person in five worldwide used the internet (ITU). Feature phones with keypads and SMS were spreading fast, including in Africa; computers were mostly desktop machines shared in homes, schools and internet cafés; information travelled on CDs, DVDs and paper.',
    },
    fr: {
      title: "L'éveil numérique",
      subtitle: 'Une salle informatique, un cybercafé et une salle de classe, tels qu’ils étaient en 2006',
      narration: [
        'Bienvenue en 2006.',
        'La révolution numérique était déjà en marche, mais beaucoup des technologies qui allaient transformer la vie quotidienne étaient encore en développement.',
        'Les ordinateurs prenaient une place croissante, la communication mobile se répandait et Internet reliait de plus en plus de personnes à travers le monde.',
        "Pourtant, l'accès à ces technologies restait profondément inégal.",
      ],
      arrival:
        'Une salle chaleureuse, un peu poussiéreuse, éclairée par des néons et par le soleil de l’après-midi filtré par des stores. Sur des bureaux en bois, des ordinateurs beiges et de gros écrans cathodiques. D’un côté, le comptoir d’un cybercafé ; de l’autre, une salle de classe avec un tableau noir, des livres et une carte du monde imprimée. Au centre, un poste de travail sur une estrade basse.',
      installation: {
        title: 'Un poste de travail de 2006',
        body: 'Une tour beige, un écran cathodique de 17 pouces, un clavier et une souris optique filaires, deux petites enceintes, une pile de CD vierges et un téléphone portable à touches. L’écran affiche une page web des débuts : lente à charger, surtout du texte et de petites images.',
      },
      experience: {
        title: 'Envoyer un SMS comme en 2006',
        intro: 'Tapez un court message comme sur un téléphone à touches : appuyez plusieurs fois sur une touche pour faire défiler ses lettres (saisie multi-tap). Rien n’est envoyé : ce téléphone est une simulation du musée.',
      },
      summary:
        'En 2006, moins d’une personne sur cinq dans le monde utilisait Internet (UIT). Les téléphones à touches et les SMS se répandaient rapidement, y compris en Afrique ; les ordinateurs étaient surtout des machines de bureau partagées à la maison, à l’école et dans les cybercafés ; l’information circulait sur CD, DVD et papier.',
    },
    ar: {
      title: 'الصحوة الرقمية',
      subtitle: 'مختبر حاسوب ومقهى إنترنت وفصل دراسي كما كانت في عام 2006',
      narration: [
        'مرحبًا بك في عام 2006.',
        'كانت الثورة الرقمية قد بدأت بالفعل، لكن كثيرًا من التقنيات التي ستغيّر الحياة اليومية لاحقًا كانت لا تزال في طور التطوير.',
        'كانت الحواسيب تزداد أهمية، والاتصالات المتنقلة تنتشر، والإنترنت يربط مزيدًا من الناس حول العالم.',
        'ومع ذلك، ظلّ الوصول إلى هذه التقنيات غير متكافئ إلى حدّ بعيد.',
      ],
      arrival:
        'غرفة دافئة يعلوها بعض الغبار، تضيئها مصابيح الفلورسنت وشمس العصر عبر الستائر المعدنية. على المكاتب الخشبية حواسيب بيج وشاشات أنبوبية ضخمة. في جانب منها منضدة مقهى إنترنت، وفي الجانب الآخر فصل دراسي فيه سبورة وكتب وخريطة مطبوعة للعالم. وفي الوسط محطة عمل واحدة فوق منصة منخفضة.',
      installation: {
        title: 'محطة عمل من عام 2006',
        body: 'برج حاسوب بلون بيج، وشاشة أنبوبية مقاس 17 بوصة، ولوحة مفاتيح وفأرة ضوئية سلكيتان، ومكبّرا صوت صغيران، وحزمة أقراص مدمجة فارغة، وهاتف محمول بأزرار. تعرض الشاشة صفحة من بدايات الويب: بطيئة التحميل، ومعظمها نصوص وصور صغيرة.',
      },
      experience: {
        title: 'أرسل رسالة نصية على طريقة 2006',
        intro: 'اكتب رسالة قصيرة كما كان الناس يفعلون على هاتف بأزرار: اضغط على الزر عدة مرات للتنقل بين حروفه. لن تُرسَل أي رسالة: هذا الهاتف محاكاة داخل المتحف.',
      },
      summary:
        'في عام 2006 كان أقل من شخص واحد من كل خمسة أشخاص في العالم يستخدم الإنترنت (الاتحاد الدولي للاتصالات). كانت الهواتف ذات الأزرار والرسائل النصية تنتشر بسرعة، بما في ذلك في أفريقيا؛ وكانت الحواسيب في الغالب أجهزة مكتبية مشتركة في البيوت والمدارس ومقاهي الإنترنت؛ وكانت المعلومات تنتقل عبر الأقراص المدمجة وأقراص DVD والورق.',
    },
  },
}

export const ARTIFACTS_2006: Artifact[] = [
  {
    id: '2006-pc',
    era: '2006',
    category: 'computing',
    kind: 'historical',
    model: 'workstation2006',
    compare: 'cmp-computing',
    sources: [ITU_STATS, { label: 'World Bank — Individuals using the Internet (% of population)', url: 'https://data.worldbank.org/indicator/IT.NET.USER.ZS' }],
    text: {
      en: {
        title: 'The personal computer',
        period: 'Mid-2000s',
        context:
          'A typical home or school computer in 2006 was a desktop tower with a CRT or an early flat-screen monitor, a wired keyboard and mouse. Many homes connected through dial-up modems or early broadband. Email, search engines and online encyclopaedias were already part of daily life — for those who were connected.',
        why: 'Desktop computing and the web changed how students researched, how offices worked and how people wrote to each other. Yet the International Telecommunication Union estimates that fewer than one person in five worldwide used the internet in 2006.',
        impact:
          'Access was deeply unequal. Most internet users lived in high-income countries; across much of Africa and Asia, shared access points such as internet cafés and school computer labs were the main way to get online.',
        narration: 'This was the computer of 2006: heavy, beige, and for many people, their first window onto the web. But fewer than one person in five was online at the time.',
        access: 'A beige desktop tower beside a deep, boxy CRT monitor with a curved glass screen, a wired keyboard, a mouse on a mouse mat and two small speakers.',
      },
      fr: {
        title: "L'ordinateur personnel",
        period: 'Milieu des années 2000',
        context:
          'En 2006, l’ordinateur familial ou scolaire typique était une tour de bureau avec un écran cathodique ou un des premiers écrans plats, un clavier et une souris filaires. Beaucoup de foyers se connectaient par modem téléphonique ou par les premiers accès haut débit. Le courriel, les moteurs de recherche et les encyclopédies en ligne faisaient déjà partie du quotidien — pour ceux qui étaient connectés.',
        why: 'L’informatique de bureau et le web ont changé la façon dont les élèves faisaient leurs recherches, dont les bureaux fonctionnaient et dont les gens s’écrivaient. Pourtant, selon l’Union internationale des télécommunications, moins d’une personne sur cinq dans le monde utilisait Internet en 2006.',
        impact:
          'L’accès était profondément inégal. La plupart des internautes vivaient dans des pays à revenu élevé ; dans une grande partie de l’Afrique et de l’Asie, les points d’accès partagés comme les cybercafés et les salles informatiques des écoles étaient le principal moyen d’aller en ligne.',
        narration: 'Voici l’ordinateur de 2006 : lourd, beige, et pour beaucoup, la première fenêtre ouverte sur le web. Mais moins d’une personne sur cinq était alors en ligne.',
        access: 'Une tour de bureau beige à côté d’un écran cathodique massif à la vitre bombée, un clavier filaire, une souris sur son tapis et deux petites enceintes.',
      },
      ar: {
        title: 'الحاسوب الشخصي',
        period: 'منتصف العقد الأول من الألفية',
        context:
          'كان الحاسوب المنزلي أو المدرسي النموذجي في عام 2006 برجًا مكتبيًا مع شاشة أنبوبية أو إحدى أولى الشاشات المسطحة، ولوحة مفاتيح وفأرة سلكيتين. واتصلت بيوت كثيرة بالإنترنت عبر مودم الهاتف أو عبر أولى خدمات النطاق العريض. وكان البريد الإلكتروني ومحركات البحث والموسوعات الإلكترونية جزءًا من الحياة اليومية — لمن كان متصلًا.',
        why: 'غيّرت الحواسيب المكتبية والويب طريقة بحث الطلاب، وطريقة عمل المكاتب، وطريقة تراسل الناس. ومع ذلك، يقدّر الاتحاد الدولي للاتصالات أن أقل من شخص واحد من كل خمسة في العالم كان يستخدم الإنترنت في عام 2006.',
        impact:
          'كان الوصول غير متكافئ إلى حدّ بعيد. عاش معظم مستخدمي الإنترنت في البلدان المرتفعة الدخل؛ أما في أجزاء واسعة من أفريقيا وآسيا، فكانت نقاط الوصول المشتركة مثل مقاهي الإنترنت ومختبرات الحاسوب المدرسية الوسيلة الرئيسية للاتصال بالشبكة.',
        narration: 'هذا حاسوب عام 2006: ثقيل، بلون بيج، وكان لكثيرين أول نافذة على الويب. لكن أقل من شخص واحد من كل خمسة كان متصلًا بالإنترنت آنذاك.',
        access: 'برج حاسوب بيج بجانب شاشة أنبوبية عميقة ذات زجاج محدّب، ولوحة مفاتيح سلكية، وفأرة على لوحها، ومكبّرا صوت صغيران.',
      },
    },
  },
  {
    id: '2006-mobile',
    era: '2006',
    category: 'communication',
    kind: 'historical',
    model: 'phone2006',
    compare: 'cmp-communication',
    experience: '2006-sms',
    sources: [ITU_STATS, { label: '3GPP TS 23.038 — SMS alphabets (160 characters per message)', url: 'https://www.3gpp.org/DynaReport/23038.htm' }],
    text: {
      en: {
        title: 'Mobile communication',
        period: '2006',
        context:
          'Most mobile phones in 2006 were "feature phones": a small colour screen, a numeric keypad and a battery that lasted days. People called and sent SMS text messages, typing letter by letter with multi-tap or predictive text. Many phones had a basic camera; mobile internet existed but was slow and expensive for most people.',
        why: 'Mobile phones reached far more people than computers or fixed telephone lines. In many countries, including across Africa, a mobile phone was the first telephone a family ever owned.',
        impact:
          'Text messages let families, traders and farmers share news and prices cheaply — but a single SMS held at most 160 characters, and coverage and prices varied widely between regions and between cities and the countryside.',
        narration: 'A keypad, a tiny screen, and a battery that lasted for days. With phones like this, millions of people made their first phone call — and learned to fit their news into 160 characters.',
        access: 'A compact candy-bar phone in dark grey: a small rectangular colour screen at the top, navigation keys, then twelve rubber number keys with letters printed beneath the digits.',
      },
      fr: {
        title: 'La communication mobile',
        period: '2006',
        context:
          'En 2006, la plupart des téléphones étaient des « feature phones » : un petit écran couleur, un clavier numérique et une batterie qui tenait plusieurs jours. On appelait et on envoyait des SMS, tapés lettre par lettre en multi-tap ou en saisie prédictive. Beaucoup avaient un appareil photo rudimentaire ; l’Internet mobile existait mais restait lent et cher pour la plupart des gens.',
        why: 'Le téléphone mobile a touché bien plus de personnes que l’ordinateur ou la ligne fixe. Dans de nombreux pays, notamment en Afrique, il a été le tout premier téléphone de nombreuses familles.',
        impact:
          'Les SMS permettaient aux familles, aux commerçants et aux agriculteurs d’échanger nouvelles et prix à faible coût — mais un SMS contenait au plus 160 caractères, et la couverture comme les tarifs variaient fortement d’une région à l’autre, et entre villes et campagnes.',
        narration: 'Un clavier, un minuscule écran et une batterie qui tenait des jours. Avec des téléphones comme celui-ci, des millions de personnes ont passé leur premier appel — et appris à faire tenir leurs nouvelles en 160 caractères.',
        access: 'Un téléphone compact en forme de barre, gris foncé : un petit écran couleur rectangulaire en haut, des touches de navigation, puis douze touches numériques en caoutchouc avec des lettres imprimées sous les chiffres.',
      },
      ar: {
        title: 'الاتصالات المتنقلة',
        period: '2006',
        context:
          'كانت معظم الهواتف المحمولة في عام 2006 «هواتف عادية»: شاشة ملوّنة صغيرة، ولوحة أرقام، وبطارية تدوم أيامًا. كان الناس يجرون المكالمات ويرسلون الرسائل النصية القصيرة، فيكتبونها حرفًا حرفًا بالضغط المتكرر أو بالكتابة التنبؤية. وكان لكثير منها كاميرا بسيطة؛ أما الإنترنت عبر الهاتف فكان موجودًا لكنه بطيء ومكلف لمعظم الناس.',
        why: 'وصلت الهواتف المحمولة إلى عدد من الناس يفوق بكثير من وصلت إليهم الحواسيب أو الخطوط الهاتفية الثابتة. وفي بلدان كثيرة، ومنها بلدان أفريقية عديدة، كان الهاتف المحمول أول هاتف تمتلكه الأسرة.',
        impact:
          'أتاحت الرسائل النصية للعائلات والتجار والمزارعين تبادل الأخبار والأسعار بتكلفة زهيدة — لكن الرسالة الواحدة لم تكن تتسع لأكثر من 160 حرفًا، وكانت التغطية والأسعار تختلف كثيرًا بين المناطق، وبين المدن والأرياف.',
        narration: 'لوحة أزرار، وشاشة صغيرة، وبطارية تدوم أيامًا. بهواتف كهذه أجرى ملايين الناس أول مكالمة في حياتهم — وتعلّموا أن يختصروا أخبارهم في 160 حرفًا.',
        access: 'هاتف صغير مستطيل رمادي داكن: شاشة ملوّنة صغيرة في الأعلى، ثم أزرار التنقل، ثم اثنا عشر زرًا مطاطيًا للأرقام طُبعت تحتها الحروف.',
      },
    },
  },
  {
    id: '2006-media',
    era: '2006',
    category: 'information',
    kind: 'historical',
    model: 'media2006',
    sources: [
      { label: 'Ecma-130 — CD-ROM (120 mm read-only optical disk) standard', url: 'https://ecma-international.org/publications-and-standards/standards/ecma-130/' },
      { label: 'Ecma-267 — 120 mm DVD read-only disk standard', url: 'https://ecma-international.org/publications-and-standards/standards/ecma-267/' },
      { label: 'UNESCO — Charter on the Preservation of Digital Heritage (2003)', url: 'https://www.unesco.org/en/legal-affairs/charter-preservation-digital-heritage' },
    ],
    text: {
      en: {
        title: 'Physical media',
        period: '2006',
        context:
          'Information still travelled on objects. A CD held about 700 MB and a single-layer DVD 4.7 GB; USB flash drives were replacing 1.44 MB floppy disks. Software, music, films and encyclopaedias were sold in boxes, and documents were printed, photocopied and posted. In 2006 the first Blu-ray and HD DVD players went on sale.',
        why: 'Physical media made it possible to copy and share large amounts of information without a network — essential wherever internet connections were slow, expensive or absent.',
        impact:
          'Discs could be lost, scratched or become unreadable as formats changed. Libraries and archives still work today to rescue information stored on obsolete media — UNESCO called for the preservation of digital heritage in 2003.',
        narration: 'Before the cloud, knowledge had weight. A CD held about 700 megabytes; a DVD, 4.7 gigabytes. Many of these discs can no longer be read today.',
        access: 'A shelf of transparent jewel cases with silver CDs, a spindle of blank discs, two DVD boxes, a blue floppy disk, a small USB flash drive and a stack of printed papers held by a clip.',
      },
      fr: {
        title: 'Les supports physiques',
        period: '2006',
        context:
          'L’information voyageait encore sur des objets. Un CD contenait environ 700 Mo et un DVD simple couche 4,7 Go ; les clés USB remplaçaient les disquettes de 1,44 Mo. Logiciels, musique, films et encyclopédies se vendaient en boîte, et les documents étaient imprimés, photocopiés et envoyés par la poste. En 2006, les premiers lecteurs Blu-ray et HD DVD ont été mis en vente.',
        why: 'Les supports physiques permettaient de copier et de partager de grandes quantités d’information sans réseau — indispensable partout où la connexion était lente, chère ou inexistante.',
        impact:
          'Les disques pouvaient se perdre, se rayer ou devenir illisibles quand les formats changeaient. Aujourd’hui encore, bibliothèques et archives s’efforcent de sauver des informations stockées sur des supports obsolètes — l’UNESCO a appelé dès 2003 à préserver le patrimoine numérique.',
        narration: 'Avant le nuage, le savoir avait un poids. Un CD contenait environ 700 mégaoctets ; un DVD, 4,7 gigaoctets. Beaucoup de ces disques ne peuvent plus être lus aujourd’hui.',
        access: 'Une étagère de boîtiers transparents avec des CD argentés, une pile de disques vierges, deux boîtiers de DVD, une disquette bleue, une petite clé USB et une liasse de feuilles imprimées tenues par une pince.',
      },
      ar: {
        title: 'الوسائط المادية',
        period: '2006',
        context:
          'كانت المعلومات لا تزال تنتقل على أشياء ملموسة. كان القرص المدمج يتسع لنحو 700 ميغابايت، وقرص DVD أحادي الطبقة لـ 4.7 غيغابايت؛ وكانت وحدات التخزين USB تحلّ محل الأقراص المرنة ذات 1.44 ميغابايت. وكانت البرامج والموسيقى والأفلام والموسوعات تُباع في علب، والوثائق تُطبع وتُنسخ وتُرسل بالبريد. وفي عام 2006 طُرحت للبيع أولى مشغلات Blu-ray وHD DVD.',
        why: 'أتاحت الوسائط المادية نسخ كميات كبيرة من المعلومات وتبادلها دون شبكة — وكان ذلك ضروريًا حيثما كان الاتصال بالإنترنت بطيئًا أو مكلفًا أو غائبًا.',
        impact:
          'كانت الأقراص تضيع أو تُخدش أو تصبح غير قابلة للقراءة مع تغيّر الصيغ. ولا تزال المكتبات ودور الأرشيف تعمل حتى اليوم على إنقاذ معلومات محفوظة على وسائط متقادمة — وقد دعت اليونسكو منذ عام 2003 إلى صون التراث الرقمي.',
        narration: 'قبل السحابة، كان للمعرفة وزن. كان القرص المدمج يتسع لنحو 700 ميغابايت، وقرص DVD لـ 4.7 غيغابايت. وكثير من هذه الأقراص لم يعد ممكنًا قراءته اليوم.',
        access: 'رفّ عليه علب شفافة فيها أقراص مدمجة فضية، وحزمة أقراص فارغة، وعلبتا DVD، وقرص مرن أزرق، ووحدة تخزين USB صغيرة، ورزمة أوراق مطبوعة يجمعها مشبك.',
      },
    },
  },
  {
    id: '2006-learning',
    era: '2006',
    category: 'education',
    kind: 'historical',
    model: 'books2006',
    compare: 'cmp-education',
    sources: [
      { label: 'MIT OpenCourseWare — About OCW', url: 'https://ocw.mit.edu/about/' },
      { label: 'UNESCO Institute for Statistics — education data (out-of-school children)', url: 'https://uis.unesco.org/' },
      { label: 'One Laptop per Child', url: 'https://laptop.org/' },
    ],
    text: {
      en: {
        title: 'Traditional learning',
        period: '2006',
        context:
          'Most learning happened with printed textbooks, notebooks, chalkboards and teachers. Computers were arriving in schools, usually in a shared computer lab, together with educational CD-ROMs and the first free online courses: MIT OpenCourseWare had begun publishing course materials openly in 2002.',
        why: 'Digital education was just beginning. The One Laptop per Child initiative, announced in 2005, was preparing a low-cost laptop designed for schoolchildren in developing countries.',
        impact:
          'For millions of children, a book and a teacher remained the main gateways to knowledge — and UNESCO data show that tens of millions of primary-school-age children were not in school at all in the mid-2000s.',
        narration: 'Chalk, paper and a patient teacher: that was how most of the world learned in 2006. Computers were arriving — but tens of millions of children had no school at all.',
        access: 'A wooden teacher’s desk with a stack of textbooks, an open spiral notebook with handwriting, coloured pencils, a calculator and a boxed educational CD-ROM; behind it, a blackboard with chalk writing.',
      },
      fr: {
        title: "L'apprentissage traditionnel",
        period: '2006',
        context:
          'On apprenait surtout avec des manuels imprimés, des cahiers, des tableaux noirs et des enseignants. Les ordinateurs arrivaient dans les écoles, le plus souvent dans une salle informatique partagée, avec des CD-ROM éducatifs et les premiers cours en ligne gratuits : le MIT OpenCourseWare publiait librement ses supports de cours depuis 2002.',
        why: 'L’éducation numérique n’en était qu’à ses débuts. L’initiative One Laptop per Child, annoncée en 2005, préparait un ordinateur portable à bas coût conçu pour les écoliers des pays en développement.',
        impact:
          'Pour des millions d’enfants, le livre et l’enseignant restaient les principales portes d’accès au savoir — et les données de l’UNESCO montrent que des dizaines de millions d’enfants en âge d’aller à l’école primaire n’étaient pas scolarisés au milieu des années 2000.',
        narration: 'La craie, le papier et un enseignant patient : c’est ainsi que la plupart du monde apprenait en 2006. Les ordinateurs arrivaient — mais des dizaines de millions d’enfants n’avaient pas d’école du tout.',
        access: 'Un bureau d’enseignant en bois avec une pile de manuels, un cahier à spirale ouvert couvert d’écriture, des crayons de couleur, une calculatrice et un CD-ROM éducatif dans sa boîte ; derrière, un tableau noir écrit à la craie.',
      },
      ar: {
        title: 'التعلّم التقليدي',
        period: '2006',
        context:
          'كان التعلّم يجري في الغالب بالكتب المطبوعة والدفاتر والسبورات والمعلّمين. وكانت الحواسيب تصل إلى المدارس، غالبًا في مختبر حاسوب مشترك، ومعها أقراص تعليمية مدمجة وأولى الدورات المجانية على الإنترنت: فقد بدأ معهد ماساتشوستس للتكنولوجيا ينشر مواده الدراسية مجانًا منذ عام 2002.',
        why: 'كان التعليم الرقمي في بداياته. فمبادرة «حاسوب محمول لكل طفل»، التي أُعلن عنها في عام 2005، كانت تُعدّ حاسوبًا محمولًا منخفض التكلفة مصممًا لتلاميذ البلدان النامية.',
        impact:
          'بالنسبة إلى ملايين الأطفال، بقي الكتاب والمعلّم البابين الرئيسيين إلى المعرفة — وتُظهر بيانات اليونسكو أن عشرات الملايين من الأطفال في سن التعليم الابتدائي لم يكونوا ملتحقين بالمدرسة أصلًا في منتصف العقد الأول من الألفية.',
        narration: 'الطباشير والورق ومعلّم صبور: هكذا كان معظم العالم يتعلّم في عام 2006. كانت الحواسيب تصل — لكن عشرات الملايين من الأطفال لم تكن لهم مدرسة على الإطلاق.',
        access: 'مكتب معلّم خشبي عليه رزمة كتب مدرسية، ودفتر حلزوني مفتوح مكتوب بخط اليد، وأقلام ملوّنة، وآلة حاسبة، وقرص تعليمي مدمج في علبته؛ وخلفه سبورة مكتوب عليها بالطباشير.',
      },
    },
  },
]
