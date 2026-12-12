import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'

import type { Submission } from '../domain/submission.model.js'
import type { SubmissionsWriteError } from './errors.js'

export class SubmissionIntake extends Context.Service<
  SubmissionIntake,
  {
    attach: (
      author: UserId,
      submission: Submission,
    ) => Effect.Effect<boolean, SubmissionsWriteError>
  }
>()('api/modules/submissions/SubmissionIntake') {}
