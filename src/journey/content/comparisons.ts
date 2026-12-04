import type { Comparison } from './types.ts'

/** "Then versus now": the same human need, answered in two different eras. */
export const COMPARISONS: Comparison[] = [
  {
    id: 'cmp-communication',
    category: 'communication',
    speculative: false,
    left: { model: 'phone2006', era: '2006', artifact: '2006-mobile', label: { en: '2006 keypad phone', fr: 'Téléphone à touches, 2006', ar: 'هاتف بأزرار، 2006' } },
    right: { model: 'smartphone2026', era: '2026', label: { en: '2026 smartphone', fr: 'Smartphone, 2026', ar: 'هاتف ذكي، 2026' } },
    text: {
      en: {
        title: 'Communication: 2006 phone vs 2026 smartphone',
        changed:
          'Twelve rubber keys became a touch screen; 160-character text messages became internet messaging, voice notes and video calls; the separate camera, map, music player and bank card moved into one device connected to fast mobile broadband.',
        benefits:
          'Instant access to information, maps and translation; mobile money and online services; built-in accessibility such as screen readers, magnification and live captions.',
        limitations:
          'Smartphones and data plans cost more; batteries last hours, not days; attention, privacy and electronic waste became serious issues — and about a third of humanity was still offline in 2024 (ITU).',
      },
      fr: {
        title: 'Communication : téléphone de 2006 contre smartphone de 2026',
        changed:
          'Douze touches en caoutchouc sont devenues un écran tactile ; les SMS de 160 caractères ont laissé place à la messagerie Internet, aux messages vocaux et aux appels vidéo ; appareil photo, carte, baladeur et carte bancaire se sont réunis dans un seul appareil relié au haut débit mobile.',
        benefits:
          'Accès immédiat à l’information, aux cartes et à la traduction ; argent mobile et services en ligne ; accessibilité intégrée comme les lecteurs d’écran, l’agrandissement et le sous-titrage en direct.',
        limitations:
          'Smartphones et forfaits coûtent plus cher ; la batterie tient des heures, pas des jours ; l’attention, la vie privée et les déchets électroniques sont devenus de vrais problèmes — et environ un tiers de l’humanité était encore hors ligne en 2024 (UIT).',
      },
      ar: {
        title: 'الاتصالات: هاتف 2006 مقابل هاتف ذكي من 2026',
        changed:
          'تحوّلت الأزرار المطاطية الاثنا عشر إلى شاشة لمس؛ وحلّت المراسلة عبر الإنترنت والرسائل الصوتية ومكالمات الفيديو محل الرسائل النصية ذات الـ160 حرفًا؛ واجتمعت الكاميرا والخريطة ومشغّل الموسيقى والبطاقة المصرفية في جهاز واحد متصل بالنطاق العريض المتنقل السريع.',
        benefits:
          'وصول فوري إلى المعلومات والخرائط والترجمة؛ وأموال متنقلة وخدمات إلكترونية؛ وميزات إتاحة مدمجة مثل قارئات الشاشة والتكبير والترجمة النصية الفورية.',
        limitations:
          'صارت الهواتف الذكية وباقات البيانات أغلى؛ وتدوم البطارية ساعات لا أيامًا؛ وأصبح الانتباه والخصوصية والنفايات الإلكترونية قضايا جدية — ولا يزال نحو ثلث البشرية غير متصل بالإنترنت في عام 2024 (الاتحاد الدولي للاتصالات).',
      },
    },
  },
  {
    id: 'cmp-computing',
    category: 'computing',
    speculative: false,
    left: { model: 'workstation2006', era: '2006', artifact: '2006-pc', label: { en: '2006 desktop computer', fr: 'Ordinateur de bureau, 2006', ar: 'حاسوب مكتبي، 2006' } },
    right: { model: 'laptop2026', era: '2026', artifact: '2026-ai', label: { en: '2026 laptop with cloud and AI tools', fr: 'Portable de 2026, nuage et outils d’IA', ar: 'حاسوب محمول من 2026 مع السحابة والذكاء الاصطناعي' } },
    text: {
      en: {
        title: 'Computing: 2006 desktop vs 2026 connected laptop',
        changed:
          'A heavy desktop that worked mostly alone became a thin laptop permanently connected to data centres; files moved to the cloud, and AI assistants can now help draft, translate, summarise and search.',
        benefits: 'Far more computing power and storage for the price; work and learning from almost anywhere; collaboration in real time; new tools for creativity and research.',
        limitations:
          'Dependence on connectivity and on a few large providers; energy and water use of data centres; AI answers that can be wrong or biased and must be checked by people.',
      },
      fr: {
        title: 'Informatique : ordinateur de 2006 contre portable connecté de 2026',
        changed:
          'Un lourd ordinateur de bureau, qui travaillait surtout seul, est devenu un portable fin relié en permanence à des centres de données ; les fichiers sont passés dans le nuage, et des assistants d’IA peuvent aider à rédiger, traduire, résumer et chercher.',
        benefits: 'Bien plus de puissance et de stockage pour le même prix ; travailler et apprendre presque partout ; collaborer en temps réel ; de nouveaux outils pour la création et la recherche.',
        limitations:
          'Dépendance à la connexion et à quelques grands fournisseurs ; consommation d’énergie et d’eau des centres de données ; des réponses d’IA qui peuvent être fausses ou biaisées et doivent être vérifiées par des humains.',
      },
      ar: {
        title: 'الحوسبة: حاسوب مكتبي من 2006 مقابل حاسوب محمول متصل من 2026',
        changed:
          'تحوّل الحاسوب المكتبي الثقيل الذي كان يعمل في الغالب منفردًا إلى حاسوب محمول رقيق متصل دائمًا بمراكز البيانات؛ وانتقلت الملفات إلى السحابة، وصار بإمكان مساعدي الذكاء الاصطناعي المساعدة في الصياغة والترجمة والتلخيص والبحث.',
        benefits: 'قدرة حوسبة وتخزين أكبر بكثير بالسعر نفسه؛ والعمل والتعلّم من أي مكان تقريبًا؛ والتعاون الفوري؛ وأدوات جديدة للإبداع والبحث.',
        limitations:
          'الاعتماد على الاتصال وعلى عدد قليل من المزوّدين الكبار؛ واستهلاك مراكز البيانات للطاقة والمياه؛ وإجابات ذكاء اصطناعي قد تكون خاطئة أو متحيزة ويجب أن يتحقق منها البشر.',
      },
    },
  },
  {
    id: 'cmp-education',
    category: 'education',
    speculative: true,
    left: { model: 'books2006', era: '2006', artifact: '2006-learning', label: { en: '2006 classroom materials', fr: 'Matériel scolaire, 2006', ar: 'أدوات الفصل الدراسي، 2006' } },
    right: { model: 'tablet2036', era: '2036', artifact: '2036-education', label: { en: '2036 learning tablet (imagined)', fr: 'Tablette d’apprentissage, 2036 (imaginée)', ar: 'لوح تعليمي، 2036 (متخيَّل)' } },
    text: {
      en: {
        title: 'Learning: 2006 classroom vs an imagined 2036 tablet',
        changed:
          'Speculative comparison. From printed textbooks and a shared computer lab to an imagined personal device offering lessons in many languages and formats, adapting to each learner’s pace and working offline.',
        benefits: 'In this scenario: learning that reaches remote and disabled learners, in their own language, at their own pace.',
        limitations: 'This is imagined, not real. It would require teachers, electricity, affordable devices and care for privacy — and books and human teachers would remain essential.',
      },
      fr: {
        title: 'Apprendre : la classe de 2006 contre une tablette imaginée de 2036',
        changed:
          'Comparaison spéculative. Des manuels imprimés et de la salle informatique partagée à un appareil personnel imaginé, proposant des leçons dans de nombreuses langues et formats, adaptées au rythme de chacun et utilisables hors ligne.',
        benefits: 'Dans ce scénario : un apprentissage qui atteint les élèves isolés ou handicapés, dans leur langue, à leur rythme.',
        limitations: 'Ceci est imaginé, pas réel. Il faudrait des enseignants, de l’électricité, des appareils abordables et le respect de la vie privée — et les livres comme les enseignants resteraient essentiels.',
      },
      ar: {
        title: 'التعلّم: فصل دراسي من 2006 مقابل لوح متخيَّل من 2036',
        changed:
          'مقارنة افتراضية. من الكتب المطبوعة ومختبر الحاسوب المشترك إلى جهاز شخصي متخيَّل يقدّم الدروس بلغات وصيغ كثيرة، ويتكيّف مع وتيرة كل متعلّم، ويعمل دون اتصال.',
        benefits: 'في هذا السيناريو: تعلّم يصل إلى المتعلّمين في المناطق النائية وذوي الإعاقة، بلغتهم وبوتيرتهم.',
        limitations: 'هذا متخيَّل وليس حقيقيًا. وسيتطلب معلّمين وكهرباء وأجهزة ميسورة الكلفة وحماية للخصوصية — وسيبقى الكتاب والمعلّم أساسيين.',
      },
    },
  },
  {
    id: 'cmp-energy',
    category: 'energy',
    speculative: true,
    left: { model: 'solar2016', era: '2016', artifact: '2016-energy', label: { en: '2016 solar panel and turbine', fr: 'Panneau solaire et éolienne, 2016', ar: 'لوح شمسي وتوربين، 2016' } },
    right: { model: 'energy2046', era: '2046', artifact: '2046-energy', label: { en: '2046 clean-energy network (imagined)', fr: 'Réseau d’énergie propre, 2046 (imaginé)', ar: 'شبكة طاقة نظيفة، 2046 (متخيَّلة)' } },
    text: {
      en: {
        title: 'Energy: 2016 panels vs an imagined 2046 network',
        changed:
          'Speculative comparison. From individual solar panels and wind farms joining fossil-fuelled grids, to an imagined network where clean power, storage and clean fuels link deserts, coasts and cities.',
        benefits: 'In this scenario: cleaner air, lower emissions, reliable power for clinics and schools, and new jobs in sunny and windy regions such as Mauritania.',
        limitations: 'Imagined, not real. It would depend on investment, materials and recycling, land and water use, and fair sharing of benefits with local communities.',
      },
      fr: {
        title: 'Énergie : panneaux de 2016 contre un réseau imaginé de 2046',
        changed:
          'Comparaison spéculative. De panneaux solaires et de parcs éoliens isolés rejoignant des réseaux alimentés aux énergies fossiles, à un réseau imaginé où électricité propre, stockage et carburants propres relient déserts, côtes et villes.',
        benefits: 'Dans ce scénario : un air plus pur, moins d’émissions, une électricité fiable pour les dispensaires et les écoles, et de nouveaux emplois dans les régions ensoleillées et venteuses comme la Mauritanie.',
        limitations: 'Imaginé, pas réel. Cela dépendrait des investissements, des matériaux et de leur recyclage, de l’usage des terres et de l’eau, et d’un partage équitable des bénéfices avec les populations locales.',
      },
      ar: {
        title: 'الطاقة: ألواح 2016 مقابل شبكة متخيَّلة من 2046',
        changed:
          'مقارنة افتراضية. من ألواح شمسية ومزارع رياح متفرقة تنضم إلى شبكات تعمل بالوقود الأحفوري، إلى شبكة متخيَّلة تربط فيها الكهرباء النظيفة والتخزين والوقود النظيف بين الصحاري والسواحل والمدن.',
        benefits: 'في هذا السيناريو: هواء أنقى، وانبعاثات أقل، وكهرباء موثوقة للمراكز الصحية والمدارس، ووظائف جديدة في المناطق المشمسة والعاصفة مثل موريتانيا.',
        limitations: 'متخيَّل وليس حقيقيًا. وسيتوقف على الاستثمار، والمواد وإعادة تدويرها، واستخدام الأراضي والمياه، والتقاسم العادل للمنافع مع السكان المحليين.',
      },
    },
  },
]
