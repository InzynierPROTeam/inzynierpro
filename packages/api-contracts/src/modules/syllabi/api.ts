import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'

import {
  CitationUnavailable,
  SyllabusConflict,
  SyllabusNotFound,
  SyllabusRefused,
} from './errors.js'
import {
  CitationQuery,
  PathDocumentOrderPayload,
  ScopedPathParams,
  SyllabusEditionParams,
  SyllabusEditionPayload,
  SyllabusEditionsQuery,
  SyllabusInterpretationPayload,
  SyllabusSeriesPayload,
} from './requests.js'
import * as Responses from './responses.js'

export const GetSyllabusOptionsEndpoint = HttpApiEndpoint.get('GetSyllabusOptions', '/options', {
  success: Responses.SyllabusOptions,
  error: staffOperationErrors,
}).middleware(AccountReadLimit)

export const CreateSyllabusSeriesEndpoint = HttpApiEndpoint.post(
  'CreateSyllabusSeries',
  '/series',
  {
    payload: SyllabusSeriesPayload,
    success: Responses.CreatedSyllabusSeries,
    error: [...staffOperationErrors, SyllabusNotFound, SyllabusConflict],
  },
).middleware(AccountWriteLimit)

export const ListSyllabusEditionsEndpoint = HttpApiEndpoint.get(
  'ListSyllabusEditions',
  '/editions',
  {
    query: SyllabusEditionsQuery,
    success: Responses.SyllabusEditions,
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const CreateSyllabusEditionEndpoint = HttpApiEndpoint.post(
  'CreateSyllabusEdition',
  '/editions',
  {
    payload: SyllabusEditionPayload,
    success: Responses.CreatedSyllabusEdition,
    error: [...staffOperationErrors, SyllabusNotFound, SyllabusConflict, SyllabusRefused],
  },
).middleware(AccountWriteLimit)

export const GetSyllabusEditionEndpoint = HttpApiEndpoint.get(
  'GetSyllabusEdition',
  '/editions/:editionId',
  {
    params: SyllabusEditionParams,
    success: Responses.SyllabusEditionDetails,
    error: [...staffOperationErrors, SyllabusNotFound],
  },
).middleware(AccountReadLimit)

export const SaveSyllabusInterpretationEndpoint = HttpApiEndpoint.post(
  'SaveSyllabusInterpretation',
  '/editions/:editionId/interpretations',
  {
    params: SyllabusEditionParams,
    payload: SyllabusInterpretationPayload,
    success: Responses.SavedInterpretation,
    error: [...staffOperationErrors, SyllabusNotFound, SyllabusRefused],
  },
).middleware(AccountWriteLimit)

export const ReadSyllabusEditionEndpoint = HttpApiEndpoint.post(
  'ReadSyllabusEdition',
  '/editions/:editionId/reading',
  {
    params: SyllabusEditionParams,
    success: Responses.SyllabusReading,
    error: [...staffOperationErrors, SyllabusNotFound, SyllabusRefused, CitationUnavailable],
  },
).middleware(AccountWriteLimit)

export const LookupCitationEndpoint = HttpApiEndpoint.get('LookupCitation', '/citations', {
  query: CitationQuery,
  success: Responses.LegalCitation,
  error: [...staffOperationErrors, SyllabusNotFound, CitationUnavailable],
}).middleware(AccountReadLimit)

export const GetScopedPathEndpoint = HttpApiEndpoint.get('GetScopedPath', '/paths/:pathId', {
  params: ScopedPathParams,
  success: Responses.ScopedPath,
  error: [...staffOperationErrors, SyllabusNotFound],
}).middleware(AccountReadLimit)

export const ReorderPathDocumentsEndpoint = HttpApiEndpoint.put(
  'ReorderPathDocuments',
  '/paths/:pathId/order',
  {
    params: ScopedPathParams,
    payload: PathDocumentOrderPayload,
    error: [...staffOperationErrors, SyllabusNotFound, SyllabusRefused],
  },
).middleware(AccountWriteLimit)

export const AdminSyllabiApi = HttpApiGroup.make('AdminSyllabi')
  .add(GetSyllabusOptionsEndpoint)
  .add(CreateSyllabusSeriesEndpoint)
  .add(ListSyllabusEditionsEndpoint)
  .add(CreateSyllabusEditionEndpoint)
  .add(GetSyllabusEditionEndpoint)
  .add(SaveSyllabusInterpretationEndpoint)
  .add(ReadSyllabusEditionEndpoint)
  .add(LookupCitationEndpoint)
  .add(GetScopedPathEndpoint)
  .add(ReorderPathDocumentsEndpoint)
  .middleware(Authentication)
  .prefix('/admin/syllabi')
