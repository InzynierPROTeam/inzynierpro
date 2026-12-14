import { runApi } from '@inzpro/api-client/lib/run-api'
import * as knowledgeCheckContent from '@inzpro/api-client/modules/knowledge-check-content'
import { apiHttpClient } from '~admin/lib/api-client'

export const createKnowledgeCheck = (req: knowledgeCheckContent.CreateKnowledgeCheckRequest) =>
  runApi(knowledgeCheckContent.createKnowledgeCheck(req), apiHttpClient)

export const publishKnowledgeCheckDraft = (
  req: knowledgeCheckContent.PublishKnowledgeCheckDraftRequest,
) => runApi(knowledgeCheckContent.publishKnowledgeCheckDraft(req), apiHttpClient)

export const openKnowledgeCheckDraft = (
  req: knowledgeCheckContent.OpenKnowledgeCheckDraftRequest,
) => runApi(knowledgeCheckContent.openKnowledgeCheckDraft(req), apiHttpClient)

export const saveKnowledgeCheckDraft = (
  req: knowledgeCheckContent.SaveKnowledgeCheckDraftRequest,
) => runApi(knowledgeCheckContent.saveKnowledgeCheckDraft(req), apiHttpClient)

export const reapproveKnowledgeCheck = (
  req: knowledgeCheckContent.ReapproveKnowledgeCheckRequest,
) => runApi(knowledgeCheckContent.reapproveKnowledgeCheck(req), apiHttpClient)

export const withdrawKnowledgeCheckRevision = (
  req: knowledgeCheckContent.WithdrawKnowledgeCheckRevisionRequest,
) => runApi(knowledgeCheckContent.withdrawKnowledgeCheckRevision(req), apiHttpClient)

export const discardKnowledgeCheckDraft = (
  req: knowledgeCheckContent.DiscardKnowledgeCheckDraftRequest,
) => runApi(knowledgeCheckContent.discardKnowledgeCheckDraft(req), apiHttpClient)
