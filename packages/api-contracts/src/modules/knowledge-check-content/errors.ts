import { Schema } from 'effect'
import {
  ConflictAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class KnowledgeCheckNotFound extends Schema.TaggedError<
  KnowledgeCheckNotFound,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckNotFound',
  contractError('knowledge_check_not_found', 'This knowledge check does not exist.'),
  NotFoundAnnotations(),
) {}

export class KnowledgeCheckDraftConflict extends Schema.TaggedError<
  KnowledgeCheckDraftConflict,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckDraftConflict',
  contractError(
    'knowledge_check_draft_conflict',
    'This draft was changed or removed in the meantime.',
  ),
  ConflictAnnotations(),
) {}

export class KnowledgeCheckBasisUnavailable extends Schema.TaggedError<
  KnowledgeCheckBasisUnavailable,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckBasisUnavailable',
  contractError(
    'knowledge_check_basis_unavailable',
    'The oral answer is not published, was withdrawn or changed in the meantime.',
  ),
  ConflictAnnotations(),
) {}

export class KnowledgeCheckNotReapprovable extends Schema.TaggedError<
  KnowledgeCheckNotReapprovable,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckNotReapprovable',
  contractError('knowledge_check_not_reapprovable', 'This check does not wait for re-approval.'),
  ConflictAnnotations(),
) {}

export class KnowledgeCheckNotWithdrawable extends Schema.TaggedError<
  KnowledgeCheckNotWithdrawable,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckNotWithdrawable',
  contractError(
    'knowledge_check_not_withdrawable',
    'Only a published revision that is still available can be withdrawn.',
  ),
  ConflictAnnotations(),
) {}

export class KnowledgeCheckContentInvalid extends Schema.TaggedError<
  KnowledgeCheckContentInvalid,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckContentInvalid',
  contractError(
    'knowledge_check_content_invalid',
    'The options and explanation must match the format of the check.',
  ),
  UnprocessableEntityAnnotations(),
) {}
