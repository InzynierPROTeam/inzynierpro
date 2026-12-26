import { expect } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import * as SourceWorld from '~backend/modules/sources/testing/SourceWorld.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import * as ReferenceCheckFixtures from '~backend/testing/ReferenceCheckFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { QuestionReferenceReader } from '../../application/ports/QuestionReferenceReader.js'
import * as Editors from '../../testing/Editors.js'
import * as PublishedQuestions from '../../testing/PublishedQuestions.js'
import * as SqlQuestionReferenceReader from './SqlQuestionReferenceReader.js'

const subjects = SqlQuestionReferenceReader.layer.pipe(Layer.provideMerge(Editors.editingRuntime))

integration('SqlQuestionReferenceReader', shared => {
  shared.layer(subjects)(it => {
    it.effect('reads the references of each asked revision', () =>
      Effect.gen(function* () {
        const questionReferenceReader = yield* QuestionReferenceReader
        const { pathId, written, oral } = yield* PublishedQuestions.citingQuestions

        const writtenReferences = yield* questionReferenceReader.writtenRevisionReferences(pathId, [
          written.revisionId,
        ])

        const oralReferences = yield* questionReferenceReader.oralRevisionReferences(pathId, [
          oral.revisionId,
        ])

        expect([...writtenReferences.keys()]).toEqual([written.revisionId])
        expect(writtenReferences.get(written.revisionId)).toHaveLength(1)
        expect(oralReferences.get(oral.revisionId)).toHaveLength(1)
      }),
    )

    it.effect('quotes an edition only while its full content may be shown', () =>
      Effect.gen(function* () {
        const questionReferenceReader = yield* QuestionReferenceReader
        const { pathId, editionId, written } = yield* PublishedQuestions.citingQuestions

        const read = questionReferenceReader
          .writtenRevisionReferences(pathId, [written.revisionId])
          .pipe(Effect.map(references => references.get(written.revisionId)!))

        const licensed = yield* read

        yield* SourceFixtures.limitEditionToMetadata(editionId)

        const restricted = yield* read

        expect(licensed[0]!.siblingOrderedSections).not.toEqual([])
        expect(restricted).toMatchObject([{ siblingOrderedSections: [] }])
      }),
    )

    it.effect('quotes no edition that is not published', () =>
      Effect.gen(function* () {
        const questionReferenceReader = yield* QuestionReferenceReader
        const { client } = yield* Editors.editor
        const pathId = yield* pathOf(examConfiguration)
        const { documentId } = yield* Editors.citedUnit(pathId)

        const draft = yield* client.WrittenDrafts.CreateWrittenQuestion({
          payload: {
            documentId,
            ...Editors.writtenContent('Pytanie o nowe brzmienie'),
            references: [
              {
                documentId,
                address: Editors.citedAddress,
                page: null,
                kind: 'direct_basis',
                isCritical: true,
              },
            ],
          },
        })

        const read = questionReferenceReader
          .writtenRevisionReferences(pathId, [draft.revisionId])
          .pipe(Effect.map(references => references.get(draft.revisionId)!))

        const published = yield* read

        const unpublishedId = yield* SourceWorld.storedEdition(documentId, {
          availability: 'full_content',
        })

        yield* SourceWorld.storedSections(unpublishedId)
        yield* SourceFixtures.makeCurrentEdition(documentId, unpublishedId)

        expect(published[0]!.siblingOrderedSections).not.toEqual([])
        expect(yield* read).toMatchObject([{ siblingOrderedSections: [] }])
      }),
    )

    it.effect('applies the verification of a reference check only to an essential reference', () =>
      Effect.gen(function* () {
        const questionReferenceReader = yield* QuestionReferenceReader
        const { client, userId } = yield* Editors.editor
        const pathId = yield* pathOf(examConfiguration)
        const { documentId, editionId } = yield* Editors.citedUnit(pathId)
        const address = Editors.citedAddress

        const nextEditionId = yield* SourceWorld.storedEdition(documentId, {
          availability: 'full_content',
        })

        yield* SourceWorld.storedSections(nextEditionId)
        yield* SourceFixtures.publishEdition(nextEditionId)

        const verifiedEditionOf = Effect.fnUntraced(function* (
          kind: 'direct_basis' | 'aid',
          isCritical: boolean,
        ) {
          const { questionId, revisionId } = yield* client.WrittenDrafts.CreateWrittenQuestion({
            payload: {
              documentId,
              ...Editors.writtenContent(`Pytanie sprawdzone (${kind})`),
              references: [{ documentId, address, page: null, kind, isCritical }],
            },
          })

          yield* ReferenceCheckFixtures.verifiedCheck({
            actorId: userId,
            fromEditionId: editionId,
            toEditionId: nextEditionId,
            questionId,
            revisionId,
            address,
          })

          const references = yield* questionReferenceReader.writtenRevisionReferences(pathId, [
            revisionId,
          ])

          return references.get(revisionId)![0]!.historicalEditionId
        })

        expect(yield* verifiedEditionOf('direct_basis', true)).toEqual(Option.some(nextEditionId))
        expect(yield* verifiedEditionOf('aid', false)).toEqual(Option.none())
      }),
    )

    it.effect('quotes no excerpt for a reference that is only an aid', () =>
      Effect.gen(function* () {
        const questionReferenceReader = yield* QuestionReferenceReader
        const { client } = yield* Editors.editor
        const pathId = yield* pathOf(examConfiguration)
        const { documentId } = yield* Editors.citedUnit(pathId)

        const draft = yield* client.WrittenDrafts.CreateWrittenQuestion({
          payload: {
            documentId,
            ...Editors.writtenContent('Pytanie z pomocą'),
            references: [
              {
                documentId,
                address: Editors.citedAddress,
                page: null,
                kind: 'aid',
                isCritical: false,
              },
            ],
          },
        })

        const references = yield* questionReferenceReader.writtenRevisionReferences(pathId, [
          draft.revisionId,
        ])

        expect(references.get(draft.revisionId)).toMatchObject([
          { isLinked: true, siblingOrderedSections: [] },
        ])
      }),
    )
  })
})
