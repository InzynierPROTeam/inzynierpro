import { workEventDeveloped } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkDraftRepository } from '../application/WorkDraftRepository.js'
import { makeWorkDraftStatements } from './WorkDraftStatements.js'
import { makeWorkStatements } from './WorkStatements.js'

export const layer = Layer.effect(
  WorkDraftRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeWorkDraftStatements(sql)
    const work = makeWorkStatements(sql)

    return WorkDraftRepository.of({
      lockCandidate: Effect.fn('WorkDraftRepository.lockCandidate')(source =>
        statements
          .lockCandidate(source)
          .pipe(Effect.map(Option.isSome), InfrastructureError.wrap('WorkDraftRepository')),
      ),
      lockIssueTarget: Effect.fn('WorkDraftRepository.lockIssueTarget')((itemId, type, targetId) =>
        statements
          .lockIssueTarget({ itemId, type, targetId })
          .pipe(Effect.map(Option.isSome), InfrastructureError.wrap('WorkDraftRepository')),
      ),
      resolveDraft: Effect.fn('WorkDraftRepository.resolveDraft')(revisionId =>
        statements
          .resolveDraft(revisionId)
          .pipe(
            Effect.map(Option.map(row => row.id)),
            InfrastructureError.wrap('WorkDraftRepository'),
          ),
      ),
      touch: Effect.fn('WorkDraftRepository.touch')(itemId =>
        work.touchItem(itemId).pipe(InfrastructureError.wrap('WorkDraftRepository')),
      ),
      record: Effect.fn('WorkDraftRepository.record')(function* (actor, itemId, event) {
        yield* work.addEvent({
          itemId,
          actorId: Option.some(actor),
          kind: event.kind,
          value: Option.some(event.value),
          relatedId: Option.some(event.relatedId),
          assigneeId: Option.none(),
          sourceId: event.kind === workEventDeveloped ? Option.some(event.sourceId) : Option.none(),
          position: event.kind === workEventDeveloped ? Option.some(event.position) : Option.none(),
        })
      }, InfrastructureError.wrap('WorkDraftRepository')),
    })
  }),
)
