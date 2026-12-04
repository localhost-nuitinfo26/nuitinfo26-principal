import type { Artifact, Era } from './types.ts'

export const ERA_2026: Era = {
  id: '2026',
  year: 2026,
  kind: 'historical',
  color: '#3fd0ff',
  experience: '2026-ml',
  artifacts: ['2026-ai', '2026-medical', '2026-space', '2026-energy', '2026-inclusion'],
  text: {
    en: {
      title: 'The Age of Intelligence',
      subtitle: 'A contemporary laboratory of science, medicine, space and responsible AI',
      narration: [
        'We have arrived in 2026.',
        'Artificial intelligence, medical research, robotics, and sustainable technologies are changing the possibilities available to humanity.',
        'Yet progress is not measured only by what machines can do.',
        'It is also measured by how responsibly these technologies are developed and how widely their benefits are shared.',
      ],
      arrival:
        'A dark titanium laboratory with clean white benches and cyan light. A robotic arm works at one station, a medical scanner glows at another; a gold, honeycomb telescope mirror and a battery wall stand nearby. In the centre, a suspended network of light rises from a table covered with books, notes and drawings.',
      installation: {
        title: 'Human intelligence and artificial intelligence',
        body: 'A network of light grows out of human work: books, notebooks, drawings and code. Signals rise into the network and return as suggestions to a person at the table. AI is a tool built by people, trained on human knowledge, and it needs people to check its results.',
      },
      experience: {
        title: 'Teach a classifier',
        intro: 'Place examples on the chart and watch a real, tiny machine-learning model (logistic regression) learn to separate them, right in your browser. Then test it: its predictions can be wrong, and it only knows the examples you gave it.',
      },
      summary:
        'In the mid-2020s, machine learning and generative AI are widely used, with growing attention to oversight (EU AI Act 2024, UNESCO Recommendation on the Ethics of AI 2021). Documented achievements include AI-assisted protein structure prediction (Nobel Prize in Chemistry 2024), WHO-recommended computer-aided TB screening, the James Webb Space Telescope, the UAE Hope probe at Mars, India’s Chandrayaan-3 Moon landing, and record growth of solar power.',
    },
    fr: {
      title: "L'ère de l'intelligence",
      subtitle: 'Un laboratoire contemporain de science, de médecine, d’espace et d’IA responsable',
      narration: [
        'Nous voici en 2026.',
        "L'intelligence artificielle, la recherche médicale, la robotique et les technologies durables élargissent les possibilités offertes à l'humanité.",
        'Pourtant, le progrès ne se mesure pas seulement à ce que les machines savent faire.',
        'Il se mesure aussi à la responsabilité avec laquelle ces technologies sont développées et à la manière dont leurs bienfaits sont partagés.',
      ],
      arrival:
        'Un laboratoire en titane sombre, aux paillasses blanches et à la lumière cyan. Un bras robotisé travaille à un poste, un scanner médical brille à un autre ; un miroir de télescope doré en nid d’abeille et un mur de batteries se dressent non loin. Au centre, un réseau de lumière suspendu s’élève d’une table couverte de livres, de notes et de dessins.',
      installation: {
        title: 'Intelligence humaine et intelligence artificielle',
        body: 'Un réseau de lumière naît du travail humain : livres, cahiers, dessins et code. Des signaux montent dans le réseau et reviennent sous forme de suggestions vers une personne assise à la table. L’IA est un outil construit par des humains, entraîné sur le savoir humain, et qui a besoin d’humains pour vérifier ses résultats.',
      },
      experience: {
        title: 'Entraîner un classifieur',
        intro: 'Placez des exemples sur le graphique et regardez un vrai petit modèle d’apprentissage automatique (régression logistique) apprendre à les séparer, directement dans votre navigateur. Puis testez-le : ses prédictions peuvent être fausses, et il ne connaît que les exemples que vous lui avez donnés.',
      },
      summary:
        'Au milieu des années 2020, l’apprentissage automatique et l’IA générative sont largement utilisés, avec une attention croissante à leur encadrement (règlement européen sur l’IA en 2024, Recommandation de l’UNESCO sur l’éthique de l’IA en 2021). Parmi les réalisations documentées : la prédiction de structures de protéines assistée par IA (prix Nobel de chimie 2024), le dépistage de la tuberculose assisté par ordinateur recommandé par l’OMS, le télescope spatial James Webb, la sonde émiratie Hope autour de Mars, l’alunissage indien de Chandrayaan-3 et une croissance record du solaire.',
    },
    ar: {
      title: 'عصر الذكاء',
      subtitle: 'مختبر معاصر للعلوم والطب والفضاء والذكاء الاصطناعي المسؤول',
      narration: [
        'لقد وصلنا إلى عام 2026.',
        'يغيّر الذكاء الاصطناعي والبحث الطبي والروبوتات والتقنيات المستدامة الإمكانات المتاحة للبشرية.',
        'لكنّ التقدّم لا يُقاس فقط بما تستطيع الآلات فعله.',
        'بل يُقاس أيضًا بمدى المسؤولية في تطوير هذه التقنيات، وبمدى اتساع تقاسم فوائدها.',
      ],
      arrival:
        'مختبر من التيتانيوم الداكن بطاولات بيضاء نظيفة وضوء سماوي. ذراع آلية تعمل في محطة، وجهاز تصوير طبي يتوهّج في أخرى؛ وعلى مقربة مرآة تلسكوب ذهبية سداسية الخلايا وجدار من البطاريات. وفي الوسط شبكة من الضوء معلّقة ترتفع من طاولة تغطيها الكتب والملاحظات والرسوم.',
      installation: {
        title: 'الذكاء البشري والذكاء الاصطناعي',
        body: 'شبكة من الضوء تنمو من العمل البشري: كتب ودفاتر ورسوم وشيفرات برمجية. تصعد الإشارات إلى الشبكة ثم تعود اقتراحاتٍ إلى شخص يجلس إلى الطاولة. الذكاء الاصطناعي أداة صنعها البشر، ودُرّبت على المعرفة البشرية، وتحتاج إلى البشر للتحقق من نتائجها.',
      },
      experience: {
        title: 'علّم مصنِّفًا',
        intro: 'ضع أمثلة على الرسم البياني وشاهد نموذجًا حقيقيًا صغيرًا لتعلّم الآلة (الانحدار اللوجستي) يتعلّم الفصل بينها مباشرة في متصفحك. ثم اختبره: قد تكون تنبؤاته خاطئة، وهو لا يعرف إلا الأمثلة التي قدّمتها له.',
      },
      summary:
        'في منتصف العقد الثالث من القرن، يُستخدم تعلّم الآلة والذكاء الاصطناعي التوليدي على نطاق واسع، مع اهتمام متزايد بالرقابة عليهما (قانون الاتحاد الأوروبي للذكاء الاصطناعي 2024، وتوصية اليونسكو بشأن أخلاقيات الذكاء الاصطناعي 2021). ومن الإنجازات الموثقة: التنبؤ ببنية البروتينات بمساعدة الذكاء الاصطناعي (جائزة نوبل في الكيمياء 2024)، والكشف عن السل بمساعدة الحاسوب الذي توصي به منظمة الصحة العالمية، وتلسكوب جيمس ويب الفضائي، ومسبار الأمل الإماراتي حول المريخ، وهبوط المركبة الهندية تشاندرايان-3 على القمر، والنمو القياسي للطاقة الشمسية.',
    },
  },
}

