import { expect } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { SecureRandom } from 'effect/crypto'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import {
  addExamDocument,
  addExamQuestion,
  archiveExamPath,
  examRuntime,
  pathOf,
  publishExamRevision,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import {
  addOralExamCategory,
  addOralExamQuestion,
  oralExamConfiguration,
  otherOralExamConfiguration,
  publishOralExamRevision,
  withdrawOralExamQuestion,
} from '~backend/testing/OralExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { collectPathUpdate } from '../application/PathMaterialUpdate.js'
import * as RunMaterialUpdatesCommand from '../application/RunMaterialUpdatesCommand.js'
import { MaterialUpdateRunId } from '../domain/MaterialUpdate.js'

const limit = PageLimit.make(2)

const newRunId = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => MaterialUpdateRunId.make(id)),
)

const collect = Effect.fnUntraced(function* (pathId: QualificationPathId) {
  const transaction = yield* Transaction

  yield* transaction.run(collectPathUpdate(pathId, yield* newRunId))
})

const learnerWith = (
  accessScope: 'written' | 'both',
  configuration: typeof oralExamConfiguration = oralExamConfiguration,
) => Learners.onboardedLearner({ ...configuration, accessScope })

type Learner = Effect.Success<ReturnType<typeof learnerWith>>

const pathWithMaterial = Effect.fnUntraced(function* (
  configuration: typeof oralExamConfiguration = oralExamConfiguration,
) {
  const pathId = yield* pathOf(configuration)
  const documentId = yield* addExamDocument(pathId)

  const [updated, retouched, withdrawn] = yield* Effect.all([
    addExamQuestion(pathId, documentId),
    addExamQuestion(pathId, documentId),
    addExamQuestion(pathId, documentId),
  ])

  const oral = yield* addOralExamQuestion(pathId, yield* addOralExamCategory(), 1)

  yield* collect(pathId)

  return { pathId, documentId, updated, retouched, withdrawn, oral }
})

const noticesOf = Effect.fnUntraced(function* ({ client }: Learner, pathId: QualificationPathId) {
  const { data } = yield* client.Notifications.GetNotifications({ query: {} })

  return data.flatMap(notification =>
    notification.kind === 'material_update' &&
    notification.materialUpdate.qualificationPathId === pathId
      ? [notification]
      : [],
  )
})

const listed = (pathId: QualificationPathId, materialUpdateId: MaterialUpdateId) => ({
  params: { qualificationPathId: pathId, materialUpdateId },
})

const writtenChangesOf = Effect.fnUntraced(function* (
  { client }: Learner,
  pathId: QualificationPathId,
  materialUpdateId: MaterialUpdateId,
) {
  let page = yield* client.MaterialUpdates.GetChangedWrittenQuestions({
    ...listed(pathId, materialUpdateId),
    query: { limit },
  })

  const found = [...page.data]

  while (page.meta.hasMore) {
    page = yield* client.MaterialUpdates.GetChangedWrittenQuestions({
      ...listed(pathId, materialUpdateId),
      query: { limit, cursor: page.meta.nextCursor },
    })
    found.push(...page.data)
  }

  return found
})

const oralChangesOf = (
  { client }: Learner,
  pathId: QualificationPathId,
  materialUpdateId: MaterialUpdateId,
) =>
  client.MaterialUpdates.GetChangedOralQuestions({
    ...listed(pathId, materialUpdateId),
    query: {},
  })

const tagOf = <A, E extends { readonly _tag: string }, R>(operation: Effect.Effect<A, E, R>) =>
  Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

