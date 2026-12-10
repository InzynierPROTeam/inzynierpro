import { RuleTester } from 'oxlint/plugins-dev'

import { handlerRateLimitRule } from './handler-rate-limit.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'missing' }
const file = (path: string) => `/repo/apps/api/src/modules/study/http/${path}`

tester.run('conventions/handler-rate-limit', handlerRateLimitRule, {
  valid: [
    {
      filename: file('handlers.ts'),
      code: "handlers.handle('GetPaths', ({ query }) => limitByUser(accountReadLimit).pipe(Effect.andThen(getPaths(query))))",
    },
    {
      filename: file('session.handlers.ts'),
      code: "handlers.handle('GetOptions', () => Effect.gen(function* () { yield* limitByClient(publicReadLimit); return yield* options }))",
    },
    {
      filename: '/repo/apps/api/src/modules/health/http/handlers.ts',
      code: "handlers.handle('CheckHealth', () => Effect.succeed(ok))",
    },
    {
      filename: '/repo/apps/api/src/lib/router.ts',
      code: "handlers.handle('GetPaths', () => getPaths)",
    },
  ],
  invalid: [
    {
      filename: file('handlers.ts'),
      code: "handlers.handle('GetPaths', () => getPaths)",
      errors: [error],
    },
    {
      filename: file('review.handlers.ts'),
      code: "handlers.handle('GetReview', () => limitByUser(accountReadLimit)).handleRaw('Download', () => download)",
      errors: [error],
    },
  ],
})
