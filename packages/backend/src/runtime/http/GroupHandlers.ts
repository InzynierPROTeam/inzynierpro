import type { HttpApi, HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'

import type { ServerApi } from './ServerApi.js'

type Groups =
  typeof ServerApi extends HttpApi.HttpApi<string, infer ServerGroups> ? ServerGroups : never

export type GroupHandlers<Group extends HttpApiGroup.Identifier<Groups>> = {
  readonly [
    Endpoint in HttpApiGroup.EndpointsWithIdentifier<Groups, Group> as Endpoint['identifier']
  ]: HttpApiEndpoint.Handler<Endpoint, HttpApiEndpoint.MiddlewareError<Endpoint>, unknown>
}
