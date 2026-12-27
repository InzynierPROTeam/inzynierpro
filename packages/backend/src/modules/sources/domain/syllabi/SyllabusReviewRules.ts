import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  actSyllabusItem,
  addedSyllabusItem,
  amendmentsAspect,
  applicabilityAspect,
  changedSyllabusItem,
  depthAspect,
  failedBuildBlocker,
  notInterpretedBlocker,
  openBuildWarningsBlocker,
  partialScopeAspect,
  pendingBuildBlocker,
  removedSyllabusItem,
  type SyllabusBlocker,
  type SyllabusChange,
  type SyllabusChangeAspect,
  unpublishedEditionBlocker,
  unreadRowsBlocker,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { DateTime, Option } from 'effect'

import type { SyllabusItem } from './SyllabusModel.js'
import { amendmentsKey } from './SyllabusRules.js'

export type SyllabusDifference = {
  readonly change: SyllabusChange
  readonly title: string
  readonly aspects: ReadonlyArray<SyllabusChangeAspect>
}

export type BuildState = {
  readonly failed: boolean
  readonly editionId: Option.Option<DocumentEditionId>
  readonly published: boolean
  readonly openWarnings: boolean
}

export type SyllabusBlocking = {
  readonly blocker: SyllabusBlocker
  readonly title: Option.Option<string>
}

export type SyllabusReading = {
  readonly unreadableRows: number
  readonly readAt: DateTime.Utc
}

const itemKey = ({ target }: SyllabusItem) =>
  target.kind === actSyllabusItem ? target.identifier : target.documentId

const applicabilityKey = (item: SyllabusItem) =>
  item.paths
    .map(path => path.pathId)
    .toSorted()
    .join()

const depthKey = (item: SyllabusItem, shared: ReadonlySet<string>) =>
  item.paths
    .filter(path => shared.has(path.pathId))
    .map(path => `${path.pathId}:${Option.getOrElse(path.depth, () => '')}`)
    .toSorted()
    .join()

const scopeKey = (item: SyllabusItem) =>
  [Option.getOrElse(item.partialScope, () => ''), ...item.coveredUnits.toSorted()].join()

const buildKey = ({ target }: SyllabusItem) =>
  target.kind === actSyllabusItem ? amendmentsKey(target.amendments) : ''

const changedAspects = (
  before: SyllabusItem,
  after: SyllabusItem,
): ReadonlyArray<SyllabusChangeAspect> => {
  const earlierPaths = new Set<string>(before.paths.map(path => path.pathId))

  const shared = new Set<string>(
    after.paths.map(path => path.pathId).filter(id => earlierPaths.has(id)),
  )

  return [
    ...(buildKey(before) === buildKey(after) ? [] : [amendmentsAspect]),
    ...(applicabilityKey(before) === applicabilityKey(after) ? [] : [applicabilityAspect]),
    ...(depthKey(before, shared) === depthKey(after, shared) ? [] : [depthAspect]),
    ...(scopeKey(before) === scopeKey(after) ? [] : [partialScopeAspect]),
  ]
}

export const differences = (
  previous: ReadonlyArray<SyllabusItem>,
  current: ReadonlyArray<SyllabusItem>,
): ReadonlyArray<SyllabusDifference> => {
  const earlier = new Map(previous.map(item => [itemKey(item), item]))
  const kept = new Set(current.map(itemKey))

  return [
    ...current.flatMap((item): ReadonlyArray<SyllabusDifference> => {
      const before = earlier.get(itemKey(item))

      if (before === undefined) {
        return [{ change: addedSyllabusItem, title: item.title, aspects: [] }]
      }

      const aspects = changedAspects(before, item)

      return aspects.length === 0
        ? []
        : [{ change: changedSyllabusItem, title: item.title, aspects }]
    }),
    ...previous.flatMap((item): ReadonlyArray<SyllabusDifference> =>
      kept.has(itemKey(item))
        ? []
        : [{ change: removedSyllabusItem, title: item.title, aspects: [] }],
    ),
  ]
}

const buildBlocker = (state: BuildState | undefined): Option.Option<SyllabusBlocker> => {
  if (state?.failed) {
    return Option.some(failedBuildBlocker)
  }

  if (state === undefined || Option.isNone(state.editionId)) {
    return Option.some(pendingBuildBlocker)
  }

  if (state.published) {
    return Option.none()
  }

  return Option.some(state.openWarnings ? openBuildWarningsBlocker : unpublishedEditionBlocker)
}

export const blockers = (
  interpretation: Option.Option<{
    readonly items: ReadonlyArray<SyllabusItem>
    readonly savedAt: DateTime.Utc
  }>,
  reading: Option.Option<SyllabusReading>,
  builds: ReadonlyMap<EliBuildId, BuildState>,
  currentEditions: ReadonlyMap<ReferenceDocumentId, Option.Option<DocumentEditionId>>,
): ReadonlyArray<SyllabusBlocking> => {
  const isUnread = Option.exists(
    reading,
    ({ unreadableRows, readAt }) =>
      unreadableRows > 0 &&
      Option.match(interpretation, {
        onNone: () => true,
        onSome: ({ savedAt }) => DateTime.isGreaterThan(readAt, savedAt),
      }),
  )

  return [
    ...(isUnread ? [{ blocker: unreadRowsBlocker, title: Option.none<string>() }] : []),
    ...Option.match(interpretation, {
      onNone: () => [{ blocker: notInterpretedBlocker, title: Option.none<string>() }],
      onSome: ({ items }) =>
        items.flatMap((item): ReadonlyArray<SyllabusBlocking> => {
          if (item.target.kind !== actSyllabusItem) {
            const edition = currentEditions.get(item.target.documentId) ?? Option.none()

            return Option.isSome(edition)
              ? []
              : [{ blocker: unpublishedEditionBlocker, title: Option.some(item.title) }]
          }

          return Option.match(buildBlocker(builds.get(item.target.buildId)), {
            onNone: () => [],
            onSome: blocker => [{ blocker, title: Option.some(item.title) }],
          })
        }),
    }),
  ]
}
