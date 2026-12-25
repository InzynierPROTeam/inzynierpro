import type { UserId } from '@inzpro/domain/modules/identity/user'
import { RedactionRepository } from '~backend/modules/submissions/application/ports/RedactionRepository.js'
import { SubmissionRepository } from '~backend/modules/submissions/application/ports/SubmissionRepository.js'

export const lockSubmissionsOf = (userId: UserId) =>
  SubmissionRepository.use(submissionRepository => submissionRepository.lockByAuthor(userId))

export const purgeOriginalsOf = (userId: UserId) =>
  RedactionRepository.use(redactionRepository => redactionRepository.purgeByAuthor(userId))
