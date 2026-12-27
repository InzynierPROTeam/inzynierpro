import { PageNumber, pageLimitOptions } from '@inzpro/domain/common/pagination'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

export const SyllabiSearch = Schema.Struct({
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(Schema.Literals(pageLimitOptions)),
})

export type SyllabiSearch = typeof SyllabiSearch.Type

export const PathScopeSearch = Schema.Struct({
  path: Schema.optional(QualificationPathId),
})
