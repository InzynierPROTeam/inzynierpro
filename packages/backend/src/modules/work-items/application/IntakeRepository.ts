import type { Uuid } from '@inzpro/domain/common/id'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type {
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type Option } from 'effect'
import type { QuestionContentRevision } from '~backend/modules/learning-content/domain/QuestionContentRevisionModel.js'
import type { SubmissionsWriteError } from '~backend/modules/submissions/application/Errors.js'
import type { SubmissionReference } from '~backend/modules/submissions/domain/SubmissionModel.js'

type Result<A> = Effect.Effect<A, SubmissionsWriteError>

type Target = { type: QuestionContentRevision['kind']; id: Uuid }

type Prior = { id: WorkItemId; status: WorkStatus }

type Intake = { kind: WorkKind; priority: WorkPriority }

export class IntakeRepository extends Context.Service<
  IntakeRepository,
  {
    identity: (revision: QuestionContentRevision) => Result<Target>
    lockIdentity: (target: Target) => Result<void>
    latest: (target: Target) => Result<Option.Option<Prior>>
    create: (input: Intake, previous: Option.Option<WorkItemId>) => Result<WorkItemId>
    target: (item: WorkItemId, target: Target) => Result<void>
    addSource: (
      item: WorkItemId,
      source: SubmissionReference,
      path: Option.Option<QualificationPathId>,
    ) => Result<void>
  }
>()('api/modules/work-items/IntakeRepository') {}
