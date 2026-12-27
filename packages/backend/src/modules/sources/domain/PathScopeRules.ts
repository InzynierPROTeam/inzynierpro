import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'

import type { PathScopeNotice, StudiedPathScope } from './PathScopeModel.js'

export const noticeOf = ({
  label,
  namesSessions,
  namesLearnerSession,
  learnerHasSession,
}: StudiedPathScope): Option.Option<PathScopeNotice> =>
  learnerHasSession && namesSessions && !namesLearnerSession
    ? Option.some({ listLabel: label })
    : Option.none()

export const ordersEveryDocument = (
  documentIds: ReadonlyArray<ReferenceDocumentId>,
  ordered: ReadonlyArray<ReferenceDocumentId>,
) => {
  const requested = new Set(ordered)

  return (
    requested.size === ordered.length &&
    requested.size === documentIds.length &&
    documentIds.every(id => requested.has(id))
  )
}
