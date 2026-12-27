import type { DailyPlan } from '@inzpro/api-contracts/modules/daily-plan/responses'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useChangeOralPlanSettingsMutation } from '../hooks/useChangeOralPlanSettingsMutation'
import { DailyPlanSettingsDialog } from './DailyPlanSettingsDialog'

type OralDailyPlanSettingsProps = {
  plan: DailyPlan
}

export const OralDailyPlanSettings: React.FC<OralDailyPlanSettingsProps> = ({ plan }) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  const params = { qualificationPathId: selectedPath.id }

  const mutation = useChangeOralPlanSettingsMutation()

  return (
    <DailyPlanSettingsDialog
      settings={plan.settings}
      examDate={'examDate' in plan ? plan.examDate : null}
      save={payload => mutation.mutateAsync({ params, payload })}
    />
  )
}
