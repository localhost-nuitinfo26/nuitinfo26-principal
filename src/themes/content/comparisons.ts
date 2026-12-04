import type { Comparison } from '../../journey/content/types.ts'

/** World II — Medical Evolution: Then vs Now (documented), and Now vs an imagined future. */
export const THEME_COMPARISONS: Comparison[] = [
  {
    id: 'cmp-medicine',
    category: 'healthcare',
    speculative: false,
    left: { model: 'stethoscope', era: '2006', label: { en: 'Stethoscope and film X-ray (still everyday tools in 2006)', fr: 'Stéthoscope et radiographie sur film (encore courants en 2006)', ar: 'السماعة الطبية والأشعة على الفيلم (أدوات يومية في 2006)' } },
    right: { model: 'mriScanner', era: '2026', artifact: 'fr-mri', label: { en: 'MRI scanner and digital imaging (today)', fr: 'IRM et imagerie numérique (aujourd’hui)', ar: 'الرنين المغناطيسي والتصوير الرقمي (اليوم)' } },
    text: {
      en: {
        title: 'Looking inside the body: listening and film vs digital imaging',
        changed: 'Documented. The stethoscope (invented in 1816) and X-ray film let doctors hear and see some of the body. Today MRI and digital scans show soft tissues in detail, shared instantly between hospitals.',
        benefits: 'Earlier and more precise diagnosis, fewer exploratory operations, and images a specialist can read from far away.',
        limitations: 'Scanners are expensive and need electricity and trained staff; the stethoscope remains essential, cheap and available everywhere.',
      },
      fr: {
        title: 'Voir à l’intérieur du corps : écouter et radiographier contre l’imagerie numérique',
        changed: 'Documenté. Le stéthoscope (inventé en 1816) et la radiographie sur film permettaient d’entendre et de voir une partie du corps. Aujourd’hui, l’IRM et les images numériques montrent les tissus mous en détail, partagées instantanément entre hôpitaux.',
        benefits: 'Un diagnostic plus précoce et plus précis, moins d’opérations exploratoires, et des images qu’un spécialiste peut lire à distance.',
        limitations: 'Les scanners coûtent cher et demandent électricité et personnel formé ; le stéthoscope reste essentiel, bon marché et disponible partout.',
      },
      ar: {
        title: 'رؤية داخل الجسم: الإصغاء والأفلام مقابل التصوير الرقمي',
        changed: 'موثَّق. أتاحت السماعة الطبية (اختُرعت عام 1816) والأشعة السينية على الفيلم للأطباء سماع جزء من الجسم ورؤيته. واليوم يُظهر الرنين المغناطيسي والصور الرقمية الأنسجة الرخوة بالتفصيل، وتُتبادل فورًا بين المستشفيات.',
        benefits: 'تشخيص أبكر وأدق، وعمليات استكشافية أقل، وصور يستطيع الأخصائي قراءتها عن بُعد.',
        limitations: 'الأجهزة باهظة وتحتاج إلى الكهرباء وطاقم مدرَّب، وتبقى السماعة أساسية ورخيصة ومتاحة في كل مكان.',
      },
    },
  },
  {
    id: 'cmp-surgery-future',
    category: 'healthcare',
    speculative: true,
    left: { model: 'surgicalRobot', era: '2026', artifact: 'fr-surgical-robot', label: { en: 'Robot-assisted surgery (today)', fr: 'Chirurgie assistée par robot (aujourd’hui)', ar: 'الجراحة بمساعدة الروبوت (اليوم)' } },
    right: { model: 'clinic2036', era: '2036', artifact: '2036-health', label: { en: 'Community clinic of 2036 (imagined)', fr: 'Dispensaire de 2036 (imaginé)', ar: 'عيادة مجتمعية في 2036 (متخيَّلة)' } },
    text: {
      en: {
        title: 'Care: today’s surgical robots vs an imagined clinic of 2036',
        changed: 'Speculative comparison. From precise but costly robots in large hospitals, to an imagined small clinic where remote specialists, simple diagnostics and trained local staff work together.',
        benefits: 'In this scenario: care closer to home, specialists reachable from villages, and earlier treatment.',
        limitations: 'Imagined, not real. It would need reliable connections, training, funding and strict protection of medical data. This museum gives no medical advice.',
      },
      fr: {
        title: 'Soigner : les robots chirurgicaux d’aujourd’hui contre un dispensaire imaginé de 2036',
        changed: 'Comparaison spéculative. De robots précis mais coûteux dans les grands hôpitaux, à un petit dispensaire imaginé où spécialistes à distance, diagnostics simples et personnel local formé travaillent ensemble.',
        benefits: 'Dans ce scénario : des soins plus proches, des spécialistes joignables depuis les villages, et des traitements plus précoces.',
        limitations: 'Imaginé, pas réel. Il faudrait des connexions fiables, de la formation, des financements et une protection stricte des données médicales. Ce musée ne donne aucun conseil médical.',
      },
      ar: {
        title: 'الرعاية: روبوتات الجراحة اليوم مقابل عيادة متخيَّلة في 2036',
        changed: 'مقارنة افتراضية. من روبوتات دقيقة لكنها مكلفة في المستشفيات الكبرى، إلى عيادة صغيرة متخيَّلة يعمل فيها أخصائيون عن بُعد وفحوص بسيطة وطاقم محلي مدرَّب معًا.',
        benefits: 'في هذا السيناريو: رعاية أقرب إلى البيت، وأخصائيون يمكن الوصول إليهم من القرى، وعلاج أبكر.',
        limitations: 'متخيَّل وليس حقيقيًا. وسيحتاج إلى اتصالات موثوقة وتدريب وتمويل وحماية صارمة للبيانات الطبية. لا يقدّم هذا المتحف أي نصيحة طبية.',
      },
    },
  },
]
