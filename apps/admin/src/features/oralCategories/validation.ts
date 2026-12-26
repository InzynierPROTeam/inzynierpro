import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

export const CategoryOrderSearch = Schema.Struct({
  path: Schema.optional(QualificationPathId),
})
