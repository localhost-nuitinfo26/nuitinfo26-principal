import type { Lang } from './i18n'

/**
 * NOUR's curated museum knowledge.
 * Used two ways: as the factual base of the live AI's system prompt (server),
 * and as the scripted fallback when the live AI is unavailable (client).
 *
 * Rule shared by both: real, documented events end in 2026 (the present day of
 * La Nuit de l'Info 2026). Everything from 2027 to 2046 is the museum's
 * imagined future, and NOUR must say so.
 */

export const MUSEUM_FACTS = `
MUSEUM 2046 (also "the Museum of Humanity") is an immersive digital museum created for La Nuit de l'Info 2026.
Its story spans forty years, 2006 to 2046. The visitor is a "Time Traveler" who entered through a time portal in the museum's façade.
Current location: the Grand Atrium, a circular reception hall about 38 m across and 23 m high, with sixteen titanium columns, a balcony ring, a ceiling of concentric golden rings around a skylight, and a chronological timeline engraved in the floor (2006, 2016, 2026, 2036, 2046).
At the centre stands the Humanity Core: a holographic Earth about five metres across, with lines of light between cities and three rings carrying the years.
NOUR (Narrative Orientation and Universal Reception) is the museum's holographic guide.
Two journey gates stand on either side of the Humanity Core, mirrored about the arrival axis:
- Gate I, "The Guided Journey" (front left): a chronological walk through five 3D rooms, 2006, 2016, 2026, 2036 and 2046, ending at the Tree of Humanity, where the visitor chooses priorities for the future.
- Gate II, "Your Own Story" (front right): the Hall of Knowledge opens onto four 3D worlds the visitor explores in any order: the Intelligence Nexus (artificial intelligence), the Human Frontier (life and medicine), Beyond Earth (space, with a lunar mission) and the Living Planet (climate, water and energy).
The 2036 and 2046 rooms are imagined scenarios, clearly labelled as such; everything else is documented history and science.
Visitors can walk (W A S D / Z Q S D / arrows, mouse to look, E to interact; on phones a left pad and drag to look), or use guided navigation, and can change language (English, French, Arabic), voice, captions, contrast, text size and motion at any time.

Documented history 2006-2026 (real events; keep dates exact):
- 2007: the first iPhone popularises the modern smartphone.
- 2008: the global financial crisis.
- 2012: CRISPR-Cas9 genome editing is described (Doudna and Charpentier, Nobel Prize 2020); the Higgs boson is discovered at CERN.
- 2015: the Paris Agreement on climate change is adopted; the UN adopts the 17 Sustainable Development Goals.
- 2015-2016: gravitational waves are detected for the first time (LIGO, announced 2016).
- 2016: AlphaGo defeats Lee Sedol at Go.
- 2019: the first image of a black hole (Event Horizon Telescope).
- 2020: the COVID-19 pandemic; mRNA vaccines are developed and authorised within a year. AlphaFold makes a breakthrough in predicting protein structures.
- 2021: the James Webb Space Telescope launches (December).
- 2022 onward: generative AI reaches the general public (ChatGPT, November 2022) and spreads through work and education.
- 2026: today. The future after this point is not known.

Imagined future 2027-2046 (the museum's speculative scenarios, NOT facts): for example, wider clean-energy grids, AI tutors in classrooms, new medical therapies, humans returning to the Moon. Present these only as possibilities the museum imagines, never as things that happened.
`.trim()

export interface ScriptedTopic {
  id: string
  keywords: Record<Lang, string[]>
  answer: Record<Lang, string>
}

