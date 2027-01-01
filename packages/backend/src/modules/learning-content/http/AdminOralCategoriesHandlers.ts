import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ManagedOralCategoryNotFound,
  OralCategoryAssignmentInvalid,
  OralCategoryHasQuestions,
} from '@inzpro/api-contracts/modules/oral-categories/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as CreateOralCategoryCommand from '../application/oral/CreateOralCategoryCommand.js'
import * as DeleteOralCategoryCommand from '../application/oral/DeleteOralCategoryCommand.js'
import * as EditOralCategoryCommand from '../application/oral/EditOralCategoryCommand.js'
import * as GetManagedOralCategoriesQuery from '../application/oral/GetManagedOralCategoriesQuery.js'
import * as ReorderPathOralCategoriesCommand from '../application/oral/ReorderPathOralCategoriesCommand.js'
import * as SetOralCategoryPathsCommand from '../application/oral/SetOralCategoryPathsCommand.js'

const detailsOf = (payload: { readonly name: string; readonly description: string | null }) => ({
  name: payload.name,
  description: Option.fromNullOr(payload.description),
})

export const layer = HttpApiBuilder.group(ServerApi, 'AdminOralCategories', handlers =>
  handlers
    .handle('GetManagedOralCategories', () =>
      CurrentUser.pipe(
        Effect.flatMap(user => GetManagedOralCategoriesQuery.execute({ actorId: user.id })),
        Effect.map(({ categories, paths }) => ({
          categories: categories.map(category => ({
            ...category,
            documentId: Option.getOrNull(category.documentId),
            documentTitle: Option.getOrNull(category.documentTitle),
            description: Option.getOrNull(category.description),
          })),
          paths,
        })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('CreateOralCategory', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateOralCategoryCommand.execute({ actorId: user.id, details: detailsOf(payload) }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('EditOralCategory', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditOralCategoryCommand.execute({
            actorId: user.id,
            categoryId: params.categoryId,
            details: detailsOf(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralCategoryNotFound: () => Effect.fail(new ManagedOralCategoryNotFound()),
        }),
      ),
    )
    .handle('DeleteOralCategory', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => DeleteOralCategoryCommand.execute({ actorId: user.id, ...params })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralCategoryNotFound: () => Effect.fail(new ManagedOralCategoryNotFound()),
          OralCategoryInUse: () => Effect.fail(new OralCategoryHasQuestions()),
        }),
      ),
    )
    .handle('SetOralCategoryPaths', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SetOralCategoryPathsCommand.execute({ actorId: user.id, ...params, ...payload }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralCategoryNotFound: () => Effect.fail(new ManagedOralCategoryNotFound()),
          InvalidOralStructure: () => Effect.fail(new OralCategoryAssignmentInvalid()),
        }),
      ),
    )
    .handle('ReorderPathOralCategories', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ReorderPathOralCategoriesCommand.execute({ actorId: user.id, ...params, ...payload }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidOralStructure: () => Effect.fail(new OralCategoryAssignmentInvalid()),
        }),
      ),
    ),
)