integration('material updates of a path', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('a publication batch announces substantive fixes and skips cosmetic changes', () =>
      Effect.gen(function* () {
        const { pathId, documentId, updated, retouched } = yield* pathWithMaterial()
        const learner = yield* learnerWith('both')
        const { client } = yield* Editors.editor

        const open = Effect.fnUntraced(function* (questionId: typeof updated.id) {
          const opened = yield* client.WrittenDrafts.OpenWrittenDraft({
            params: { questionId },
            query: {},
          })

          const draft = yield* client.WrittenQuestionEditing.SaveWrittenDraft({
            params: opened,
            payload: {
              version: opened.version,
              ...Editors.writtenContent('Aktualizacja'),
              classification: Editors.classificationFor(pathId),
            },
          })

          yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
            params: draft,
            payload: { version: draft.version, verification: Editors.expertCheck },
          })

          return draft
        })

        const first = yield* open(updated.id)
        const second = yield* open(retouched.id)
        const { data } = yield* client.PublicationBatches.ListPublicationBatches({ query: {} })
        expect(data.find(group => group.groupId === documentId)).toMatchObject({
          fresh: 0,
          fixes: 2,
          drafts: [{ suggestion: 'cosmetic' }, { suggestion: 'cosmetic' }],
        })
        yield* client.PublicationBatches.PublishBatch({
          payload: {
            kind: 'written',
            groupId: documentId,
            drafts: [
              { ...first, changeKind: 'substantive' },
              { ...second, changeKind: 'cosmetic' },
            ],
          },
        })
        yield* collect(pathId)
        const [notice] = yield* noticesOf(learner, pathId)
        expect(yield* writtenChangesOf(learner, pathId, notice!.materialUpdate.id)).toMatchObject([
          { questionId: updated.id, change: 'updated' },
        ])
      }),
    )

    it.effect('sends one grouped notice of substantive, new and withdrawn questions', () =>
      Effect.gen(function* () {
        const content = yield* pathWithMaterial()
        const { pathId, documentId, updated, retouched, withdrawn, oral } = content
        const learner = yield* learnerWith('both')

        yield* publishExamRevision(updated.id, 'substantive')
        yield* publishExamRevision(retouched.id, 'cosmetic')
        yield* withdrawExamQuestion(withdrawn.revisionId)

        const added = yield* addExamQuestion(pathId, documentId)

        yield* publishOralExamRevision(oral.id)
        yield* collect(pathId)

        const [notice, ...others] = yield* noticesOf(learner, pathId)
        const updateId = notice!.materialUpdate.id
        const written = yield* writtenChangesOf(learner, pathId, updateId)
        const spoken = yield* oralChangesOf(learner, pathId, updateId)

        expect(others).toEqual([])
        expect(written).toHaveLength(3)
        expect(written).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ questionId: updated.id, change: 'updated' }),
            expect.objectContaining({ questionId: added.id, change: 'new' }),
            expect.objectContaining({
              questionId: withdrawn.id,
              change: 'withdrawn',
              isWithdrawn: true,
            }),
          ]),
        )
        expect(spoken.data).toMatchObject([
          { questionId: oral.id, change: 'updated', isWithdrawn: false },
        ])
        expect(notice!.materialUpdate).toMatchObject({
          updatedQuestionCount: 2,
          newQuestionCount: 1,
          withdrawnQuestionCount: 1,
        })
      }),
    )

    it.effect('sends no notice when only a superseded revision is withdrawn', () =>
      Effect.gen(function* () {
        const { pathId, updated, oral } = yield* pathWithMaterial()
        const learner = yield* learnerWith('both')

        yield* publishExamRevision(updated.id, 'substantive')
        yield* publishOralExamRevision(oral.id)
        yield* collect(pathId)
        yield* withdrawExamQuestion(updated.revisionId)
        yield* withdrawOralExamQuestion(oral.revisionId)
        yield* collect(pathId)

        expect(yield* noticesOf(learner, pathId)).toHaveLength(1)
      }),
    )

    it.effect('counts and lists only the exam part the learner prepares for', () =>
      Effect.gen(function* () {
        const { pathId, updated, oral } = yield* pathWithMaterial()
        const learner = yield* learnerWith('written')

        yield* publishExamRevision(updated.id, 'substantive')
        yield* publishOralExamRevision(oral.id)
        yield* collect(pathId)

        const [notice] = yield* noticesOf(learner, pathId)

        expect(notice!.materialUpdate).toMatchObject({ updatedQuestionCount: 1 })
        expect(yield* tagOf(oralChangesOf(learner, pathId, notice!.materialUpdate.id))).toBe(
          'PathAccessDenied',
        )
      }),
    )

    it.effect('reports a change once when the runs of two days meet', () =>
      Effect.gen(function* () {
        const { pathId, updated } = yield* pathWithMaterial()
        const learner = yield* learnerWith('both')

        yield* publishExamRevision(updated.id, 'substantive')
        yield* overlap(collectPathUpdate(pathId, yield* newRunId), collect(pathId))

        expect(yield* noticesOf(learner, pathId)).toHaveLength(1)
      }),
    )

    it.effect('reports each change once, also when a run repeats at the same time', () =>
      Effect.gen(function* () {
        const { pathId, updated, retouched } = yield* pathWithMaterial()
        const learner = yield* learnerWith('both')
        const run = collectPathUpdate(pathId, yield* newRunId)
        const transaction = yield* Transaction

        yield* publishExamRevision(updated.id, 'substantive')
        yield* overlap(run, transaction.run(run))
        yield* transaction.run(run)

        expect(yield* noticesOf(learner, pathId)).toHaveLength(1)

        yield* publishExamRevision(retouched.id, 'substantive')
        yield* collect(pathId)

        const notices = yield* noticesOf(learner, pathId)

        const changes = yield* Effect.forEach(notices, notice =>
          writtenChangesOf(learner, pathId, notice.materialUpdate.id),
        )

        const reported = changes.map(found => found.map(change => change.questionId))

        expect(reported).toHaveLength(2)
        expect(reported).toEqual(expect.arrayContaining([[updated.id], [retouched.id]]))
      }),
    )

    it.effect('notifies nobody whose assignment is archived', () =>
      Effect.gen(function* () {
        const { pathId, updated } = yield* pathWithMaterial()
        const learner = yield* learnerWith('both')

        yield* archiveExamPath(learner.userId, pathId)
        yield* publishExamRevision(updated.id, 'substantive')
        yield* collect(pathId)

        expect(yield* noticesOf(learner, pathId)).toEqual([])
      }),
    )

    it.effect('keeps the changes of a path to the learners of that path', () =>
      Effect.gen(function* () {
        const mine = yield* pathWithMaterial()
        const other = yield* pathWithMaterial(otherOralExamConfiguration)
        const learner = yield* learnerWith('both')
        const otherLearner = yield* learnerWith('both', otherOralExamConfiguration)

        yield* publishExamRevision(mine.updated.id, 'substantive')
        yield* publishExamRevision(other.updated.id, 'substantive')
        yield* collect(mine.pathId)
        yield* collect(other.pathId)

        const [theirs] = yield* noticesOf(otherLearner, other.pathId)
        const theirId = theirs!.materialUpdate.id

        const unknown = MaterialUpdateId.make(
          Uuid.make(yield* SecureRandom.SecureRandom.use(random => random.uuidV7())),
        )

        expect(yield* noticesOf(learner, other.pathId)).toEqual([])
        expect(yield* noticesOf(learner, mine.pathId)).toHaveLength(1)
        expect(yield* tagOf(writtenChangesOf(learner, mine.pathId, theirId))).toBe(
          'MaterialUpdateNotFound',
        )
        expect(yield* tagOf(writtenChangesOf(learner, mine.pathId, unknown))).toBe(
          'MaterialUpdateNotFound',
        )
        expect(yield* tagOf(writtenChangesOf(learner, other.pathId, theirId))).toBe(
          'PathAccessDenied',
        )
      }),
    )

    it.effect('collects every path in one run', () =>
      Effect.gen(function* () {
        const mine = yield* pathWithMaterial()
        const other = yield* pathWithMaterial(otherOralExamConfiguration)
        const learner = yield* learnerWith('both')
        const otherLearner = yield* learnerWith('both', otherOralExamConfiguration)

        yield* publishExamRevision(mine.updated.id, 'substantive')
        yield* publishExamRevision(other.updated.id, 'substantive')

        const runId = yield* newRunId

        yield* RunMaterialUpdatesCommand.execute(runId)
        yield* RunMaterialUpdatesCommand.execute(runId)

        expect(yield* noticesOf(learner, mine.pathId)).toHaveLength(1)
        expect(yield* noticesOf(otherLearner, other.pathId)).toHaveLength(1)
      }),
    )
  })
})
