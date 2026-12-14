import type { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { BackLink } from '~platform/components/BackLink'
import { Steps } from '~platform/components/Steps'

import { maxOnboardingStep, onboardingStep } from '../config'
import { onboardingRouteApi } from '../utils/route-api'
import { updateOnboardingSearch } from '../utils/search'
import { AppSessionStep } from './AppSessionStep'
import { ExamStep } from './ExamStep'
import { KindStep } from './KindStep'
import { OnboardingWizard } from './OnboardingWizard'
import { ScopeStep } from './ScopeStep'
import { SpecializationStep } from './SpecializationStep'

export const OnboardingSection = () => {
  const draft = onboardingRouteApi.useSearch()
  const navigate = onboardingRouteApi.useNavigate()
  const step = draft.krok ?? 1

  const goToStep = (krok: number) =>
    void navigate({ search: updateOnboardingSearch(draft, { krok }) })

  const chooseSpecialization = (id: SpecializationId) =>
    navigate({
      search: updateOnboardingSearch(draft, {
        specjalnosc: id,
        rodzaj: undefined,
        zakres: undefined,
        egzamin: undefined,
        sesja: undefined,
        krok: onboardingStep.kind,
      }),
    })

  const chooseKind = (id: QualificationKindId) =>
    navigate({
      search: updateOnboardingSearch(draft, {
        rodzaj: id,
        zakres: undefined,
        egzamin: undefined,
        sesja: undefined,
        krok: onboardingStep.scope,
      }),
    })

  const chooseScope = (id: QualificationScopeId) =>
    navigate({
      search: updateOnboardingSearch(draft, {
        zakres: id,
        egzamin: undefined,
        sesja: undefined,
        krok: onboardingStep.exam,
      }),
    })

  const chooseExam = (scope: ExamAccessScope) =>
    navigate({
      search: updateOnboardingSearch(draft, {
        egzamin: scope,
        sesja: undefined,
        krok: onboardingStep.session,
      }),
    })

  return (
    <section className="app-layout-section @container max-md:pb-40!">
      <BackLink />
      <OnboardingWizard>
        <Steps
          label="Kroki wyboru ścieżki"
          count={maxOnboardingStep}
          current={step}
          onSelect={goToStep}
        />
        {step === onboardingStep.specialization && (
          <SpecializationStep
            initialValue={draft.specjalnosc}
            onNext={chooseSpecialization}
          />
        )}
        {step === onboardingStep.kind && draft.specjalnosc !== undefined && (
          <KindStep
            initialValue={draft.rodzaj}
            specializationId={draft.specjalnosc}
            onNext={chooseKind}
            onBack={() => goToStep(onboardingStep.specialization)}
          />
        )}
        {step === onboardingStep.scope &&
          draft.specjalnosc !== undefined &&
          draft.rodzaj !== undefined && (
            <ScopeStep
              initialValue={draft.zakres}
              specializationId={draft.specjalnosc}
              qualificationKindId={draft.rodzaj}
              onNext={chooseScope}
              onBack={() => goToStep(onboardingStep.kind)}
            />
          )}
        {step === onboardingStep.exam && draft.specjalnosc !== undefined && (
          <ExamStep
            initialValue={draft.egzamin}
            specializationId={draft.specjalnosc}
            onNext={chooseExam}
            onBack={() => goToStep(onboardingStep.scope)}
          />
        )}
        {step === onboardingStep.session && <AppSessionStep />}
      </OnboardingWizard>
    </section>
  )
}
