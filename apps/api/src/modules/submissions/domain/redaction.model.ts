import type { Uuid } from '@inzpro/domain/common/id'
import type { RedactionField } from '@inzpro/domain/modules/work-items/work-item'

export type SubmissionField = {
  readonly sourceId: Uuid
  readonly position: number
  readonly field: RedactionField
}
