import type { OlympiadAnswer } from './olympiadPortal'

// The platform export has no topics, only question titles, so each title is
// mapped to a topic (and readable names) here. Titles are compared
// lowercased without spaces or punctuation. Unknown titles fall into "other".
const QUESTIONS: Record<string, { topic: string; ru: string; ky: string; en: string }> = {
  solvex13x121: { topic: 'equations', ru: 'Решение уравнения', ky: 'Теңдемени чечүү', en: 'Solve the equation' },
  sumoftheroots: { topic: 'equations', ru: 'Сумма корней', ky: 'Тамырлардын суммасы', en: 'Sum of the roots' },
  solvingasystemofequations: { topic: 'equations', ru: 'Система уравнений', ky: 'Теңдемелер системасы', en: 'System of equations' },
  squaresofreciprocals: { topic: 'expressions', ru: 'Квадраты обратных чисел', ky: 'Тескери сандардын квадраттары', en: 'Squares of reciprocals' },
  simplifyingaradicalexpression: { topic: 'expressions', ru: 'Упрощение выражения с корнем', ky: 'Тамыры бар туюнтманы жөнөкөйлөтүү', en: 'Simplifying a radical expression' },
  simplifyinganalgebraicfraction: { topic: 'expressions', ru: 'Упрощение алгебраической дроби', ky: 'Алгебралык бөлчөктү жөнөкөйлөтүү', en: 'Simplifying an algebraic fraction' },
  differenceofsquares: { topic: 'expressions', ru: 'Разность квадратов', ky: 'Квадраттардын айырмасы', en: 'Difference of squares' },
  areaofarighttriangle: { topic: 'geometry', ru: 'Площадь прямоугольного треугольника', ky: 'Тик бурчтуу үч бурчтуктун аянты', en: 'Area of a right triangle' },
  largestangleofatriangle: { topic: 'geometry', ru: 'Наибольший угол треугольника', ky: 'Үч бурчтуктун эң чоң бурчу', en: 'Largest angle of a triangle' },
  exteriorangleofatriangle: { topic: 'geometry', ru: 'Внешний угол треугольника', ky: 'Үч бурчтуктун тышкы бурчу', en: 'Exterior angle of a triangle' },
  possiblelengthsofthethirdside: { topic: 'geometry', ru: 'Длина третьей стороны', ky: 'Үчүнчү жактын узундугу', en: 'Possible lengths of the third side' },
  anglebetweenthehandsofaclock: { topic: 'geometry', ru: 'Угол между стрелками часов', ky: 'Саат жебелеринин ортосундагы бурч', en: 'Angle between the hands of a clock' },
  afathersandsonsages: { topic: 'wordProblems', ru: 'Возраст отца и сына', ky: 'Атасы менен уулунун жашы', en: "A father's and son's ages" },
  asnailclimbingoutofawell: { topic: 'wordProblems', ru: 'Улитка в колодце', ky: 'Кудуктагы үлүл', en: 'A snail climbing out of a well' },
  successivepricechanges: { topic: 'wordProblems', ru: 'Последовательные изменения цены', ky: 'Баанын удаалаш өзгөрүшү', en: 'Successive price changes' },
  thenextnumberinasequence: { topic: 'sequences', ru: 'Следующее число последовательности', ky: 'Ырааттуулуктун кийинки саны', en: 'The next number in a sequence' },
  countinghandshakes: { topic: 'sequences', ru: 'Подсчёт рукопожатий', ky: 'Кол алышууларды саноо', en: 'Counting handshakes' },
  lastdigitofapowerofthree: { topic: 'numberTheory', ru: 'Последняя цифра степени тройки', ky: 'Үчтүн даражасынын акыркы цифрасы', en: 'Last digit of a power of three' },
  twodigitmultiplesofseven: { topic: 'numberTheory', ru: 'Двузначные числа, кратные 7', ky: '7ге эселүү эки орундуу сандар', en: 'Two-digit multiples of seven' },
  findinganumberfromitsremainders: { topic: 'numberTheory', ru: 'Число по остаткам', ky: 'Калдыктары боюнча санды табуу', en: 'Finding a number from its remainders' },
}

const TOPIC_ORDER = ['equations', 'expressions', 'geometry', 'wordProblems', 'sequences', 'numberTheory', 'other']

const key = (title: string) => title.toLowerCase().replace(/[^a-z0-9]/g, '')

export function olympiadQuestionInfo(a: OlympiadAnswer, lang: string) {
  const q = QUESTIONS[key(a.title)]
  return {
    topicKey: `olympiad.topic.${q?.topic ?? 'other'}`,
    name: q ? (lang === 'en' ? q.en : lang === 'ky' ? q.ky : q.ru) : a.title,
  }
}

export type OlympiadTopicScore = {
  nameKey: string
  correct: number
  total: number
  pct: number
}

export function olympiadTopicBreakdown(answers: OlympiadAnswer[]): OlympiadTopicScore[] {
  const topics: Record<string, { correct: number; total: number }> = {}
  for (const a of answers) {
    const topic = QUESTIONS[key(a.title)]?.topic ?? 'other'
    topics[topic] ??= { correct: 0, total: 0 }
    topics[topic].total++
    if (a.points > 0) topics[topic].correct++
  }
  return TOPIC_ORDER.filter((k) => topics[k]).map((k) => {
    const { correct, total } = topics[k]!
    return { nameKey: `olympiad.topic.${k}`, correct, total, pct: Math.round((correct / total) * 100) }
  })
}
