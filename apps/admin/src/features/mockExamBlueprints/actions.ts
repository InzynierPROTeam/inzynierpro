import { runApi } from '@inzpro/api-client/lib/run-api'
import * as blueprints from '@inzpro/api-client/modules/admin-exam-blueprints'
import { apiHttpClient } from '~admin/lib/api-client'

export const publishExamBlueprint = (req: blueprints.PublishExamBlueprintRequest) =>
  runApi(blueprints.publishExamBlueprint(req), apiHttpClient)

export const publishExamBlueprintVersion = (req: blueprints.PublishExamBlueprintVersionRequest) =>
  runApi(blueprints.publishExamBlueprintVersion(req), apiHttpClient)

export const assignExamBlueprint = (req: blueprints.AssignExamBlueprintRequest) =>
  runApi(blueprints.assignExamBlueprint(req), apiHttpClient)
