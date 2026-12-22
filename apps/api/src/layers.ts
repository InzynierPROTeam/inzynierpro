import { EmailLocal, EmailResend, EmailTest, type Env } from '@inzpro/backend/http'
import { processTelemetryLayer } from '@inzpro/backend/telemetry'
import { Layer } from 'effect'

const emailLayers = {
  development: EmailLocal,
  test: EmailTest,
  production: EmailResend,
}

export const processLayer = (config: Env) =>
  Layer.mergeAll(emailLayers[config.NODE_ENV], processTelemetryLayer('inzpro-api', config))
