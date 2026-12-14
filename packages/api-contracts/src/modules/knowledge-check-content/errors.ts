import { Schema } from 'effect'
import {
  ConflictAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
  errorFields,
} from '~api-contracts/utils/api-error.js'

export class KnowledgeCheckNotFound extends Schema.TaggedError<
  KnowledgeCheckNotFound,
  { readonly brand: unique symbol }
>()('KnowledgeCheckNotFound', errorFields('knowledge_check_not_found'), NotFoundAnnotations()) {}

export class KnowledgeCheckDraftConflict extends Schema.TaggedError<
  KnowledgeCheckDraftConflict,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckDraftConflict',
  errorFields('knowledge_check_draft_conflict'),
  ConflictAnnotations(),
) {}

export class KnowledgeCheckBasisUnavailable extends Schema.TaggedError<
  KnowledgeCheckBasisUnavailable,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckBasisUnavailable',
  errorFields('knowledge_check_basis_unavailable'),
  ConflictAnnotations(),
) {}

export class KnowledgeCheckNotReapprovable extends Schema.TaggedError<
  KnowledgeCheckNotReapprovable,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckNotReapprovable',
  errorFields('knowledge_check_not_reapprovable'),
  ConflictAnnotations(),
) {}

export class KnowledgeCheckNotWithdrawable extends Schema.TaggedError<
  KnowledgeCheckNotWithdrawable,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckNotWithdrawable',
  errorFields('knowledge_check_not_withdrawable'),
  ConflictAnnotations(),
) {}

export class KnowledgeCheckContentInvalid extends Schema.TaggedError<
  KnowledgeCheckContentInvalid,
  { readonly brand: unique symbol }
>()(
  'KnowledgeCheckContentInvalid',
  errorFields('knowledge_check_content_invalid'),
  UnprocessableEntityAnnotations(),
) {}
