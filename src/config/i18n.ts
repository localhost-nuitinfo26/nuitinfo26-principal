export type Lang = 'en' | 'fr' | 'ar'

export interface Strings {
  langName: string
  kicker: string
  title: string
  subtitle: string
  tagline: string
  cta: string
  ctaLabel: string
  emblemSub: string
  era: string
  status: string
  skip: string
  loading: string
  loadingSteps: Record<string, string>
  sound: string
  soundOn: string
  soundOff: string
  accessibility: string
  reducedMotion: string
  reducedMotionHint: string
  highContrast: string
  highContrastHint: string
  replayIntro: string
  close: string
  language: string
  settings: string
  sceneDescription: string
  entering: string
  enteredTitle: string
  enteredBody: string
  enteredReturn: string
  fallbackNote: string
}

export const STRINGS: Record<Lang, Strings> = {
  en: {
    langName: 'English',
    kicker: 'The year is 2046',
    title: 'Museum',
    subtitle: 'The Journey of Humanity',
    tagline: 'Forty years. One humanity. Infinite possibilities.',
    cta: 'Enter the museum',
    ctaLabel: 'Enter the museum through the time portal',
    emblemSub: 'Archive of Humanity',
    era: '2006 — 2046',
    status: 'Time portal online',
    skip: 'Skip intro',
    loading: 'Calibrating the time portal',
    loadingSteps: {
      fonts: 'Typefaces',
      scene: 'Architecture',
      textures: 'Materials',
      gpu: 'Light',
    },
    sound: 'Sound',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    accessibility: 'Accessibility settings',
    reducedMotion: 'Reduce motion',
    reducedMotionHint: 'No camera travel, calmer particles, simple fades.',
    highContrast: 'High contrast text',
    highContrastHint: 'Brighter text on a darker backing.',
    replayIntro: 'Replay the intro',
    close: 'Close',
    language: 'Language',
    settings: 'Settings',
    sceneDescription:
      'A monumental museum of dark titanium and obsidian stands at night at the end of a polished stone plaza. Thin golden light lines trace its columns. At its centre, a circular time portal of concentric metal rings, engraved with the years 2006 to 2046, glows with slow cyan energy.',
    entering: 'Crossing the time portal…',
    enteredTitle: 'You have crossed the threshold.',
    enteredBody: 'The galleries of MUSEUM 2046 are still being prepared. This entrance is the first room to open.',
    enteredReturn: 'Return to the entrance',
    fallbackNote: 'Your browser cannot display the 3D museum, so you are seeing a still view of the entrance.',
  },
  fr: {
    langName: 'Français',
    kicker: 'Nous sommes en 2046',
    title: 'Musée',
    subtitle: "Le voyage de l'humanité",
    tagline: 'Quarante ans. Une humanité. Des possibles infinis.',
    cta: 'Entrer dans le musée',
    ctaLabel: 'Entrer dans le musée par le portail temporel',
    emblemSub: "Archive de l'humanité",
    era: '2006 — 2046',
    status: 'Portail temporel actif',
    skip: "Passer l'intro",
    loading: 'Calibrage du portail temporel',
    loadingSteps: {
      fonts: 'Typographies',
      scene: 'Architecture',
      textures: 'Matières',
      gpu: 'Lumière',
    },
    sound: 'Son',
    soundOn: 'Son activé',
    soundOff: 'Son coupé',
    accessibility: "Réglages d'accessibilité",
    reducedMotion: 'Réduire les animations',
    reducedMotionHint: 'Pas de travelling, particules calmes, fondus simples.',
    highContrast: 'Texte à fort contraste',
    highContrastHint: 'Texte plus lumineux sur un fond plus sombre.',
    replayIntro: "Revoir l'introduction",
    close: 'Fermer',
    language: 'Langue',
    settings: 'Réglages',
    sceneDescription:
      "Un musée monumental de titane sombre et d'obsidienne se dresse dans la nuit au bout d'une esplanade de pierre polie. De fines lignes de lumière dorée soulignent ses colonnes. En son centre, un portail temporel circulaire, fait d'anneaux de métal concentriques gravés des années 2006 à 2046, brille d'une lente énergie cyan.",
    entering: 'Traversée du portail temporel…',
    enteredTitle: 'Vous avez franchi le seuil.',
    enteredBody: "Les galeries de MUSÉE 2046 sont encore en préparation. Cette entrée est la première salle ouverte.",
    enteredReturn: "Revenir à l'entrée",
    fallbackNote: "Votre navigateur ne peut pas afficher le musée en 3D : vous voyez une vue fixe de l'entrée.",
  },
  ar: {
    langName: 'العربية',
    kicker: 'نحن في عام 2046',
    title: 'متحف',
    subtitle: 'رحلة الإنسانية',
    tagline: 'أربعون عامًا. إنسانية واحدة. إمكانات بلا حدود.',
    cta: 'ادخل المتحف',
    ctaLabel: 'ادخل المتحف عبر بوابة الزمن',
    emblemSub: 'أرشيف الإنسانية',
    era: '2006 — 2046',
    status: 'بوابة الزمن نشطة',
    skip: 'تخطَّ المقدمة',
    loading: 'معايرة بوابة الزمن',
    loadingSteps: {
      fonts: 'الخطوط',
      scene: 'العمارة',
      textures: 'المواد',
      gpu: 'الضوء',
    },
    sound: 'الصوت',
    soundOn: 'الصوت مفعّل',
    soundOff: 'الصوت مكتوم',
    accessibility: 'إعدادات إمكانية الوصول',
    reducedMotion: 'تقليل الحركة',
    reducedMotionHint: 'بلا حركة للكاميرا، جسيمات هادئة، انتقالات بسيطة.',
    highContrast: 'نص عالي التباين',
    highContrastHint: 'نص أكثر سطوعًا على خلفية أدكن.',
    replayIntro: 'أعد تشغيل المقدمة',
    close: 'إغلاق',
    language: 'اللغة',
    settings: 'الإعدادات',
    sceneDescription:
      'متحف ضخم من التيتانيوم الداكن والسَّبَج يقف ليلًا في نهاية ساحة من الحجر المصقول. خطوط رفيعة من الضوء الذهبي ترسم أعمدته. وفي وسطه بوابة زمن دائرية من حلقات معدنية متحدة المركز، نُقشت عليها السنوات من 2006 إلى 2046، تتوهج بطاقة سماوية هادئة.',
    entering: 'عبور بوابة الزمن…',
    enteredTitle: 'لقد عبرت العتبة.',
    enteredBody: 'قاعات متحف 2046 لا تزال قيد التحضير. هذا المدخل هو أول قاعة تُفتح.',
    enteredReturn: 'العودة إلى المدخل',
    fallbackNote: 'متصفحك لا يستطيع عرض المتحف ثلاثي الأبعاد، لذا تظهر لك صورة ثابتة للمدخل.',
  },
}

export const LANGS: Lang[] = ['en', 'fr', 'ar']
export const isRTL = (l: Lang) => l === 'ar'
