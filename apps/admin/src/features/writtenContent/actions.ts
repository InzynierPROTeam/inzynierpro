import { runApi } from '@inzpro/api-client/lib/run-api'
import * as writtenContent from '@inzpro/api-client/modules/written-content'
import { apiHttpClient } from '~admin/lib/api-client'

export const createWrittenQuestion = (req: writtenContent.CreateWrittenQuestionRequest) =>
  runApi(writtenContent.createWrittenQuestion(req), apiHttpClient)

export const saveWrittenDraft = (req: writtenContent.SaveWrittenDraftRequest) =>
  runApi(writtenContent.saveWrittenDraft(req), apiHttpClient)

export const discardWrittenDraft = (req: writtenContent.DiscardWrittenDraftRequest) =>
  runApi(writtenContent.discardWrittenDraft(req), apiHttpClient)

export const setWrittenQuestionPaths = (req: writtenContent.SetWrittenQuestionPathsRequest) =>
  runApi(writtenContent.setWrittenQuestionPaths(req), apiHttpClient)

export const releaseWrittenDraft = (req: writtenContent.ReleaseWrittenDraftRequest) =>
  runApi(writtenContent.releaseWrittenDraft(req), apiHttpClient)

export const verifyWrittenDraft = (req: writtenContent.VerifyWrittenDraftRequest) =>
  runApi(writtenContent.verifyWrittenDraft(req), apiHttpClient)

export const publishWrittenDraft = (req: writtenContent.PublishWrittenDraftRequest) =>
  runApi(writtenContent.publishWrittenDraft(req), apiHttpClient)

export const withdrawWrittenRevision = (req: writtenContent.WithdrawWrittenRevisionRequest) =>
  runApi(writtenContent.withdrawWrittenRevision(req), apiHttpClient)
