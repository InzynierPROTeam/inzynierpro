import type {
  SyllabusEditionPayload,
  SyllabusItemPayload,
} from '@inzpro/api-contracts/modules/syllabi/requests'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type {
  RequestedSyllabusItem,
  SyllabusEditionDetails,
} from '../domain/syllabi/SyllabusModel.js'

export const toEditionDetails = (
  payload: typeof SyllabusEditionPayload.Type,
): SyllabusEditionDetails => ({
  ...payload,
  publishedOn: utcIsoDateTimeToDateTimeUtc(payload.publishedOn),
  stateDate: utcIsoDateTimeToDateTimeUtc(payload.stateDate),
})

export const toInterpretationItems = (
  items: ReadonlyArray<SyllabusItemPayload>,
): ReadonlyArray<RequestedSyllabusItem> =>
  items.map(item => ({
    ...item,
    paths: item.paths.map(path => ({
      pathId: path.pathId,
      depth: Option.fromNullOr(path.depth),
    })),
    partialScope: Option.fromNullOr(item.partialScope),
  }))
