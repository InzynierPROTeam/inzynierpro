import { oralDailyPlanQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { changeOralPlanSettings } from '../actions'

export const useChangeOralPlanSettingsMutation = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const client = useQueryClient()

  const planQuery = oralDailyPlanQueryOptions(apiHttpClient, user.id, {
    params: { qualificationPathId: selectedPath.id },
  })

  return useMutation({
    mutationFn: changeOralPlanSettings,
    onSuccess: result => client.setQueryData(planQuery.queryKey, result),
    onError: error =>
      Predicate.isTagged(error, 'DailyPlanSettingsConflict') && client.invalidateQueries(planQuery),
  })
}
