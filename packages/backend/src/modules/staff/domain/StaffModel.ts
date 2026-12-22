import type { Email } from '@inzpro/domain/common/email'
import type { Uuid } from '@inzpro/domain/common/id'
import { type Permission } from '@inzpro/domain/common/permission'
import { type UserRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  type AccessChangeKind,
  type accountActor,
  type bootstrapActor,
  type deletedActor,
  type seedActor,
  type StaffAccessChangeId,
  type StaffAccessItem,
  type StoredAccessActor,
} from '@inzpro/domain/modules/staff/staff-access-change'
import type { startEliBuildOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type {
  StaffActivityId,
  StaffOperation,
  teamOperations,
  bootstrapStaffOperation,
  workOperations,
  questionOperations,
  documentOperations,
  editionOperations,
  assetOperations,
} from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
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

export type StaffActivityActor =
  | {
      readonly kind: typeof accountActor
      readonly userId: UserId
      readonly name: string
      readonly email: Email
    }
  | { readonly kind: typeof bootstrapActor }
  | { readonly kind: typeof deletedActor }

export type AccessHistoryActor = StaffActivityActor | { readonly kind: typeof seedActor }

export type AccessHistoryEntry = AccessChange & {
  readonly id: StaffAccessChangeId
  readonly actor: AccessHistoryActor
  readonly changedAt: DateTime.Utc
}

export type SourceActivity =
  | { readonly operation: typeof startEliBuildOperation; readonly resourceId: EliBuildId }
  | {
      readonly operation: (typeof documentOperations)[number]
      readonly resourceId: ReferenceDocumentId
    }
  | {
      readonly operation: (typeof editionOperations)[number]
      readonly resourceId: DocumentEditionId
    }

export type QuestionActivity = {
  readonly operation: (typeof questionOperations)[number]
  readonly resourceId: WrittenQuestionId | OralQuestionId | OralKnowledgeCheckId
}

export type StaffActivity =
  | { readonly operation: typeof bootstrapStaffOperation; readonly targetId: UserId }
  | ({ readonly actorId: UserId } & (
      | {
          readonly operation: Exclude<
            (typeof teamOperations)[number],
            typeof bootstrapStaffOperation
          >
          readonly targetId: UserId
        }
      | SourceActivity
      | QuestionActivity
      | { readonly operation: (typeof workOperations)[number]; readonly resourceId: WorkItemId }
      | {
          readonly operation: (typeof assetOperations)[number]
          readonly resourceId: ContentAssetId
        }
    ))

export type StaffActivityRecord = {
  readonly actorKind: typeof accountActor | typeof bootstrapActor
  readonly actorUserId: Option.Option<UserId>
  readonly operation: StaffOperation
  readonly targetUserId: Option.Option<UserId>
  readonly resourceId: Option.Option<Uuid>
  readonly occurredAt: DateTime.Utc
}

export type AccessChangeRecord = AccessChange & {
  readonly actorKind: StoredAccessActor
  readonly actorUserId: Option.Option<UserId>
  readonly targetUserId: Option.Option<UserId>
  readonly changedAt: DateTime.Utc
}

export type PermissionGrant = {
  readonly userId: UserId
  readonly permission: Permission
}

export type StaffActivityEntry = {
  readonly id: StaffActivityId
  readonly actor: StaffActivityActor
  readonly operation: StaffOperation
  readonly targetId: Option.Option<Uuid>
  readonly occurredAt: DateTime.Utc
}
