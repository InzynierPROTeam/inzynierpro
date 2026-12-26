import {
  accountActor,
  bootstrapActor,
  deletedActor,
  seedActor,
} from '@inzpro/domain/modules/staff/staff-access-change'
import { Option } from 'effect'

import type {
  AccessHistoryEntry,
  StaffActivityActor,
  StaffActivityEntry,
  StoredAccessHistoryEntry,
  StoredActivityEntry,
} from './TeamMember.js'

const activityActor = (
  kind: StoredActivityEntry['actorKind'],
  actorAccount: StoredActivityEntry['actorAccount'],
): StaffActivityActor => {
  if (kind === bootstrapActor) {
    return { kind }
  }

  return Option.match(actorAccount, {
    onNone: () => ({ kind: deletedActor }),
    onSome: account => ({ kind: accountActor, ...account }),
  })
}

export const toActivityEntry = ({
  actorKind,
  actorAccount,
  ...entry
}: StoredActivityEntry): StaffActivityEntry => ({
  ...entry,
  actor: activityActor(actorKind, actorAccount),
})

export const toAccessHistoryEntry = ({
  actorKind,
  actorAccount,
  ...entry
}: StoredAccessHistoryEntry): AccessHistoryEntry => ({
  ...entry,
  actor: actorKind === seedActor ? { kind: actorKind } : activityActor(actorKind, actorAccount),
})
