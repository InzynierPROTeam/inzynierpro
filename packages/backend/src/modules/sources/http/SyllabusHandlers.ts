import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  CitationUnavailable,
  SyllabusConflict,
  SyllabusNotFound,
  SyllabusRefused,
} from '@inzpro/api-contracts/modules/syllabi/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as CreateSyllabusEditionCommand from '../application/syllabi/CreateSyllabusEditionCommand.js'
import * as CreateSyllabusSeriesCommand from '../application/syllabi/CreateSyllabusSeriesCommand.js'
import * as GetScopedPathQuery from '../application/syllabi/GetScopedPathQuery.js'
import * as GetSyllabusEditionQuery from '../application/syllabi/GetSyllabusEditionQuery.js'
import * as GetSyllabusOptionsQuery from '../application/syllabi/GetSyllabusOptionsQuery.js'
import * as ListSyllabusEditionsQuery from '../application/syllabi/ListSyllabusEditionsQuery.js'
import * as LookupCitationQuery from '../application/syllabi/LookupCitationQuery.js'
import * as ReadSyllabusEditionCommand from '../application/syllabi/ReadSyllabusEditionCommand.js'
import * as ReorderPathDocumentsCommand from '../application/syllabi/ReorderPathDocumentsCommand.js'
import * as SaveSyllabusInterpretationCommand from '../application/syllabi/SaveSyllabusInterpretationCommand.js'
import * as SyllabusRequestMapper from './SyllabusRequestMapper.js'
import * as SyllabusResponseMapper from './SyllabusResponseMapper.js'

export const layer = <R>(
  syllabusReviewOpening: Effect.Effect<
    SaveSyllabusInterpretationCommand.OpenSyllabusReview,
    never,
    R
  >,
) =>
  HttpApiBuilder.group(ServerApi, 'AdminSyllabi', handlers =>
    handlers
      .handle('GetSyllabusOptions', () =>
        CurrentUser.pipe(
          Effect.flatMap(user => GetSyllabusOptionsQuery.execute(user.id)),
          Effect.map(SyllabusResponseMapper.toOptionsResponse),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          }),
        ),
      )
      .handle('GetScopedPath', ({ params }) =>
        CurrentUser.pipe(
          Effect.flatMap(user =>
            GetScopedPathQuery.execute({ actorId: user.id, pathId: params.pathId }),
          ),
          Effect.map(SyllabusResponseMapper.toScopedPathResponse),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
            SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
          }),
        ),
      )
      .handle('ReorderPathDocuments', ({ params, payload }) =>
        CurrentUser.pipe(
          Effect.flatMap(user =>
            ReorderPathDocumentsCommand.execute({
              actorId: user.id,
              pathId: params.pathId,
              documentIds: payload.documentIds,
            }),
          ),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
            SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
            SyllabusRefused: ({ reason }) => Effect.fail(new SyllabusRefused({ reason })),
          }),
        ),
      )
      .handle('CreateSyllabusSeries', ({ payload }) =>
        CurrentUser.pipe(
          Effect.flatMap(user =>
            CreateSyllabusSeriesCommand.execute({ actorId: user.id, ...payload }),
          ),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
            SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
            SyllabusConflict: () => Effect.fail(new SyllabusConflict()),
          }),
        ),
      )
      .handle('ListSyllabusEditions', ({ query }) =>
        CurrentUser.pipe(
          Effect.flatMap(user =>
            ListSyllabusEditionsQuery.execute({
              actorId: user.id,
              seriesId: Option.fromUndefinedOr(query.seriesId),
              page: query,
            }),
          ),
          Effect.map(page => mapOffsetPage(page, SyllabusResponseMapper.toEditionResponse)),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          }),
        ),
      )
      .handle('CreateSyllabusEdition', ({ payload }) =>
        CurrentUser.pipe(
          Effect.flatMap(user =>
            CreateSyllabusEditionCommand.execute({
              actorId: user.id,
              edition: SyllabusRequestMapper.toEditionDetails(payload),
            }),
          ),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
            SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
            SyllabusConflict: () => Effect.fail(new SyllabusConflict()),
            SyllabusRefused: ({ reason }) => Effect.fail(new SyllabusRefused({ reason })),
          }),
        ),
      )
      .handle('GetSyllabusEdition', ({ params }) =>
        CurrentUser.pipe(
          Effect.flatMap(user =>
            GetSyllabusEditionQuery.execute({ actorId: user.id, editionId: params.editionId }),
          ),
          Effect.map(SyllabusResponseMapper.toDetailsResponse),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
            SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
          }),
        ),
      )
      .handle('SaveSyllabusInterpretation', ({ params, payload }) =>
        CurrentUser.pipe(
          Effect.flatMap(user =>
            Effect.flatMap(syllabusReviewOpening, openReview =>
              SaveSyllabusInterpretationCommand.execute({
                actorId: user.id,
                editionId: params.editionId,
                items: SyllabusRequestMapper.toInterpretationItems(payload.items),
                openReview,
              }),
            ),
          ),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
            SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
            SyllabusRefused: ({ reason }) => Effect.fail(new SyllabusRefused({ reason })),
          }),
        ),
      )
      .handle('ReadSyllabusEdition', ({ params }) =>
        CurrentUser.pipe(
          Effect.flatMap(user =>
            Effect.flatMap(syllabusReviewOpening, openReview =>
              ReadSyllabusEditionCommand.execute({
                actorId: user.id,
                editionId: params.editionId,
                openReview,
              }),
            ),
          ),
          Effect.map(SyllabusResponseMapper.toReadingResponse),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
            SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
            SyllabusRefused: ({ reason }) => Effect.fail(new SyllabusRefused({ reason })),
            EliUnavailable: () => Effect.fail(new CitationUnavailable()),
          }),
        ),
      )
      .handle('LookupCitation', ({ query }) =>
        CurrentUser.pipe(
          Effect.flatMap(user =>
            LookupCitationQuery.execute({ actorId: user.id, citation: query.citation }),
          ),
          Effect.map(SyllabusResponseMapper.toCitationResponse),
          Effect.catchTags({
            StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
            SyllabusNotFound: () => Effect.fail(new SyllabusNotFound()),
            EliUnavailable: () => Effect.fail(new CitationUnavailable()),
          }),
        ),
      ),
  )
