import { RuleTester } from 'oxlint/plugins-dev'

import { effectLayersRule } from './effect-layers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = (name: string) => '/repo/apps/api/src/modules/staff/' + name
const filename = file('application/access.service.ts')

const service =
  "export class Access extends Context.Service<Access, {readonly check: () => Effect.Effect<void>}>()('api/modules/staff/Access') {static readonly layer = Layer.effect(Access, Effect.gen(function*(){return Access.of({check: Effect.fn('Access.check')(() => Effect.void)})}))}"

tester.run('conventions/effect-layers', effectLayersRule, {
  valid: [
    { filename, code: service },
    {
      filename: file('layers.ts'),
      code: 'export const services = Layer.mergeAll(One.layer,Two.layer)',
    },
  ],
  invalid: [
    {
      filename: '/repo/apps/api/src/http.ts',
      code: 'export const HttpLive = Layer.empty',
      errors: [{ messageId: 'live' }],
    },
    {
      filename,
      code: service.replace("Effect.fn('Access.check')(() => Effect.void)", '() => Effect.void'),
      errors: [{ messageId: 'method' }],
    },
    {
      filename,
      code: service.replace('() => Effect.void', 'function*(){const repo = yield* Repo}'),
      errors: [{ messageId: 'contract' }],
    },
    {
      filename,
      code: service.replace('Layer.effect(Access,', 'Layer.effect(Other,'),
      errors: [{ messageId: 'service' }],
    },
    {
      filename: file('application/read.query.ts'),
      code: "import { Repo } from './staff.repository.js'",
      errors: [{ messageId: 'placement' }],
    },
    {
      filename: file('application/staff.job.ts'),
      code: 'const queue = makeJobQueue(options)',
      errors: [{ messageId: 'placement' }],
    },
    {
      filename: file('application/staff.job.ts'),
      code: "export class Staff extends Context.Service<Staff,{}>()('api/modules/staff/Staff') {}",
      errors: [{ messageId: 'placement' }],
    },
    {
      filename: file('application/access.port.ts'),
      code: service,
      errors: [{ messageId: 'adapter' }],
    },
    {
      filename: file('application/access.queue.ts'),
      code: service.replace('static readonly', 'static'),
      errors: [{ messageId: 'service' }],
    },
    {
      filename: file('http/handlers.ts'),
      code: "export const handlersLayer = HttpApiBuilder.group(Api, 'Foo', handlers)",
      errors: [{ messageId: 'adapter' }],
    },
    {
      filename: file('application/save.transaction.ts'),
      code: "import { save } from './save.command.js'",
      errors: [{ messageId: 'placement' }],
    },
    {
      filename: file('application/save.service.ts'),
      code: service + "; import { Transaction } from '~api/lib/transaction.js'",
      errors: [{ messageId: 'transaction' }],
    },

    {
      filename,
      code: service.replace('static readonly', 'static'),
      errors: [{ messageId: 'service' }],
    },
    { filename, code: service.replace('staff/', 'other/'), errors: [{ messageId: 'identifier' }] },
    {
      filename,
      code: service.replace('<void>', '<void, Error, Repository>'),
      errors: [{ messageId: 'contract' }],
    },
    {
      filename,
      code: service + '; export const access = Effect.fn("Access.access")(fn)',
      errors: [{ messageId: 'service' }],
    },
    {
      filename: file('infrastructure/access.reader.postgres.ts'),
      code: 'export const accessLayer = Layer.effect(Access, make)',
      errors: [{ messageId: 'adapter' }],
    },
    {
      filename: file('http/handlers.ts'),
      code: 'export const StaffRequestServices = Access.layer',
      errors: [{ messageId: 'composition' }],
    },
    {
      filename: file('application/save.command.ts'),
      code: "import {record} from './record.command.js'",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file('application/save.command.ts'),
      code: 'export const save = () => Effect.void',
      errors: [{ messageId: 'operation' }],
    },
    {
      filename: file('application/save.job.ts'),
      code: 'Layer.provide(repo)',
      errors: [{ messageId: 'composition' }],
    },
  ],
})
