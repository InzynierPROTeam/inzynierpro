import { HttpApiBuilder } from 'effect/http-api'
import { HealthCheckService } from '~backend/modules/health/application/HealthCheckService.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const layer = HttpApiBuilder.group(ServerApi, 'HealthCheck', handlers =>
  handlers.handle('CheckHealth', () => HealthCheckService.use(service => service.check)),
)
