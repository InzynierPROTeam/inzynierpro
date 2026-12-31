import { expect } from '@effect/vitest'
import { noTeamAccess } from '@inzpro/domain/common/permission'
import { substantiveChange } from '@inzpro/domain/modules/learning-content/question-revision'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect } from 'effect'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as Editors from '../testing/Editors.js'

const content = {
  format: 'true_false',
  prompt: 'Testowe stwierdzenie o odpowiedzi.',
  correctAnswer: false,
  explanation: paragraphs('Wyjaśnienie zagadnienia.'),
} as const

const publishedQuestion = Effect.gen(function* () {
  const editor = yield* Editors.editor
  const categoryId = yield* Editors.oralCategoryOn(yield* pathOf(examConfiguration))

  const created = yield* editor.client.OralDrafts.CreateOralQuestion({
    payload: {
      categoryId,
      classification: Editors.classificationFor(yield* Editors.defaultPath),
      ...Editors.oralContent('Pytanie ze sprawdzianem'),
    },
  })

  const publish = Effect.fnUntraced(function* (
    draft: typeof created,
    changeKind: typeof substantiveChange | null,
  ) {
    const params = { questionId: draft.questionId, revisionId: draft.revisionId }

    yield* editor.client.OralQuestionEditing.VerifyOralDraft({
      params,
      payload: {
        noChecksReason: 'Pytanie opisowe.',
        version: draft.version,
        verification: Editors.expertCheck,
      },
    })
    yield* editor.client.OralDrafts.PublishOralDraft({
      params,
      payload: { version: draft.version, changeKind },
    })
  })

  yield* publish(created, null)

  return { ...editor, question: created, publish }
})

integration('KnowledgeCheckDraftsHandlers', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('publishes, reapproves, revises and withdraws a check', () =>
      Effect.gen(function* () {
        const { client, question, publish } = yield* publishedQuestion
        const { questionId } = question

        const created = yield* client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
          params: { questionId },
          payload: content,
        })

        const params = { questionId, checkId: created.checkId, revisionId: created.revisionId }

        const saved = yield* client.KnowledgeCheckDrafts.SaveKnowledgeCheckDraft({
          params,
          payload: { ...content, version: created.version, correctAnswer: true },
        })

        const stale = yield* Effect.flip(
          client.KnowledgeCheckDrafts.PublishKnowledgeCheckDraft({
            params,
            payload: { version: created.version, oralRevisionId: question.revisionId },
          }),
        )

        yield* client.KnowledgeCheckDrafts.PublishKnowledgeCheckDraft({
          params,
          payload: { version: saved.version, oralRevisionId: question.revisionId },
        })

        const current = yield* Effect.flip(
          client.KnowledgeCheckDrafts.ReapproveKnowledgeCheck({
            params,
            payload: { oralRevisionId: question.revisionId },
          }),
        )

        const revised = yield* client.OralDrafts.OpenOralDraft({
          params: { questionId },
          query: {},
        })

        yield* publish(revised, substantiveChange)

        const outdatedBasis = yield* Effect.flip(
          client.KnowledgeCheckDrafts.ReapproveKnowledgeCheck({
            params,
            payload: { oralRevisionId: question.revisionId },
          }),
        )

        yield* client.KnowledgeCheckDrafts.ReapproveKnowledgeCheck({
          params,
          payload: { oralRevisionId: revised.revisionId },
        })

        const opened = yield* client.KnowledgeCheckDrafts.OpenKnowledgeCheckDraft({
          params: { questionId, checkId: created.checkId },
        })

        yield* client.KnowledgeCheckDrafts.DiscardKnowledgeCheckDraft({
          params: { ...params, revisionId: opened.revisionId },
          query: { version: opened.version },
        })

        const listed = yield* client.KnowledgeCheckCatalogue.ListOralKnowledgeChecks({
          params: { questionId },
          query: {},
        })

        const reapproved = { ...params, revisionId: listed.data[0]!.published!.revisionId }

        yield* client.KnowledgeCheckDrafts.WithdrawKnowledgeCheckRevision({
          params,
          payload: { reason: 'Nieaktualne' },
        })

        const kept = yield* client.KnowledgeCheckCatalogue.ListOralKnowledgeChecks({
          params: { questionId },
          query: {},
        })

        yield* client.KnowledgeCheckDrafts.WithdrawKnowledgeCheckRevision({
          params: reapproved,
          payload: { reason: 'Nieaktualne' },
        })

        const repeated = yield* Effect.flip(
          client.KnowledgeCheckDrafts.WithdrawKnowledgeCheckRevision({
            params: reapproved,
            payload: { reason: 'Nieaktualne' },
          }),
        )

        expect(stale._tag).toBe('KnowledgeCheckDraftConflict')
        expect(current._tag).toBe('KnowledgeCheckNotReapprovable')
        expect(outdatedBasis._tag).toBe('KnowledgeCheckBasisUnavailable')
        expect(repeated._tag).toBe('KnowledgeCheckNotWithdrawable')
        expect(kept.data[0]?.published).toMatchObject({
          revisionId: reapproved.revisionId,
          withdrawnAt: null,
        })
      }),
    )

    it.effect('refuses a visitor without team access', () =>
      Effect.gen(function* () {
        const { question } = yield* publishedQuestion
        const outsider = yield* staffVisitor(noTeamAccess)

        const refused = yield* Effect.flip(
          outsider.client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
            params: { questionId: question.questionId },
            payload: content,
          }),
        )

        expect(refused._tag).toBe('StaffPermissionRequired')
      }),
    )
  })
})
