import { Api } from '@inzpro/api-contracts/api'
import { HttpApiBuilder } from 'effect/http-api'
import { HealthCheckService } from '~backend/modules/health/application/HealthCheckService.js'

export const layer = HttpApiBuilder.group(Api, 'HealthCheck', handlers =>
  handlers.handle('CheckHealth', () => HealthCheckService.use(service => service.check)),
)
