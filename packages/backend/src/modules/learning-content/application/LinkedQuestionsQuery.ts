import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'

import { LinkedQuestionReader } from './LinkedQuestionReader.js'

export const getDocumentQuestionCounts = Effect.fn('LearningContent.getDocumentQuestionCounts')(
  function* (
    userId: UserId,
    pathId: QualificationPathId,
    code: ReferenceDocumentCode,
    editionId: Option.Option<DocumentEditionId> = Option.none(),
  ) {
    const assignment = yield* PreparationAccess.use(access => access.require(userId, pathId))
    const referenceDocuments = yield* ReferenceDocuments
    const document = yield* referenceDocuments.requireFullContent(pathId, code, editionId)
    const linkedQuestionReader = yield* LinkedQuestionReader

    return yield* linkedQuestionReader.unitQuestionCounts(
      { pathId, documentId: document.id },
      assignment.accessScope,
      document.edition.id,
    )
  },
)

export const getLinkedWrittenQuestions = Effect.fn('LearningContent.getLinkedWrittenQuestions')(
  function* (
    userId: UserId,
    pathId: QualificationPathId,
    code: ReferenceDocumentCode,
    address: DocumentSectionAddress,
    page: CursorPageRequest,
    editionId: Option.Option<DocumentEditionId> = Option.none(),
  ) {
    yield* PreparationAccess.use(access =>
      access.require(userId, pathId, { part: writtenExamAccess }),
    )
    const referenceDocuments = yield* ReferenceDocuments
    const document = yield* referenceDocuments.requireFullContent(pathId, code, editionId)
    const linkedQuestionReader = yield* LinkedQuestionReader

    return yield* linkedQuestionReader.linkedWrittenQuestions(
      { pathId, documentId: document.id },
      address,
      page,
    )
  },
)

export const getLinkedOralQuestions = Effect.fn('LearningContent.getLinkedOralQuestions')(
  function* (
    userId: UserId,
    pathId: QualificationPathId,
    code: ReferenceDocumentCode,
    address: DocumentSectionAddress,
    page: CursorPageRequest,
    editionId: Option.Option<DocumentEditionId> = Option.none(),
  ) {
    yield* PreparationAccess.use(access => access.require(userId, pathId, { part: oralExamAccess }))
    const referenceDocuments = yield* ReferenceDocuments
    const document = yield* referenceDocuments.requireFullContent(pathId, code, editionId)
    const linkedQuestionReader = yield* LinkedQuestionReader

    return yield* linkedQuestionReader.linkedOralQuestions(
      { pathId, documentId: document.id },
      address,
      page,
    )
  },
)
