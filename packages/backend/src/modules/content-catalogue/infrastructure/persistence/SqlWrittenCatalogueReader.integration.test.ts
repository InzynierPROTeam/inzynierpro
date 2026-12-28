import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Option } from 'effect'
import { WrittenQuestionDrafts } from '~backend/modules/learning-content/public.js'
import { citedUnit } from '~backend/modules/learning-content/testing/Editors.js'
import * as SourceWorld from '~backend/modules/sources/testing/SourceWorld.js'
import {
  addExamDocument,
  examConfiguration,
  examRuntime,
  otherExamConfiguration,
  pathOf,
  takeQuestionOffPaths,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { WrittenCatalogueReader } from '../../application/ports/WrittenCatalogueReader.js'
import * as Statements from '../../testing/CatalogueFixtureStatements.js'
import * as World from '../../testing/CatalogueWorld.js'

const limit = PageLimit.make(10)

const draftContent = (body: string) => ({
  body,
  answers: [
    { text: 'A', isCorrect: true },
    { text: 'B', isCorrect: false },
    { text: 'C', isCorrect: false },
  ],
  explanation: paragraphs('Wyjaśnienie.'),
  references: [],
})

const idsOf = (page: { readonly data: ReadonlyArray<{ readonly questionId: string }> }) =>
  page.data.map(question => question.questionId)

const threeStates = Effect.gen(function* () {
  const writtenQuestionDrafts = yield* WrittenQuestionDrafts
  const actorId = yield* World.account('Edyta Redaktor')
  const pathId = yield* pathOf(examConfiguration)
  const documentId = yield* addExamDocument(pathId)

  const published = yield* World.writtenQuestion({
    pathId,
    documentId,
    body: 'Kto prowadzi dziennik budowy?',
  })

  const withdrawn = yield* World.writtenQuestion({ pathId, documentId, body: 'Stare pytanie' })

  yield* withdrawExamQuestion(withdrawn.revisionId)

  const draft = yield* writtenQuestionDrafts.create(
    actorId,
    { documentId, pathIds: [], ...draftContent('Zupełnie nowe pytanie') },
    'manual',
  )

  return { actorId, pathId, documentId, published, withdrawn, draft }
})

integration('SqlWrittenCatalogueReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('narrows the questions of a document by state, draft and path', () =>
      Effect.gen(function* () {
        const writtenCatalogueReader = yield* WrittenCatalogueReader
        const writtenQuestionDrafts = yield* WrittenQuestionDrafts
        const { actorId, pathId, documentId, published, withdrawn, draft } = yield* threeStates
        const otherDocument = yield* addExamDocument(pathId)

        yield* World.writtenQuestion({
          pathId,
          documentId: otherDocument,
          body: 'Pytanie z innego dokumentu',
        })

        const found = (filter: Parameters<typeof writtenCatalogueReader.questions>[0]) =>
          writtenCatalogueReader
            .questions({ documentId, limit, ...filter })
            .pipe(Effect.map(page => idsOf(page).sort()))

        const sorted = (...ids: ReadonlyArray<string>) => [...ids].sort()

        expect(yield* found({})).toEqual(sorted(published.id, withdrawn.id, draft.questionId))
        expect(yield* found({ state: 'published' })).toEqual([published.id])
        expect(yield* found({ state: 'withdrawn' })).toEqual([withdrawn.id])
        expect(yield* found({ state: 'draft' })).toEqual([draft.questionId])
        expect(yield* found({ state: 'verified' })).toEqual([])
        expect(yield* found({ pathId })).toEqual(sorted(published.id, withdrawn.id))

        const reopened = yield* writtenQuestionDrafts.open(actorId, published.id)

        yield* Statements.verifyWrittenRevision(reopened.revisionId, actorId, 'Sprawdzone')

        expect(yield* found({ state: 'verified' })).toEqual([published.id])
        expect(yield* found({ state: 'draft' })).toEqual(sorted(published.id, draft.questionId))
        expect(yield* found({ state: 'published' })).toEqual([published.id])

        const otherPathId = yield* pathOf(otherExamConfiguration)

        yield* SourceFixtures.attachPathDocument(otherPathId, documentId)

        const elsewhere = yield* World.writtenQuestion({
          pathId: otherPathId,
          documentId,
          body: 'Pytanie z innej ścieżki',
        })

        expect(yield* found({ pathId })).toEqual(sorted(published.id, withdrawn.id))
        expect(yield* found({ pathId: otherPathId })).toEqual([elsewhere.id])
      }),
    )

    it.effect('finds the questions citing a unit or anything inside it', () =>
      Effect.gen(function* () {
        const writtenCatalogueReader = yield* WrittenCatalogueReader
        const pathId = yield* pathOf(examConfiguration)
        const documentId = yield* addExamDocument(pathId)

        const citing = (address: string) =>
          World.writtenQuestion({
            pathId,
            documentId,
            body: `Pytanie o ${address}`,
            references: [
              { documentId, address, page: null, kind: 'direct_basis', isCritical: false },
            ],
          })

        const unit = yield* citing('art:5')
        const nested = yield* citing('art:5/ust:1')

        yield* citing('art:50')

        const page = yield* writtenCatalogueReader.questions({
          citation: { documentId, address: DocumentSectionAddress.make('art:5') },
          limit,
        })

        expect(idsOf(page).sort()).toEqual([unit.id, nested.id].sort())
      }),
    )

    it.effect('searches wording and identifier, sorts by wording and last change, and pages', () =>
      Effect.gen(function* () {
        const writtenCatalogueReader = yield* WrittenCatalogueReader
        const writtenQuestionDrafts = yield* WrittenQuestionDrafts
        const { actorId, documentId, published, withdrawn, draft } = yield* threeStates

        const found = (filter: Parameters<typeof writtenCatalogueReader.questions>[0]) =>
          writtenCatalogueReader.questions({ documentId, limit, ...filter }).pipe(Effect.map(idsOf))

        expect(yield* found({ search: '  ZUPEŁNIE nowe ' })).toEqual([draft.questionId])
        expect(yield* found({ search: published.id.toUpperCase() })).toEqual([published.id])
        expect(yield* found({ search: 'nie ma takiego' })).toEqual([])
        expect(yield* found({ sortBy: 'body', sortDirection: 'asc' })).toEqual([
          published.id,
          withdrawn.id,
          draft.questionId,
        ])

        const page = yield* writtenCatalogueReader.questions({
          documentId,
          sortBy: 'body',
          sortDirection: 'desc',
          limit: PageLimit.make(2),
        })

        expect(page.meta).toMatchObject({ total: 3, page: 1, limit: 2, offset: 0 })
        expect(page.data[0]).toMatchObject({
          questionId: draft.questionId,
          documentAbbreviation: 'TEST',
          body: 'Zupełnie nowe pytanie',
          state: 'unpublished',
          draftState: 'unverified',
          pathCount: 0,
          openWorkItemCount: 0,
        })

        yield* writtenQuestionDrafts.open(actorId, published.id)

        expect((yield* found({}))[0]).toBe(published.id)
      }),
    )

    it.effect('counts each open task or reported issue of a question once', () =>
      Effect.gen(function* () {
        const writtenCatalogueReader = yield* WrittenCatalogueReader
        const { pathId, documentId, published, withdrawn, draft } = yield* threeStates
        const targeted = yield* World.task('Sprawdź odpowiedź')
        const finished = yield* World.task('Zamknięte', 'done')
        const elsewhere = yield* World.task('Inne pytanie')
        const issue = yield* World.newUuid

        yield* Statements.insertTarget(targeted, 'written_question', published.id)
        yield* Statements.insertTarget(finished, 'written_question', published.id)
        yield* Statements.insertTarget(elsewhere, 'written_question', withdrawn.id)
        yield* Statements.insertIssue(issue, published.id)
        yield* Statements.insertTarget(issue, 'written_question', published.id)
        yield* Statements.insertReport({
          id: yield* World.newUuid,
          itemId: issue,
          pathId,
          type: 'written_question',
          revisionId: published.revisionId,
        })

        const page = yield* writtenCatalogueReader.questions({
          documentId,
          openWorkItems: 'with',
          limit,
        })

        expect(
          Object.fromEntries(page.data.map(row => [row.questionId, row.openWorkItemCount])),
        ).toEqual({ [published.id]: 2, [withdrawn.id]: 1 })
        expect(
          idsOf(
            yield* writtenCatalogueReader.questions({
              documentId,
              openWorkItems: 'without',
              limit,
            }),
          ),
        ).toEqual([draft.questionId])

        const items = yield* writtenCatalogueReader.workItems(published.id, { limit })

        expect(items.data.map(item => item.id).sort()).toEqual(
          [targeted, finished, issue].map(String).sort(),
        )
        expect(items.data.find(item => item.id === targeted)).toMatchObject({
          kind: 'task',
          title: Option.some('Sprawdź odpowiedź'),
          status: 'open',
          priority: 'high',
        })
      }),
    )

    it.effect('links an issue through its report even without a target', () =>
      Effect.gen(function* () {
        const writtenCatalogueReader = yield* WrittenCatalogueReader
        const { pathId, documentId, published } = yield* threeStates
        const issue = yield* World.newUuid

        yield* Statements.insertIssue(issue, published.id)
        yield* Statements.insertReport({
          id: yield* World.newUuid,
          itemId: issue,
          pathId,
          type: 'written_question',
          revisionId: published.revisionId,
        })

        expect(
          idsOf(
            yield* writtenCatalogueReader.questions({ documentId, openWorkItems: 'with', limit }),
          ),
        ).toEqual([published.id])
      }),
    )

    it.effect('shows the paths of the document with the ones the question is on', () =>
      Effect.gen(function* () {
        const writtenCatalogueReader = yield* WrittenCatalogueReader
        const { pathId, documentId, published, draft } = yield* threeStates
        const otherPathId = yield* pathOf(otherExamConfiguration)

        yield* SourceFixtures.attachPathDocument(otherPathId, documentId)

        const question = Option.getOrThrow(yield* writtenCatalogueReader.question(published.id))

        expect(question).toMatchObject({
          questionId: published.id,
          documentId,
          documentAbbreviation: 'TEST',
          state: 'published',
          publishedRevisionId: Option.some(published.revisionId),
          draftRevisionId: Option.none(),
        })
        expect(Object.fromEntries(question.paths.map(path => [path.id, path.assigned]))).toEqual({
          [pathId]: true,
          [otherPathId]: false,
        })
        expect(
          Option.getOrThrow(yield* writtenCatalogueReader.question(draft.questionId)),
        ).toMatchObject({
          state: 'unpublished',
          publishedRevisionId: Option.none(),
          draftRevisionId: Option.some(draft.revisionId),
        })
        expect(
          yield* writtenCatalogueReader.question(WrittenQuestionId.make(yield* World.newUuid)),
        ).toEqual(Option.none())
      }),
    )

    it.effect('shows a revision of its own question with its answers and statistics', () =>
      Effect.gen(function* () {
        const writtenCatalogueReader = yield* WrittenCatalogueReader
        const writtenQuestionDrafts = yield* WrittenQuestionDrafts
        const { actorId, published, withdrawn } = yield* threeStates
        const issue = yield* World.newUuid
        const reportId = yield* World.newUuid
        const unrelatedTask = yield* World.task('Zgłoszenie z aplikacji')
        const pathId = yield* pathOf(examConfiguration)

        yield* Statements.insertIssue(issue, published.id)
        yield* Statements.insertReport({
          id: reportId,
          itemId: issue,
          pathId,
          type: 'written_question',
          revisionId: published.revisionId,
        })
        yield* Statements.insertAppReportSource(unrelatedTask, reportId)

        expect(
          (yield* writtenCatalogueReader.workItems(published.id, { limit })).data.map(
            item => item.id,
          ),
        ).toEqual([issue])

        const [right, wrong] = published.answers
        const statistics = { revisionId: published.revisionId, answers: 2, correct: 1 }

        yield* Statements.insertAnswerStatistics({ ...statistics, assistance: 'none' })
        yield* Statements.insertAnswerStatistics({ ...statistics, assistance: 'note' })
        yield* Statements.insertAnswerStatistics({
          revisionId: withdrawn.revisionId,
          assistance: 'none',
          answers: 9,
          correct: 9,
        })
        yield* Statements.insertOptionStatistics({
          revisionId: published.revisionId,
          answerId: right!.id,
          assistance: 'none',
          selections: 2,
        })
        yield* Statements.insertOptionStatistics({
          revisionId: published.revisionId,
          answerId: wrong!.id,
          assistance: 'note',
          selections: 2,
        })

        const draft = yield* writtenQuestionDrafts.open(actorId, published.id)

        yield* Statements.verifyWrittenRevision(draft.revisionId, actorId, 'Sprawdzone')

        const revision = Option.getOrThrow(
          yield* writtenCatalogueReader.revision(published.id, published.revisionId),
        )

        expect(revision).toMatchObject({
          answerCount: 4,
          correctCount: 2,
          isCurrent: true,
          verifiedAt: Option.none(),
        })
        expect(revision.answers.map(answer => [answer.text, answer.selectionCount])).toEqual([
          ['A', 2],
          ['B', 2],
          ['C', 0],
        ])
        expect(
          Option.getOrThrow(yield* writtenCatalogueReader.revision(published.id, draft.revisionId)),
        ).toMatchObject({
          isCurrent: false,
          publishedAt: Option.none(),
          verifierName: Option.some('Edyta Redaktor'),
          expertReasoning: Option.some('Sprawdzone'),
          authorName: Option.some('Edyta Redaktor'),
          answerCount: 0,
        })
        expect(yield* writtenCatalogueReader.revision(withdrawn.id, published.revisionId)).toEqual(
          Option.none(),
        )

        const revisions = yield* writtenCatalogueReader.revisions(published.id, { limit })

        expect(revisions.data.map(row => row.revisionId)).toEqual([
          draft.revisionId,
          published.revisionId,
        ])

        const unrelated = yield* World.account('Autor')

        const unpublished = yield* writtenQuestionDrafts.create(
          unrelated,
          { documentId: published.documentId, pathIds: [], ...draftContent('Szkic') },
          'manual',
        )

        expect(
          (yield* writtenCatalogueReader.revisions(unpublished.questionId, { limit })).data,
        ).toMatchObject([{ isCurrent: false }])
      }),
    )

    it.effect('shows the cited edition beside the verified one', () =>
      Effect.gen(function* () {
        const writtenCatalogueReader = yield* WrittenCatalogueReader
        const pathId = yield* pathOf(examConfiguration)
        const { documentId, editionId } = yield* citedUnit(pathId)

        const question = yield* World.writtenQuestion({
          pathId,
          documentId,
          body: 'Pytanie z podstawą prawną',
          published: false,
          references: [
            { documentId, address: 'art:1', page: null, kind: 'direct_basis', isCritical: true },
          ],
        })

        yield* Statements.verifyReferences(question.revisionId, editionId, 'Zgodne z art. 1')

        const newerEditionId = yield* SourceWorld.storedEdition(documentId, {
          availability: 'full_content',
          label: 'Newer',
        })

        yield* SourceWorld.storedSections(newerEditionId)
        yield* SourceFixtures.publishEdition(newerEditionId)
        yield* SourceFixtures.makeCurrentEdition(documentId, newerEditionId)

        const revision = Option.getOrThrow(
          yield* writtenCatalogueReader.revision(question.id, question.revisionId),
        )

        expect(revision.references).toMatchObject([
          {
            documentId,
            address: Option.some('art:1'),
            page: Option.none(),
            isCritical: true,
            currentEditionId: Option.some(newerEditionId),
            currentEditionLabel: Option.some('Newer'),
            verifiedEditionId: Option.some(editionId),
            verificationReasoning: Option.some('Zgodne z art. 1'),
          },
        ])

        const draftEditionId = yield* SourceWorld.storedEdition(documentId, {
          availability: 'full_content',
          label: 'Draft',
        })

        yield* SourceFixtures.makeCurrentEdition(documentId, draftEditionId)

        expect(
          Option.getOrThrow(
            yield* writtenCatalogueReader.revision(question.id, question.revisionId),
          ).references,
        ).toMatchObject([{ currentEditionId: Option.none(), currentEditionLabel: Option.none() }])
      }),
    )

    it.effect('keeps the history of the paths of each question apart', () =>
      Effect.gen(function* () {
        const writtenCatalogueReader = yield* WrittenCatalogueReader
        const { actorId, documentId, published, withdrawn } = yield* threeStates

        yield* takeQuestionOffPaths({ id: published.id, documentId }, actorId)

        expect(
          (yield* writtenCatalogueReader.pathChanges(published.id, { limit })).data,
        ).toMatchObject([{ change: 'removed', actorName: Option.some('Edyta Redaktor') }])
        expect((yield* writtenCatalogueReader.pathChanges(withdrawn.id, { limit })).data).toEqual(
          [],
        )
      }),
    )
  })
})
