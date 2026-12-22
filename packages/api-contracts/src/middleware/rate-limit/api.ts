import { HttpApiMiddleware } from 'effect/http-api'
import { CurrentUser } from '~api-contracts/middleware/authentication/current-user.js'
import { RateLimitExceeded } from '~api-contracts/utils/api-error.js'

export class PublicReadLimit extends HttpApiMiddleware.Service<PublicReadLimit>()(
  'api-contracts/middleware/rate-limit/PublicReadLimit',
  { error: RateLimitExceeded },
) {}

export class AdminBootstrapLimit extends HttpApiMiddleware.Service<AdminBootstrapLimit>()(
  'api-contracts/middleware/rate-limit/AdminBootstrapLimit',
  { error: RateLimitExceeded },
) {}

export class AccountReadLimit extends HttpApiMiddleware.Service<
  AccountReadLimit,
  { requires: CurrentUser }
>()('api-contracts/middleware/rate-limit/AccountReadLimit', { error: RateLimitExceeded }) {}

export class AccountWriteLimit extends HttpApiMiddleware.Service<
  AccountWriteLimit,
  { requires: CurrentUser }
>()('api-contracts/middleware/rate-limit/AccountWriteLimit', { error: RateLimitExceeded }) {}

export class SubmissionAttemptLimit extends HttpApiMiddleware.Service<
  SubmissionAttemptLimit,
  { requires: CurrentUser }
>()('api-contracts/middleware/rate-limit/SubmissionAttemptLimit', { error: RateLimitExceeded }) {}
