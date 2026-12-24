import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const moveBefore = 'before'
export const moveAfter = 'after'
export const moveDirections = [moveBefore, moveAfter] as const

export type MoveDirection = (typeof moveDirections)[number]

export const OralQuestionId = Uuid.pipe(Schema.brand('OralQuestionId'))

export type OralQuestionId = typeof OralQuestionId.Type

export const OralRevisionId = Uuid.pipe(Schema.brand('OralRevisionId'))

export type OralRevisionId = typeof OralRevisionId.Type

export const OralCategoryPosition = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('OralCategoryPosition'),
)

export type OralCategoryPosition = typeof OralCategoryPosition.Type

export const OralRegionalLinkId = Uuid.pipe(Schema.brand('OralRegionalLinkId'))

export type OralRegionalLinkId = typeof OralRegionalLinkId.Type

export const pathAddedStructureChange = 'path_added'
export const pathRemovedStructureChange = 'path_removed'
export const chamberAddedStructureChange = 'chamber_added'
export const chamberRemovedStructureChange = 'chamber_removed'
export const reorderedStructureChange = 'reordered'

export const oralStructureChangeKinds = [
  pathAddedStructureChange,
  pathRemovedStructureChange,
  chamberAddedStructureChange,
  chamberRemovedStructureChange,
  reorderedStructureChange,
] as const

export const OralStructureChangeKind = Schema.Literals(oralStructureChangeKinds)

export type OralStructureChangeKind = typeof OralStructureChangeKind.Type
