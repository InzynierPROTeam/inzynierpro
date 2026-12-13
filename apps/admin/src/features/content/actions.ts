import { runApi } from '@inzpro/api-client/lib/run-api'
import * as learningContent from '@inzpro/api-client/modules/learning-content'
import { apiHttpClient } from '~admin/lib/api-client'

export const createWrittenQuestion = (req: learningContent.CreateWrittenQuestionRequest) =>
  runApi(learningContent.createWrittenQuestion(req), apiHttpClient)

export const openWrittenDraft = (req: learningContent.OpenWrittenDraftRequest) =>
  runApi(learningContent.openWrittenDraft(req), apiHttpClient)

export const saveWrittenDraft = (req: learningContent.SaveWrittenDraftRequest) =>
  runApi(learningContent.saveWrittenDraft(req), apiHttpClient)

export const discardWrittenDraft = (req: learningContent.DiscardWrittenDraftRequest) =>
  runApi(learningContent.discardWrittenDraft(req), apiHttpClient)

export const setWrittenQuestionPaths = (req: learningContent.SetWrittenQuestionPathsRequest) =>
  runApi(learningContent.setWrittenQuestionPaths(req), apiHttpClient)

export const requestContentUpload = (req: learningContent.RequestContentUploadRequest) =>
  runApi(learningContent.requestContentUpload(req), apiHttpClient)

export const confirmContentUpload = (req: learningContent.ConfirmContentUploadRequest) =>
  runApi(learningContent.confirmContentUpload(req), apiHttpClient)

export const verifyWrittenDraft = (req: learningContent.VerifyWrittenDraftRequest) =>
  runApi(learningContent.verifyWrittenDraft(req), apiHttpClient)

export const publishWrittenDraft = (req: learningContent.PublishWrittenDraftRequest) =>
  runApi(learningContent.publishWrittenDraft(req), apiHttpClient)

export const withdrawWrittenRevision = (req: learningContent.WithdrawWrittenRevisionRequest) =>
  runApi(learningContent.withdrawWrittenRevision(req), apiHttpClient)
