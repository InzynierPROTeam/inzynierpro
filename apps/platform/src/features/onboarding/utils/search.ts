import { maxOnboardingStep, onboardingStep } from '../config'
import type { OnboardingSearch } from '../validation'

const getFirstIncompleteStep = (draft: OnboardingSearch): number => {
  if (draft.specjalnosc === undefined) {
    return onboardingStep.specialization
  }

  if (draft.rodzaj === undefined) {
    return onboardingStep.kind
  }

  if (draft.zakres === undefined) {
    return onboardingStep.scope
  }

  if (draft.egzamin === undefined) {
    return onboardingStep.exam
  }

  return maxOnboardingStep
}

export const getAvailableOnboardingStep = (draft: OnboardingSearch) =>
  Math.min(draft.krok ?? 1, getFirstIncompleteStep(draft))

export const updateOnboardingSearch = (
  draft: OnboardingSearch,
  patch: Partial<OnboardingSearch>,
): OnboardingSearch => ({ ...draft, ...patch })
