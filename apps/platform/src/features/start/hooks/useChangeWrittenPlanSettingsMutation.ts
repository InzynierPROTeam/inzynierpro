import { dailyPlanQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { changeWrittenPlanSettings } from '../actions'

export const useChangeWrittenPlanSettingsMutation = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const client = useQueryClient()

  const planQuery = dailyPlanQueryOptions(apiHttpClient, user.id, {
    params: { qualificationPathId: selectedPath.id },
  })

  return useMutation({
    mutationFn: changeWrittenPlanSettings,
    onSuccess: result => client.setQueryData(planQuery.queryKey, result),
    onError: error =>
      Predicate.isTagged(error, 'DailyPlanSettingsConflict') && client.invalidateQueries(planQuery),
  })
}
