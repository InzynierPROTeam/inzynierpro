import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { AppReportCategory } from '@inzpro/domain/modules/submissions/app-report'
import type { QuestionReportKind } from '@inzpro/domain/modules/submissions/question-report'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import {
  type WorkItemId,
  type WorkKind,
  type WorkPriority,
  workKindAppIssue,
  workKindPersonalDataCheck,
  workKindQuestionIssue,
  workKindRecalledQuestions,
  workStatusInProgress,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Context, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AttachedSource, CheckedSource } from '../../domain/WorkItem.js'
import { WorkItemCommand } from '../../domain/WorkItemDecider.js'
import { isActiveWork, workKinds } from '../../domain/WorkItemKinds.js'
import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from '../WorkItems.js'

type QuestionReportIntake = {
  readonly authorId: UserId
  readonly reportId: Uuid
  readonly reportKind: QuestionReportKind
  readonly questionType: QuestionContentRevisionKind
  readonly questionId: Uuid
  readonly pathId: QualificationPathId
}

export class WorkIntake extends Context.Service<
  WorkIntake,
  {
    readonly lockQuestionIssue: (
      questionId: Uuid,
    ) => Effect.Effect<{ readonly isInReview: boolean }, InfrastructureError>
    readonly attachQuestionReport: (
      report: QuestionReportIntake,
    ) => Effect.Effect<void, InfrastructureError>
    readonly openRecalledQuestions: (
      authorId: UserId,
      setId: Uuid,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly openAppIssue: (
      authorId: UserId,
      reportId: Uuid,
      category: AppReportCategory,
    ) => Effect.Effect<void, InfrastructureError>
    readonly openPersonalDataCheck: (
      sources: ReadonlyArray<CheckedSource>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/WorkIntake') {
  static readonly layer = Layer.effect(
    WorkIntake,
    Effect.gen(function* () {
      const workItemRepository = yield* WorkItemRepository
      const workItems = yield* WorkItems

      const open = (
        kind: WorkKind,
        priority: WorkPriority,
        previousId: Option.Option<WorkItemId>,
        questionId: Option.Option<Uuid>,
      ) =>
        workItemRepository.create({
          kind,
          title: Option.none(),
          description: '',
          priority,
          status: workStatusOpen,
          previousId,
          questionId,
        })

      const attach = Effect.fnUntraced(
        function* (
          id: WorkItemId,
          authorId: UserId,
          source: AttachedSource,
          pathId: Option.Option<QualificationPathId>,
        ) {
          const item = yield* workItemRepository.lock(id)

          if (Option.isNone(item)) {
            return yield* new WorkItemNotFound()
          }

          yield* workItems.apply(
            Option.some(authorId),
            item.value,
            WorkItemCommand.AttachSource({ source, pathId }),
          )
        },
        Effect.catchTags({
          WorkItemNotFound: cause =>
            Effect.fail(new InfrastructureError({ service: 'WorkIntake', cause })),
          WorkChangeRefused: cause =>
            Effect.fail(new InfrastructureError({ service: 'WorkIntake', cause })),
        }),
      )

      const lockLatestIssue = Effect.fnUntraced(function* (questionId: Uuid) {
        yield* workItemRepository.lockTarget(questionId)

        return yield* workItemRepository.lockLatestIssue(questionId)
      })

      return WorkIntake.of({
        lockQuestionIssue: Effect.fn('EditorialWork.WorkIntake.lockQuestionIssue')(
          function* (questionId) {
            const latest = yield* lockLatestIssue(questionId)

            return {
              isInReview: Option.exists(latest, issue => issue.status === workStatusInProgress),
            }
          },
        ),
        attachQuestionReport: Effect.fn('EditorialWork.WorkIntake.attachQuestionReport')(
          function* (report) {
            const { authorId, reportId, reportKind, questionType, questionId, pathId } = report

            const latest = yield* lockLatestIssue(questionId)
            const active = Option.filter(latest, issue => isActiveWork(issue.status))

            const source: AttachedSource = {
              type: questionReportSubmission,
              id: reportId,
              question: Option.some({ type: questionType, targetId: questionId }),
            }

            const id = Option.isSome(active)
              ? active.value.id
              : yield* open(
                  workKindQuestionIssue,
                  workKinds.question_issue.priority(reportKind),
                  Option.map(latest, issue => issue.id),
                  Option.some(questionId),
                )

            yield* attach(id, authorId, source, Option.some(pathId))
          },
        ),
        openRecalledQuestions: Effect.fn('EditorialWork.WorkIntake.openRecalledQuestions')(
          function* (authorId, setId, pathId) {
            const id = yield* open(
              workKindRecalledQuestions,
              workKinds.recalled_questions.priority(),
              Option.none(),
              Option.none(),
            )

            yield* attach(
              id,
              authorId,
              { type: recalledQuestionSetSubmission, id: setId, question: Option.none() },
              Option.some(pathId),
            )
          },
        ),
        openPersonalDataCheck: Effect.fn('EditorialWork.WorkIntake.openPersonalDataCheck')(
          function* (sources) {
            if (!Arr.isReadonlyArrayNonEmpty(sources)) {
              return
            }

            const id = yield* open(
              workKindPersonalDataCheck,
              workKinds.personal_data_check.priority(),
              Option.none(),
              Option.none(),
            )

            yield* workItemRepository.addCheckedSources(id, sources)
          },
        ),
        openAppIssue: Effect.fn('EditorialWork.WorkIntake.openAppIssue')(
          function* (authorId, reportId, category) {
            const id = yield* open(
              workKindAppIssue,
              workKinds.app_issue.priority(category),
              Option.none(),
              Option.none(),
            )

            yield* attach(
              id,
              authorId,
              { type: appReportSubmission, id: reportId, question: Option.none() },
              Option.none(),
            )
          },
        ),
      })
    }),
  )
}
