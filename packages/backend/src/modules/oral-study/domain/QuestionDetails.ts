import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import type { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { Option } from 'effect'
import type { QuestionNote } from '~backend/modules/learning/public.js'

export type QuestionDetails = {
  readonly reportedChambers: ReadonlyArray<string>
  readonly officialChambers: ReadonlyArray<string>
  readonly latestExamSession: Option.Option<string>
  readonly questionId: OralQuestionId
  readonly oralRevisionId: OralRevisionId
  readonly body: RichContent
  readonly answer: RichContent
  readonly expansion: Option.Option<RichContent>
  readonly learning: {
    readonly hardCount: QuestionCount
    readonly mediumCount: QuestionCount
    readonly easyCount: QuestionCount
    readonly hasEarlierAttempts: boolean
    readonly lastSelfAssessment: Option.Option<{
      readonly answeredAt: DateTimeUtc
      readonly rating: OralSelfAssessment
    }>
    readonly reviewAvailableAt: Option.Option<DateTimeUtc>
  }
  readonly isFavorite: boolean
  readonly note: Option.Option<QuestionNote>
  readonly myChamberSourceKinds: ReadonlyArray<RegionalSourceKind>
}
