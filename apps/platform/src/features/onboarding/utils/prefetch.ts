import { examSessionsQueryOptions } from '@inzpro/queries/modules/exam-calendar/queries'
import { currentSessionQueryOptions } from '@inzpro/queries/modules/identity/queries'
import {
  qualificationKindsQueryOptions,
  qualificationScopesQueryOptions,
  specializationsQueryOptions,
} from '@inzpro/queries/modules/qualification-paths/queries'
import type { QueryClient } from '@tanstack/react-query'
import { constVoid } from 'effect/Function'
import { apiHttpClient } from '~platform/lib/api-client'

import { onboardingOptionsLimit, onboardingSessionsLimit, onboardingStep } from '../config'
import type { OnboardingSearch } from '../validation'

export type OnboardingStepDeps = Pick<OnboardingSearch, 'specjalnosc' | 'rodzaj' | 'egzamin'> & {
  krok: number
}

export const onboardingStepDeps = ({
  search,
}: {
  search: OnboardingSearch
}): OnboardingStepDeps => ({
  krok: search.krok ?? 1,
  specjalnosc: search.specjalnosc,
  rodzaj: search.rodzaj,
  egzamin: search.egzamin,
})

const prefetchStepChoices = (queryClient: QueryClient, deps: OnboardingStepDeps) => {
  if (deps.krok === onboardingStep.specialization) {
    return queryClient.query(
      specializationsQueryOptions(apiHttpClient, { query: { limit: onboardingOptionsLimit } }),
    )
  }

  if (deps.krok === onboardingStep.kind && deps.specjalnosc !== undefined) {
    return queryClient.query(
      qualificationKindsQueryOptions(apiHttpClient, {
        query: { specializationId: deps.specjalnosc, limit: onboardingOptionsLimit },
      }),
    )
  }

  if (
    deps.krok === onboardingStep.scope &&
    deps.specjalnosc !== undefined &&
    deps.rodzaj !== undefined
  ) {
    return queryClient.query(
      qualificationScopesQueryOptions(apiHttpClient, {
        query: {
          specializationId: deps.specjalnosc,
          qualificationKindId: deps.rodzaj,
          limit: onboardingOptionsLimit,
        },
      }),
    )
  }

  if (
    deps.krok === onboardingStep.session &&
    deps.specjalnosc !== undefined &&
    deps.egzamin !== undefined
  ) {
    return queryClient.query(
      examSessionsQueryOptions(apiHttpClient, {
        query: {
          specializationId: deps.specjalnosc,
          accessScope: deps.egzamin,
          limit: onboardingSessionsLimit,
        },
      }),
    )
  }

  return Promise.resolve()
}

export const prefetchOnboardingStep = (queryClient: QueryClient, deps: OnboardingStepDeps) => {
  void prefetchStepChoices(queryClient, deps).catch(constVoid)
}

export const prefetchPublicOnboardingStep = (
  queryClient: QueryClient,
  deps: OnboardingStepDeps,
) => {
  prefetchOnboardingStep(queryClient, deps)

  if (deps.krok === onboardingStep.session) {
    void queryClient.query(currentSessionQueryOptions(apiHttpClient)).catch(constVoid)
  }
}
