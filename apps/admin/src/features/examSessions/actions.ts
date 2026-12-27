import { runApi } from '@inzpro/api-client/lib/run-api'
import * as chambers from '@inzpro/api-client/modules/admin-chambers'
import { apiHttpClient } from '~admin/lib/api-client'

export const createExamSession = (req: chambers.CreateExamSessionRequest) =>
  runApi(chambers.createExamSession(req), apiHttpClient)

export const editExamSession = (req: chambers.EditExamSessionRequest) =>
  runApi(chambers.editExamSession(req), apiHttpClient)

export const deleteExamSession = (req: chambers.DeleteExamSessionRequest) =>
  runApi(chambers.deleteExamSession(req), apiHttpClient)

export const checkExamSession = (req: chambers.CheckExamSessionRequest) =>
  runApi(chambers.checkExamSession(req), apiHttpClient)
