import { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { RecalledQuestionText } from '@inzpro/domain/modules/submissions/recalled-question-set'
import type { WorkItemId, WorkKind, WorkStatus } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { examConfiguration } from '~backend/testing/ExamContent.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { WorkItemRepository } from '../application/ports/WorkItemRepository.js'

export const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => Uuid.make(id)),
)

export const handlerVisitor = staffVisitor({
  role: staffRole,
  permissions: [workItemsHandlePermission],
})

export const createItem = Effect.fnUntraced(function* (
  kind: WorkKind = 'task',
  {
    status = 'open',
    questionId = Option.none(),
    previousId = Option.none(),
  }: {
    readonly status?: WorkStatus
    readonly questionId?: Option.Option<Uuid>
    readonly previousId?: Option.Option<WorkItemId>
  } = {},
) {
  const workItemRepository = yield* WorkItemRepository

  return yield* workItemRepository.create({
    kind,
    title: kind === 'task' ? Option.some('Zadanie') : Option.none(),
    description: '',
    priority: 'normal',
    status,
    previousId,
    questionId,
  })
})

export const submittedRecalledSet = Effect.gen(function* () {
  const { client } = yield* signedInVisitor

  const { qualificationPathId } = yield* client.Preparation.CompleteOnboarding({
    payload: examConfiguration,
  })

  const sent = yield* client.SubmissionIntake.SubmitRecalledQuestionSet({
    params: { qualificationPathId },
    payload: {
      submissionId: yield* uuid,
      examSessionId: ExamSessionId.make(examConfiguration.examSessionId),
      districtChamberId: null,
      examPart: 'oral',
      examDate: null,
      items: [
        {
          text: RecalledQuestionText.make('Omów odbiór robót.'),
          wordingCertainty: 'verbatim',
          note: null,
        },
      ],
    },
  })

  return { setId: Uuid.make(sent.id), pathId: qualificationPathId }
})
