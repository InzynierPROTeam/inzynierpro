import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  appReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import {
  type WorkItemId,
  workEventAttached,
  workStatusInProgress,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import type {
  Submission,
  SubmissionReference,
} from '~backend/modules/submissions/domain/SubmissionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { workKinds } from '../domain/WorkItemRules.js'
import { IntakeRepository } from './IntakeRepository.js'
import { WorkRepository } from './WorkRepository.js'

export class WorkItemIntakeService extends Context.Service<
  WorkItemIntakeService,
  {
    readonly attach: (
      author: UserId,
      submission: Submission,
    ) => Effect.Effect<boolean, InfrastructureError>
  }
>()('api/modules/work-items/WorkItemIntakeService') {
  static readonly layer = Layer.effect(
    WorkItemIntakeService,
    Effect.gen(function* () {
      const intakeRepository = yield* IntakeRepository
      const workRepository = yield* WorkRepository

      const attachSource = Effect.fn('WorkItemIntakeService.attachSource')(function* (
        item: WorkItemId,
        source: SubmissionReference,
        author: UserId,
        path: Option.Option<QualificationPathId>,
      ) {
        yield* intakeRepository.addSource(item, source, path)
        yield* workRepository
          .record(Option.some(author), item, {
            kind: workEventAttached,
            sourceId: source.id,
            value: source.type,
          })
          .pipe(
            Effect.mapError(
              ({ cause }) => new InfrastructureError({ service: 'WorkItemIntakeService', cause }),
            ),
          )
      })

      return WorkItemIntakeService.of({
        attach: Effect.fn('WorkItemIntakeService.attach')(function* (author, submission) {
          if (submission.type === appReportSubmission) {
            const id = yield* intakeRepository.create(
              {
                kind: 'app_issue',
                priority: workKinds.app_issue.priority(submission.report.category),
              },
              Option.none(),
            )

            yield* attachSource(
              id,
              { type: submission.type, id: submission.report.id },
              author,
              Option.none(),
            )

            return false
          }

          if (submission.type === recalledQuestionSetSubmission) {
            const id = yield* intakeRepository.create(
              { kind: 'recalled_questions', priority: workKinds.recalled_questions.priority() },
              Option.none(),
            )

            yield* attachSource(
              id,
              { type: submission.type, id: submission.set.id },
              author,
              Option.some(submission.set.qualificationPathId),
            )

            return false
          }

          const { report } = submission
          const target = yield* intakeRepository.identity(report.target)
          yield* intakeRepository.lockIdentity(target)
          const previous = yield* intakeRepository.latest(target)

          const active = Option.filter(
            previous,
            item => item.status === workStatusOpen || item.status === workStatusInProgress,
          )

          const source = { type: submission.type, id: report.id }
          const path = Option.some(report.qualificationPathId)

          if (Option.isSome(active)) {
            yield* attachSource(active.value.id, source, author, path)

            return active.value.status === workStatusInProgress
          }

          const id = yield* intakeRepository.create(
            { kind: 'question_issue', priority: workKinds.question_issue.priority(report.kind) },
            Option.map(previous, item => item.id),
          )

          yield* intakeRepository.target(id, target)
          yield* attachSource(id, source, author, path)

          return false
        }),
      })
    }),
  )
}
