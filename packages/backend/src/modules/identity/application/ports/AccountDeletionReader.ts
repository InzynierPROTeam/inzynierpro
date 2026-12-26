import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export type PendingDeletions = {
  readonly requestedBefore: DateTime.Utc
  readonly after: Option.Option<UserId>
  readonly limit: number
}

export class AccountDeletionReader extends Context.Service<
  AccountDeletionReader,
  {
    readonly findPending: (
      pending: PendingDeletions,
    ) => Effect.Effect<ReadonlyArray<UserId>, InfrastructureError>
  }
>()('backend/identity/AccountDeletionReader') {}
