import { PageNumber, pageLimitOptions } from '@inzpro/domain/common/pagination'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Schema } from 'effect'

export const SourceSearch = Schema.Struct({
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(Schema.Literals(pageLimitOptions)),
})

export type SourceSearch = typeof SourceSearch.Type

export const EliBuildSearch = Schema.Struct({ buildId: Schema.optionalKey(EliBuildId) })
