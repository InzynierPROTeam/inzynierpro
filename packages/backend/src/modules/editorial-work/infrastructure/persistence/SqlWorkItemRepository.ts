import { rejectedCandidate } from '@inzpro/domain/modules/candidates/candidate'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { SearchIndex } from '~backend/modules/search/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemRepository } from '../../application/ports/WorkItemRepository.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import { makeCandidateStatements } from './CandidateStatements.js'
import { makeWorkItemWriteStatements } from './WorkItemWriteStatements.js'

export const layer = Layer.effect(
  WorkItemRepository,
  Effect.gen(function* () {
    const searchIndex = yield* SearchIndex
    const sql = yield* SqlClient.SqlClient
    const statements = makeWorkItemWriteStatements(sql)
    const candidateStatements = makeCandidateStatements(sql)

    const persist = WorkItemEvent.$match({
      Assigned: ({ itemId, assigneeId }) => statements.changeAssignee({ id: itemId, assigneeId }),
      Prioritized: ({ itemId, priority }) => statements.changePriority({ id: itemId, priority }),
      StatusChanged: ({ itemId, status }) => statements.changeStatus({ id: itemId, status }),
      SourceAttached: ({ itemId, source, pathId }) =>
        statements.addSource({
          itemId,
          type: source.type,
          sourceId: source.id,
          pathId,
          questionType: Option.map(source.question, question => question.type),
          questionId: Option.map(source.question, question => question.targetId),
        }),
      SourceDetached: ({ itemId, sourceId }) =>
        statements
          .keepDetachedSource({ itemId, sourceId })
          .pipe(Effect.andThen(statements.deleteSource({ itemId, sourceId }))),
      SourceMoved: ({ itemId, toItemId, source }) =>
        statements.moveSource({ itemId, toItemId, sourceId: source.id }),
      Merged: ({ itemId, toItemId }) =>
        statements
          .markMerged({ id: itemId, into: toItemId })
          .pipe(
            Effect.andThen(statements.copyFixes({ from: itemId, to: toItemId })),
            Effect.andThen(statements.moveUnattachedSources({ from: itemId, to: toItemId })),
          ),
      TargetAdded: ({ itemId, target }) => statements.addTarget({ itemId, ...target }),
      RecallAssessed: ({ sourceId, position, assessment, questionId }) =>
        statements.saveAssessment({ sourceId, position, assessment, questionId }),
      FixLinked: ({ itemId, revisionId, at }) =>
        statements.saveFix({ itemId, revisionId, linkedAt: Option.some(at) }),
      FixPublished: ({ itemId, revisionId, at }) =>
        statements
          .publishFix({ itemId, revisionId, linkedAt: Option.none(), publishedAt: Option.some(at) })
          .pipe(Effect.andThen(statements.touchItem(itemId))),
      NoteAdded: () => Effect.void,
      TextRedacted: () => Effect.void,
      TextRestored: () => Effect.void,
      QuestionDeveloped: () => Effect.void,
    })

    return WorkItemRepository.of({
      lockTargetsOf: Effect.fn('EditorialWork.SqlWorkItemRepository.lockTargetsOf')(function* (id) {
        yield* statements.lockTargetsOf(id)
      }, InfrastructureError.wrap('WorkItemRepository')),
      lockTarget: Effect.fn('EditorialWork.SqlWorkItemRepository.lockTarget')(function* (targetId) {
        yield* statements.lockTarget(targetId)
      }, InfrastructureError.wrap('WorkItemRepository')),
      lock: Effect.fn('EditorialWork.SqlWorkItemRepository.lock')(function* (id) {
        const item = yield* statements.lockItem(id)

        if (Option.isNone(item)) {
          return Option.none()
        }

        const targets = yield* statements.findTargets(id)
        const sources = yield* statements.findSources(id)
        const unattached = yield* statements.findUnattachedSources(id)
        const candidates = yield* statements.findCandidates(id)
        const publishedFix = yield* statements.findPublishedFix(id)
        const successors = yield* statements.findActiveSuccessor(id)

        return Option.some({
          ...item.value,
          targets,
          sources: sources.map(source => ({
            type: source.type,
            id: source.sourceId,
            question: Option.all({ type: source.questionType, targetId: source.questionId }),
          })),
          unattached: unattached.map(source => ({ type: source.type, id: source.sourceId })),
          candidates,
          hasPublishedFix: publishedFix.length > 0,
          hasPublishedOwnFix: publishedFix.some(fix => Option.isSome(fix.linkedAt)),
          hasActiveSuccessor: successors.length > 0,
        })
      }, InfrastructureError.wrap('WorkItemRepository')),
      lockLatestIssue: Effect.fn('EditorialWork.SqlWorkItemRepository.lockLatestIssue')(function* (
        questionId,
      ) {
        return yield* statements.lockLatestIssue(questionId)
      }, InfrastructureError.wrap('WorkItemRepository')),
      findFixLinks: Effect.fn('EditorialWork.SqlWorkItemRepository.findFixLinks')(function* (
        revisionId,
      ) {
        return (yield* statements.findFixLinks(revisionId)).map(row => row.id)
      }, InfrastructureError.wrap('WorkItemRepository')),
      lockTargetsOfQuestion: Effect.fn('EditorialWork.SqlWorkItemRepository.lockTargetsOfQuestion')(
        function* (questionId) {
          yield* statements.lockTargetsOfQuestion(questionId)
        },
        InfrastructureError.wrap('WorkItemRepository'),
      ),
      findActiveItemsAbout: Effect.fn('EditorialWork.SqlWorkItemRepository.findActiveItemsAbout')(
        function* (questionId) {
          return (yield* statements.findActiveItemsAbout(questionId)).map(row => row.id)
        },
        InfrastructureError.wrap('WorkItemRepository'),
      ),
      lockEditionReviews: Effect.fn('EditorialWork.SqlWorkItemRepository.lockEditionReviews')(
        function* (editionId) {
          return (yield* statements.lockEditionReviews(editionId)).map(row => row.id)
        },
        InfrastructureError.wrap('WorkItemRepository'),
      ),
      lockSyllabusReviews: Effect.fn('EditorialWork.SqlWorkItemRepository.lockSyllabusReviews')(
        function* (editionId) {
          return (yield* statements.lockSyllabusReviews(editionId)).map(row => row.id)
        },
        InfrastructureError.wrap('WorkItemRepository'),
      ),
      hasBuildReview: Effect.fn('EditorialWork.SqlWorkItemRepository.hasBuildReview')(function* (
        buildId,
      ) {
        return (yield* statements.findBuildReview(buildId)).length > 0
      }, InfrastructureError.wrap('WorkItemRepository')),
      create: Effect.fn('EditorialWork.SqlWorkItemRepository.create')(function* (item) {
        return (yield* statements.addItem(item)).id
      }, InfrastructureError.wrap('WorkItemRepository')),
      addCheckedSources: Effect.fn('EditorialWork.SqlWorkItemRepository.addCheckedSources')(
        function* (itemId, sources) {
          yield* statements.addUnattachedSources(
            Arr.map(sources, ({ type, id, pathId }) => ({ itemId, type, sourceId: id, pathId })),
          )
        },
        InfrastructureError.wrap('WorkItemRepository'),
      ),
      addBuildSource: Effect.fn('EditorialWork.SqlWorkItemRepository.addBuildSource')(function* (
        itemId,
        buildId,
      ) {
        yield* statements.addBuildSource({ itemId, sourceId: buildId })
      }, InfrastructureError.wrap('WorkItemRepository')),
      recordRecall: Effect.fn('EditorialWork.SqlWorkItemRepository.recordRecall')(function* (
        actorId,
        candidateId,
        { status, note, reason },
      ) {
        yield* candidateStatements.event({ candidateId, actorId, status, note, reason })
      }, InfrastructureError.wrap('WorkItemRepository')),
      applyRecall: Effect.fn('EditorialWork.SqlWorkItemRepository.applyRecall')(function* (
        event,
        change,
      ) {
        const { itemId, sourceId, position } = event
        const source = { sourceId, position }

        if (change.status === rejectedCandidate) {
          const rejected = yield* statements.rejectRecall({
            ...source,
            status: change.status,
            from: change.from,
          })

          if (Option.isSome(rejected)) {
            yield* searchIndex.candidate(rejected.value.id)
          }

          return { relatedId: event.questionId, changedId: Option.map(rejected, row => row.id) }
        }

        const { kind, label, question, ...metadata } = event.recall

        const batch = yield* statements.ensureRecallBatch({
          origin: change.origin,
          label,
          recalledSetId: Option.some(sourceId),
        })

        const added = yield* statements.addRecall({
          origin: change.origin,
          batchId: batch.id,
          recalledPosition: Option.some(position),
          kind,
          question,
          metadata,
        })

        const { id } = Option.isSome(added) ? added.value : yield* statements.findRecall(source)

        if (Option.isSome(added)) {
          yield* searchIndex.candidate(id)
        }

        yield* statements.linkRecall({ candidateId: id, targetId: itemId, targetType: 'work_item' })

        return { relatedId: Option.some(id), changedId: Option.map(added, row => row.id) }
      }, InfrastructureError.wrap('WorkItemRepository')),
      save: Effect.fn('EditorialWork.SqlWorkItemRepository.save')(function* (events) {
        yield* Effect.forEach(events, persist, { discard: true })
      }, InfrastructureError.wrap('WorkItemRepository')),
      addHistoryEvents: Effect.fn('EditorialWork.SqlWorkItemRepository.addHistoryEvents')(
        function* (actorId, entries) {
          for (const entry of entries) {
            yield* statements.touchItem(entry.itemId)
            yield* statements.addEvent({ ...entry, actorId })
          }
        },
        InfrastructureError.wrap('WorkItemRepository'),
      ),
    })
  }),
)
