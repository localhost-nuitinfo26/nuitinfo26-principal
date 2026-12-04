import type { Artifact, Era } from './types.ts'

export const ERA_2016: Era = {
  id: '2016',
  year: 2016,
  kind: 'historical',
  color: '#8fc8ff',
  experience: '2016-data',
  artifacts: ['2016-smartphone', '2016-cloud', '2016-communities', '2016-energy'],
  text: {
    en: {
      title: 'The Connected World',
      subtitle: 'A bright, glass-walled hall of screens, networks and clean energy',
      narration: [
        'Ten years later, the world had become increasingly connected.',
        'Smartphones, digital platforms, and cloud services transformed how people communicated, learned, and worked.',
        'But greater connectivity also introduced new responsibilities involving privacy, security, and equal access to information.',
      ],
      arrival:
        'A bright modern hall with glass walls and a city skyline beyond. White and silver surfaces, a wall of smartphone displays, server racks with blinking lights, a solar panel and a small wind turbine. In the centre, a large Earth wrapped in lines of light connecting cities.',
      installation: {
        title: 'The global communication network',
        body: 'An illustrative Earth showing how cities are linked by networks of fibre-optic cables, mobile towers and data centres. The routes and pulses are a simplified educational picture, not real traffic measurements.',
      },
      experience: {
        title: 'Send a message around the world',
        intro: 'Choose where your message leaves from and where it goes, then watch an illustrative route across the network. Real internet traffic follows many paths chosen automatically by routers; most traffic between continents travels through submarine fibre-optic cables.',
      },
      summary:
        'By 2016 close to half of the world’s population used the internet (ITU), often first on a smartphone. Cloud services, social platforms and mobile money spread; the EU adopted the GDPR on data protection; the Paris Agreement on climate entered into force, and Morocco opened the Noor Ouarzazate solar complex.',
    },
    fr: {
      title: 'Le monde connecté',
      subtitle: 'Une salle lumineuse aux murs de verre, faite d’écrans, de réseaux et d’énergie propre',
      narration: [
        'Dix ans plus tard, le monde était de plus en plus connecté.',
        "Les smartphones, les plateformes numériques et les services en nuage ont transformé notre manière de communiquer, d'apprendre et de travailler.",
        "Mais cette connectivité accrue a aussi apporté de nouvelles responsabilités : la vie privée, la sécurité et l'égalité d'accès à l'information.",
      ],
      arrival:
        'Une salle moderne et lumineuse aux parois de verre, avec la silhouette d’une ville au-delà. Des surfaces blanches et argentées, un mur d’écrans de smartphones, des baies de serveurs aux voyants clignotants, un panneau solaire et une petite éolienne. Au centre, une grande Terre enveloppée de lignes de lumière reliant les villes.',
      installation: {
        title: 'Le réseau mondial de communication',
        body: 'Une Terre illustrative qui montre comment les villes sont reliées par des câbles en fibre optique, des antennes mobiles et des centres de données. Les trajets et les impulsions sont une représentation pédagogique simplifiée, pas des mesures réelles du trafic.',
      },
      experience: {
        title: 'Envoyer un message autour du monde',
        intro: 'Choisissez d’où part votre message et où il arrive, puis suivez un itinéraire illustratif à travers le réseau. Le vrai trafic Internet emprunte de nombreux chemins choisis automatiquement par les routeurs ; entre continents, l’essentiel passe par des câbles sous-marins en fibre optique.',
      },
      summary:
        'En 2016, près de la moitié de la population mondiale utilisait Internet (UIT), souvent d’abord sur un smartphone. Le nuage, les réseaux sociaux et l’argent mobile se répandaient ; l’UE adoptait le RGPD sur la protection des données ; l’Accord de Paris sur le climat entrait en vigueur et le Maroc inaugurait le complexe solaire Noor Ouarzazate.',
    },
    ar: {
      title: 'العالم المتصل',
      subtitle: 'قاعة مضيئة بجدران زجاجية، من الشاشات والشبكات والطاقة النظيفة',
      narration: [
        'بعد عشر سنوات، أصبح العالم أكثر اتصالًا من أي وقت مضى.',
        'غيّرت الهواتف الذكية والمنصات الرقمية والخدمات السحابية طريقة تواصل الناس وتعلّمهم وعملهم.',
        'لكنّ هذا الاتصال المتزايد جلب معه مسؤوليات جديدة تتعلق بالخصوصية والأمن والمساواة في الوصول إلى المعلومات.',
      ],
      arrival:
        'قاعة حديثة مضيئة بجدران زجاجية تطل على أفق مدينة. أسطح بيضاء وفضية، وجدار من شاشات الهواتف الذكية، وخزائن خوادم بأضواء متقطعة، ولوح شمسي وتوربين رياح صغير. وفي الوسط كرة أرضية كبيرة تلفّها خطوط من الضوء تصل بين المدن.',
      installation: {
        title: 'شبكة الاتصالات العالمية',
        body: 'كرة أرضية توضيحية تُظهر كيف ترتبط المدن بكابلات الألياف الضوئية وأبراج الاتصالات المتنقلة ومراكز البيانات. المسارات والنبضات صورة تعليمية مبسّطة، وليست قياسات حقيقية لحركة البيانات.',
      },
      experience: {
        title: 'أرسل رسالة حول العالم',
        intro: 'اختر من أين تنطلق رسالتك وإلى أين تصل، ثم تابع مسارًا توضيحيًا عبر الشبكة. تسلك حركة الإنترنت الحقيقية مسارات كثيرة تختارها أجهزة التوجيه تلقائيًا؛ ومعظم الحركة بين القارات يمرّ عبر كابلات الألياف الضوئية البحرية.',
      },
      summary:
        'بحلول عام 2016 كان نحو نصف سكان العالم يستخدمون الإنترنت (الاتحاد الدولي للاتصالات)، وكثيرًا ما كان ذلك أولًا عبر هاتف ذكي. انتشرت الخدمات السحابية ومنصات التواصل والأموال عبر الهاتف المحمول؛ واعتمد الاتحاد الأوروبي اللائحة العامة لحماية البيانات؛ ودخل اتفاق باريس للمناخ حيز التنفيذ، وافتتح المغرب مجمّع نور ورزازات للطاقة الشمسية.',
    },
  },
}

