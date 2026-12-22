import type { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Option } from 'effect'

import type { EditableKnowledgeCheck } from './KnowledgeCheckDraftModel.js'

export const awaitsReapproval = (
  check: EditableKnowledgeCheck,
  revisionId: OralKnowledgeCheckRevisionId,
): boolean =>
  check.published &&
  !check.withdrawn &&
  check.outdated &&
  Option.isNone(check.draft) &&
  check.currentRevisionId === revisionId
