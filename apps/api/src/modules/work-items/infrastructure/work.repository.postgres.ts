import { workEventAssessment } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { toWorkError } from '../application/errors.js'
import { WorkRepository } from '../application/work.repository.js'
import { makeIntakeStatements } from './intake.statements.postgres.js'
import { makeWorkStatements } from './work.statements.postgres.js'

export const layer = Layer.effect(
  WorkRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeWorkStatements(sql)

    const intake = makeIntakeStatements(sql)

    return WorkRepository.of({
      lockUnreviewedBuild: Effect.fn('WorkRepository.lockUnreviewedBuild')(type =>
        statements.lockUnreviewedBuild(type).pipe(toWorkError),
      ),
      hasBuildReview: Effect.fn('WorkRepository.hasBuildReview')((type, buildId) =>
        statements.findBuildReview({ type, buildId }).pipe(Effect.map(Option.isSome), toWorkError),
      ),
      createReview: Effect.fn('WorkRepository.createReview')(input =>
        statements.addReview(input).pipe(
          Effect.map(row => row.id),
          toWorkError,
        ),
      ),
      addReviewTarget: Effect.fn('WorkRepository.addReviewTarget')((itemId, type, targetId) =>
        intake.addTarget({ itemId, type, targetId }).pipe(toWorkError),
      ),
      addReviewSource: Effect.fn('WorkRepository.addReviewSource')((itemId, type, sourceId) =>
        intake.addSource({ itemId, type, sourceId, pathId: Option.none() }).pipe(toWorkError),
      ),
      lockEditionReviews: Effect.fn('WorkRepository.lockEditionReviews')(
        (editionId, kind, type, statuses) =>
          statements.lockEditionReviews({ editionId, kind, type, statuses }).pipe(
            Effect.map(rows => rows.map(row => row.id)),
            toWorkError,
          ),
      ),
      create: Effect.fn('WorkRepository.create')(task =>
        statements.addTask(task).pipe(
          Effect.map(({ id }) => id),
          toWorkError,
        ),
      ),
      target: Effect.fn('WorkRepository.target')((id, type, targetId) =>
        statements.addCurrentTarget({ itemId: id, type, targetId }).pipe(
          Effect.map(rows => rows.length === 1),
          toWorkError,
        ),
      ),
      move: Effect.fn('WorkRepository.move')((from, to, source) =>
        statements
          .moveSource({ itemId: from, targetItemId: to, sourceId: source.id, type: source.type })
          .pipe(toWorkError),
      ),
      merge: Effect.fn('WorkRepository.merge')(function* (from, to, status) {
        yield* statements.copyTargets({ from, to })
        yield* statements.markMerged({ from, to, status })
      }, toWorkError),
      detach: Effect.fn('WorkRepository.detach')((id, source) =>
        statements
          .deleteSource({ itemId: id, sourceId: source.id, type: source.type })
          .pipe(toWorkError),
      ),
      assess: Effect.fn('WorkRepository.assess')(evaluation =>
        statements.assessRecalledQuestion(evaluation).pipe(
          Effect.map(rows => rows.length === 1),
          toWorkError,
        ),
      ),
      lockIdentities: Effect.fn('WorkRepository.lockIdentities')(id =>
        statements.lockTargetIdentities(id).pipe(toWorkError),
      ),
      hasActiveSuccessor: Effect.fn('WorkRepository.hasActiveSuccessor')(id =>
        statements.findActiveSuccessor(id).pipe(Effect.map(Option.isSome), toWorkError),
      ),
      lock: Effect.fn('WorkRepository.lock')(function* (id) {
        const item = yield* statements.lockItem(id)
        const sources = yield* statements.findSources(id)
        const targets = yield* statements.findTargetTypes(id)

        return Option.map(item, row => ({
          ...row,
          sources,
          targetTypes: targets.map(target => target.type),
        }))
      }, toWorkError),
      record: Effect.fn('WorkRepository.record')(function* (actor, id, event) {
        const { kind, value, sourceId, relatedId, position, assigneeId = Option.none() } = event

        yield* statements.touchItem(id)
        yield* statements.addEvent({
          itemId: id,
          actorId: actor,
          kind,
          value: Option.fromUndefinedOr(value),
          sourceId: Option.fromUndefinedOr(sourceId),
          relatedId:
            event.kind === workEventAssessment
              ? event.questionId
              : Option.fromUndefinedOr(relatedId),
          position: Option.fromUndefinedOr(position),
          assigneeId,
        })
      }, toWorkError),
      assign: Effect.fn('WorkRepository.assign')((id, assigneeId) =>
        statements.changeAssignee({ id, assigneeId }).pipe(toWorkError),
      ),
      prioritize: Effect.fn('WorkRepository.prioritize')((id, priority) =>
        statements.changePriority({ id, priority }).pipe(toWorkError),
      ),
      transition: Effect.fn('WorkRepository.transition')((id, status) =>
        statements.changeStatus({ id, status }).pipe(toWorkError),
      ),
    })
  }),
)
