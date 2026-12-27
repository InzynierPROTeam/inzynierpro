import { runApi } from '@inzpro/api-client/lib/run-api'
import * as catalogue from '@inzpro/api-client/modules/admin-path-catalogue'
import { apiHttpClient } from '~admin/lib/api-client'

export const editSpecialization = (req: catalogue.EditSpecializationRequest) =>
  runApi(catalogue.editSpecialization(req), apiHttpClient)

export const editQualificationKind = (req: catalogue.EditQualificationKindRequest) =>
  runApi(catalogue.editQualificationKind(req), apiHttpClient)

export const editQualificationScope = (req: catalogue.EditQualificationScopeRequest) =>
  runApi(catalogue.editQualificationScope(req), apiHttpClient)

export const createSpecialization = (req: catalogue.CreateSpecializationRequest) =>
  runApi(catalogue.createSpecialization(req), apiHttpClient)

export const createQualificationKind = (req: catalogue.CreateQualificationKindRequest) =>
  runApi(catalogue.createQualificationKind(req), apiHttpClient)

export const createQualificationScope = (req: catalogue.CreateQualificationScopeRequest) =>
  runApi(catalogue.createQualificationScope(req), apiHttpClient)

export const createPath = (req: catalogue.CreatePathRequest) =>
  runApi(catalogue.createPath(req), apiHttpClient)

export const setPathPublication = (req: catalogue.SetPathPublicationRequest) =>
  runApi(catalogue.setPathPublication(req), apiHttpClient)