export const SCRIPTED_TOPICS: ScriptedTopic[] = [
  {
    id: 'where',
    keywords: { en: ['where', 'am i', 'this place', 'room', 'hall', 'atrium'], fr: ['où', 'ou suis', 'cet endroit', 'salle', 'atrium'], ar: ['أين', 'المكان', 'القاعة', 'البهو'] },
    answer: {
      en: 'You are in the Grand Atrium of MUSEUM 2046, the circular hall just behind the time portal. In the centre turns the Humanity Core, and the two gates on either side lead to two different journeys.',
      fr: 'Vous êtes dans le Grand Atrium du MUSÉE 2046, la salle circulaire juste derrière le portail temporel. Au centre tourne le Cœur de l’Humanité, et les deux portes de part et d’autre mènent à deux voyages différents.',
      ar: 'أنت في البهو الكبير لمتحف 2046، القاعة الدائرية خلف بوابة الزمن مباشرة. في الوسط يدور قلب الإنسانية، والبوابتان على جانبيه تقودان إلى رحلتين مختلفتين.',
    },
  },
  {
    id: 'museum',
    keywords: { en: ['museum', 'what is this', 'purpose', 'nuit', 'about'], fr: ['musée', 'musee', 'qu’est-ce', "qu'est-ce", 'but', 'nuit de l'], ar: ['المتحف', 'ما هذا', 'الهدف'] },
    answer: {
      en: 'MUSEUM 2046 is a digital museum made for La Nuit de l’Info 2026. It tells forty years of human achievement, from 2006 to 2046: the real discoveries up to today, and an imagined future after it.',
      fr: 'MUSÉE 2046 est un musée numérique créé pour La Nuit de l’Info 2026. Il raconte quarante ans de réussites humaines, de 2006 à 2046 : les vraies découvertes jusqu’à aujourd’hui, puis un futur imaginé.',
      ar: 'متحف 2046 متحف رقمي صُمّم لليلة المعلوماتية 2026. يروي أربعين عامًا من الإنجازات الإنسانية من 2006 إلى 2046: الاكتشافات الحقيقية حتى اليوم، ثم مستقبلًا متخيَّلًا بعده.',
    },
  },
  {
    id: 'who',
    keywords: { en: ['who are you', 'your name', 'nour', 'are you ai', 'are you real', 'you'], fr: ['qui êtes', 'qui es', 'ton nom', 'votre nom', 'nour', 'es-tu'], ar: ['من أنت', 'اسمك', 'نور'] },
    answer: {
      en: 'I am NOUR — Narrative Orientation and Universal Reception. I am the museum’s guide: a hologram made to help you find your way, answer your questions and tell humanity’s story.',
      fr: 'Je suis NOUR — Narrative Orientation and Universal Reception. Je suis la guide du musée : un hologramme conçu pour vous orienter, répondre à vos questions et raconter l’histoire de l’humanité.',
      ar: 'أنا نور — مرشدة المتحف. صورة هولوغرافية صُمّمت لترشدك وتجيب عن أسئلتك وتروي قصة الإنسانية.',
    },
  },
  {
    id: 'history',
    keywords: { en: ['happened', 'history', '2006', 'events', 'discover', 'invent', 'between'], fr: ['passé', 'histoire', '2006', 'événements', 'découvert', 'invent', 'entre'], ar: ['حدث', 'التاريخ', '2006', 'الأحداث', 'اكتشاف', 'اختراع', 'بين'] },
    answer: {
      en: 'Documented history first: the smartphone in 2007, CRISPR gene editing and the Higgs boson in 2012, the Paris climate agreement in 2015, the first image of a black hole in 2019, mRNA vaccines in 2020, and generative AI from 2022. After 2026, the museum shows an imagined future — possibilities, not facts.',
      fr: 'D’abord l’histoire documentée : le smartphone en 2007, l’édition génétique CRISPR et le boson de Higgs en 2012, l’accord de Paris sur le climat en 2015, la première image d’un trou noir en 2019, les vaccins à ARNm en 2020, et l’IA générative à partir de 2022. Après 2026, le musée montre un futur imaginé — des possibles, pas des faits.',
      ar: 'التاريخ الموثّق أولًا: الهاتف الذكي عام 2007، وتعديل الجينات كريسبر وبوزون هيغز عام 2012، واتفاق باريس للمناخ عام 2015، وأول صورة لثقب أسود عام 2019، ولقاحات الحمض النووي الريبي المرسال عام 2020، والذكاء الاصطناعي التوليدي منذ 2022. بعد 2026، يعرض المتحف مستقبلًا متخيَّلًا — احتمالات لا حقائق.',
    },
  },
  {
    id: 'explore',
    keywords: { en: ['how', 'explore', 'move', 'walk', 'control', 'navigate', 'gate'], fr: ['comment', 'explorer', 'déplacer', 'marcher', 'commande', 'porte'], ar: ['كيف', 'أستكشف', 'أتحرك', 'المشي', 'البوابة'] },
    answer: {
      en: 'Walk with W A S D, Z Q S D or the arrow keys, and click the view to look around — on a phone, use the left pad and drag. Press E near something to interact. Or open “Destinations” and I will take you there. Each of the two gates starts a different journey.',
      fr: 'Déplacez-vous avec Z Q S D, W A S D ou les flèches, et cliquez sur la vue pour regarder — sur téléphone, utilisez le pavé gauche et glissez. Appuyez sur E près d’un élément pour interagir. Ou ouvrez « Destinations » et je vous y emmène. Chacune des deux portes ouvre un voyage différent.',
      ar: 'تحرّك بالمفاتيح W A S D أو Z Q S D أو الأسهم، وانقر على المشهد للنظر حولك — وعلى الهاتف استخدم اللوحة اليسرى والسحب. اضغط E قرب أي عنصر للتفاعل. أو افتح «الوجهات» وسآخذك إليها. كل بوابة من البوابتين تبدأ رحلة مختلفة.',
    },
  },
  {
    id: 'real',
    keywords: { en: ['real', 'true', 'future', 'fiction', 'really'], fr: ['réel', 'vrai', 'futur', 'fiction', 'vraiment'], ar: ['حقيقي', 'صحيح', 'المستقبل', 'خيال'] },
    answer: {
      en: 'Partly. Everything up to 2026 is documented history. The years 2027 to 2046 are the museum’s imagination: scenarios built from today’s trends to help us think about the future, not predictions or facts.',
      fr: 'En partie. Tout ce qui précède 2026 est de l’histoire documentée. Les années 2027 à 2046 sont imaginées par le musée : des scénarios tirés des tendances actuelles pour réfléchir à l’avenir, pas des prédictions ni des faits.',
      ar: 'جزئيًا. كل ما قبل 2026 تاريخ موثّق. أما السنوات من 2027 إلى 2046 فهي من خيال المتحف: سيناريوهات مبنية على اتجاهات اليوم لتساعدنا على التفكير في المستقبل، وليست تنبؤات ولا حقائق.',
    },
  },
  {
    id: 'core',
    keywords: { en: ['earth', 'globe', 'core', 'hologram'], fr: ['terre', 'globe', 'cœur', 'coeur', 'hologramme'], ar: ['الأرض', 'الكرة', 'القلب', 'هولوغرام'] },
    answer: {
      en: 'That is the Humanity Core: a holographic Earth that stands for our shared knowledge. The lines of light connect places that worked together, and the rings carry the years from 2006 to 2046.',
      fr: 'C’est le Cœur de l’Humanité : une Terre holographique qui représente notre savoir commun. Les lignes de lumière relient des lieux qui ont travaillé ensemble, et les anneaux portent les années de 2006 à 2046.',
      ar: 'هذا قلب الإنسانية: أرض هولوغرافية ترمز إلى معرفتنا المشتركة. خطوط الضوء تصل أماكن عملت معًا، والحلقات تحمل السنوات من 2006 إلى 2046.',
    },
  },
]

