import { Context, Data, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

class TransactionFailure<E> extends Data.TaggedError('TransactionFailure')<{
  readonly error: E
}> {}

export class Transaction extends Context.Service<
  Transaction,
  {
    readonly run: <A, E, R>(
      operation: Effect.Effect<A, E, R>,
    ) => Effect.Effect<A, E | InfrastructureError, R>
  }
>()('backend/runtime/database/Transaction') {
  static readonly layer = Layer.effect(
    Transaction,
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient

      return Transaction.of({
        run: Effect.fn('Database.Transaction.run')(function* (operation) {
          return yield* sql
            .withTransaction(
              operation.pipe(Effect.mapError(error => new TransactionFailure({ error }))),
            )
            .pipe(
              Effect.catchTags({
                SqlError: cause =>
                  Effect.fail(new InfrastructureError({ service: 'Transaction', cause })),
                TransactionFailure: failure => Effect.fail(failure.error),
              }),
            )
        }),
      })
    }),
  )
}
