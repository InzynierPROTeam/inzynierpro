import { processTelemetryLayer } from '@inzpro/backend/telemetry'
import type { ProcessEnv } from '@inzpro/backend/worker'

export const telemetry = (config: ProcessEnv) => processTelemetryLayer('inzpro-worker', config)
