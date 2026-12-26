import type {
  EditionPayload,
  SaveUnitPayload,
  SourceDocumentPayload,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

export const toDocumentDetails = (payload: typeof SourceDocumentPayload.Type) => ({
  ...payload,
  description: Option.fromNullishOr(payload.description),
  eliIdentifier: Option.fromNullishOr(payload.eliIdentifier),
})

export const toEditionDetails = (payload: typeof EditionPayload.Type) => ({
  ...payload,
  effectiveFrom: utcIsoDateTimeToDateTimeUtc(payload.effectiveFrom),
  pdfAssetId: Option.fromNullishOr(payload.pdfAssetId),
  baseText: Option.fromNullishOr(payload.baseText),
  stateDate: Option.map(Option.fromNullishOr(payload.stateDate), utcIsoDateTimeToDateTimeUtc),
})

export const toUnitEdit = (payload: typeof SaveUnitPayload.Type) => ({
  originalAddress: Option.fromNullishOr(payload.originalAddress),
  warning: Option.fromNullishOr(payload.warning),
  position: payload.position,
  unit: {
    address: payload.address,
    parentAddress: Option.fromNullishOr(payload.parentAddress),
    title: Option.fromNullishOr(payload.title),
    marker: Option.fromNullishOr(payload.marker),
    status: payload.status,
    content: Option.fromNullishOr(payload.content),
  },
})
