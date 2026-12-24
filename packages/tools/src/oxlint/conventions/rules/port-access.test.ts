import { RuleTester } from 'oxlint/plugins-dev'

import { portAccessRule } from './port-access.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = (path: string) => `/repo/packages/backend/src/modules/notifications/${path}`

const port =
  "import { NotificationRepository } from '~backend/modules/notifications/application/ports/NotificationRepository.js'\n"

const probe = (path: string, code: string) => ({ filename: file(path), code: `${port}${code}` })

const failing = (path: string, code: string) => ({
  ...probe(path, code),
  errors: [{ messageId: 'alias' }],
})

tester.run('conventions/port-access', portAccessRule, {
  valid: [
    probe(
      'application/NotificationDelivery.ts',
      'const send = Effect.gen(function* () { const notifications = yield* NotificationRepository })',
    ),
    probe(
      'application/NotificationDelivery.ts',
      'const read = Effect.gen(function* () { yield* NotificationRepository.use(repo => repo.save(x)) })',
    ),
    probe('application/NotificationDelivery.ts', 'type Port = typeof NotificationRepository'),
    ...[
      'const s = Effect.gen(function* () { const repo = yield* NotificationRepository; yield* repo.save(x) })',
      'const s = Effect.gen(function* () { const { save } = yield* NotificationRepository })',
      'const s = Effect.gen(function* () { yield* (yield* NotificationRepository).save(x) })',
      'const s = Effect.gen(function* () { yield* NotificationRepository.use(repo => repo.save(x)).pipe(Effect.orDie) })',
      'const s = NotificationRepository.use(repo => repo.save(x)).pipe(Effect.map(y))',
      'const s = Effect.gen(function* () { const { save } = yield* NotificationRepository; yield* save(x) })',
      'const s = Effect.gen(function* () { const repo = yield* NotificationRepository; yield* repo.lockAll; yield* repo.lockAll.pipe(Effect.orDie) })',
      'const s = NotificationRepository.use(repo => repo.lockAll)',
    ].map(code => probe('application/NotificationDelivery.ts', code)),
    probe('infrastructure/SqlNotificationRepository.ts', 'const tag = NotificationRepository'),
  ],
  invalid: [
    ...[
      'const s = Effect.gen(function* () { const repo = yield* NotificationRepository; return repo })',
      'const s = Effect.gen(function* () { const repo = yield* NotificationRepository; helper(repo) })',
      'const s = Effect.gen(function* () { const repo = yield* NotificationRepository; return { repo } })',
      'const s = Effect.gen(function* () { return yield* NotificationRepository })',
      'const s = Effect.gen(function* () { const { ...all } = yield* NotificationRepository })',
      'const s = NotificationRepository.use(x => Effect.succeed(x))',
      'const s = NotificationRepository.use(run)',
      'const s = Effect.gen(function* () { const repo = yield* NotificationRepository; return () => repo.deleteByRecipient })',
      'const s = Effect.gen(function* () { const repository = yield* NotificationRepository; return repository.deleteByRecipient })',
      'const s = Effect.gen(function* () { const { deleteByRecipient } = yield* NotificationRepository; return deleteByRecipient })',
      'const s = Effect.gen(function* () { return (yield* NotificationRepository).deleteByRecipient })',
      'const s = NotificationRepository.use(r => Effect.succeed(r.deleteByRecipient))',
    ].map(code => failing('application/NotificationDelivery.ts', code)),
    failing(
      'application/NotificationDelivery.ts',
      'export const notificationStore = NotificationRepository',
    ),
    failing('public.ts', 'export const notificationStore = NotificationRepository'),
    failing('layers.ts', 'export const notificationStore = NotificationRepository'),
    failing(
      'application/NotificationDelivery.ts',
      'export const store = { NotificationRepository }',
    ),
    failing(
      'application/NotificationDelivery.ts',
      'export class Store extends NotificationRepository {}',
    ),
    failing('application/NotificationDelivery.ts', 'export { NotificationRepository }'),
    failing(
      'application/ports/NotificationReader.ts',
      'export const notificationStore = NotificationRepository',
    ),
  ],
})
