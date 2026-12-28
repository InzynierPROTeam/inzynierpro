import { queryOptions } from '@tanstack/react-query'

import { getOAuthClient } from '../actions'

export const oauthClientQueryOptions = (clientId: string) =>
  queryOptions({
    queryKey: ['oauth-client', clientId] as const,
    queryFn: () => getOAuthClient(clientId),
  })
