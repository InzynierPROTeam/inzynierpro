import { PageNumber, pageLimitOptions } from '@inzpro/domain/common/pagination'
import { Schema } from 'effect'

export const SourceSearch = Schema.Struct({
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(Schema.Literals(pageLimitOptions)),
})

export type SourceSearch = typeof SourceSearch.Type
