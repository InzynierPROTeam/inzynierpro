import { Schema } from 'effect'

export const HealthCheckResponse = Schema.Struct({
  status: Schema.Literal('ok'),
})

export type HealthCheckResponse = typeof HealthCheckResponse.Type

export const workerHealthStatusValues = ['ok', 'unavailable'] as const

export const WorkerHealthResponse = Schema.Struct({
  status: Schema.Literals(workerHealthStatusValues),
})

export type WorkerHealthResponse = typeof WorkerHealthResponse.Type
