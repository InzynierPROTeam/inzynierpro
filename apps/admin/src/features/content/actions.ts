import { runApi } from '@inzpro/api-client/lib/run-api'
import * as contentProposals from '@inzpro/api-client/modules/content-proposals'
import * as learningContent from '@inzpro/api-client/modules/learning-content'
import * as oralContent from '@inzpro/api-client/modules/oral-content'
import * as writtenContent from '@inzpro/api-client/modules/written-content'
import { apiHttpClient } from '~admin/lib/api-client'

export const requestContentUpload = (req: learningContent.RequestContentUploadRequest) =>
  runApi(learningContent.requestContentUpload(req), apiHttpClient)

export const confirmContentUpload = (req: learningContent.ConfirmContentUploadRequest) =>
  runApi(learningContent.confirmContentUpload(req), apiHttpClient)

export const openOralDraft = (req: oralContent.OpenOralDraftRequest) =>
  runApi(oralContent.openOralDraft(req), apiHttpClient)

export const openWrittenDraft = (req: writtenContent.OpenWrittenDraftRequest) =>
  runApi(writtenContent.openWrittenDraft(req), apiHttpClient)

export const clearCompatibilityFlag = (req: contentProposals.ClearCompatibilityFlagRequest) =>
  runApi(contentProposals.clearCompatibilityFlag(req), apiHttpClient)

export const decideImageRequest = (req: contentProposals.DecideImageRequestRequest) =>
  runApi(contentProposals.decideImageRequest(req), apiHttpClient)
