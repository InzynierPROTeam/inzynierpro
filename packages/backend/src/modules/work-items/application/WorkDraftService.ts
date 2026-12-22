import type { Uuid } from '@inzpro/domain/common/id'
import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  type WorkItemId,
  workEventDeveloped,
  workEventFix,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import type { StaffReadError } from '~backend/modules/staff/application/Errors.js'
import { StaffReader } from '~backend/modules/staff/application/StaffReader.js'

import { InvalidWorkChange } from '../domain/Errors.js'
import type { RecallSource } from '../domain/WorkDraftModel.js'
import type { WorkError } from './Errors.js'
import { WorkDraftRepository } from './WorkDraftRepository.js'

export class WorkDraftService extends Context.Service<
  WorkDraftService,
  {
    readonly linkCandidate: (
      actor: UserId,
      source: RecallSource,
      type: QuestionContentRevisionKind,
      questionId: Uuid,
    ) => Effect.Effect<void, WorkError | InvalidWorkChange>
    readonly linkFix: (
      actor: UserId,
      itemId: WorkItemId,
      type: QuestionContentRevisionKind,
      draft: { questionId: Uuid; revisionId: Uuid },
    ) => Effect.Effect<void, WorkError | InvalidWorkChange>
    readonly resolve: (
      actor: UserId,
      revisionId: Uuid,
    ) => Effect.Effect<Option.Option<WorkItemId>, WorkError | StaffReadError>
  }
>()('api/modules/work-items/WorkDraftService') {
  static readonly layer = Layer.effect(
    WorkDraftService,
    Effect.gen(function* () {
      const staffReader = yield* StaffReader
      const workDraftRepository = yield* WorkDraftRepository

      return WorkDraftService.of({
        linkCandidate: Effect.fn('WorkDraftService.linkCandidate')(
          function* (actor, source, type, questionId) {
            if (!(yield* workDraftRepository.lockCandidate(source))) {
              return yield* new InvalidWorkChange()
            }

            yield* workDraftRepository.touch(source.itemId)
            yield* workDraftRepository.record(actor, source.itemId, {
              kind: workEventDeveloped,
              sourceId: source.sourceId,
              position: source.position,
              value: type,
              relatedId: questionId,
            })
          },
        ),
        linkFix: Effect.fn('WorkDraftService.linkFix')(function* (actor, itemId, type, draft) {
          if (!(yield* workDraftRepository.lockIssueTarget(itemId, type, draft.questionId))) {
            return yield* new InvalidWorkChange()
          }

          yield* workDraftRepository.touch(itemId)
          yield* workDraftRepository.record(actor, itemId, {
            kind: workEventFix,
            value: type,
            relatedId: draft.revisionId,
          })
        }),
        resolve: Effect.fn('WorkDraftService.resolve')(function* (actor, revisionId) {
          const item = yield* workDraftRepository.resolveDraft(revisionId)

          if (Option.isNone(item)) {
            return Option.none()
          }

          return hasPermission(yield* staffReader.accessOf(actor), workItemsHandlePermission)
            ? item
            : Option.none()
        }),
      })
    }),
  )
}
