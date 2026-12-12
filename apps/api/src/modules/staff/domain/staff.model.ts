import type { Email } from '@inzpro/domain/common/email'
import { type Permission } from '@inzpro/domain/common/permission'
import { type UserRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type AccessChangeKind,
  type accountActor,
  type bootstrapActor,
  type deletedActor,
  type seedActor,
  type StaffAccessChangeId,
  type StaffAccessItem,
} from '@inzpro/domain/modules/staff/staff-access-change'
import { Data, type DateTime, type Option } from 'effect'

export type AccessActor = Data.TaggedEnum<{
  Account: { readonly userId: UserId }
  Bootstrap: Record<never, never>
  Seed: Record<never, never>
}>

export const AccessActor = Data.taggedEnum<AccessActor>()

export type AccessChange = {
  readonly item: StaffAccessItem
  readonly change: AccessChangeKind
}

export type TeamMember = {
  readonly userId: UserId
  readonly name: string
  readonly email: Email
  readonly image: Option.Option<string>
  readonly role: UserRole
  readonly permissions: ReadonlyArray<Permission>
}

export type AccessHistoryActor =
  | {
      readonly kind: typeof accountActor
      readonly userId: UserId
      readonly name: string
      readonly email: Email
    }
  | { readonly kind: typeof bootstrapActor }
  | { readonly kind: typeof seedActor }
  | { readonly kind: typeof deletedActor }

export type AccessHistoryEntry = AccessChange & {
  readonly id: StaffAccessChangeId
  readonly actor: AccessHistoryActor
  readonly changedAt: DateTime.Utc
}
