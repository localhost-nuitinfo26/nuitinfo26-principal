import type { Lang } from '../config/i18n'
import { useJourney } from '../state/journey'
import { artifactById, ERAS, isEra } from './content'

/**
 * NOUR's prepared answers during the journey, used (and labelled "Scripted")
 * when the live AI is not configured or unavailable. They only repeat the
 * museum's curated texts for the current station or exhibit.
 */
const has = (q: string, words: string[]) => words.some((w) => q.includes(w))

const W = {
  what: ['what am i', 'what is this', 'looking at', 'regarde', "qu'est-ce", 'quoi', 'ما هذا', 'ما الذي', 'أنظر'],
  real: ['real', 'imagin', 'true', 'fact', 'réel', 'vrai', 'imagin', 'حقيقي', 'متخيل', 'خيال'],
  live: ['live', 'life', 'people', 'vivai', 'vie', 'gens', 'عاش', 'الناس', 'حياة'],
  source: ['source', 'reference', 'référence', 'مصدر', 'مراجع'],
  next: ['next', 'where', 'suivant', 'où', 'التالي', 'أين'],
}

const L = {
  en: {
    spec: 'This station is an imagined future scenario, not a prediction. Here is what the museum imagines:',
    hist: 'This is documented history. The museum’s summary:',
    sources: (s: string) => `The sources for this exhibit are: ${s}.`,
    noSources: 'Open an exhibit and you will find its sources at the bottom of its panel.',
    next: (y: string) => `Our next destination is ${y}. Use the doorway at the end of the room, or the timeline at the top of the screen.`,
    last: 'This is the last station. When you are ready, I can bring you before the Tree of Humanity for the end of the journey.',
    corridor: 'We are in the Time Corridor. Each marker is a year: walk to one, or choose a year on the timeline.',
    limit: 'I can only answer from the museum’s prepared texts right now.',
  },
  fr: {
    spec: 'Cette étape est un scénario d’avenir imaginé, pas une prédiction. Voici ce que le musée imagine :',
    hist: 'Il s’agit d’histoire documentée. Le résumé du musée :',
    sources: (s: string) => `Les sources de cet objet sont : ${s}.`,
    noSources: 'Ouvrez un objet : ses sources figurent en bas de son panneau.',
    next: (y: string) => `Notre prochaine destination est ${y}. Prenez le passage au fond de la salle, ou la frise en haut de l’écran.`,
    last: 'C’est la dernière étape. Quand vous serez prêt, je peux vous conduire devant l’Arbre de l’Humanité pour la fin du voyage.',
    corridor: 'Nous sommes dans le Couloir du Temps. Chaque repère est une année : marchez vers l’un d’eux, ou choisissez une année sur la frise.',
    limit: 'Pour le moment, je ne peux répondre qu’à partir des textes préparés par le musée.',
  },
  ar: {
    spec: 'هذه المحطة سيناريو مستقبلي متخيَّل وليست تنبؤًا. هذا ما يتخيله المتحف:',
    hist: 'هذا تاريخ موثَّق. ملخص المتحف:',
    sources: (s: string) => `مصادر هذه القطعة: ${s}.`,
    noSources: 'افتح أي قطعة، وستجد مصادرها في أسفل لوحتها.',
    next: (y: string) => `وجهتنا التالية هي ${y}. استخدم الممر في آخر القاعة، أو الخط الزمني في أعلى الشاشة.`,
    last: 'هذه هي المحطة الأخيرة. عندما تكون مستعدًا، يمكنني أن أصحبك إلى شجرة الإنسانية لختام الرحلة.',
    corridor: 'نحن في ممر الزمن. كل علامة تمثل سنة: امشِ نحو إحداها، أو اختر سنة من الخط الزمني.',
    limit: 'لا يمكنني الآن الإجابة إلا من النصوص التي أعدّها المتحف.',
  },
}

export function journeyScripted(question: string, lang: Lang): string {
  const q = question.toLowerCase()
  const st = useJourney.getState()
  const l = L[lang]
  const place = st.place
  if (!isEra(place)) return `${l.corridor} ${l.limit}`
  const era = ERAS[place]
  const e = era.text[lang]
  const art = st.artifact ? artifactById(st.artifact) : undefined
  const a = art?.text[lang]
  if (has(q, W.source)) return art ? l.sources(art.sources.map((s) => s.label).join(' ; ')) : l.noSources
  if (has(q, W.real)) return `${era.kind === 'speculative' ? l.spec : l.hist} ${e.summary}`
  if (has(q, W.next)) {
    const i = ['2006', '2016', '2026', '2036', '2046'].indexOf(place)
    const n = ['2006', '2016', '2026', '2036', '2046'][i + 1]
    return n ? l.next(n) : l.last
  }
  if (has(q, W.what) && a) return `${a.title} (${a.period}). ${a.narration}`
  if (has(q, W.what)) return `${e.installation.title}. ${e.installation.body}`
  if (has(q, W.live)) return e.summary
  if (a) return `${a.title}. ${a.narration}`
  return `${era.kind === 'speculative' ? l.spec : l.hist} ${e.summary}`
}
