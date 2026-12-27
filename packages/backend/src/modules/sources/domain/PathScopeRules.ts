import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'

import type { ListStatus, PathListStatuses, StudiedPathScope } from './PathScopeModel.js'

const statusOf = (
  label: Option.Option<string>,
  namesSessions: boolean,
  isCurrent: boolean,
): Option.Option<ListStatus> =>
  namesSessions ? Option.map(label, listLabel => ({ listLabel, isCurrent })) : Option.none()

export const listStatusesOf = (scope: StudiedPathScope): PathListStatuses =>
  scope.learnerHasSession
    ? {
        acts: statusOf(scope.actsLabel, scope.namesActsSessions, scope.namesLearnerActsSession),
        standards: statusOf(
          scope.standardsLabel,
          scope.namesStandardsSessions,
          scope.namesLearnerStandardsSession,
        ),
      }
    : noListStatuses

export const noListStatuses: PathListStatuses = { acts: Option.none(), standards: Option.none() }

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
