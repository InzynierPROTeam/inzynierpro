import {
  defaultShouldDehydrateQuery,
  environmentManager,
  type QueryClientConfig,
} from '@tanstack/react-query'

import { baseDefaultConfig, getSingletonQueryClientFactory } from './shared.js'

const pendingStatus = 'pending'

export const defaultConfig: QueryClientConfig = {
  ...baseDefaultConfig,
  defaultOptions: {
    ...baseDefaultConfig.defaultOptions,
    dehydrate: {
      shouldDehydrateQuery: query =>
        defaultShouldDehydrateQuery(query) || query.state.status === pendingStatus,
    },
  },
}

export function getQueryClientFactory(config: QueryClientConfig = defaultConfig) {
  return getSingletonQueryClientFactory(config, { isServer: () => environmentManager.isServer() })
}
