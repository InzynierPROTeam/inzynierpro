import { runApi } from '@inzpro/api-client/lib/run-api'
import * as syllabi from '@inzpro/api-client/modules/admin-syllabi'
import { apiHttpClient } from '~admin/lib/api-client'

export const createSyllabusSeries = (req: syllabi.CreateSyllabusSeriesRequest) =>
  runApi(syllabi.createSyllabusSeries(req), apiHttpClient)

export const createSyllabusEdition = (req: syllabi.CreateSyllabusEditionRequest) =>
  runApi(syllabi.createSyllabusEdition(req), apiHttpClient)

export const saveSyllabusInterpretation = (req: syllabi.SaveSyllabusInterpretationRequest) =>
  runApi(syllabi.saveSyllabusInterpretation(req), apiHttpClient)

export const readSyllabusEdition = (req: syllabi.ReadSyllabusEditionRequest) =>
  runApi(syllabi.readSyllabusEdition(req), apiHttpClient)

export const reorderPathDocuments = (req: syllabi.ReorderPathDocumentsRequest) =>
  runApi(syllabi.reorderPathDocuments(req), apiHttpClient)
