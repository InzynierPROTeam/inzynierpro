import { runApi } from '@inzpro/api-client/lib/run-api'
import * as process from '@inzpro/api-client/modules/admin-process'
import { apiHttpClient } from '~admin/lib/api-client'

export const createProcessStage = (req: process.CreateProcessStageRequest) =>
  runApi(process.createProcessStage(req), apiHttpClient)

export const editProcessStage = (req: process.EditProcessStageRequest) =>
  runApi(process.editProcessStage(req), apiHttpClient)

export const checkProcessStage = (req: process.CheckProcessStageRequest) =>
  runApi(process.checkProcessStage(req), apiHttpClient)

export const saveStageDate = (req: process.SaveStageDateRequest) =>
  runApi(process.saveStageDate(req), apiHttpClient)

export const deleteStageDate = (req: process.DeleteStageDateRequest) =>
  runApi(process.deleteStageDate(req), apiHttpClient)

export const checkStageDate = (req: process.CheckStageDateRequest) =>
  runApi(process.checkStageDate(req), apiHttpClient)

export const createChecklistItem = (req: process.CreateChecklistItemRequest) =>
  runApi(process.createChecklistItem(req), apiHttpClient)

export const editChecklistItem = (req: process.EditChecklistItemRequest) =>
  runApi(process.editChecklistItem(req), apiHttpClient)

export const checkChecklistItem = (req: process.CheckChecklistItemRequest) =>
  runApi(process.checkChecklistItem(req), apiHttpClient)
