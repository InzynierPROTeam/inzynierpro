import { InvalidPathConfiguration } from '@inzpro/api-contracts/modules/preparation/errors'
import { expect, it } from 'vitest'

import { onboardingErrorMessage } from './completion-error'

it('asks to check the choice when it is no longer available', () => {
  expect(
    onboardingErrorMessage(
      new InvalidPathConfiguration({ type: 'invalid_path_configuration', message: 'Closed' }),
    ),
  ).toBe('Wybrane dane ścieżki są już niedostępne. Sprawdź je i spróbuj ponownie.')
})
