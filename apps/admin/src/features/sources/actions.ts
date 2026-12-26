import { runApi } from '@inzpro/api-client/lib/run-api'
import * as sources from '@inzpro/api-client/modules/admin-sources'
import { apiHttpClient } from '~admin/lib/api-client'

export const createDocument = (req: sources.CreateDocumentRequest) =>
  runApi(sources.createDocument(req), apiHttpClient)

export const editDocument = (req: sources.EditDocumentRequest) =>
  runApi(sources.editDocument(req), apiHttpClient)

export const createEdition = (req: sources.CreateEditionRequest) =>
  runApi(sources.createEdition(req), apiHttpClient)

export const editEdition = (req: sources.EditEditionRequest) =>
  runApi(sources.editEdition(req), apiHttpClient)

export const publishEdition = (req: sources.PublishEditionRequest) =>
  runApi(sources.publishEdition(req), apiHttpClient)

export const discardEdition = (req: sources.DiscardEditionRequest) =>
  runApi(sources.discardEdition(req), apiHttpClient)

export const setCurrentEdition = (req: sources.SetCurrentEditionRequest) =>
  runApi(sources.setCurrentEdition(req), apiHttpClient)

export const changeEditionSharing = (req: sources.ChangeEditionSharingRequest) =>
  runApi(sources.changeEditionSharing(req), apiHttpClient)

export const requestSourcePdf = (req: sources.RequestSourcePdfRequest) =>
  runApi(sources.requestSourcePdf(req), apiHttpClient)

export const confirmSourcePdf = (req: sources.ConfirmSourcePdfRequest) =>
  runApi(sources.confirmSourcePdf(req), apiHttpClient)

export const startEliBuild = (req: sources.StartEliBuildRequest) =>
  runApi(sources.startEliBuild(req), apiHttpClient)

export const saveUnit = (req: sources.SaveUnitRequest) =>
  runApi(sources.saveUnit(req), apiHttpClient)

export const removeUnit = (req: sources.RemoveUnitRequest) =>
  runApi(sources.removeUnit(req), apiHttpClient)

export const recordRelocation = (req: sources.RecordRelocationRequest) =>
  runApi(sources.recordRelocation(req), apiHttpClient)

export const analyzeEditionImpact = (req: sources.AnalyzeEditionImpactRequest) =>
  runApi(sources.analyzeEditionImpact(req), apiHttpClient)
