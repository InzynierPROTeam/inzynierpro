import { Schema } from 'effect'

export const maxCatalogueNameLength = 200
export const maxCatalogueDescriptionLength = 1000

export const AssignmentCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('AssignmentCount'),
)

export type AssignmentCount = typeof AssignmentCount.Type
