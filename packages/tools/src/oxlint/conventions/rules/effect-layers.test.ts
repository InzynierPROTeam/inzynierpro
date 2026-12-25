import { RuleTester } from 'oxlint/plugins-dev'

import { effectLayersRule } from './effect-layers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = (name: string) => '/repo/packages/backend/src/modules/submission-processing/' + name
const filename = file('application/AccessService.ts')

const service =
  "export class Access extends Context.Service<Access, {readonly check: () => Effect.Effect<void>}>()('api/modules/submission-processing/Access') {static readonly layer = Layer.effect(Access, Effect.gen(function*(){return Access.of({check: Effect.fn('Access.check')(() => Effect.void)})}))}"

tester.run('conventions/effect-layers', effectLayersRule, {
  valid: [
    { filename, code: service },
    {
      filename,
      code: "export class Access extends Context.Service<Access, {}>()('api/modules/submission-processing/Access') {}",
    },
    {
      filename,
      code: service.replace(
        'readonly check: () => Effect.Effect<void>',
        'readonly check: <R>(operation: Effect.Effect<void, never, R>) => Effect.Effect<void, never, R>',
      ),
    },
    {
      filename: file('layers.ts'),
      code: 'export const services = Layer.mergeAll(One.layer,Two.layer)',
    },
  ],
  invalid: [
    {
      filename: '/repo/packages/backend/src/http.ts',
      code: 'export const HttpLive = Layer.empty',
      errors: [{ messageId: 'live' }],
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
      filename: file('application/StaffJob.ts'),
      code: 'const queue = makeJobQueue(options)',
      errors: [{ messageId: 'placement' }],
    },
    {
      filename: file('application/StaffJob.ts'),
      code: "export class Staff extends Context.Service<Staff,{}>()('api/modules/submission-processing/Staff') {}",
      errors: [{ messageId: 'placement' }],
    },
    {
      filename: file('application/AccessReader.ts'),
      code: service,
      errors: [{ messageId: 'adapter' }],
    },
    {
      filename: file('application/AccessQueue.ts'),
      code: service.replace('static readonly', 'static'),
      errors: [{ messageId: 'service' }],
    },
    {
      filename: file('http/Handlers.ts'),
      code: "export const handlersLayer = HttpApiBuilder.group(Api, 'Foo', handlers)",
      errors: [{ messageId: 'adapter' }],
    },

    {
      filename,
      code: service.replace('static readonly', 'static'),
      errors: [{ messageId: 'service' }],
    },
    {
      filename,
      code: service.replace('submission-processing/', 'other/'),
      errors: [{ messageId: 'identifier' }],
    },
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
      filename: file('infrastructure/SqlAccessReader.ts'),
      code: 'export const accessLayer = Layer.effect(Access, make)',
      errors: [{ messageId: 'adapter' }],
    },
    {
      filename: file('http/Handlers.ts'),
      code: 'export const StaffRequestServices = Access.layer',
      errors: [{ messageId: 'composition' }],
    },
    {
      filename: file('application/SaveJob.ts'),
      code: 'Layer.provide(repo)',
      errors: [{ messageId: 'composition' }],
    },
  ],
})

const unit = (name: string) => '/repo/packages/backend/src/modules/mock-exams/' + name
const data = unit('application/LearnerData.ts')
const readerPort = unit('application/ports/AttemptReader.ts')

const owned = (body: string, contract = '{readonly run: () => Effect.Effect<void>}') =>
  `export class LearnerData extends Context.Service<LearnerData, ${contract}>()('backend/mock-exams/LearnerData') {${body}}`

const layered = owned('static readonly layer = Layer.effect(LearnerData, make)')

const portCode =
  "export class AttemptReader extends Context.Service<AttemptReader, {readonly find: () => Effect.Effect<void>}>()('backend/mock-exams/AttemptReader') {}"

const queueCode =
  "const make = makeJobQueue(options); export class DeadlineQueue extends Context.Service<DeadlineQueue, Effect.Success<typeof make>>()('backend/mock-exams/DeadlineQueue') {}; export const layer = Layer.effect(DeadlineQueue, make)"

