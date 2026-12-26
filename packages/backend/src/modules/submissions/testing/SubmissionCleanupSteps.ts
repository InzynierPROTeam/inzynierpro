import type { UserId } from '@inzpro/domain/modules/identity/user'

import { RedactionRepository } from '../application/ports/RedactionRepository.js'
import { SubmissionRepository } from '../application/ports/SubmissionRepository.js'
import type { SubmissionReference } from '../domain/Submission.js'

export const lockSubmissionsOf = (userId: UserId) =>
  SubmissionRepository.use(submissionRepository => submissionRepository.lockByAuthor(userId))

export const lockSubmission = (submission: SubmissionReference) =>
  SubmissionRepository.use(submissionRepository => submissionRepository.lock(submission))

export const purgeOriginalsOf = (userId: UserId) =>
  RedactionRepository.use(redactionRepository => redactionRepository.purgeByAuthor(userId))