export const ARTIFACTS_2016: Artifact[] = [
  {
    id: '2016-smartphone',
    era: '2016',
    category: 'communication',
    kind: 'historical',
    model: 'smartphone2016',
    compare: 'cmp-communication',
    sources: [
      { label: 'Suri & Jack (2016), “The long-run poverty and gender impacts of mobile money”, Science 354(6317)', url: 'https://doi.org/10.1126/science.aah5309' },
      { label: 'ITU — ICT Facts and Figures 2016', url: 'https://www.itu.int/en/ITU-D/Statistics/Documents/facts/ICTFactsFigures2016.pdf' },
    ],
    text: {
      en: {
        title: 'The smartphone',
        period: '2016',
        context:
          'By 2016 the smartphone had become a pocket computer: telephone, camera, map, music player, web browser and app store in one touch-screen device. Mobile broadband (3G and 4G) put the internet in people’s hands — for many, for the very first time.',
        why: 'For a large share of people in Africa, Asia and Latin America, the first internet connection was on a phone, not a computer. Navigation, translation, banking and learning moved into the pocket.',
        impact:
          'In Kenya, the mobile-money service M-PESA (launched in 2007) let people send and save money by phone; a 2016 study in Science estimated that access to it lifted about 2% of Kenyan households out of poverty. Costs, data prices, screen time and privacy became new concerns.',
        narration: 'One glass rectangle replaced the camera, the map, the radio and the bank branch. In Kenya, mobile money helped lift about two per cent of households out of poverty.',
        access: 'A slim black smartphone with a large touch screen showing a grid of colourful app tiles, a single camera lens on the back and almost no physical buttons.',
      },
      fr: {
        title: 'Le smartphone',
        period: '2016',
        context:
          'En 2016, le smartphone était devenu un ordinateur de poche : téléphone, appareil photo, carte, baladeur, navigateur web et magasin d’applications dans un seul appareil tactile. Le haut débit mobile (3G et 4G) mettait Internet entre les mains des gens — pour beaucoup, pour la toute première fois.',
        why: 'Pour une grande partie des habitants de l’Afrique, de l’Asie et de l’Amérique latine, la première connexion à Internet s’est faite sur un téléphone, pas sur un ordinateur. Orientation, traduction, banque et apprentissage sont passés dans la poche.',
        impact:
          'Au Kenya, le service d’argent mobile M-PESA (lancé en 2007) permettait d’envoyer et d’épargner de l’argent par téléphone ; une étude publiée en 2016 dans Science estime que son accès a sorti environ 2 % des ménages kényans de la pauvreté. Le coût, le prix des données, le temps d’écran et la vie privée sont devenus de nouvelles préoccupations.',
        narration: 'Un rectangle de verre a remplacé l’appareil photo, la carte, la radio et l’agence bancaire. Au Kenya, l’argent mobile a aidé environ deux pour cent des ménages à sortir de la pauvreté.',
        access: 'Un smartphone noir et fin avec un grand écran tactile affichant une grille d’icônes colorées, un seul objectif photo au dos et presque aucun bouton physique.',
      },
      ar: {
        title: 'الهاتف الذكي',
        period: '2016',
        context:
          'بحلول عام 2016 صار الهاتف الذكي حاسوبًا في الجيب: هاتفًا وكاميرا وخريطة ومشغّل موسيقى ومتصفح ويب ومتجر تطبيقات في جهاز واحد يعمل باللمس. ووضع النطاق العريض المتنقل (الجيل الثالث والرابع) الإنترنت في أيدي الناس — وكثيرون منهم للمرة الأولى.',
        why: 'بالنسبة إلى نسبة كبيرة من الناس في أفريقيا وآسيا وأمريكا اللاتينية، كان أول اتصال بالإنترنت عبر هاتف لا عبر حاسوب. وانتقلت الملاحة والترجمة والخدمات المصرفية والتعلّم إلى الجيب.',
        impact:
          'في كينيا، أتاحت خدمة الأموال المتنقلة M-PESA (التي أُطلقت عام 2007) إرسال الأموال وادخارها عبر الهاتف؛ وقدّرت دراسة نُشرت عام 2016 في مجلة Science أن الوصول إليها أخرج نحو 2% من الأسر الكينية من الفقر. وظهرت مخاوف جديدة تتعلق بالتكلفة وأسعار البيانات ووقت الشاشة والخصوصية.',
        narration: 'مستطيل زجاجي واحد حلّ محل الكاميرا والخريطة والمذياع وفرع المصرف. وفي كينيا ساعدت الأموال المتنقلة نحو اثنين في المئة من الأسر على الخروج من الفقر.',
        access: 'هاتف ذكي أسود نحيف بشاشة لمس كبيرة تعرض شبكة من أيقونات التطبيقات الملوّنة، وعدسة كاميرا واحدة في الخلف، وتكاد لا توجد أزرار مادية.',
      },
    },
  },
  {
    id: '2016-cloud',
    era: '2016',
    category: 'computing',
    kind: 'historical',
    model: 'servers2016',
    sources: [
      { label: 'NIST SP 800-145 — The NIST Definition of Cloud Computing', url: 'https://csrc.nist.gov/pubs/sp/800/145/final' },
      { label: 'IEA — Data centres and data transmission networks', url: 'https://www.iea.org/energy-system/buildings/data-centres-and-data-transmission-networks' },
    ],
    text: {
      en: {
        title: 'Cloud computing',
        period: '2016',
        context:
          'Instead of keeping everything on one computer, people and organisations increasingly stored files and ran software in remote data centres reached through the internet — “the cloud”. Public cloud services had grown quickly since the mid-2000s.',
        why: 'The cloud let a small team, a school or a start-up use computing power that once only large institutions could afford, and made email, maps, video and shared documents available from any device.',
        impact:
          'It also concentrated data and computing in a few large providers, raising questions about energy and water use, security, outages and who controls personal information.',
        narration: 'The cloud is not in the sky. It is rows of servers in data centres, humming day and night, so that your files and services can follow you anywhere.',
        access: 'Two tall black server racks with rows of thin metal servers, each with small green and blue blinking lights, bundled network cables and a cooling grille.',
      },
      fr: {
        title: "L'informatique en nuage",
        period: '2016',
        context:
          'Au lieu de tout garder sur un seul ordinateur, particuliers et organisations stockaient de plus en plus leurs fichiers et utilisaient des logiciels dans des centres de données distants, accessibles par Internet — « le nuage ». Les services de cloud public avaient connu une croissance rapide depuis le milieu des années 2000.',
        why: 'Le nuage permettait à une petite équipe, une école ou une jeune entreprise d’utiliser une puissance de calcul autrefois réservée aux grandes institutions, et rendait courriel, cartes, vidéo et documents partagés accessibles depuis n’importe quel appareil.',
        impact:
          'Il a aussi concentré les données et le calcul chez quelques grands fournisseurs, soulevant des questions de consommation d’énergie et d’eau, de sécurité, de pannes et de contrôle des informations personnelles.',
        narration: 'Le nuage n’est pas dans le ciel. Ce sont des rangées de serveurs dans des centres de données, qui tournent jour et nuit pour que vos fichiers et services vous suivent partout.',
        access: 'Deux hautes baies de serveurs noires avec des rangées de serveurs métalliques plats, chacun avec de petits voyants verts et bleus clignotants, des faisceaux de câbles réseau et une grille de ventilation.',
      },
      ar: {
        title: 'الحوسبة السحابية',
        period: '2016',
        context:
          'بدلًا من الاحتفاظ بكل شيء على حاسوب واحد، صار الأفراد والمؤسسات يخزّنون ملفاتهم ويشغّلون برامجهم بشكل متزايد في مراكز بيانات بعيدة يصلون إليها عبر الإنترنت — «السحابة». وقد نمت الخدمات السحابية العامة بسرعة منذ منتصف العقد الأول من الألفية.',
        why: 'أتاحت السحابة لفريق صغير أو مدرسة أو شركة ناشئة استخدام قدرة حوسبة كانت حكرًا على المؤسسات الكبيرة، وجعلت البريد الإلكتروني والخرائط والفيديو والمستندات المشتركة متاحة من أي جهاز.',
        impact:
          'لكنها ركّزت البيانات والحوسبة لدى عدد قليل من المزوّدين الكبار، فأثارت أسئلة حول استهلاك الطاقة والمياه، والأمن، والأعطال، ومن يتحكم في المعلومات الشخصية.',
        narration: 'السحابة ليست في السماء. إنها صفوف من الخوادم في مراكز البيانات، تعمل ليلًا ونهارًا لكي ترافقك ملفاتك وخدماتك أينما ذهبت.',
        access: 'خزانتا خوادم سوداوان طويلتان فيهما صفوف من الخوادم المعدنية الرقيقة، لكل منها أضواء صغيرة خضراء وزرقاء تومض، وحزم من كابلات الشبكة، وشبكة تهوية.',
      },
    },
  },
  {
    id: '2016-communities',
    era: '2016',
    category: 'society',
    kind: 'historical',
    model: 'social2016',
    sources: [
      { label: 'Regulation (EU) 2016/679 — General Data Protection Regulation', url: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj' },
      { label: 'Oxford Languages — Word of the Year 2016: “post-truth”', url: 'https://languages.oup.com/word-of-the-year/2016/' },
      { label: 'Humanitarian OpenStreetMap Team', url: 'https://www.hotosm.org/' },
    ],
    text: {
      en: {
        title: 'Digital communities',
        period: '2016',
        context:
          'Social platforms connected billions of people. Anyone could publish, organise or collaborate — from family group chats to volunteers mapping disaster areas through OpenStreetMap so that rescue teams could find roads and buildings.',
        why: 'Communities formed across borders around shared interests, languages and causes; small businesses, artists and citizens could reach audiences directly, without newspapers or broadcasters.',
        impact:
          'The same tools spread misinformation quickly and collected vast amounts of personal data. In 2016 the European Union adopted the General Data Protection Regulation (GDPR), and Oxford Dictionaries named “post-truth” its Word of the Year.',
        narration: 'These platforms gave everyone a voice. They also showed how fast a false story can travel, and why our personal data needs protection.',
        access: 'A tall white panel covered with floating speech bubbles, heart and share symbols and simple profile silhouettes linked by thin lines, some bubbles marked with a warning triangle.',
      },
      fr: {
        title: 'Les communautés numériques',
        period: '2016',
        context:
          'Les réseaux sociaux reliaient des milliards de personnes. Chacun pouvait publier, s’organiser ou collaborer — des discussions familiales aux bénévoles qui cartographiaient des zones sinistrées sur OpenStreetMap pour aider les secours à trouver routes et bâtiments.',
        why: 'Des communautés se formaient par-delà les frontières autour d’intérêts, de langues et de causes partagés ; petites entreprises, artistes et citoyens pouvaient toucher directement un public, sans journaux ni chaînes de télévision.',
        impact:
          'Les mêmes outils propageaient rapidement la désinformation et collectaient d’immenses quantités de données personnelles. En 2016, l’Union européenne a adopté le Règlement général sur la protection des données (RGPD), et les dictionnaires Oxford ont choisi « post-truth » (post-vérité) comme mot de l’année.',
        narration: 'Ces plateformes ont donné une voix à chacun. Elles ont aussi montré à quelle vitesse une fausse information peut voyager, et pourquoi nos données personnelles doivent être protégées.',
        access: 'Un grand panneau blanc couvert de bulles de dialogue flottantes, de symboles de cœur et de partage et de silhouettes de profils reliées par de fines lignes ; certaines bulles portent un triangle d’avertissement.',
      },
      ar: {
        title: 'المجتمعات الرقمية',
        period: '2016',
        context:
          'ربطت منصات التواصل الاجتماعي مليارات الناس. صار بوسع أي شخص أن ينشر وينظّم ويتعاون — من محادثات العائلة إلى المتطوعين الذين رسموا خرائط المناطق المنكوبة عبر OpenStreetMap ليعثر فريق الإنقاذ على الطرق والمباني.',
        why: 'تشكّلت مجتمعات عابرة للحدود حول اهتمامات ولغات وقضايا مشتركة؛ وصار بإمكان المشاريع الصغيرة والفنانين والمواطنين الوصول إلى جمهورهم مباشرة دون صحف أو قنوات.',
        impact:
          'لكن الأدوات نفسها نشرت المعلومات المضللة بسرعة، وجمعت كميات هائلة من البيانات الشخصية. في عام 2016 اعتمد الاتحاد الأوروبي اللائحة العامة لحماية البيانات، واختارت قواميس أكسفورد عبارة «ما بعد الحقيقة» كلمةً للعام.',
        narration: 'منحت هذه المنصات صوتًا للجميع. لكنها أظهرت أيضًا مدى سرعة انتشار الخبر الكاذب، ولماذا تحتاج بياناتنا الشخصية إلى الحماية.',
        access: 'لوح أبيض طويل تغطيه فقاعات حوار طافية، ورموز قلوب ومشاركة، وصور ظلية بسيطة لحسابات تربطها خطوط رفيعة، وبعض الفقاعات عليها مثلث تحذير.',
      },
    },
  },
  {
    id: '2016-energy',
    era: '2016',
    category: 'energy',
    kind: 'historical',
    model: 'solar2016',
    compare: 'cmp-energy',
    sources: [
      { label: 'UNFCCC — The Paris Agreement (entered into force 4 November 2016)', url: 'https://unfccc.int/process-and-meetings/the-paris-agreement' },
      { label: 'IRENA — launch of the 15 MW Sheikh Zayed solar plant in Nouakchott (2013)', url: 'https://www.irena.org/News/pressreleases/2013/Apr/IRENA-welcomes-the-launch-of-Africas-largest-solar-PV-plant' },
      { label: 'Masen — Noor Ouarzazate solar complex, Morocco', url: 'https://www.masen.ma/en' },
    ],
    text: {
      en: {
        title: 'Renewable energy',
        period: '2016',
        context:
          'Solar panels and wind turbines were becoming cheaper and more common. In February 2016 Morocco inaugurated Noor Ouarzazate I, a large concentrated solar power plant at the edge of the Sahara, and in November 2016 the Paris Agreement on climate change entered into force.',
        why: 'Clean electricity reduces air pollution and greenhouse-gas emissions, lowers dependence on imported fuel, and can bring power to villages far from the grid through small solar systems.',
        impact:
          'Mauritania had opened a 15-megawatt solar plant in Nouakchott in 2013 — at the time, the largest solar photovoltaic plant in Africa — showing how countries with strong sun and wind could lead parts of the energy transition.',
        narration: 'Sunlight and wind became serious sources of electricity. From Ouarzazate in Morocco to Nouakchott in Mauritania, the Sahara’s edge began to power cities.',
        access: 'A tilted blue solar panel with a grid of silver cells on a metal frame, beside a white three-bladed wind turbine model whose blades turn slowly.',
      },
      fr: {
        title: 'Les énergies renouvelables',
        period: '2016',
        context:
          'Les panneaux solaires et les éoliennes devenaient moins chers et plus courants. En février 2016, le Maroc a inauguré Noor Ouarzazate I, une grande centrale solaire thermodynamique aux portes du Sahara, et en novembre 2016 l’Accord de Paris sur le climat est entré en vigueur.',
        why: 'L’électricité propre réduit la pollution de l’air et les émissions de gaz à effet de serre, diminue la dépendance aux combustibles importés et peut apporter du courant à des villages éloignés du réseau grâce à de petits systèmes solaires.',
        impact:
          'La Mauritanie avait inauguré en 2013 une centrale solaire de 15 mégawatts à Nouakchott — alors la plus grande centrale photovoltaïque d’Afrique — montrant que les pays riches en soleil et en vent pouvaient mener une partie de la transition énergétique.',
        narration: 'Le soleil et le vent sont devenus de vraies sources d’électricité. D’Ouarzazate au Maroc à Nouakchott en Mauritanie, les portes du Sahara ont commencé à alimenter des villes.',
        access: 'Un panneau solaire bleu incliné, quadrillé de cellules argentées, sur un cadre métallique, à côté d’une maquette d’éolienne blanche à trois pales qui tournent lentement.',
      },
      ar: {
        title: 'الطاقة المتجددة',
        period: '2016',
        context:
          'كانت الألواح الشمسية وتوربينات الرياح تزداد رخصًا وانتشارًا. في فبراير 2016 دشّن المغرب محطة نور ورزازات 1، وهي محطة كبيرة للطاقة الشمسية المركّزة على أطراف الصحراء الكبرى، وفي نوفمبر 2016 دخل اتفاق باريس بشأن تغيّر المناخ حيز التنفيذ.',
        why: 'تقلّل الكهرباء النظيفة تلوث الهواء وانبعاثات الغازات الدفيئة، وتخفّف الاعتماد على الوقود المستورد، ويمكنها إيصال الكهرباء إلى قرى بعيدة عن الشبكة عبر أنظمة شمسية صغيرة.',
        impact:
          'كانت موريتانيا قد افتتحت في عام 2013 محطة شمسية بقدرة 15 ميغاواط في نواكشوط — وكانت حينها أكبر محطة للطاقة الشمسية الكهروضوئية في أفريقيا — ما أظهر أن البلدان الغنية بالشمس والرياح يمكن أن تقود جانبًا من التحوّل في مجال الطاقة.',
        narration: 'أصبحت الشمس والرياح مصدرين حقيقيين للكهرباء. من ورزازات في المغرب إلى نواكشوط في موريتانيا، بدأت أطراف الصحراء تمدّ المدن بالطاقة.',
        access: 'لوح شمسي أزرق مائل بشبكة من الخلايا الفضية على إطار معدني، بجانب مجسّم توربين رياح أبيض بثلاث شفرات تدور ببطء.',
      },
    },
  },
]