const clientAdapter = unit('infrastructure/integrations/HttpAttemptClient.ts')

const fetchOptionsCode =
  "request.pipe(Effect.provideService(FetchHttpClient.RequestInit, { redirect: 'manual' }))"

const invalid = (filename: string, code: string, messageId: string) => ({
  filename,
  code,
  errors: [{ messageId }],
})

tester.run('conventions/effect-layers for rewritten code', effectLayersRule, {
  valid: [
    { filename: data, code: layered },
    { filename: readerPort, code: portCode },
    { filename: unit('infrastructure/jobs/DeadlineQueue.ts'), code: queueCode },
    {
      filename: unit('infrastructure/persistence/SqlAttemptReader.ts'),
      code: 'export const layer = Layer.effect(AttemptReader, make)',
    },
    {
      filename: unit('http/AttemptHandlers.ts'),
      code: "export const layer = HttpApiBuilder.group(Api, 'Attempts', handlers)",
    },
    {
      filename: unit('layers.ts'),
      code: 'export const services = Layer.mergeAll(One.layer).pipe(Layer.provide(Two.layer))',
    },
    { filename: unit('testing/AttemptFixtures.ts'), code: 'export const Live = Layer.empty' },
    { filename: clientAdapter, code: fetchOptionsCode },
  ],
  invalid: [
    invalid(
      unit('infrastructure/persistence/SqlAttemptReader.ts'),
      fetchOptionsCode,
      'composition',
    ),
    invalid(
      clientAdapter,
      'request.pipe(Effect.provideService(Repository, repository))',
      'composition',
    ),
    invalid(unit('domain/Attempt.ts'), 'export const AttemptLive = make', 'live'),
    invalid(unit('domain/Attempt.ts'), portCode, 'placement'),
    invalid(data, 'const queue = makeJobQueue(options)', 'placement'),
    invalid(readerPort, portCode.replace('mock-exams/', 'work/'), 'identifier'),
    invalid(readerPort, portCode.replace(/\{\}$/, '{static readonly layer = make}'), 'port'),
    invalid(data, owned('static layer = Layer.effect(LearnerData, make)'), 'service'),
    invalid(data, owned('static readonly layer = Layer.effect(Other, make)'), 'service'),
    invalid(data, layered + '; export const reset = run', 'service'),
    invalid(unit('application/Other.ts'), layered, 'service'),
    invalid(
      data,
      owned(
        'static readonly layer = Layer.effect(LearnerData, make)',
        '{readonly run: () => Effect.Effect<void, never, Repository>}',
      ),
      'contract',
    ),
    invalid(
      data,
      owned(
        "static readonly layer = Layer.effect(LearnerData, Effect.gen(function*(){ return LearnerData.of({run: Effect.fn('LearnerData.run')(function*(){ yield* AttemptReader })}) }))",
      ),
      'contract',
    ),
    invalid(
      unit('application/FinishAttemptCommand.ts'),
      'const layer = Layer.succeed(Tag, value)',
      'declaration',
    ),
    invalid(
      unit('jobs/DeadlineHandler.ts'),
      'const layer = Layer.effect(Tag, make)',
      'declaration',
    ),
    invalid(
      data,
      layered.replace('make)', 'make.pipe(Layer.provide(Repository.layer)))'),
      'composition',
    ),
    invalid(
      unit('application/FinishAttemptCommand.ts'),
      'run.pipe(Effect.provide(layer))',
      'composition',
    ),
    invalid(unit('layers.ts'), 'export default services', 'composition'),
    invalid(
      unit('infrastructure/persistence/SqlAttemptReader.ts'),
      'export const attemptReader = Layer.effect(AttemptReader, make)',
      'adapter',
    ),
    invalid(
      unit('http/AttemptHandlers.ts'),
      "export const attempts = HttpApiBuilder.group(Api, 'Attempts', handlers)",
      'adapter',
    ),
  ],
})
