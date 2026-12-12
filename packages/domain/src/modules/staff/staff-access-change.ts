import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'
import { allPermissions } from '~domain/common/permission.js'
import { teamRoles } from '~domain/common/role.js'

export const StaffAccessChangeId = Uuid.pipe(Schema.brand('StaffAccessChangeId'))

export type StaffAccessChangeId = typeof StaffAccessChangeId.Type

export const accessAdded = 'added'
export const accessRemoved = 'removed'
export const accessChangeKinds = [accessAdded, accessRemoved] as const

export const AccessChangeKind = Schema.Literals(accessChangeKinds)

export type AccessChangeKind = typeof AccessChangeKind.Type

export const accountActor = 'account'
export const bootstrapActor = 'bootstrap'
export const seedActor = 'seed'
export const deletedActor = 'deleted'
export const storedAccessActors = [accountActor, bootstrapActor, seedActor] as const

export const StoredAccessActor = Schema.Literals(storedAccessActors)

export type StoredAccessActor = typeof StoredAccessActor.Type

export const staffAccessItems = [...teamRoles, ...allPermissions] as const

export const StaffAccessItem = Schema.Literals(staffAccessItems)

export type StaffAccessItem = typeof StaffAccessItem.Type
