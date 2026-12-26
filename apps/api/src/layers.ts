import { EmailLocal, EmailResend, EmailTest, type Env } from '@inzpro/backend/http'
import { asOneOffProcess, processTelemetryLayer } from '@inzpro/backend/telemetry'
import { Layer } from 'effect'

const emailLayers = {
  development: EmailLocal,
  test: EmailTest,
  production: EmailResend,
}

const serviceName = 'inzpro-api'

const telemetry = (config: Pick<Env, 'NODE_ENV' | 'LOG_LEVEL' | 'RELEASE_SHA'>) =>
  processTelemetryLayer(serviceName, config)

export const oneOffProcess = asOneOffProcess(serviceName)

export const processLayer = (config: Env) =>
  Layer.mergeAll(emailLayers[config.NODE_ENV], telemetry(config))
