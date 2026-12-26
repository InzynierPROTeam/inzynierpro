import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  LinkedOralQuestion,
  LinkedWrittenQuestion,
  UnitQuestionCount,
} from '../../domain/LinkedQuestion.js'

export type PathDocument = {
  readonly pathId: QualificationPathId
  readonly documentId: ReferenceDocumentId
}

export class LinkedQuestionReader extends Context.Service<
  LinkedQuestionReader,
  {
    readonly unitQuestionCounts: (
      document: PathDocument,
      accessScope: ExamAccessScope,
      editionId: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<UnitQuestionCount>, InfrastructureError>
    readonly linkedWrittenQuestions: (
      document: PathDocument,
      address: DocumentSectionAddress,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<LinkedWrittenQuestion>, InfrastructureError | InvalidCursor>
    readonly linkedOralQuestions: (
      document: PathDocument,
      address: DocumentSectionAddress,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<LinkedOralQuestion>, InfrastructureError | InvalidCursor>
  }
>()('backend/learning-content/LinkedQuestionReader') {}
