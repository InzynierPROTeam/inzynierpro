import { Uuid } from '@inzpro/domain/common/id'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type {
  MaterialUpdateId,
  QuestionChange,
} from '@inzpro/domain/modules/material-updates/material-update'
import { type DateTime, Duration, Schema } from 'effect'

export const MaterialUpdateRunId = Uuid.pipe(Schema.brand('MaterialUpdateRunId'))

export type MaterialUpdateRunId = typeof MaterialUpdateRunId.Type

export const MaterialUpdateRunJob = Schema.Struct({ runId: MaterialUpdateRunId })

export type MaterialUpdateRunJob = typeof MaterialUpdateRunJob.Type

export const materialUpdateRunHour = 6

export const firstMaterialUpdateLookback = Duration.days(1)

export type MaterialUpdateWindow = {
  readonly from: DateTime.Utc
  readonly until: DateTime.Utc
}

export type StartedMaterialUpdate = {
  readonly id: MaterialUpdateId
  readonly window: MaterialUpdateWindow
}

export const initialPublication = 'initial'
export const substantivePublication = 'substantive'
export const cosmeticPublication = 'cosmetic'
export const revisionWithdrawal = 'withdrawal'

export const questionEventKindValues = [
  initialPublication,
  substantivePublication,
  cosmeticPublication,
  revisionWithdrawal,
] as const

export const QuestionEventKind = Schema.Literals(questionEventKindValues)

export type QuestionEventKind = typeof QuestionEventKind.Type

export type QuestionEvent<Q> = {
  readonly questionId: Q
  readonly kind: QuestionEventKind
  readonly at: DateTime.Utc
}

export type ChangedQuestion<Q> = {
  readonly questionId: Q
  readonly change: QuestionChange
}

export type MaterialChanges = {
  readonly written: ReadonlyArray<ChangedQuestion<WrittenQuestionId>>
  readonly oral: ReadonlyArray<ChangedQuestion<OralQuestionId>>
}

export type QuestionChangeCounts = {
  readonly updatedQuestionCount: QuestionCount
  readonly newQuestionCount: QuestionCount
  readonly withdrawnQuestionCount: QuestionCount
}

export type ScopeVersionChange = {
  readonly versionId: PathScopeVersionId
  readonly written: ReadonlyArray<ChangedQuestion<WrittenQuestionId>>
}
