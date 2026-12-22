import type { OlympiadAnswer } from './olympiadPortal'

// The platform export has no topics, only question titles, so each title is
// mapped to a topic here. Titles are compared lowercased without spaces or
// punctuation. Questions with an unknown title fall into "other".
const TOPIC_BY_TITLE: Record<string, string> = {
  solvex13x121: 'algebra',
  sumoftheroots: 'algebra',
  solvingasystemofequations: 'algebra',
  afathersandsonsages: 'algebra',
  squaresofreciprocals: 'algebra',
  simplifyingaradicalexpression: 'algebra',
  simplifyinganalgebraicfraction: 'algebra',
  differenceofsquares: 'algebra',
  areaofarighttriangle: 'geometry',
  largestangleofatriangle: 'geometry',
  exteriorangleofatriangle: 'geometry',
  possiblelengthsofthethirdside: 'geometry',
  anglebetweenthehandsofaclock: 'geometry',
  thenextnumberinasequence: 'logic',
  countinghandshakes: 'logic',
  asnailclimbingoutofawell: 'logic',
  successivepricechanges: 'logic',
  lastdigitofapowerofthree: 'numberTheory',
  twodigitmultiplesofseven: 'numberTheory',
  findinganumberfromitsremainders: 'numberTheory',
}

const TOPIC_ORDER = ['algebra', 'geometry', 'logic', 'numberTheory', 'other']

export type OlympiadTopicScore = {
  nameKey: string
  correct: number
  total: number
  pct: number
}

export function olympiadTopicBreakdown(answers: OlympiadAnswer[]): OlympiadTopicScore[] {
  const topics: Record<string, { correct: number; total: number }> = {}
  for (const a of answers) {
    const key = TOPIC_BY_TITLE[a.title.toLowerCase().replace(/[^a-z0-9]/g, '')] ?? 'other'
    topics[key] ??= { correct: 0, total: 0 }
    topics[key].total++
    if (a.points > 0) topics[key].correct++
  }
  return TOPIC_ORDER.filter((k) => topics[k]).map((k) => {
    const { correct, total } = topics[k]!
    return { nameKey: `olympiad.topic.${k}`, correct, total, pct: Math.round((correct / total) * 100) }
  })
}
