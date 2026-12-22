import { RuleTester } from 'oxlint/plugins-dev'

import { handlerRateLimitRule } from './handler-rate-limit.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'missing' }
const file = (path: string) => `/repo/packages/backend/src/modules/study/http/${path}`

tester.run('conventions/handler-rate-limit', handlerRateLimitRule, {
  valid: [
    {
      filename: file('Handlers.ts'),
      code: "handlers.handle('GetPaths', ({ query }) => limitByUser(accountReadLimit).pipe(Effect.andThen(getPaths(query))))",
    },
    {
      filename: file('SessionHandlers.ts'),
      code: "handlers.handle('GetOptions', () => Effect.gen(function* () { yield* limitByClient(publicReadLimit); return yield* options }))",
    },
    {
      filename: '/repo/packages/backend/src/modules/health/http/Handlers.ts',
      code: "handlers.handle('CheckHealth', () => Effect.succeed(ok))",
    },
    {
      filename: '/repo/packages/backend/src/runtime/http/Router.ts',
      code: "handlers.handle('GetPaths', () => getPaths)",
    },
  ],
  invalid: [
    {
      filename: file('Handlers.ts'),
      code: "handlers.handle('GetPaths', () => getPaths)",
      errors: [error],
    },
    {
      filename: file('ReviewHandlers.ts'),
      code: "handlers.handle('GetReview', () => limitByUser(accountReadLimit)).handleRaw('Download', () => download)",
      errors: [error],
    },
  ],
})
