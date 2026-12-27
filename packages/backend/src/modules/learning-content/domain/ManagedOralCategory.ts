import type {
  OralQuestionCategoryId,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { Option } from 'effect'

export type OralCategoryDetails = {
  readonly name: string
  readonly description: Option.Option<string>
}

export type ManagedOralCategory = OralCategoryDetails & {
  readonly id: OralQuestionCategoryId
  readonly questionCount: QuestionCount
  readonly paths: ReadonlyArray<{
    readonly pathId: QualificationPathId
    readonly position: PathOralCategoryPosition
  }>
}
