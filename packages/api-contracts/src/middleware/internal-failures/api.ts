import { HttpApiMiddleware } from 'effect/http-api'
import { InternalServerError } from '~api-contracts/utils/api-error.js'

export class InternalFailures extends HttpApiMiddleware.Service<InternalFailures>()(
  'api-contracts/middleware/internal-failures/InternalFailures',
  { error: InternalServerError },
) {}
