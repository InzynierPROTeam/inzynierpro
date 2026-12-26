import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  CatalogueEntryNotFound,
  CataloguePathExists,
} from '@inzpro/api-contracts/modules/path-catalogue/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as CreatePathCommand from '../application/CreatePathCommand.js'
import * as EditQualificationKindCommand from '../application/EditQualificationKindCommand.js'
import * as EditQualificationScopeCommand from '../application/EditQualificationScopeCommand.js'
import * as EditSpecializationCommand from '../application/EditSpecializationCommand.js'
import * as GetPathCatalogueQuery from '../application/GetPathCatalogueQuery.js'
import * as SetPathPublicationCommand from '../application/SetPathPublicationCommand.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AdminPathCatalogue', handlers =>
  handlers
    .handle('GetPathCatalogue', () =>
      CurrentUser.pipe(
        Effect.flatMap(user => GetPathCatalogueQuery.execute({ actorId: user.id })),
        Effect.map(catalogue => ({
          ...catalogue,
          chambers: catalogue.chambers.map(({ id, shortName }) => ({ id, shortName })),
          specializations: catalogue.specializations.map(specialization => ({
            ...specialization,
            description: Option.getOrNull(specialization.description),
          })),
        })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('EditSpecialization', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditSpecializationCommand.execute({
            actorId: user.id,
            specializationId: params.specializationId,
            name: payload.name,
            description: Option.fromNullOr(payload.description),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          PathCatalogueEntryMissing: () => Effect.fail(new CatalogueEntryNotFound()),
        }),
      ),
    )
    .handle('EditQualificationKind', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditQualificationKindCommand.execute({ actorId: user.id, ...params, ...payload }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          PathCatalogueEntryMissing: () => Effect.fail(new CatalogueEntryNotFound()),
        }),
      ),
    )
    .handle('EditQualificationScope', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditQualificationScopeCommand.execute({ actorId: user.id, ...params, ...payload }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          PathCatalogueEntryMissing: () => Effect.fail(new CatalogueEntryNotFound()),
        }),
      ),
    )
    .handle('CreatePath', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => CreatePathCommand.execute({ actorId: user.id, path: payload })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          PathCatalogueEntryMissing: () => Effect.fail(new CatalogueEntryNotFound()),
          PathAlreadyCatalogued: () => Effect.fail(new CataloguePathExists()),
        }),
      ),
    )
    .handle('SetPathPublication', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SetPathPublicationCommand.execute({ actorId: user.id, ...params, ...payload }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          PathCatalogueEntryMissing: () => Effect.fail(new CatalogueEntryNotFound()),
        }),
      ),
    ),
)
