import { Uuid } from '@inzpro/domain/common/id'
import { CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import {
  EditorialImportance,
  EditorialPriority,
} from '@inzpro/domain/modules/candidates/editorial-filters'
import { ImageStatus, DecisionStatus } from '@inzpro/domain/modules/learning-content/image-request'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionDifficulty } from '@inzpro/domain/modules/learning-content/question-draft'
import { ExamReportBand } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema } from 'effect'

export const EditorialFilters = Schema.Struct({
  kind: Schema.optionalKey(CandidateKind),
  documentId: Schema.optionalKey(Uuid),
  categoryId: Schema.optionalKey(Uuid),
  subcategoryId: Schema.optionalKey(Uuid),
  path: Schema.optionalKey(Schema.NonEmptyString),
  specialty: Schema.optionalKey(SpecializationCode),
  importance: Schema.optionalKey(EditorialImportance),
  popularity: Schema.optionalKey(ExamReportBand),
  difficulty: Schema.optionalKey(QuestionDifficulty),
  requiresDrawing: Schema.optionalKey(Schema.Boolean),
  requiresCalculation: Schema.optionalKey(Schema.Boolean),
  requiresExperience: Schema.optionalKey(Schema.Boolean),
  hasAnswer: Schema.optionalKey(Schema.Boolean),
  priority: Schema.optionalKey(EditorialPriority),
})

export const ContentProposalParams = Schema.Struct({ revisionId: Uuid })

export const ImageRequestParams = Schema.Struct({ status: ImageStatus })

export const ImageDecision = Schema.Struct({
  id: Uuid,
  status: DecisionStatus,
  reason: VerificationReasoning,
})