export const SCRIPTED_DEFAULT: Record<Lang, string> = {
  en: 'I can tell you where you are, what this museum is, who I am, what happened between 2006 and today, and how to explore. Try one of the suggested questions.',
  fr: 'Je peux vous dire où vous êtes, ce qu’est ce musée, qui je suis, ce qui s’est passé de 2006 à aujourd’hui, et comment explorer. Essayez l’une des questions proposées.',
  ar: 'أستطيع أن أخبرك أين أنت، وما هذا المتحف، ومن أنا، وما الذي حدث منذ 2006 حتى اليوم، وكيف تستكشف. جرّب أحد الأسئلة المقترحة.',
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, "'")

/** Keyword-scored match against the curated topics. */
export function scriptedAnswer(question: string, lang: Lang): string {
  const q = norm(question)
  let best: ScriptedTopic | null = null
  let bestScore = 0
  for (const t of SCRIPTED_TOPICS) {
    let score = 0
    for (const l of [lang, 'en'] as Lang[])
      for (const k of t.keywords[l]) if (q.includes(norm(k))) score += k.length > 4 ? 2 : 1
    if (score > bestScore) {
      bestScore = score
      best = t
    }
  }
  return best ? best.answer[lang] : SCRIPTED_DEFAULT[lang]
}
