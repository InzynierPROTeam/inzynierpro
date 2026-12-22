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

export class QuestionReportLimit extends HttpApiMiddleware.Service<
  QuestionReportLimit,
  { requires: CurrentUser }
>()('api-contracts/middleware/rate-limit/QuestionReportLimit', { error: RateLimitExceeded }) {}

export class RecalledQuestionSetLimit extends HttpApiMiddleware.Service<
  RecalledQuestionSetLimit,
  { requires: CurrentUser }
>()('api-contracts/middleware/rate-limit/RecalledQuestionSetLimit', {
  error: RateLimitExceeded,
}) {}

export class AppReportLimit extends HttpApiMiddleware.Service<
  AppReportLimit,
  { requires: CurrentUser }
>()('api-contracts/middleware/rate-limit/AppReportLimit', { error: RateLimitExceeded }) {}
