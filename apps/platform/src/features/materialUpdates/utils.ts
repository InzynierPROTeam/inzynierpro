import type { MaterialUpdateNotification } from '@inzpro/api-contracts/modules/notifications/responses'
import {
  newQuestion,
  type QuestionChange,
  updatedQuestion,
  withdrawnQuestion,
} from '@inzpro/domain/modules/material-updates/material-update'
import { type PolishPluralForm, polishPluralForm } from '@inzpro/utils/plural'
import { joinWithDivider } from '@inzpro/utils/string'
import { getRouteApi } from '@tanstack/react-router'

export const materialUpdateRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/aktualizacje/$materialUpdateId',
)

const questionNoun: Record<PolishPluralForm, string> = {
  one: 'pytanie',
  few: 'pytania',
  many: 'pytań',
}

const changeAdjectives: Record<QuestionChange, Record<PolishPluralForm, string>> = {
  [updatedQuestion]: { one: 'zaktualizowane', few: 'zaktualizowane', many: 'zaktualizowanych' },
  [newQuestion]: { one: 'nowe', few: 'nowe', many: 'nowych' },
  [withdrawnQuestion]: { one: 'wycofane', few: 'wycofane', many: 'wycofanych' },
}

export const materialUpdateSummary = ({
  updatedQuestionCount,
  newQuestionCount,
  withdrawnQuestionCount,
}: MaterialUpdateNotification['materialUpdate']) => {
  const counted = (
    [
      [updatedQuestion, updatedQuestionCount],
      [newQuestion, newQuestionCount],
      [withdrawnQuestion, withdrawnQuestionCount],
    ] as const
  ).filter(([, count]) => count > 0)

  const parts = counted.map(([change, count], index) => {
    const form = polishPluralForm(count)

    return index === 0
      ? `${count} ${changeAdjectives[change][form]} ${questionNoun[form]}`
      : `${count} ${changeAdjectives[change][form]}`
  })

  return `Na Twojej ścieżce: ${joinWithDivider(parts, ', ')}`
}

export const questionChangeLabels: Record<QuestionChange, string> = {
  [updatedQuestion]: 'Zaktualizowane',
  [newQuestion]: 'Nowe',
  [withdrawnQuestion]: 'Wycofane',
}
