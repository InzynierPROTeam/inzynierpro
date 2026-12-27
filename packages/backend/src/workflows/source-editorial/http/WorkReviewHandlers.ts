import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  EliBuildNotFound,
  ReferenceDocumentNotFound,
  SourceConflict,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { SyllabusNotFound, SyllabusRefused } from '@inzpro/api-contracts/modules/syllabi/errors'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import {
  withContentAssetAddresses,
  withOffsetPageContentAssetAddresses,
} from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as ConfirmReferenceCheckCommand from '../application/ConfirmReferenceCheckCommand.js'
import * as ConfirmSyllabusReviewCommand from '../application/ConfirmSyllabusReviewCommand.js'
import * as DecideNoReferenceImpactCommand from '../application/DecideNoReferenceImpactCommand.js'
import * as GetEditionReviewQuery from '../application/GetEditionReviewQuery.js'
import * as GetReferenceCheckQuery from '../application/GetReferenceCheckQuery.js'
import * as GetSyllabusReviewQuery from '../application/GetSyllabusReviewQuery.js'
import * as ListEditionReviewChangesQuery from '../application/ListEditionReviewChangesQuery.js'
import * as PublishReviewedEditionCommand from '../application/PublishReviewedEditionCommand.js'
import * as SyllabusReviewResponseMapper from './SyllabusReviewResponseMapper.js'
import * as WorkReviewRequestMapper from './WorkReviewRequestMapper.js'
import * as WorkReviewResponseMapper from './WorkReviewResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WorkReviews', handlers =>
  handlers
    .handle('GetReferenceCheck', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetReferenceCheckQuery.execute({ actorId: user.id, itemId: params.id }),
        ),
        Effect.flatMap(
          withContentAssetAddresses(
            WorkReviewResponseMapper.referenceCheckContents,
            WorkReviewResponseMapper.toReferenceCheckResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => Effect.fail(new WorkConflict()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
        }),
      ),
    )
    .handle('DecideNoReferenceImpact', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DecideNoReferenceImpactCommand.execute({
            actorId: user.id,
            itemId: params.id,
            fragment: WorkReviewRequestMapper.toFragmentVersionPair(payload.fragment),
            reasoning: payload.reasoning,
          }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => Effect.fail(new WorkConflict()),
          ReferenceDocumentNotFound: () => Effect.fail(new WorkConflict()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('ConfirmReferenceCheck', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ConfirmReferenceCheckCommand.execute({
            actorId: user.id,
            itemId: params.id,
            reasoning: payload.reasoning,
          }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => Effect.fail(new WorkConflict()),
          ReferenceDocumentNotFound: () => Effect.fail(new WorkConflict()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('GetEditionReview', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetEditionReviewQuery.execute({ actorId: user.id, itemId: params.id }),
        ),
        Effect.map(WorkReviewResponseMapper.toEditionReviewResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          EliBuildNotFound: () => Effect.fail(new EliBuildNotFound()),
        }),
      ),
    )
    .handle('ListEditionReviewChanges', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListEditionReviewChangesQuery.execute({
            actorId: user.id,
            itemId: params.id,
            page: query,
          }),
        ),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(
            WorkReviewResponseMapper.editionReviewContents,
            WorkReviewResponseMapper.toEditionReviewChangeResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          EliBuildNotFound: () => Effect.fail(new EliBuildNotFound()),
        }),
      ),
    )
    .handle('PublishReviewedEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PublishReviewedEditionCommand.execute({ actorId: user.id, itemId: params.id }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
        }),
      ),
    )
    .handle('GetSyllabusReview', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetSyllabusReviewQuery.execute({ actorId: user.id, itemId: params.id }),
        ),
        Effect.map(SyllabusReviewResponseMapper.toSyllabusReviewResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
        }),
      ),
    )
    .handle('ConfirmSyllabusReview', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ConfirmSyllabusReviewCommand.execute({ actorId: user.id, itemId: params.id }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          ReferenceDocumentNotFound: () => Effect.fail(new WorkConflict()),
          SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
          SyllabusRefused: ({ reason }) => Effect.fail(new SyllabusRefused({ reason })),
          SourceConflict: () => Effect.fail(new SourceConflict()),
        }),
      ),
    ),
)
