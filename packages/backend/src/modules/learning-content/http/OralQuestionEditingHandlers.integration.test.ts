import { expect } from '@effect/vitest'
import { noTeamAccess } from '@inzpro/domain/common/permission'
import { substantiveChange } from '@inzpro/domain/modules/learning-content/question-revision'
import { Effect } from 'effect'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as Editors from '../testing/Editors.js'

integration('OralQuestionEditingHandlers', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('saves, verifies, publishes, reorders and withdraws questions', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor
        const pathId = yield* pathOf(examConfiguration)
        const categoryId = yield* Editors.oralCategoryOn(pathId)

        const create = (body: string) =>
          client.OralDrafts.CreateOralQuestion({
            payload: { categoryId, ...Editors.oralContent(body) },
          })

        const first = yield* create('Pierwsze pytanie ustne')
        const second = yield* create('Drugie pytanie ustne')
        const params = { questionId: first.questionId, revisionId: first.revisionId }

        const expansion = Editors.oralContent('Rozwinięcie').body

        const classification = {
          difficulty: 2,
          importance: [{ pathId, importance: 'core' }],
          drawing: false,
          calculation: false,
          experience: true,
        } as const

        const saved = yield* client.OralQuestionEditing.SaveOralDraft({
          params,
          payload: {
            expansion,
            classification,
            version: first.version,
            ...Editors.oralContent('Pierwsze pytanie, popr.'),
          },
        })

        expect(yield* client.OralCatalogue.GetOralRevision({ params })).toMatchObject({
          expansion: { content: expansion },
          classification,
        })

        const stale = yield* Effect.flip(
          client.OralQuestionEditing.DiscardOralDraft({
            params,
            query: { version: first.version },
          }),
        )

        yield* client.OralQuestionEditing.VerifyOralDraft({
          params,
          payload: {
            noChecksReason: 'Pytanie opisowe.',
            version: saved.version,
            verification: Editors.expertCheck,
          },
        })
        yield* client.OralDrafts.PublishOralDraft({
          params,
          payload: { version: saved.version, changeKind: null },
        })

        yield* client.OralQuestionEditing.ReorderOralQuestion({
          params: { questionId: second.questionId },
          payload: { neighborId: first.questionId, direction: 'before' },
        })

        const detached = yield* Effect.flip(
          client.OralQuestionEditing.ReorderOralQuestion({
            params: { questionId: second.questionId },
            payload: { neighborId: second.questionId, direction: 'before' },
          }),
        )

        yield* client.OralQuestionEditing.SetOralQuestionPaths({
          params: { questionId: first.questionId },
          payload: { pathIds: [] },
        })

        yield* client.OralQuestionEditing.SetOralQuestionPaths({
          params: { questionId: first.questionId },
          payload: { pathIds: [pathId] },
        })

        const opened = yield* client.OralDrafts.OpenOralDraft({
          params: { questionId: first.questionId },
          query: {},
        })

        const openedParams = { questionId: first.questionId, revisionId: opened.revisionId }
        expect(yield* client.OralCatalogue.GetOralRevision({ params: openedParams })).toMatchObject(
          { classification, expansion: { content: expansion } },
        )

        const cleared = yield* client.OralQuestionEditing.SaveOralDraft({
          params: openedParams,
          payload: {
            version: opened.version,
            ...Editors.oralContent('Nowa treść'),
            classification: null,
            expansion: null,
          },
        })

        expect(
          (yield* Effect.flip(
            client.OralQuestionEditing.VerifyOralDraft({
              params: openedParams,
              payload: {
                version: cleared.version,
                verification: Editors.expertCheck,
                noChecksReason: 'Pytanie opisowe.',
              },
            }),
          ))._tag,
        ).toBe('OralDraftVerificationMismatch')

        const restored = yield* client.OralQuestionEditing.SaveOralDraft({
          params: openedParams,
          payload: {
            version: cleared.version,
            ...Editors.oralContent('Nowa treść'),
            classification,
          },
        })

        yield* client.OralQuestionEditing.VerifyOralDraft({
          params: openedParams,
          payload: {
            noChecksReason: 'Pytanie opisowe.',
            version: restored.version,
            verification: Editors.expertCheck,
          },
        })
        yield* client.OralDrafts.PublishOralDraft({
          params: openedParams,
          payload: { version: restored.version, changeKind: substantiveChange },
        })
        yield* client.OralQuestionEditing.WithdrawOralRevision({
          params,
          payload: { reason: 'Nieaktualne' },
        })

        const repeated = yield* Effect.flip(
          client.OralQuestionEditing.WithdrawOralRevision({
            params,
            payload: { reason: 'Nieaktualne' },
          }),
        )

        expect(stale._tag).toBe('OralDraftConflict')
        expect(detached._tag).toBe('OralStructureInvalid')
        expect(repeated._tag).toBe('OralRevisionNotWithdrawable')

        expect(
          yield* client.OralCatalogue.GetOralQuestion({
            params: { questionId: first.questionId },
          }),
        ).toMatchObject({ questionId: first.questionId, paths: [{ assigned: true }] })
      }),
    )

    it.effect(
      'editing only the expansion invalidates verification and preserves classification',
      () =>
        Effect.gen(function* () {
          const { client } = yield* Editors.editor
          const pathId = yield* pathOf(examConfiguration)
          const categoryId = yield* Editors.oralCategoryOn(pathId)
          const content = Editors.oralContent('Pytanie z rozwinięciem')

          const classification = {
            difficulty: 2,
            drawing: false,
            experience: false,
            calculation: true,
            importance: [{ pathId, importance: 'standard' }],
          } as const

          const { questionId, revisionId, version } = yield* client.OralDrafts.CreateOralQuestion({
            payload: { ...content, categoryId, classification },
          })

          const params = { questionId, revisionId }
          yield* client.OralQuestionEditing.VerifyOralDraft({
            params,
            payload: {
              noChecksReason: 'Pytanie opisowe.',
              version,
              verification: Editors.expertCheck,
            },
          })
          const expansion = Editors.oralContent('Dodatkowy przykład').body

          const saved = yield* client.OralQuestionEditing.SaveOralDraft({
            params,
            payload: { version, ...content, expansion },
          })

          expect(yield* client.OralCatalogue.GetOralRevision({ params })).toMatchObject({
            classification,
            expansion: { content: expansion },
            verification: null,
          })
          expect(
            (yield* Effect.flip(
              client.OralDrafts.PublishOralDraft({
                params,
                payload: { version: saved.version, changeKind: null },
              }),
            ))._tag,
          ).toBe('OralDraftNotVerified')
        }),
    )
    it.effect('refuses a visitor without team access', () =>
      Effect.gen(function* () {
        const outsider = yield* staffVisitor(noTeamAccess)
        const author = yield* Editors.editor
        const categoryId = yield* Editors.oralCategoryOn(yield* pathOf(examConfiguration))

        const created = yield* author.client.OralDrafts.CreateOralQuestion({
          payload: { categoryId, ...Editors.oralContent('Pytanie chronione') },
        })

        const refused = yield* Effect.flip(
          outsider.client.OralQuestionEditing.SetOralQuestionPaths({
            params: { questionId: created.questionId },
            payload: { pathIds: [] },
          }),
        )

        expect(refused._tag).toBe('StaffPermissionRequired')
      }),
    )
  })
})
