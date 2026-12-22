import {
  KnowledgeCheckBasisUnavailable,
  KnowledgeCheckContentInvalid,
  KnowledgeCheckDraftConflict,
  KnowledgeCheckNotFound,
  KnowledgeCheckNotReapprovable,
  KnowledgeCheckNotWithdrawable,
} from '@inzpro/api-contracts/modules/knowledge-check-content/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const knowledgeCheckNotFound = Effect.fail(
  new KnowledgeCheckNotFound({
    type: 'knowledge_check_not_found',
    message: 'This knowledge check does not exist.',
  }),
)

export const knowledgeCheckDraftConflict = Effect.fail(
  new KnowledgeCheckDraftConflict({
    type: 'knowledge_check_draft_conflict',
    message: 'This draft was changed or removed in the meantime.',
  }),
)

export const knowledgeCheckBasisUnavailable = Effect.fail(
  new KnowledgeCheckBasisUnavailable({
    type: 'knowledge_check_basis_unavailable',
    message: 'The oral answer is not published, was withdrawn or changed in the meantime.',
  }),
)

export const knowledgeCheckContentInvalid = Effect.fail(
  new KnowledgeCheckContentInvalid({
    type: 'knowledge_check_content_invalid',
    message: 'The options and explanation must match the format of the check.',
  }),
)

export const knowledgeCheckNotReapprovable = Effect.fail(
  new KnowledgeCheckNotReapprovable({
    type: 'knowledge_check_not_reapprovable',
    message: 'This check does not wait for re-approval.',
  }),
)

export const knowledgeCheckNotWithdrawable = Effect.fail(
  new KnowledgeCheckNotWithdrawable({
    type: 'knowledge_check_not_withdrawable',
    message: 'Only the offered revision of a check can be withdrawn.',
  }),
)

export const failKnowledgeCheckWrite = logAndFailInternalServerError(
  'Could not store the knowledge check.',
)
