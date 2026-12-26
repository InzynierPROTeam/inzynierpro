import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  MaterialUpdateId,
  QuestionChange,
} from '@inzpro/domain/modules/material-updates/material-update'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Model } from 'effect/schema'
import * as Table from '~backend/runtime/database/Table.js'
import { MaterialUpdateRunId } from '~backend/workflows/material-updates/domain/MaterialUpdate.js'

class MaterialUpdatesRow extends Model.Class<MaterialUpdatesRow>(
  'backend/database/MaterialUpdatesRow',
)({
  id: Model.GeneratedByDb(MaterialUpdateId),
  qualificationPathId: QualificationPathId,
  runId: MaterialUpdateRunId,
  changesFrom: DateTimeUtc,
  changesUntil: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class MaterialUpdateWrittenQuestionsRow extends Model.Class<MaterialUpdateWrittenQuestionsRow>(
  'backend/database/MaterialUpdateWrittenQuestionsRow',
)({
  materialUpdateId: MaterialUpdateId,
  questionId: WrittenQuestionId,
  change: QuestionChange,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class MaterialUpdateOralQuestionsRow extends Model.Class<MaterialUpdateOralQuestionsRow>(
  'backend/database/MaterialUpdateOralQuestionsRow',
)({
  materialUpdateId: MaterialUpdateId,
  questionId: OralQuestionId,
  change: QuestionChange,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const materialUpdates = Table.make('material_updates', MaterialUpdatesRow)

export const materialUpdateWrittenQuestions = Table.make(
  'material_update_written_questions',
  MaterialUpdateWrittenQuestionsRow,
)

export const materialUpdateOralQuestions = Table.make(
  'material_update_oral_questions',
  MaterialUpdateOralQuestionsRow,
)
