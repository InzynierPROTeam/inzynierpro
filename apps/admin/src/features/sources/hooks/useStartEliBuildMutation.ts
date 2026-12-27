import { useMutation } from '@tanstack/react-query'

import { startEliBuild } from '../actions'
import { eliBuildRouteApi } from '../utils'

export const useStartEliBuildMutation = () => {
  const navigate = eliBuildRouteApi.useNavigate()

  return useMutation({
    mutationFn: startEliBuild,
    onSuccess: ({ id }) => navigate({ search: { buildId: id }, replace: true }),
  })
}
