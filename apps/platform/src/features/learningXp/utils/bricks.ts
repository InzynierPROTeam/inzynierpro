import type { XpHistoryEntry } from '@inzpro/api-contracts/modules/learning-xp/responses'
import {
  badgeXpReason,
  completedRoundXpReason,
  examAnswerXpReason,
  finishedExamXpReason,
  oralSelfAssessmentXpReason,
  quizCheckXpReason,
  writtenAnswerXpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'
import { type PolishPluralForm, polishPluralForm } from '~platform/utils/plural'

import { badgeNames } from '../config/badges'

export const xpHistorySectionId = 'historia-cegielek'

const brickNoun: Record<PolishPluralForm, string> = {
  one: 'cegiełka',
  few: 'cegiełki',
  many: 'cegiełek',
}

export const bricksNounOf = (amount: number) => brickNoun[polishPluralForm(amount)]

export const formatBricks = (amount: number) => `${amount} ${bricksNounOf(amount)}`

const answerNoun: Record<PolishPluralForm, string> = {
  one: 'odpowiedź',
  few: 'odpowiedzi',
  many: 'odpowiedzi',
}

const examNoun: Record<PolishPluralForm, string> = {
  one: 'egzamin',
  few: 'egzaminy',
  many: 'egzaminów',
}

const countOf = (nouns: Record<PolishPluralForm, string>) => (count: number) =>
  `${count} ${nouns[polishPluralForm(count)]}`

export const xpHistoryEntryTitle = (entry: XpHistoryEntry) => {
  switch (entry.reason) {
    case writtenAnswerXpReason:
      return 'Nauka pisemna'
    case oralSelfAssessmentXpReason:
      return 'Nauka ustna'
    case quizCheckXpReason:
      return 'Mini-quiz ustny'
    case examAnswerXpReason:
      return 'Odpowiedzi w egzaminie próbnym'
    case finishedExamXpReason:
      return 'Ukończony egzamin próbny'
    case completedRoundXpReason:
      return 'Przejście całego materiału'
    case badgeXpReason:
      return entry.badgeCode === null ? 'Nowa odznaka' : `Odznaka: ${badgeNames[entry.badgeCode]}`
  }
}

export const xpHistoryEntryCount = (entry: XpHistoryEntry) => {
  switch (entry.reason) {
    case writtenAnswerXpReason:
    case oralSelfAssessmentXpReason:
    case quizCheckXpReason:
    case examAnswerXpReason:
      return countOf(answerNoun)(entry.awardCount)
    case finishedExamXpReason:
      return countOf(examNoun)(entry.awardCount)
    case completedRoundXpReason:
    case badgeXpReason:
      return null
  }
}