export const ARTIFACTS_2026: Artifact[] = [
  {
    id: '2026-ai',
    era: '2026',
    category: 'computing',
    kind: 'historical',
    model: 'network2026',
    compare: 'cmp-computing',
    experience: '2026-ml',
    sources: [
      { label: 'NobelPrize.org — The Nobel Prize in Chemistry 2024', url: 'https://www.nobelprize.org/prizes/chemistry/2024/summary/' },
      { label: 'NobelPrize.org — The Nobel Prize in Physics 2024', url: 'https://www.nobelprize.org/prizes/physics/2024/summary/' },
      { label: 'Regulation (EU) 2024/1689 — Artificial Intelligence Act', url: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj' },
      { label: 'UNESCO — Recommendation on the Ethics of Artificial Intelligence', url: 'https://www.unesco.org/en/artificial-intelligence/recommendation-ethics' },
    ],
    text: {
      en: {
        title: 'Artificial intelligence',
        period: '2020s',
        context:
          'Machine-learning systems learn patterns from large amounts of data. Generative AI models can draft text, translate, summarise, write code and create images, and are used by students, researchers and professionals around the world.',
        why: 'AI can speed up research and widen access to information. In 2024 the Nobel Prize in Chemistry recognised the AI-based prediction of protein structures, and the Nobel Prize in Physics honoured foundational work on artificial neural networks.',
        impact:
          'AI can be wrong, can reflect biases in its training data and can be misused. Its benefits depend on human oversight, transparency and fair access: UNESCO adopted a global Recommendation on the Ethics of AI in 2021, and the European Union adopted an AI Act in 2024.',
        narration: 'AI is a tool that people built, trained on what people have written and made. It can help us think — but it can also be wrong, so people must stay in charge.',
        access: 'A suspended sculpture of glowing nodes joined by thin lines of light, arranged in layers, with pulses travelling between them.',
      },
      fr: {
        title: "L'intelligence artificielle",
        period: 'Années 2020',
        context:
          'Les systèmes d’apprentissage automatique apprennent des régularités à partir de grandes quantités de données. Les modèles d’IA générative peuvent rédiger, traduire, résumer, écrire du code et créer des images ; étudiants, chercheurs et professionnels les utilisent partout dans le monde.',
        why: 'L’IA peut accélérer la recherche et élargir l’accès à l’information. En 2024, le prix Nobel de chimie a récompensé la prédiction de structures de protéines par IA, et le prix Nobel de physique des travaux fondateurs sur les réseaux de neurones artificiels.',
        impact:
          'L’IA peut se tromper, reproduire les biais de ses données d’entraînement et être détournée. Ses bienfaits dépendent de la supervision humaine, de la transparence et d’un accès équitable : l’UNESCO a adopté en 2021 une Recommandation mondiale sur l’éthique de l’IA, et l’Union européenne un règlement sur l’IA en 2024.',
        narration: 'L’IA est un outil construit par des humains, entraîné sur ce que les humains ont écrit et créé. Elle peut nous aider à réfléchir — mais elle peut aussi se tromper ; les humains doivent donc garder la main.',
        access: 'Une sculpture suspendue de nœuds lumineux reliés par de fines lignes de lumière, disposés en couches, parcourue d’impulsions.',
      },
      ar: {
        title: 'الذكاء الاصطناعي',
        period: 'العقد الثالث من القرن الحادي والعشرين',
        context:
          'تتعلّم أنظمة تعلّم الآلة الأنماط من كميات كبيرة من البيانات. ويمكن لنماذج الذكاء الاصطناعي التوليدي صياغة النصوص وترجمتها وتلخيصها وكتابة الشيفرات البرمجية وإنشاء الصور، ويستخدمها الطلاب والباحثون والمهنيون في أنحاء العالم.',
        why: 'يمكن للذكاء الاصطناعي تسريع البحث العلمي وتوسيع الوصول إلى المعلومات. في عام 2024 كرّمت جائزة نوبل في الكيمياء التنبؤ ببنية البروتينات بالذكاء الاصطناعي، وكرّمت جائزة نوبل في الفيزياء أعمالًا تأسيسية حول الشبكات العصبية الاصطناعية.',
        impact:
          'قد يخطئ الذكاء الاصطناعي، وقد يعكس تحيّزات بيانات تدريبه، وقد يُساء استخدامه. وتتوقف فوائده على الإشراف البشري والشفافية وعدالة الوصول: فقد اعتمدت اليونسكو في عام 2021 توصية عالمية بشأن أخلاقيات الذكاء الاصطناعي، واعتمد الاتحاد الأوروبي قانونًا للذكاء الاصطناعي في عام 2024.',
        narration: 'الذكاء الاصطناعي أداة صنعها البشر، ودُرّبت على ما كتبوه وصنعوه. يمكنه أن يساعدنا على التفكير — لكنه قد يخطئ أيضًا، لذلك يجب أن يبقى القرار بيد البشر.',
        access: 'منحوتة معلّقة من عُقد مضيئة تربطها خطوط رفيعة من الضوء، مرتّبة في طبقات، تسري بينها نبضات.',
      },
    },
  },
  {
    id: '2026-medical',
    era: '2026',
    category: 'healthcare',
    kind: 'historical',
    model: 'scanner2026',
    sources: [
      { label: 'WHO consolidated guidelines on tuberculosis, Module 2: screening (2021)', url: 'https://www.who.int/publications/i/item/9789240022676' },
      { label: 'NIH NIBIB — Computed Tomography (CT)', url: 'https://www.nibib.nih.gov/science-education/science-topics/computed-tomography-ct' },
      { label: 'U.S. FDA — Computer-Assisted Surgical Systems', url: 'https://www.fda.gov/medical-devices/surgery-devices/computer-assisted-surgical-systems' },
    ],
    text: {
      en: {
        title: 'Medical innovation',
        period: '2020s',
        context:
          'Medical imaging such as CT and MRI lets doctors see inside the body without surgery. Robot-assisted surgical systems help surgeons perform some minimally invasive operations, always under the surgeon’s control.',
        why: 'Software increasingly supports diagnosis. Since 2021 the World Health Organization has recommended computer-aided detection software to read chest X-rays when screening for tuberculosis in people aged 15 and over — useful where radiologists are scarce.',
        impact:
          'These tools assist health workers; they do not replace them. Access remains uneven — advanced equipment is concentrated in wealthier hospitals — and every AI tool must be tested on the populations it will serve.',
        narration: 'Here, software helps read X-rays to find tuberculosis, a use the World Health Organization recommends since 2021. But a doctor or nurse always makes the decision.',
        access: 'A white ring-shaped scanner with a padded table sliding through its opening, and beside it a screen showing a grey chest image with a highlighted area.',
      },
      fr: {
        title: "L'innovation médicale",
        period: 'Années 2020',
        context:
          'L’imagerie médicale, comme le scanner et l’IRM, permet de voir l’intérieur du corps sans chirurgie. Les systèmes de chirurgie assistée par robot aident les chirurgiens à réaliser certaines opérations peu invasives, toujours sous leur contrôle.',
        why: 'Les logiciels soutiennent de plus en plus le diagnostic. Depuis 2021, l’Organisation mondiale de la santé recommande des logiciels de détection assistée par ordinateur pour lire les radiographies thoraciques lors du dépistage de la tuberculose chez les personnes de 15 ans et plus — précieux là où les radiologues manquent.',
        impact:
          'Ces outils assistent les soignants ; ils ne les remplacent pas. L’accès reste inégal — les équipements de pointe sont concentrés dans les hôpitaux les plus riches — et chaque outil d’IA doit être testé auprès des populations qu’il servira.',
        narration: 'Ici, un logiciel aide à lire les radiographies pour repérer la tuberculose, un usage recommandé par l’Organisation mondiale de la santé depuis 2021. Mais c’est toujours un médecin ou un infirmier qui décide.',
        access: 'Un scanner blanc en forme d’anneau avec une table rembourrée qui glisse dans son ouverture, et à côté un écran montrant une image grise du thorax avec une zone mise en évidence.',
      },
      ar: {
        title: 'الابتكار الطبي',
        period: 'العقد الثالث من القرن الحادي والعشرين',
        context:
          'يتيح التصوير الطبي، مثل التصوير المقطعي والتصوير بالرنين المغناطيسي، للأطباء رؤية ما داخل الجسم دون جراحة. وتساعد أنظمة الجراحة بمساعدة الروبوت الجرّاحين على إجراء بعض العمليات طفيفة التوغل، تحت سيطرة الجرّاح دائمًا.',
        why: 'تدعم البرمجيات التشخيص بشكل متزايد. فمنذ عام 2021 توصي منظمة الصحة العالمية باستخدام برامج الكشف بمساعدة الحاسوب لقراءة صور الأشعة السينية للصدر عند الكشف عن السل لدى من هم في سن 15 عامًا فأكثر — وهو أمر مفيد حيث يندر أطباء الأشعة.',
        impact:
          'هذه الأدوات تساعد العاملين في الصحة ولا تحلّ محلهم. ويبقى الوصول إليها غير متكافئ — إذ تتركز المعدات المتقدمة في المستشفيات الأغنى — ويجب اختبار كل أداة ذكاء اصطناعي على الفئات السكانية التي ستخدمها.',
        narration: 'هنا يساعد برنامج حاسوبي في قراءة صور الأشعة للكشف عن السل، وهو استخدام توصي به منظمة الصحة العالمية منذ عام 2021. لكن الطبيب أو الممرض هو من يتخذ القرار دائمًا.',
        access: 'جهاز تصوير أبيض على شكل حلقة تنزلق عبر فتحته طاولة مبطّنة، وبجانبه شاشة تعرض صورة رمادية للصدر فيها منطقة مميّزة.',
      },
    },
  },
  {
    id: '2026-space',
    era: '2026',
    category: 'science',
    kind: 'historical',
    model: 'telescope2026',
    sources: [
      { label: 'NASA — James Webb Space Telescope', url: 'https://science.nasa.gov/mission/webb/' },
      { label: 'Emirates Mars Mission (Hope probe)', url: 'https://www.emiratesmarsmission.ae/' },
      { label: 'ISRO — Chandrayaan-3', url: 'https://www.isro.gov.in/Chandrayaan3_New.html' },
    ],
    text: {
      en: {
        title: 'Space exploration',
        period: '2021–2026',
        context:
          'The James Webb Space Telescope, launched on 25 December 2021 by NASA with the European and Canadian space agencies, observes the universe in infrared about 1.5 million kilometres from Earth. Its gold-coated primary mirror is made of 18 hexagonal segments.',
        why: 'Space science has become truly global: the United Arab Emirates’ Hope probe entered orbit around Mars in February 2021, and India’s Chandrayaan-3 landed near the Moon’s south pole in August 2023.',
        impact:
          'Satellites also serve daily life on Earth: weather forecasts, navigation, disaster monitoring, farming and connecting remote communities.',
        narration: 'Eighteen golden hexagons, folded to fit inside a rocket, now look back to the first galaxies. And the explorers of space come from every continent.',
        access: 'A large honeycomb mirror of eighteen gold hexagons on a black frame, with a silver multi-layer sunshield beneath and a small model of a cylindrical Mars probe beside it.',
      },
      fr: {
        title: "L'exploration spatiale",
        period: '2021–2026',
        context:
          'Le télescope spatial James Webb, lancé le 25 décembre 2021 par la NASA avec les agences spatiales européenne et canadienne, observe l’Univers dans l’infrarouge à environ 1,5 million de kilomètres de la Terre. Son miroir principal recouvert d’or se compose de 18 segments hexagonaux.',
        why: 'La science spatiale est devenue véritablement mondiale : la sonde Hope des Émirats arabes unis s’est placée en orbite autour de Mars en février 2021, et la mission indienne Chandrayaan-3 s’est posée près du pôle Sud de la Lune en août 2023.',
        impact:
          'Les satellites servent aussi la vie quotidienne sur Terre : prévisions météo, navigation, surveillance des catastrophes, agriculture et connexion des communautés isolées.',
        narration: 'Dix-huit hexagones dorés, repliés pour tenir dans une fusée, observent aujourd’hui les premières galaxies. Et les explorateurs de l’espace viennent de tous les continents.',
        access: 'Un grand miroir en nid d’abeille de dix-huit hexagones dorés sur un cadre noir, avec en dessous un pare-soleil argenté à plusieurs couches, et à côté une petite maquette de sonde martienne cylindrique.',
      },
      ar: {
        title: 'استكشاف الفضاء',
        period: '2021–2026',
        context:
          'يرصد تلسكوب جيمس ويب الفضائي، الذي أطلقته وكالة ناسا مع وكالتي الفضاء الأوروبية والكندية في 25 ديسمبر 2021، الكونَ بالأشعة تحت الحمراء على بعد نحو 1.5 مليون كيلومتر من الأرض. وتتكوّن مرآته الرئيسية المطلية بالذهب من 18 قطعة سداسية.',
        why: 'أصبح علم الفضاء عالميًا حقًا: فقد دخل مسبار الأمل التابع لدولة الإمارات العربية المتحدة مدار المريخ في فبراير 2021، وهبطت المركبة الهندية تشاندرايان-3 قرب القطب الجنوبي للقمر في أغسطس 2023.',
        impact:
          'تخدم الأقمار الصناعية أيضًا الحياة اليومية على الأرض: التنبؤ بالطقس، والملاحة، ورصد الكوارث، والزراعة، وربط المجتمعات النائية.',
        narration: 'ثماني عشرة قطعة سداسية ذهبية، طُويت لتتسع داخل صاروخ، ترصد اليوم أولى المجرّات. ومستكشفو الفضاء يأتون من كل القارات.',
        access: 'مرآة كبيرة على شكل خلية نحل من ثماني عشرة قطعة سداسية ذهبية على إطار أسود، وتحتها درع شمسي فضي متعدد الطبقات، وبجانبها مجسّم صغير لمسبار أسطواني إلى المريخ.',
      },
    },
  },
  {
    id: '2026-energy',
    era: '2026',
    category: 'energy',
    kind: 'historical',
    model: 'battery2026',
    compare: 'cmp-energy',
    sources: [
      { label: 'IEA — Renewables 2023', url: 'https://www.iea.org/reports/renewables-2023' },
      { label: 'Tracking SDG7 — The Energy Progress Report', url: 'https://trackingsdg7.esmap.org/' },
    ],
    text: {
      en: {
        title: 'Clean energy',
        period: '2020s',
        context:
          'Solar and wind power are now among the cheapest sources of new electricity in many countries, and battery storage helps balance their variability. The International Energy Agency reported that the world added almost 510 gigawatts of renewable capacity in 2023 — about 50% more than the year before — led by solar.',
        why: 'Clean energy cuts air pollution and greenhouse-gas emissions, and solar mini-grids can electrify rural villages and clinics that the main grid does not reach.',
        impact:
          'Hundreds of millions of people, most of them in sub-Saharan Africa, still live without electricity. Who gets access — not only which technology exists — decides who benefits.',
        narration: 'Solar panels, wind turbines and batteries are growing faster than ever. The question now is whether their power will reach the hundreds of millions of people still living without electricity.',
        access: 'A row of dark solar panels on a sloping rack, connected by cables to a white battery cabinet with a small status display and green charge indicators.',
      },
      fr: {
        title: "L'énergie propre",
        period: 'Années 2020',
        context:
          'Le solaire et l’éolien comptent désormais parmi les sources d’électricité nouvelles les moins chères dans de nombreux pays, et le stockage par batteries aide à compenser leur variabilité. Selon l’Agence internationale de l’énergie, le monde a ajouté près de 510 gigawatts de capacités renouvelables en 2023 — environ 50 % de plus que l’année précédente — porté par le solaire.',
        why: 'L’énergie propre réduit la pollution de l’air et les émissions de gaz à effet de serre, et les mini-réseaux solaires peuvent électrifier des villages et des dispensaires ruraux que le réseau principal n’atteint pas.',
        impact:
          'Des centaines de millions de personnes, pour la plupart en Afrique subsaharienne, vivent encore sans électricité. C’est l’accès — et pas seulement l’existence d’une technologie — qui décide de qui en profite.',
        narration: 'Panneaux solaires, éoliennes et batteries progressent plus vite que jamais. La question est désormais de savoir si leur énergie atteindra les centaines de millions de personnes qui vivent encore sans électricité.',
        access: 'Une rangée de panneaux solaires sombres sur un support incliné, reliés par des câbles à une armoire de batteries blanche avec un petit écran d’état et des voyants de charge verts.',
      },
      ar: {
        title: 'الطاقة النظيفة',
        period: 'العقد الثالث من القرن الحادي والعشرين',
        context:
          'أصبحت الطاقة الشمسية وطاقة الرياح اليوم من أرخص مصادر الكهرباء الجديدة في بلدان كثيرة، ويساعد التخزين بالبطاريات على موازنة تقلّبها. وأفادت الوكالة الدولية للطاقة بأن العالم أضاف نحو 510 غيغاواط من القدرات المتجددة في عام 2023 — أي نحو 50% أكثر من العام السابق — وتصدّرت الطاقة الشمسية هذا النمو.',
        why: 'تقلّل الطاقة النظيفة تلوث الهواء وانبعاثات الغازات الدفيئة، ويمكن للشبكات الشمسية الصغيرة أن توصل الكهرباء إلى القرى والمراكز الصحية الريفية التي لا تبلغها الشبكة الرئيسية.',
        impact:
          'لا يزال مئات الملايين من الناس، معظمهم في أفريقيا جنوب الصحراء، يعيشون دون كهرباء. فالوصول — لا مجرد وجود التقنية — هو ما يحدد من يستفيد.',
        narration: 'تنمو الألواح الشمسية وتوربينات الرياح والبطاريات أسرع من أي وقت مضى. والسؤال الآن: هل ستصل طاقتها إلى مئات الملايين ممن لا يزالون يعيشون دون كهرباء؟',
        access: 'صف من الألواح الشمسية الداكنة على حامل مائل، موصولة بالكابلات بخزانة بطاريات بيضاء عليها شاشة حالة صغيرة ومؤشرات شحن خضراء.',
      },
    },
  },
  {
    id: '2026-inclusion',
    era: '2026',
    category: 'accessibility',
    kind: 'historical',
    model: 'braille2026',
    sources: [
      { label: 'WHO & UNICEF — Global report on assistive technology (2022)', url: 'https://www.who.int/publications/i/item/9789240049451' },
      { label: 'W3C — Web Content Accessibility Guidelines (WCAG) 2.2', url: 'https://www.w3.org/TR/WCAG22/' },
    ],
    text: {
      en: {
        title: 'Digital inclusion',
        period: '2020s',
        context:
          'Assistive technologies help people take part fully: screen readers speak the text on a screen or show it on a refreshable braille display, captions and sign-language video make media accessible, and voice control or switch access let people use devices without a mouse or touch screen.',
        why: 'According to the World Health Organization and UNICEF (2022), more than 2.5 billion people need one or more assistive products, and nearly one billion of them are denied access — especially in low- and middle-income countries.',
        impact:
          'Accessible design benefits everyone. Standards such as WCAG 2.2, published by the W3C in 2023, describe how to make websites usable by people with disabilities — this museum follows them wherever it can.',
        narration: 'More than two and a half billion people need assistive products. Accessible design is not a favour: it is how technology becomes truly shared.',
        access: 'A slim refreshable braille display with a row of tiny raised pins, in front of a laptop showing large text and captions, with two large round switch buttons beside it.',
      },
      fr: {
        title: 'L’inclusion numérique',
        period: 'Années 2020',
        context:
          'Les technologies d’assistance permettent à chacun de participer pleinement : les lecteurs d’écran lisent à voix haute le texte affiché ou le présentent sur une plage braille, les sous-titres et la vidéo en langue des signes rendent les médias accessibles, et la commande vocale ou les contacteurs permettent d’utiliser un appareil sans souris ni écran tactile.',
        why: 'Selon l’Organisation mondiale de la santé et l’UNICEF (2022), plus de 2,5 milliards de personnes ont besoin d’au moins un produit d’assistance, et près d’un milliard d’entre elles n’y ont pas accès — surtout dans les pays à revenu faible ou intermédiaire.',
        impact:
          'La conception accessible profite à tous. Des normes comme les WCAG 2.2, publiées par le W3C en 2023, décrivent comment rendre les sites web utilisables par les personnes handicapées — ce musée les suit partout où il le peut.',
        narration: 'Plus de deux milliards et demi de personnes ont besoin de produits d’assistance. L’accessibilité n’est pas une faveur : c’est ainsi que la technologie devient vraiment partagée.',
        access: 'Une fine plage braille avec une rangée de minuscules picots en relief, devant un ordinateur portable affichant un texte agrandi et des sous-titres, avec à côté deux gros contacteurs ronds.',
      },
      ar: {
        title: 'الشمول الرقمي',
        period: 'العقد الثالث من القرن الحادي والعشرين',
        context:
          'تساعد التقنيات المساعدة الناس على المشاركة الكاملة: فقارئات الشاشة تنطق النص المعروض أو تعرضه على شاشة برايل متجددة، والترجمة النصية وفيديو لغة الإشارة يجعلان الوسائط متاحة، والتحكم الصوتي أو أزرار التبديل تتيح استخدام الأجهزة دون فأرة أو شاشة لمس.',
        why: 'وفقًا لمنظمة الصحة العالمية واليونيسف (2022)، يحتاج أكثر من 2.5 مليار شخص إلى منتج مساعد واحد أو أكثر، ويُحرم نحو مليار منهم من الوصول إليها — لا سيما في البلدان المنخفضة والمتوسطة الدخل.',
        impact:
          'التصميم الميسّر ينفع الجميع. وتصف معايير مثل إرشادات WCAG 2.2، التي نشرها اتحاد W3C في عام 2023، كيفية جعل المواقع الإلكترونية قابلة للاستخدام من قِبل الأشخاص ذوي الإعاقة — ويتبعها هذا المتحف حيثما استطاع.',
        narration: 'يحتاج أكثر من مليارين ونصف المليار من الناس إلى منتجات مساعدة. الإتاحة ليست منّة: إنها الطريقة التي تصبح بها التكنولوجيا مشتركة حقًا.',
        access: 'شاشة برايل متجددة رفيعة فيها صف من النتوءات الدقيقة، أمام حاسوب محمول يعرض نصًا كبيرًا وترجمة نصية، وبجانبها زرّا تبديل كبيران مستديران.',
      },
    },
  },
]
