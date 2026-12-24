import { type ExamPart, includesExamPart } from '@inzpro/domain/modules/preparation/exam-access'

import type { UserQualificationPath } from './LearnerPath.js'

export type PathAccess = {
  readonly part?: ExamPart
  readonly includeArchived?: boolean
}

export const allowsPathAccess = (
  path: Pick<UserQualificationPath, 'accessScope' | 'archived'>,
  { part, includeArchived = false }: PathAccess = {},
) =>
  (includeArchived || !path.archived) &&
  (part === undefined || includesExamPart(path.accessScope, part))
