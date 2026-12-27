import * as examBlueprints from '@inzpro/api-client/modules/admin-exam-blueprints'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { adminExamBlueprintsKeys } from './keys.js'

export const getManagedExamBlueprintsQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: examBlueprints.GetManagedExamBlueprintsRequest = {},
) =>
  effectQueryOptions(
    adminExamBlueprintsKeys.getManagedExamBlueprints(userId, req),
    examBlueprints.getManagedExamBlueprints(req),
    client,
  )

export const getExamBlueprintPathPreviewQueryOptions = (
  client: HttpClient.HttpClient,
  userId: UserId,
  req: examBlueprints.GetExamBlueprintPathPreviewRequest,
) =>
  effectQueryOptions(
    adminExamBlueprintsKeys.getExamBlueprintPathPreview(userId, req),
    examBlueprints.getExamBlueprintPathPreview(req),
    client,
  )
