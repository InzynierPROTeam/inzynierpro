import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const PathScopeVersionId = Uuid.pipe(Schema.brand('PathScopeVersionId'))

export type PathScopeVersionId = typeof PathScopeVersionId.Type

export const PathScopeVersion = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('PathScopeVersion'),
)

export type PathScopeVersion = typeof PathScopeVersion.Type
