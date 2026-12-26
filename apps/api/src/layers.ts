import { EmailLocal, EmailResend, EmailTest, type Env } from '@inzpro/backend/http'
import { processEnv, processTelemetryLayer } from '@inzpro/backend/telemetry'
import { Effect, Layer } from 'effect'

const emailLayers = {
  development: EmailLocal,
  test: EmailTest,
  production: EmailResend,
}

const telemetry = (config: Pick<Env, 'NODE_ENV' | 'LOG_LEVEL' | 'RELEASE_SHA'>) =>
  processTelemetryLayer('inzpro-api', config)

export const oneOffTelemetry = Layer.unwrap(Effect.map(processEnv, telemetry))

export const processLayer = (config: Env) =>
  Layer.mergeAll(emailLayers[config.NODE_ENV], telemetry(config))
