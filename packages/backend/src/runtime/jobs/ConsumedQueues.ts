import { Context, Effect, Layer, Ref } from 'effect'

export class ConsumedQueues extends Context.Service<
  ConsumedQueues,
  {
    readonly register: (queue: string) => Effect.Effect<void>
    readonly names: Effect.Effect<ReadonlySet<string>>
  }
>()('backend/runtime/jobs/ConsumedQueues') {
  static readonly layer = Layer.effect(
    ConsumedQueues,
    Effect.gen(function* () {
      const names = yield* Ref.make<ReadonlySet<string>>(new Set())

      return ConsumedQueues.of({
        register: Effect.fn('Jobs.ConsumedQueues.register')((queue: string) =>
          Ref.update(names, current => new Set([...current, queue])),
        ),
        names: Ref.get(names),
      })
    }),
  )
}
