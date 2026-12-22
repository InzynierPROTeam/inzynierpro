import { Effect } from 'effect'
import { InvalidCursor } from '~backend/database/CursorPagination.js'

export const wrapCause =
  <Cause, Wrapped>(Wrapper: new (args: { readonly cause: Cause }) => Wrapped) =>
  <A, E extends Cause | InvalidCursor, R>(effect: Effect.Effect<A, E, R>) =>
    Effect.catchIf(
      effect,
      (error): error is Exclude<E, InvalidCursor> => !(error instanceof InvalidCursor),
      cause => Effect.fail(new Wrapper({ cause })),
    )
