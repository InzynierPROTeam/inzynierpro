import type { Email } from '@inzpro/domain/common/email'
import type { Uuid } from '@inzpro/domain/common/id'
import type { Permission } from '@inzpro/domain/common/permission'
import type { UserRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  accountActor,
  bootstrapActor,
  deletedActor,
  seedActor,
  StaffAccessChangeId,
  StoredAccessActor,
} from '@inzpro/domain/modules/staff/staff-access-change'
import type { StaffActivityId, StaffOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { DateTime, Option } from 'effect'

import type { AccessChange } from './AccessChange.js'

export type TeamMember = {
  readonly userId: UserId
  readonly name: string
  readonly email: Email
  readonly image: Option.Option<string>
  readonly role: UserRole
  readonly permissions: ReadonlyArray<Permission>
}

export type ActorAccount = Pick<TeamMember, 'userId' | 'name' | 'email'>

export type StaffActivityActor =
  | ({ readonly kind: typeof accountActor } & ActorAccount)
  | { readonly kind: typeof bootstrapActor }
  | { readonly kind: typeof deletedActor }

export type AccessHistoryActor = StaffActivityActor | { readonly kind: typeof seedActor }

type ActivityFacts = {
  readonly id: StaffActivityId
  readonly operation: StaffOperation
  readonly targetId: Option.Option<Uuid>
  readonly occurredAt: DateTime.Utc
}

export type StoredActivityEntry = ActivityFacts & {
  readonly actorKind: typeof accountActor | typeof bootstrapActor
  readonly actorAccount: Option.Option<ActorAccount>
}

export type StaffActivityEntry = ActivityFacts & { readonly actor: StaffActivityActor }

type AccessHistoryFacts = AccessChange & {
  readonly id: StaffAccessChangeId
  readonly changedAt: DateTime.Utc
}

export type StoredAccessHistoryEntry = AccessHistoryFacts & {
  readonly actorKind: StoredAccessActor
  readonly actorAccount: Option.Option<ActorAccount>
}

export type AccessHistoryEntry = AccessHistoryFacts & { readonly actor: AccessHistoryActor }
