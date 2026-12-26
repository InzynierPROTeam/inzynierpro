import { Effect, Exit, Layer } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

export const makeJournal = () => {
  const entries: Array<string> = []

  const note = (entry: string) =>
    Effect.sync(() => {
      entries.push(entry)
    })

  const transaction = Layer.succeed(
    Transaction,
    Transaction.of({
      run: operation =>
        note('begin').pipe(
          Effect.andThen(operation),
          Effect.onExit(exit => note(Exit.isSuccess(exit) ? 'commit' : 'rollback')),
        ),
    }),
  )

  return { entries, note, transaction }
}

export type Journal = ReturnType<typeof makeJournal>
