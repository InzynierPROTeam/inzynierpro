import type {
  RecalledQuestionPosition,
  RecalledQuestionSetId,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'

export type RecallSource = {
  readonly itemId: WorkItemId
  readonly sourceId: RecalledQuestionSetId
  readonly position: RecalledQuestionPosition
}
