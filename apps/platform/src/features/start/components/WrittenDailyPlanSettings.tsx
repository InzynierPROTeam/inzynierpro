import type { DailyPlan } from '@inzpro/api-contracts/modules/daily-plan/responses'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useChangeWrittenPlanSettingsMutation } from '../hooks/useChangeWrittenPlanSettingsMutation'
import { DailyPlanSettingsDialog } from './DailyPlanSettingsDialog'

type WrittenDailyPlanSettingsProps = {
  plan: DailyPlan
}

export const WrittenDailyPlanSettings: React.FC<WrittenDailyPlanSettingsProps> = ({ plan }) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  const params = { qualificationPathId: selectedPath.id }

  const mutation = useChangeWrittenPlanSettingsMutation()

  return (
    <DailyPlanSettingsDialog
      settings={plan.settings}
      examDate={'examDate' in plan ? plan.examDate : null}
      save={payload => mutation.mutateAsync({ params, payload })}
    />
  )
}
