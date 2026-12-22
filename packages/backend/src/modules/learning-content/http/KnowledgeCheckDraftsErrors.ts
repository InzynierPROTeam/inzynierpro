import {
  KnowledgeCheckBasisUnavailable,
  KnowledgeCheckContentInvalid,
  KnowledgeCheckDraftConflict,
  KnowledgeCheckNotFound,
  KnowledgeCheckNotReapprovable,
  KnowledgeCheckNotWithdrawable,
} from '@inzpro/api-contracts/modules/knowledge-check-content/errors'
import { Effect } from 'effect'

export const knowledgeCheckNotFound = Effect.fail(new KnowledgeCheckNotFound())

export const knowledgeCheckDraftConflict = Effect.fail(new KnowledgeCheckDraftConflict())

export const knowledgeCheckBasisUnavailable = Effect.fail(new KnowledgeCheckBasisUnavailable())

export const knowledgeCheckContentInvalid = Effect.fail(new KnowledgeCheckContentInvalid())

export const knowledgeCheckNotReapprovable = Effect.fail(new KnowledgeCheckNotReapprovable())

export const knowledgeCheckNotWithdrawable = Effect.fail(new KnowledgeCheckNotWithdrawable())
