import { PageLimit } from '@inzpro/domain/common/pagination'

export const onboardingStep = {
  specialization: 1,
  kind: 2,
  scope: 3,
  exam: 4,
  session: 5,
} as const

export const maxOnboardingStep = onboardingStep.session
export const onboardingOptionsLimit = PageLimit.make(15)

export const onboardingSessionsLimit = PageLimit.make(2)
