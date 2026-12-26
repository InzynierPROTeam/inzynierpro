import { Schema } from 'effect'

export const HealthCheckResponse = Schema.Struct({
  status: Schema.Literal('ok'),
})

export type HealthCheckResponse = typeof HealthCheckResponse.Type

export const WorkerHealthResponse = Schema.Struct({
  status: Schema.Literals(['ok', 'unavailable']),
})

export type WorkerHealthResponse = typeof WorkerHealthResponse.Type
