import { runApi } from '@inzpro/api-client/lib/run-api'
import * as learningContent from '@inzpro/api-client/modules/learning-content'
import { apiHttpClient } from '~admin/lib/api-client'

export const requestContentUpload = (req: learningContent.RequestContentUploadRequest) =>
  runApi(learningContent.requestContentUpload(req), apiHttpClient)

export const confirmContentUpload = (req: learningContent.ConfirmContentUploadRequest) =>
  runApi(learningContent.confirmContentUpload(req), apiHttpClient)
