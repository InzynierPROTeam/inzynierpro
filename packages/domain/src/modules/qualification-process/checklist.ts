import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const ChecklistItemId = Uuid.pipe(Schema.brand('ChecklistItemId'))

export type ChecklistItemId = typeof ChecklistItemId.Type

export const UserQualificationChecklistId = Uuid.pipe(Schema.brand('UserQualificationChecklistId'))

export type UserQualificationChecklistId = typeof UserQualificationChecklistId.Type
