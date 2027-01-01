import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  contentEditPermission,
  contentPublishPermission,
  contentVerifyPermission,
  sourcesManagePermission,
  type UserAccess,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { inForceSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { substantiveChange } from '@inzpro/domain/modules/learning-content/question-revision'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { ClientVersion, EditorReply } from '@inzpro/domain/modules/submissions/submission'
import { workStatusDismissed, workStatusDone } from '@inzpro/domain/modules/work-items/work-item'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import {
  addExamDocument,
  examConfiguration,
  examRuntime,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { setStaffAccess, staffVisitor } from '~backend/testing/StaffVisitors.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as ConfirmReferenceCheckCommand from '../application/ConfirmReferenceCheckCommand.js'

const editorialAccess: UserAccess = {
  role: staffRole,
  permissions: [
    contentEditPermission,
    contentVerifyPermission,
    contentPublishPermission,
    sourcesManagePermission,
    workItemsHandlePermission,
  ],
}

const reasoning = 'The published answer remains correct.'

const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7())

const addEdition = Effect.fnUntraced(function* (
  documentId: ReferenceDocumentId,
  sections: ReadonlyArray<readonly [string, string]>,
) {
  const editionId = DocumentEditionId.make(yield* uuid)

  yield* SourceFixtures.createEdition({
    id: editionId,
    documentId,
    label: `Edition ${editionId}`,
    textKind: 'official_consolidated',
    effectiveFrom: DateTime.makeUnsafe('2025-01-01T00:00:00.000Z'),
    externalUrl: 'https://isap.sejm.gov.pl/',
    pdfAssetId: Option.none(),
    availability: 'full_content',
    downloadable: false,
    published: false,
  })

  for (const [index, [address, text]] of sections.entries()) {
    yield* SourceFixtures.saveSectionContent({
      editionId,
      address: DocumentSectionAddress.make(address),
      parentAddress: Option.none(),
      position: SectionPosition.make(index + 1),
      title: Option.none(),
      marker: Option.none(),
      status: inForceSection,
      content: Option.some(paragraphs(text)),
    })
  }

  return editionId
})

const editorialWorld = Effect.gen(function* () {
  const editor = yield* staffVisitor(editorialAccess)
  const pathId = yield* pathOf(examConfiguration)
  const documentId = yield* addExamDocument(pathId)

  const fromEditionId = yield* addEdition(documentId, [
    ['art:1', 'Earlier wording.'],
    ['art:2', 'Removed text.'],
    ['art:3', 'Relocated text.'],
  ])

  yield* SourceFixtures.publishEdition(fromEditionId)
  yield* SourceFixtures.makeCurrentEdition(documentId, fromEditionId)

  const citations = (
    addresses: ReadonlyArray<string>,
    isCritical: boolean,
    kind: 'direct_basis' | 'topic' | 'aid' = 'direct_basis',
  ) =>
    addresses.map(address => ({
      documentId,
      address: DocumentSectionAddress.make(address),
      page: null,
      kind,
      isCritical,
    }))

  const sourcesCheck = (addresses: ReadonlyArray<string>) => ({
    kind: 'sources' as const,
    references: addresses.map((_, index) => ({
      position: QuestionReferencePosition.make(index + 1),
      editionId: fromEditionId,
      reasoning: 'Checked source.',
    })),
  })

  const publishQuestion = Effect.fnUntraced(function* (
    addresses: ReadonlyArray<string>,
    kind: 'direct_basis' | 'topic' | 'aid' = 'direct_basis',
  ) {
    const isCritical = kind === 'direct_basis'

    const draft = yield* editor.client.WrittenDrafts.CreateWrittenQuestion({
      payload: {
        documentId,
        classification: Editors.classificationFor(pathId),
        ...Editors.writtenContent(`Pytanie ${addresses.join(' ')}`),
        references: citations(addresses, isCritical, kind),
      },
    })

    const params = { questionId: draft.questionId, revisionId: draft.revisionId }

    yield* editor.client.WrittenQuestionEditing.VerifyWrittenDraft({
      params,
      payload: {
        version: draft.version,
        verification: isCritical ? sourcesCheck(addresses) : Editors.expertCheck,
      },
    })
    yield* editor.client.WrittenDrafts.PublishWrittenDraft({
      params,
      payload: { version: draft.version, changeKind: null },
    })

    return draft
  })

  const nextEdition = Effect.gen(function* () {
    const toEditionId = yield* addEdition(documentId, [
      ['art:1', 'New wording.'],
      ['art:4', 'Relocated text.'],
    ])

    yield* SourceFixtures.recordSectionRelocation({
      fromEditionId,
      editionId: toEditionId,
      fromAddress: DocumentSectionAddress.make('art:3'),
      toAddress: DocumentSectionAddress.make('art:4'),
      reason: 'Moved to article 4.',
    })

    return toEditionId
  })

  const fixFromReport = Effect.fnUntraced(function* (
    question: Effect.Success<ReturnType<typeof publishQuestion>>,
    addresses: ReadonlyArray<string>,
  ) {
    const learner = yield* signedInVisitor

    const { qualificationPathId } = yield* learner.client.Preparation.CompleteOnboarding({
      payload: examConfiguration,
    })

    const reported = yield* learner.client.SubmissionIntake.ReportQuestion({
      params: { qualificationPathId },
      payload: {
        target: { kind: 'written_question', revisionId: question.revisionId },
        kind: 'language_error',
        comment: null,
        location: 'written_session',
        locationId: null,
        clientVersion: ClientVersion.make('web-test'),
      },
    })

    const reports = yield* editor.client.WorkItems.ListWorkItems({
      query: { sourceId: reported.id, limit: PageLimit.make(20) },
    })

    const params = { questionId: question.questionId }

    const draft = yield* editor.client.WrittenDrafts.OpenWrittenDraft({
      params,
      query: { workItemId: reports.data[0]!.id },
    })

    const revision = { ...params, revisionId: draft.revisionId }

    const saved = yield* editor.client.WrittenQuestionEditing.SaveWrittenDraft({
      params: revision,
      payload: {
        version: draft.version,
        ...Editors.writtenContent('Pytanie po poprawieniu literówki'),
        references: citations(addresses, true),
      },
    })

    yield* editor.client.WrittenQuestionEditing.VerifyWrittenDraft({
      params: revision,
      payload: { version: saved.version, verification: sourcesCheck(addresses) },
    })
    yield* editor.client.WrittenDrafts.PublishWrittenDraft({
      params: revision,
      payload: { version: saved.version, changeKind: substantiveChange },
    })

    return revision
  })

  const checksOf = Effect.fnUntraced(function* (questionId: WrittenQuestionId) {
    const { data } = yield* editor.client.WrittenCatalogue.ListWrittenWorkItems({
      params: { questionId },
      query: {},
    })

    return data.filter(item => item.kind === 'reference_check')
  })

  const checkOf = Effect.fnUntraced(function* (questionId: WrittenQuestionId) {
    const [check] = yield* checksOf(questionId)

    return { params: { id: check!.id } }
  })

  const statusOf = (questionId: WrittenQuestionId) =>
    Effect.map(checksOf(questionId), checks => checks.map(check => check.status))

  const reasonsOf = Effect.fnUntraced(function* (questionId: WrittenQuestionId) {
    const { params } = yield* checkOf(questionId)

    const history = yield* editor.client.WorkItems.ListWorkHistory({
      params,
      query: { limit: PageLimit.make(20) },
    })

    return history.data.flatMap(entry => (entry.reason === null ? [] : [entry.reason]))
  })

  const detailsOf = Effect.fnUntraced(function* (questionId: WrittenQuestionId) {
    return yield* editor.client.WorkReviews.GetReferenceCheck(yield* checkOf(questionId))
  })

  const analyze = (toEditionId: DocumentEditionId) =>
    editor.client.SourceEditorial.AnalyzeEditionImpact({
      payload: { fromEditionId, toEditionId },
    })

  const confirm = Effect.fnUntraced(function* (questionId: WrittenQuestionId) {
    return yield* editor.client.WorkReviews.ConfirmReferenceCheck({
      ...(yield* checkOf(questionId)),
      payload: { reasoning },
    })
  })

  const decide = Effect.fnUntraced(function* (
    questionId: WrittenQuestionId,
    address: string,
    after: string | null,
  ) {
    return yield* editor.client.WorkReviews.DecideNoReferenceImpact({
      ...(yield* checkOf(questionId)),
      payload: {
        fragment: {
          beforeAddress: DocumentSectionAddress.make(address),
          afterAddress: after === null ? null : DocumentSectionAddress.make(after),
        },
        reasoning,
      },
    })
  })

  return {
    editor,
    documentId,
    fromEditionId,
    publishQuestion,
    fixFromReport,
    nextEdition,
    checksOf,
    checkOf,
    statusOf,
    reasonsOf,
    detailsOf,
    analyze,
    confirm,
    decide,
  }
})

const tagOf = <A, E extends { readonly _tag: string }, R>(operation: Effect.Effect<A, E, R>) =>
  Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

const fragmentsOf = (details: {
  readonly fragments: ReadonlyArray<{
    readonly beforeAddress: string | null
    readonly afterAddress: string | null
  }>
}) =>
  details.fragments.map(({ beforeAddress, afterAddress }) => `${beforeAddress}->${afterAddress}`)

integration('reference checks of an edition pair', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('opens one check per question for changed, removed and moved units', () =>
      Effect.gen(function* () {
        const world = yield* editorialWorld
        const changed = yield* world.publishQuestion(['art:1'])
        const removed = yield* world.publishQuestion(['art:2'])
        const moved = yield* world.publishQuestion(['art:3'])
        const multiple = yield* world.publishQuestion(['art:1', 'art:2'])
        const topical = yield* world.publishQuestion(['art:1'], 'topic')
        const supporting = yield* world.publishQuestion(['art:1'], 'aid')
        const toEditionId = yield* world.nextEdition

        yield* Effect.all([world.analyze(toEditionId), world.analyze(toEditionId)], {
          concurrency: 'unbounded',
        })

        expect(yield* world.checksOf(topical.questionId)).toEqual([])
        expect(yield* world.checksOf(supporting.questionId)).toEqual([])

        for (const [question, fragments] of [
          [changed, ['art:1->art:1']],
          [removed, ['art:2->null']],
          [moved, ['art:3->art:4']],
          [multiple, ['art:1->art:1', 'art:2->null']],
        ] as const) {
          expect(yield* world.checksOf(question.questionId)).toHaveLength(1)

          const details = yield* world.detailsOf(question.questionId)

          expect(fragmentsOf(details)).toEqual(expect.arrayContaining([...fragments]))
          expect(details.fragments).toHaveLength(fragments.length)
        }
      }),
    )

    it.effect('confirms a check only once the new edition is published', () =>
      Effect.gen(function* () {
        const world = yield* editorialWorld
        const changed = yield* world.publishQuestion(['art:1'])
        const other = yield* world.publishQuestion(['art:2'])
        const toEditionId = yield* world.nextEdition

        yield* world.analyze(toEditionId)

        expect(yield* world.detailsOf(changed.questionId)).toMatchObject({ canResolve: false })
        expect(yield* tagOf(world.confirm(changed.questionId))).toBe('WorkConflict')

        yield* SourceFixtures.publishEdition(toEditionId)
        yield* world.confirm(changed.questionId)

        expect(yield* world.detailsOf(changed.questionId)).toMatchObject({
          verification: reasoning,
        })
        expect(yield* world.statusOf(changed.questionId)).toEqual([workStatusDone])
        expect(yield* world.reasonsOf(changed.questionId)).toEqual([reasoning])
        expect(yield* world.statusOf(other.questionId)).toEqual(['open'])
        expect(yield* tagOf(world.confirm(changed.questionId))).toBe('WorkConflict')

        const revisions = yield* world.editor.client.WrittenCatalogue.ListWrittenRevisions({
          params: { questionId: changed.questionId },
          query: {},
        })

        expect(revisions.data).toHaveLength(1)
      }),
    )

    it.effect('settles the checks whose every changed unit was decided as no impact', () =>
      Effect.gen(function* () {
        const world = yield* editorialWorld
        const changed = yield* world.publishQuestion(['art:1'])
        const removed = yield* world.publishQuestion(['art:2'])
        const multiple = yield* world.publishQuestion(['art:1', 'art:2'])
        const toEditionId = yield* world.nextEdition

        yield* world.analyze(toEditionId)
        yield* SourceFixtures.publishEdition(toEditionId)
        yield* world.decide(changed.questionId, 'art:1', 'art:1')

        expect(yield* world.statusOf(changed.questionId)).toEqual([workStatusDone])
        expect(yield* world.statusOf(multiple.questionId)).toEqual(['open'])
        expect(yield* world.statusOf(removed.questionId)).toEqual(['open'])
        expect(yield* tagOf(world.decide(multiple.questionId, 'art:1', 'art:1'))).toBe(
          'WorkConflict',
        )
        expect(yield* tagOf(world.decide(multiple.questionId, 'art:3', 'art:4'))).toBe(
          'WorkConflict',
        )

        yield* world.decide(multiple.questionId, 'art:2', null)

        expect(yield* world.statusOf(multiple.questionId)).toEqual([workStatusDone])
        expect(yield* world.statusOf(removed.questionId)).toEqual([workStatusDone])
      }),
    )

    it.effect('keeps a check open through a fix until an editor closes it', () =>
      Effect.gen(function* () {
        const world = yield* editorialWorld
        const moved = yield* world.publishQuestion(['art:3'])
        const toEditionId = yield* world.nextEdition

        yield* world.analyze(toEditionId)

        const check = yield* world.checkOf(moved.questionId)
        const { client } = world.editor
        const params = { questionId: moved.questionId }

        const draft = yield* client.WrittenDrafts.OpenWrittenDraft({
          params,
          query: { workItemId: check.params.id },
        })

        const revision = { ...params, revisionId: draft.revisionId }

        const saved = yield* client.WrittenQuestionEditing.SaveWrittenDraft({
          params: revision,
          payload: {
            version: draft.version,
            ...Editors.writtenContent('Fixed without the moved citation.'),
          },
        })

        yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
          params: revision,
          payload: { version: saved.version, verification: Editors.expertCheck },
        })
        yield* client.WrittenDrafts.PublishWrittenDraft({
          params: revision,
          payload: { version: saved.version, changeKind: substantiveChange },
        })

        expect(draft.revisionId).not.toBe(moved.revisionId)
        expect(yield* world.statusOf(moved.questionId)).toEqual(['open'])

        const close = (reply: string | null) =>
          client.WorkSubmissions.ChangeWorkStatus({
            ...check,
            payload: {
              status: workStatusDone,
              reply: reply === null ? null : EditorReply.make(reply),
              overrides: [],
            },
          })

        expect(yield* tagOf(close(null))).toBe('WorkConflict')

        yield* close('Cytowany fragment usunięty z odpowiedzi.')

        expect(yield* world.statusOf(moved.questionId)).toEqual([workStatusDone])
        expect(yield* world.reasonsOf(moved.questionId)).toEqual([
          'Cytowany fragment usunięty z odpowiedzi.',
        ])
      }),
    )

    it.effect('dismisses an outdated check after a fix from a report recorded on it', () =>
      Effect.gen(function* () {
        const world = yield* editorialWorld
        const moved = yield* world.publishQuestion(['art:3'])
        const toEditionId = yield* world.nextEdition

        yield* world.analyze(toEditionId)

        const check = yield* world.checkOf(moved.questionId)
        const fixed = yield* world.fixFromReport(moved, ['art:3'])

        yield* world.analyze(toEditionId)

        expect(yield* world.statusOf(moved.questionId)).toEqual(['open', workStatusDismissed])

        const dismissed = yield* world.editor.client.WorkItems.GetWorkItem(check)

        expect(dismissed.resolvingRevisionId).toBe(fixed.revisionId)
      }),
    )

    it.effect('closes by hand a check with a recorded fix and checks the revision anew', () =>
      Effect.gen(function* () {
        const world = yield* editorialWorld
        const moved = yield* world.publishQuestion(['art:3'])
        const toEditionId = yield* world.nextEdition

        yield* world.analyze(toEditionId)

        const check = yield* world.checkOf(moved.questionId)

        yield* world.fixFromReport(moved, ['art:3'])
        yield* world.editor.client.WorkSubmissions.ChangeWorkStatus({
          ...check,
          payload: {
            status: workStatusDone,
            reply: EditorReply.make('Poprawiona literówka nie zmienia odpowiedzi.'),
            overrides: [],
          },
        })
        yield* world.analyze(toEditionId)

        expect(yield* world.statusOf(moved.questionId)).toEqual(['open', workStatusDone])
      }),
    )

    it.effect('opens the checks when the new edition becomes current', () =>
      Effect.gen(function* () {
        const world = yield* editorialWorld
        const changed = yield* world.publishQuestion(['art:1'])
        const toEditionId = yield* world.nextEdition

        yield* SourceFixtures.publishEdition(toEditionId)
        yield* world.editor.client.SourceEditorial.SetCurrentEdition({
          params: { editionId: toEditionId },
        })
        yield* world.editor.client.SourceEditorial.SetCurrentEdition({
          params: { editionId: toEditionId },
        })

        expect(yield* world.statusOf(changed.questionId)).toEqual(['open'])
      }),
    )

    it.effect('confirms nothing for an editor whose access is revoked while it waits', () =>
      Effect.gen(function* () {
        const world = yield* editorialWorld
        const changed = yield* world.publishQuestion(['art:1'])
        const toEditionId = yield* world.nextEdition

        yield* world.analyze(toEditionId)
        yield* SourceFixtures.publishEdition(toEditionId)

        const check = yield* world.checkOf(changed.questionId)

        const [, refused] = yield* overlap(
          setStaffAccess(world.editor.userId, {
            role: staffRole,
            permissions: [workItemsHandlePermission],
          }),
          tagOf(
            ConfirmReferenceCheckCommand.execute({
              actorId: world.editor.userId,
              itemId: check.params.id,
              reasoning,
            }),
          ),
        )

        expect(refused).toBe('StaffPermissionMissing')

        yield* setStaffAccess(world.editor.userId, editorialAccess)
        expect(yield* world.statusOf(changed.questionId)).toEqual(['open'])
      }),
    )
  })
})
