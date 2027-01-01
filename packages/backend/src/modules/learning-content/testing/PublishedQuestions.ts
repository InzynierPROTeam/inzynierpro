import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { examConfiguration, otherExamConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import * as Editors from './Editors.js'

const citing = Effect.fnUntraced(function* (unit: {
  readonly pathId: QualificationPathId
  readonly documentId: ReferenceDocumentId
  readonly editionId: DocumentEditionId
  readonly address: DocumentSectionAddress
}) {
  const { client } = yield* Editors.editor
  const { documentId, editionId, address } = unit
  const categoryId = yield* Editors.oralCategoryOn(unit.pathId)

  const references = [
    { documentId, address, page: null, kind: 'direct_basis', isCritical: true },
  ] as const

  const verification = {
    kind: 'sources',
    references: [
      { position: QuestionReferencePosition.make(1), editionId, reasoning: 'Sprawdzone.' },
    ],
  } as const

  const written = yield* client.WrittenDrafts.CreateWrittenQuestion({
    payload: {
      documentId,
      pathIds: [unit.pathId],
      classification: Editors.classificationFor(unit.pathId),
      ...Editors.writtenContent('Pytanie pisemne'),
      references,
    },
  })

  const writtenParams = { questionId: written.questionId, revisionId: written.revisionId }

  yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
    params: writtenParams,
    payload: { version: written.version, verification },
  })
  yield* client.WrittenDrafts.PublishWrittenDraft({
    params: writtenParams,
    payload: { version: written.version, changeKind: null },
  })

  const oral = yield* client.OralDrafts.CreateOralQuestion({
    payload: {
      categoryId,
      classification: Editors.classificationFor(unit.pathId),
      ...Editors.oralContent('Pytanie ustne'),
      references,
    },
  })

  const oralParams = { questionId: oral.questionId, revisionId: oral.revisionId }

  yield* client.OralQuestionEditing.VerifyOralDraft({
    params: oralParams,
    payload: { noChecksReason: 'Pytanie opisowe.', version: oral.version, verification },
  })
  yield* client.OralDrafts.PublishOralDraft({
    params: oralParams,
    payload: { version: oral.version, changeKind: null },
  })

  return { written, oral }
})

export const citingQuestionsOf = Effect.fnUntraced(function* (address: DocumentSectionAddress) {
  const pathId = yield* pathOf(examConfiguration)
  const { documentId, editionId, code } = yield* Editors.citedUnit(pathId)
  const questions = yield* citing({ pathId, documentId, editionId, address })

  return { pathId, documentId, editionId, code, ...questions }
})

export const citingQuestions = citingQuestionsOf(Editors.citedAddress)

export const citingOnAnotherPath = Effect.fnUntraced(function* (unit: {
  readonly documentId: ReferenceDocumentId
  readonly editionId: DocumentEditionId
  readonly address: DocumentSectionAddress
}) {
  const pathId = yield* pathOf(otherExamConfiguration)

  yield* SourceFixtures.attachPathDocument(pathId, unit.documentId)

  return { pathId, ...(yield* citing({ pathId, ...unit })) }
})
