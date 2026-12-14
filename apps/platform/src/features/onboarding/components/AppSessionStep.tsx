import { PathLimitReached } from '@inzpro/api-contracts/modules/preparation/errors'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { Schema } from 'effect'
import { authenticatedRouteApi } from '~platform/features/auth/utils'

import { onboardingStep } from '../config'
import { useCompleteOnboarding } from '../hooks/useCompleteOnboarding'
import { onboardingRouteApi } from '../utils/route-api'
import { updateOnboardingSearch } from '../utils/search'
import { SessionStep, type SessionStepSubmit, type SessionSelection } from './SessionStep'

export const AppSessionStep = () => {
  const draft = onboardingRouteApi.useSearch()
  const navigate = onboardingRouteApi.useNavigate()

  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const mutation = useCompleteOnboarding()

  if (
    draft.specjalnosc === undefined ||
    draft.rodzaj === undefined ||
    draft.zakres === undefined ||
    draft.egzamin === undefined
  ) {
    return null
  }

  const completeOnboarding = async (selection: SessionSelection) => {
    const payload = Schema.decodeUnknownSync(CompleteOnboardingPayload)({
      specializationId: draft.specjalnosc,
      qualificationKindId: draft.rodzaj,
      qualificationScopeId: draft.zakres,
      accessScope: draft.egzamin,
      examSessionId: selection.examSessionId,
      oralExamDate: null,
    })

    void toast.promise(mutation.mutateAsync({ userId: user.id, payload }), {
      loading: { title: 'Przygotowujemy Twoją naukę…' },
      success: receipt => ({
        title: receipt.archived
          ? 'Ta ścieżka znajduje się w Twoim archiwum.'
          : 'Możesz zaczynać naukę!',
      }),
      error: error => ({
        title: Schema.is(PathLimitReached)(error)
          ? `Masz już ${maxUserQualificationPaths} ścieżek. Wybierz jedną z nich w profilu.`
          : 'Nie udało się rozpocząć. Spróbuj ponownie.',
      }),
    })
  }

  const goBack = () =>
    void navigate({ search: updateOnboardingSearch(draft, { krok: onboardingStep.exam }) })

  const startLearning = (submit: SessionStepSubmit) => (event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault()
    void submit(completeOnboarding)
  }

  return (
    <SessionStep
      specializationId={draft.specjalnosc}
      accessScope={draft.egzamin}
      initialSessionId={draft.sesja}
      onBack={goBack}
      submitButton={submit => (
        <Button
          type="submit"
          disabled={mutation.isPending}
          onClick={startLearning(submit)}
        >
          Rozpocznij
        </Button>
      )}
    />
  )
}
