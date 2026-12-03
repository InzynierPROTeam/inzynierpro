import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const MaterialUpdateParams = Schema.Struct({
  qualificationPathId: QualificationPathId,
  materialUpdateId: MaterialUpdateId,
})

export type MaterialUpdateParams = typeof MaterialUpdateParams.Type

export const ChangedQuestionsQuery = CursorPagination

export type ChangedQuestionsQuery = typeof ChangedQuestionsQuery.Type
