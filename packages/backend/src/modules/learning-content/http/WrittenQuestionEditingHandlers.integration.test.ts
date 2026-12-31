import { expect } from '@effect/vitest'
import { noTeamAccess } from '@inzpro/domain/common/permission'
import {
  cosmeticChange,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { Effect } from 'effect'
import { otherExamConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as Editors from '../testing/Editors.js'

integration('WrittenQuestionEditingHandlers', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect(
      'only classifies assigned paths and keeps their separate importance across revisions',
      () =>
        Effect.gen(function* () {
          const { client } = yield* Editors.editor
          const { pathId, documentId } = yield* Editors.pathWithDocument
          const second = yield* pathOf(otherExamConfiguration)

          const classification = {
            difficulty: 1,
            importance: [
              { pathId, importance: 'core' },
              { pathId: second, importance: 'supplementary' },
            ],
          } as const

          const payload = { documentId, ...Editors.writtenContent('Dwie ścieżki'), classification }
          expect(
            (yield* Effect.flip(client.WrittenDrafts.CreateWrittenQuestion({ payload })))._tag,
          ).toBe('QuestionPathUnavailable')
          yield* SourceFixtures.attachPathDocument(second, documentId)

          const { questionId, revisionId, version } =
            yield* client.WrittenDrafts.CreateWrittenQuestion({ payload })

          const params = { questionId, revisionId }
          yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
            params,
            payload: { version, verification: Editors.expertCheck },
          })
          yield* client.WrittenDrafts.PublishWrittenDraft({
            params,
            payload: { version, changeKind: null },
          })

          const copy = yield* client.WrittenDrafts.OpenWrittenDraft({
            params: { questionId },
            query: {},
          })

          expect(
            (yield* client.WrittenCatalogue.GetWrittenRevision({
              params: { questionId, revisionId: copy.revisionId },
            })).classification,
          ).toEqual(classification)
        }),
    )
    it.effect('saves, verifies, publishes, revises and withdraws a question', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor
        const { pathId, documentId } = yield* Editors.pathWithDocument

        const content = {
          ...Editors.writtenContent('Pytanie testowe o cykl życia'),
          classification: Editors.classificationFor(pathId),
        }

        const created = yield* client.WrittenDrafts.CreateWrittenQuestion({
          payload: { documentId, ...content },
        })

        const params = { questionId: created.questionId, revisionId: created.revisionId }

        const saved = yield* client.WrittenQuestionEditing.SaveWrittenDraft({
          params,
          payload: { version: created.version, ...content },
        })

        const stale = yield* Effect.flip(
          client.WrittenQuestionEditing.SaveWrittenDraft({
            params,
            payload: { version: created.version, ...content },
          }),
        )

        const unverified = yield* Effect.flip(
          client.WrittenDrafts.PublishWrittenDraft({
            params,
            payload: { version: saved.version, changeKind: null },
          }),
        )

        expect(stale._tag).toBe('WrittenDraftConflict')
        expect(unverified._tag).toBe('WrittenDraftNotVerified')

        yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
          params,
          payload: { version: saved.version, verification: Editors.expertCheck },
        })
        yield* client.WrittenDrafts.PublishWrittenDraft({
          params,
          payload: { version: saved.version, changeKind: null },
        })

        const opened = yield* client.WrittenDrafts.OpenWrittenDraft({
          params: { questionId: created.questionId },
          query: {},
        })

        const openedParams = { questionId: created.questionId, revisionId: opened.revisionId }

        yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
          params: openedParams,
          payload: { version: opened.version, verification: Editors.expertCheck },
        })

        const mismatched = yield* Effect.flip(
          client.WrittenDrafts.PublishWrittenDraft({
            params: openedParams,
            payload: { version: opened.version, changeKind: null },
          }),
        )

        yield* client.WrittenDrafts.PublishWrittenDraft({
          params: openedParams,
          payload: { version: opened.version, changeKind: substantiveChange },
        })

        const withdrawSuperseded = client.WrittenQuestionEditing.WithdrawWrittenRevision({
          params,
          payload: { reason: 'Nieaktualne' },
        })

        yield* withdrawSuperseded

        const repeated = yield* Effect.flip(withdrawSuperseded)

        const kept = yield* client.WrittenCatalogue.GetWrittenQuestion({
          params: { questionId: created.questionId },
        })

        yield* client.WrittenQuestionEditing.WithdrawWrittenRevision({
          params: openedParams,
          payload: { reason: 'Błąd merytoryczny' },
        })

        const fix = yield* client.WrittenDrafts.OpenWrittenDraft({
          params: { questionId: created.questionId },
          query: {},
        })

        const fixParams = { questionId: created.questionId, revisionId: fix.revisionId }

        yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
          params: fixParams,
          payload: { version: fix.version, verification: Editors.expertCheck },
        })

        const cosmetic = yield* Effect.flip(
          client.WrittenDrafts.PublishWrittenDraft({
            params: fixParams,
            payload: { version: fix.version, changeKind: cosmeticChange },
          }),
        )

        yield* client.WrittenQuestionEditing.SetWrittenQuestionPaths({
          params: { questionId: created.questionId },
          payload: { pathIds: [] },
        })
        yield* client.WrittenQuestionEditing.SetWrittenQuestionPaths({
          params: { questionId: created.questionId },
          payload: { pathIds: [pathId] },
        })

        const details = yield* client.WrittenCatalogue.GetWrittenQuestion({
          params: { questionId: created.questionId },
        })

        expect(mismatched._tag).toBe('ChangeKindMismatch')
        expect(repeated._tag).toBe('WrittenRevisionNotWithdrawable')
        expect(kept).toMatchObject({ state: 'published', publishedRevisionId: opened.revisionId })
        expect(cosmetic._tag).toBe('ChangeKindMismatch')
        expect(details).toMatchObject({ paths: [{ id: pathId }] })
      }),
    )

    it.effect('removes a discarded unpublished question and no other one', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor
        const { documentId } = yield* Editors.pathWithDocument

        const create = (body: string) =>
          client.WrittenDrafts.CreateWrittenQuestion({
            payload: { documentId, ...Editors.writtenContent(body) },
          })

        const discarded = yield* create('Pytanie do usunięcia')
        const kept = yield* create('Pytanie, które zostaje')

        yield* client.WrittenQuestionEditing.DiscardWrittenDraft({
          params: { questionId: discarded.questionId, revisionId: discarded.revisionId },
          query: { version: discarded.version },
        })

        const gone = yield* Effect.flip(
          client.WrittenCatalogue.GetWrittenQuestion({
            params: { questionId: discarded.questionId },
          }),
        )

        expect(gone._tag).toBe('CatalogueQuestionNotFound')
        expect(
          yield* client.WrittenCatalogue.GetWrittenQuestion({
            params: { questionId: kept.questionId },
          }),
        ).toMatchObject({ questionId: kept.questionId })
      }),
    )

    it.effect('refuses a visitor without team access', () =>
      Effect.gen(function* () {
        const author = yield* Editors.editor
        const outsider = yield* staffVisitor(noTeamAccess)
        const { documentId } = yield* Editors.pathWithDocument
        const content = Editors.writtenContent('Pytanie chronione')

        const created = yield* author.client.WrittenDrafts.CreateWrittenQuestion({
          payload: { documentId, ...content },
        })

        const refused = yield* Effect.flip(
          outsider.client.WrittenQuestionEditing.SaveWrittenDraft({
            params: { questionId: created.questionId, revisionId: created.revisionId },
            payload: { version: created.version, ...content },
          }),
        )

        expect(refused._tag).toBe('StaffPermissionRequired')
      }),
    )
  })
})
