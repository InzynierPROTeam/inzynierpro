import type { CompleteOnboardingError } from '@inzpro/api-client/modules/preparation'
import { PathLimitReached } from '@inzpro/api-contracts/modules/preparation/errors'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { Predicate, Schema } from 'effect'

export const onboardingErrorMessage = (error: CompleteOnboardingError | Error) => {
  if (Predicate.isTagged(error, 'InvalidPathConfiguration')) {
    return 'Wybrane dane ścieżki są już niedostępne. Sprawdź je i spróbuj ponownie.'
  }

  return Schema.is(PathLimitReached)(error)
    ? `Masz już ${maxUserQualificationPaths} ścieżek. Wybierz jedną z nich w profilu.`
    : 'Nie udało się rozpocząć. Spróbuj ponownie.'
}
