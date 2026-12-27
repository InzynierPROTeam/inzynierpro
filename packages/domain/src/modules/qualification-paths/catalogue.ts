import { Schema } from 'effect'

export const maxCatalogueNameLength = 200
export const maxCatalogueDescriptionLength = 1000
export const maxCatalogueCodeLength = 100

export const CatalogueCode = Schema.String.check(
  Schema.isPattern(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  Schema.isMaxLength(maxCatalogueCodeLength),
)

export const AssignmentCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('AssignmentCount'),
)

export type AssignmentCount = typeof AssignmentCount.Type
