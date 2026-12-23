import { Cause, Effect, Schema } from 'effect'
import { PersistedQueue } from 'effect/persistence'
import { SqlError } from 'effect/sql'

type StorageFailure =
  | SqlError.SqlError
  | Schema.SchemaError
  | Cause.NoSuchElementError
  | Cause.UnknownError
  | PersistedQueue.PersistedQueueError

const isStorageFailure = <E>(error: E): error is Extract<E, StorageFailure> =>
  SqlError.isSqlError(error) ||
  Schema.isSchemaError(error) ||
  Cause.isNoSuchElementError(error) ||
  Cause.isUnknownError(error) ||
  error instanceof PersistedQueue.PersistedQueueError

export class InfrastructureError extends Schema.TaggedError<
  InfrastructureError,
  { readonly brand: unique symbol }
>()('InfrastructureError', { service: Schema.String, cause: Schema.Defect() }) {
  static readonly wrap =
    (service: string) =>
    <A, E, R>(effect: Effect.Effect<A, E, R>) =>
      Effect.catchIf(effect, isStorageFailure<E>, cause =>
        Effect.fail(new InfrastructureError({ service, cause })),
      )

  override get message() {
    return `${this.service} failed`
  }
}
