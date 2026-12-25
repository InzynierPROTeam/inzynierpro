import { RuleTester } from 'oxlint/plugins-dev'

import { effectLayersRule } from './effect-layers.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const shared = '/repo/packages/backend/src/http.ts'

tester.run('conventions/effect-layers for composition roots', effectLayersRule, {
  valid: [{ filename: shared, code: 'export const httpServerLayer = Layer.empty' }],
  invalid: [
    {
      filename: shared,
      code: 'export const HttpLive = Layer.empty',
      errors: [{ messageId: 'live' }],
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
