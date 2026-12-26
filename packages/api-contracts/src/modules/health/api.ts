import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { PublicReadLimit } from '~api-contracts/middleware/rate-limit/api.js'
import {
  HealthCheckResponse,
  WorkerHealthResponse,
} from '~api-contracts/modules/health/responses.js'

export const CheckHealthEndpoint = HttpApiEndpoint.get('CheckHealth', '/health-check', {
  success: HealthCheckResponse,
})

export const CheckWorkerEndpoint = HttpApiEndpoint.get('CheckWorker', '/health-check/worker', {
  success: WorkerHealthResponse,
}).middleware(PublicReadLimit)

export const HealthCheckApi = HttpApiGroup.make('HealthCheck')
  .add(CheckHealthEndpoint)
  .add(CheckWorkerEndpoint)
