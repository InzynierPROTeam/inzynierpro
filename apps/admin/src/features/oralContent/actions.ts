import { runApi } from '@inzpro/api-client/lib/run-api'
import * as oralContent from '@inzpro/api-client/modules/oral-content'
import { apiHttpClient } from '~admin/lib/api-client'

export const createOralQuestion = (req: oralContent.CreateOralQuestionRequest) =>
  runApi(oralContent.createOralQuestion(req), apiHttpClient)

export const saveOralDraft = (req: oralContent.SaveOralDraftRequest) =>
  runApi(oralContent.saveOralDraft(req), apiHttpClient)

export const releaseOralDraft = (req: oralContent.ReleaseOralDraftRequest) =>
  runApi(oralContent.releaseOralDraft(req), apiHttpClient)

export const verifyOralDraft = (req: oralContent.VerifyOralDraftRequest) =>
  runApi(oralContent.verifyOralDraft(req), apiHttpClient)

export const publishOralDraft = (req: oralContent.PublishOralDraftRequest) =>
  runApi(oralContent.publishOralDraft(req), apiHttpClient)

export const withdrawOralRevision = (req: oralContent.WithdrawOralRevisionRequest) =>
  runApi(oralContent.withdrawOralRevision(req), apiHttpClient)

export const discardOralDraft = (req: oralContent.DiscardOralDraftRequest) =>
  runApi(oralContent.discardOralDraft(req), apiHttpClient)

export const setOralQuestionPaths = (req: oralContent.SetOralQuestionPathsRequest) =>
  runApi(oralContent.setOralQuestionPaths(req), apiHttpClient)

export const reorderOralQuestion = (req: oralContent.ReorderOralQuestionRequest) =>
  runApi(oralContent.reorderOralQuestion(req), apiHttpClient)

export const addOralRegionalLink = (req: oralContent.AddOralRegionalLinkRequest) =>
  runApi(oralContent.addOralRegionalLink(req), apiHttpClient)

export const removeOralRegionalLink = (req: oralContent.RemoveOralRegionalLinkRequest) =>
  runApi(oralContent.removeOralRegionalLink(req), apiHttpClient)
