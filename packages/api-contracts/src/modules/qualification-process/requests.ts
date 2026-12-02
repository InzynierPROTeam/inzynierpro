import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { Schema } from 'effect'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const ChecklistItemParams = Schema.Struct({
  qualificationPathId: QualificationPathId,
  checklistId: UserQualificationChecklistId,
  itemId: ChecklistItemId,
})

export const ChecklistHistoryQuery = CursorPagination
