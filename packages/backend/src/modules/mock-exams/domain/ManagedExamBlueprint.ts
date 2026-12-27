import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'

import type { ExamBlueprint } from './ExamBlueprint.js'

export type ManagedExamBlueprint = ExamBlueprint & {
  readonly pathIds: ReadonlyArray<QualificationPathId>
}

export type PathScopeDocument = {
  readonly pathId: QualificationPathId
  readonly documentId: ReferenceDocumentId
  readonly title: string
}
