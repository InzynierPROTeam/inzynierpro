import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { Effect } from 'effect'
import {
  addExamDocument,
  examConfiguration,
  otherExamConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import * as Editors from './Editors.js'
import * as QuestionDrivers from './QuestionDrivers.js'

const link = {
  districtChamberId: DistrictChamberId.make('51000000-0000-7000-8000-000000000001'),
  recalledSetId: null,
  sourceKind: null,
}

const oralPair = Effect.gen(function* () {
  const { client } = yield* Editors.editor
  const pathId = yield* pathOf(examConfiguration)
  const { documentId, editionId } = yield* Editors.citedUnit(pathId)
  const categoryId = yield* Editors.oralCategoryOn(pathId)

  const references = [
    {
      documentId,
      address: Editors.citedAddress,
      page: null,
      kind: 'direct_basis' as const,
      isCritical: true,
    },
  ]

  const verification = {
    kind: 'sources' as const,
    references: [
      { position: QuestionReferencePosition.make(1), editionId, reasoning: 'Sprawdzone.' },
    ],
  }

  const first = yield* QuestionDrivers.oralDraft(client, categoryId, references)
  const second = yield* QuestionDrivers.oralDraft(client, categoryId, references)

  const linksOf = (questionId: typeof first.questionId) =>
    client.OralCatalogue.ListOralRegionalLinks({ params: { questionId }, query: {} }).pipe(
      Effect.map(listed => listed.data),
    )

  return { client, documentId, categoryId, references, verification, first, second, linksOf }
})

integration('changes that concern one question', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('take only the written question asked for off only the path asked for', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor
        const pathId = yield* pathOf(examConfiguration)
        const otherPathId = yield* pathOf(otherExamConfiguration)
        const documentId = yield* addExamDocument(pathId)

        yield* SourceFixtures.attachPathDocument(otherPathId, documentId)

        const changed = yield* QuestionDrivers.writtenDraft(client, documentId)
        const neighbour = yield* QuestionDrivers.writtenDraft(client, documentId)

        const assigned = (questionId: typeof changed.questionId) =>
          client.WrittenCatalogue.GetWrittenQuestion({ params: { questionId } }).pipe(
            Effect.map(details =>
              details.paths.flatMap(path => (path.assigned ? [path.id] : [])).toSorted(),
            ),
          )

        yield* client.WrittenQuestionEditing.SetWrittenQuestionPaths({
          params: { questionId: changed.questionId },
          payload: { pathIds: [otherPathId] },
        })

        expect(yield* assigned(changed.questionId)).toEqual([otherPathId])
        expect(yield* assigned(neighbour.questionId)).toEqual([pathId, otherPathId].toSorted())
      }),
    )

    it.effect('keep the references of other drafts when one is saved', () =>
      Effect.gen(function* () {
        const { client, documentId, references, first, second } = yield* oralPair

        const writtenSaved = yield* QuestionDrivers.writtenDraft(client, documentId, references)
        const writtenKept = yield* QuestionDrivers.writtenDraft(client, documentId, references)

        yield* writtenSaved.save(writtenSaved.version, [])
        yield* first.save(first.version, [])

        expect((yield* writtenSaved.revision()).references).toEqual([])
        expect((yield* writtenKept.revision()).references).toHaveLength(1)
        expect((yield* first.revision()).references).toEqual([])
        expect((yield* second.revision()).references).toHaveLength(1)
      }),
    )

    it.effect('keep the regional links of other questions when one is discarded', () =>
      Effect.gen(function* () {
        const { client, first, second, linksOf } = yield* oralPair

        for (const { questionId } of [first, second]) {
          yield* client.OralQuestionEditing.AddOralRegionalLink({
            params: { questionId },
            payload: link,
          })
        }

        yield* client.OralQuestionEditing.DiscardOralDraft({
          params: { questionId: first.questionId, revisionId: first.revisionId },
          query: { version: first.version },
        })

        expect(yield* linksOf(second.questionId)).toHaveLength(1)
      }),
    )

    it.effect('remove a regional link only through its own question', () =>
      Effect.gen(function* () {
        const { client, first, second, linksOf } = yield* oralPair
        const { questionId } = first

        yield* client.OralQuestionEditing.AddOralRegionalLink({
          params: { questionId },
          payload: link,
        })

        const linkId = (yield* linksOf(questionId))[0]!.id

        yield* client.OralQuestionEditing.RemoveOralRegionalLink({
          params: { questionId: second.questionId, linkId },
        })

        expect(yield* linksOf(questionId)).toHaveLength(1)

        yield* client.OralQuestionEditing.RemoveOralRegionalLink({
          params: { questionId, linkId },
        })

        expect(yield* linksOf(questionId)).toEqual([])
      }),
    )

    it.effect('do not withdraw the revision of another oral question', () =>
      Effect.gen(function* () {
        const { client, verification, first, second } = yield* oralPair

        for (const question of [first, second]) {
          yield* question.verify(question.version, verification)
          yield* question.publish(question.version)
        }

        const refused = yield* Effect.flip(
          client.OralQuestionEditing.WithdrawOralRevision({
            params: { questionId: second.questionId, revisionId: first.revisionId },
            payload: { reason: 'Cudza rewizja' },
          }),
        )

        expect(refused._tag).toBe('OralRevisionNotWithdrawable')
        expect((yield* first.revision()).withdrawalReason).toBeNull()
      }),
    )

    it.effect('do not reach a knowledge check through another question', () =>
      Effect.gen(function* () {
        const { client, verification, first, second } = yield* oralPair

        for (const question of [first, second]) {
          yield* question.verify(question.version, verification)
          yield* question.publish(question.version)
        }

        const content = {
          format: 'true_false' as const,
          prompt: 'Stwierdzenie.',
          correctAnswer: true,
          explanation: Editors.oralContent('Wyjaśnienie.').body,
        }

        const check = yield* client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
          params: { questionId: first.questionId },
          payload: content,
        })

        const refused = yield* Effect.flip(
          client.KnowledgeCheckDrafts.SaveKnowledgeCheckDraft({
            params: {
              questionId: second.questionId,
              checkId: check.checkId,
              revisionId: check.revisionId,
            },
            payload: { ...content, version: check.version },
          }),
        )

        expect(refused._tag).toBe('KnowledgeCheckNotFound')
      }),
    )
  })
})
