import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { Effect } from 'effect'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'

import * as Editors from './Editors.js'

export const citingQuestions = Effect.gen(function* () {
  const { client } = yield* Editors.editor
  const pathId = yield* pathOf(examConfiguration)
  const { documentId, editionId, code } = yield* Editors.citedUnit(pathId)
  const categoryId = yield* Editors.oralCategoryOn(pathId)

  const references = [
    {
      documentId,
      address: Editors.citedAddress,
      page: null,
      kind: 'direct_basis',
      isCritical: true,
    },
  ] as const

  const verification = {
    kind: 'sources',
    references: [
      { position: QuestionReferencePosition.make(1), editionId, reasoning: 'Sprawdzone.' },
    ],
  } as const

  const written = yield* client.WrittenDrafts.CreateWrittenQuestion({
    payload: { documentId, ...Editors.writtenContent('Pytanie pisemne'), references },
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
    payload: { categoryId, ...Editors.oralContent('Pytanie ustne'), references },
  })

  const oralParams = { questionId: oral.questionId, revisionId: oral.revisionId }

  yield* client.OralQuestionEditing.VerifyOralDraft({
    params: oralParams,
    payload: { version: oral.version, verification },
  })
  yield* client.OralDrafts.PublishOralDraft({
    params: oralParams,
    payload: { version: oral.version, changeKind: null },
  })

  return { pathId, documentId, editionId, code, written, oral }
})
