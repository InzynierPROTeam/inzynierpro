import {
  discoverEliAmendments,
  EliStateDate,
  listedEliAmendments,
} from '@inzpro/domain/modules/learning-content/eli-build'
import {
  actSyllabusItem,
  byDateAmendmentMode,
  listedAmendmentMode,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { DateTime, Option } from 'effect'

import type { EliAmendments } from '../EliBuildModel.js'
import type { RequestedSyllabusTarget, SyllabusAmendments, SyllabusItem } from './SyllabusModel.js'

export const toEliAmendments = (
  amendments: SyllabusAmendments,
  stateDate: DateTime.Utc,
): Option.Option<EliAmendments> => {
  const date = EliStateDate.make(DateTime.formatIsoDateUtc(stateDate))

  switch (amendments.mode) {
    case listedAmendmentMode:
      return Option.some({
        mode: listedEliAmendments,
        stateDate: date,
        provisions: amendments.provisions,
      })
    case byDateAmendmentMode:
      return Option.some({ mode: discoverEliAmendments, stateDate: date })
    default:
      return Option.none()
  }
}

export const amendmentsKey = (amendments: SyllabusAmendments) =>
  amendments.mode === listedAmendmentMode
    ? amendments.provisions
        .map(provision => `${provision.identifier}#${provision.article}`)
        .toSorted()
        .join()
    : amendments.mode

export const carriedBuild = (
  target: Extract<RequestedSyllabusTarget, { kind: typeof actSyllabusItem }>,
  previous: ReadonlyArray<SyllabusItem>,
) =>
  Option.fromUndefinedOr(
    previous
      .flatMap(item => (item.target.kind === actSyllabusItem ? [item.target] : []))
      .find(
        candidate =>
          candidate.identifier === target.identifier &&
          amendmentsKey(candidate.amendments) === amendmentsKey(target.amendments),
      )?.buildId,
  )
