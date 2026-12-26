import {
  amendmentUnresolved,
  type EliAmendmentWarningReason,
  listedEliAmendments,
} from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { DateTime, Option } from 'effect'

import type { EliAmendmentChange, EliAmendments, EliBuildWarning } from '../EliBuildModel.js'
import type { DocumentSection } from '../ReferenceDocumentModel.js'
import {
  applyEliInstruction,
  type EliAmendingArticle,
  type EliParsedInstruction,
} from './EliAmendmentRules.js'
import type { EliBaseText } from './EliDocumentModel.js'
import type { EliMetadata } from './EliPublication.js'

type Warning = typeof EliBuildWarning.Type

export type PlannedAmendment = {
  readonly metadata: EliMetadata
  readonly article: string
  readonly point: EliParsedInstruction
  readonly date: DateTime.Utc
}

export type AmendingActPlan = {
  readonly amendments: ReadonlyArray<PlannedAmendment>
  readonly provisions: ReadonlyArray<string>
  readonly warnings: ReadonlyArray<Warning>
  readonly date: DateTime.Utc
}

const warning = (instruction: string): Warning => ({
  handled: false,
  resolutionAddress: Option.none(),
  kind: amendmentUnresolved,
  address: Option.none(),
  instruction,
})

const unavailable = (reason: EliAmendmentWarningReason, citation: string) => ({
  ...warning(citation),
  reason,
})

export const amendmentOrder = (
  left: { readonly metadata: EliMetadata; readonly date: DateTime.Utc },
  right: { readonly metadata: EliMetadata; readonly date: DateTime.Utc },
) =>
  DateTime.Order(left.date, right.date) ||
  DateTime.Order(left.metadata.promulgatedAt, right.metadata.promulgatedAt) ||
  left.metadata.identifier.localeCompare(right.metadata.identifier, 'en', { numeric: true })

export const startingText = (base: EliBaseText, stateDate: DateTime.Utc) => {
  const precedesBase = DateTime.isLessThan(stateDate, base.stateDate)

  return {
    sections: precedesBase ? [] : base.sections,
    warnings: [
      ...(base.hasHtml ? [] : [unavailable('baseHtmlUnavailable', base.identifier)]),
      ...(precedesBase ? [unavailable('stateDateBeforeBase', base.identifier)] : []),
    ],
  }
}

export const listedArticles = (request: EliAmendments) => {
  const listed = new Map<EliIdentifier, Array<string>>()

  if (request.mode === listedEliAmendments) {
    for (const { identifier, article } of request.provisions) {
      const current = listed.get(identifier) ?? []
      current.push(article)
      listed.set(identifier, current)
    }
  }

  return listed
}

export const amendingActCandidates = (
  document: EliMetadata,
  request: EliAmendments,
  baseStateDate: DateTime.Utc,
): ReadonlyArray<EliIdentifier> => {
  if (request.mode === listedEliAmendments) {
    return [...listedArticles(request).keys()]
  }

  return [...Map.groupBy(document.amendments, relation => relation.id)].flatMap(
    ([identifier, relations]) =>
      relations.some(
        ({ date }) => Option.isNone(date) || DateTime.isGreaterThan(date.value, baseStateDate),
      )
        ? [identifier]
        : [],
  )
}

export const planAmendingAct = (input: {
  readonly metadata: EliMetadata
  readonly articles: ReadonlyArray<EliAmendingArticle>
  readonly requested: ReadonlyArray<string> | undefined
  readonly document: EliMetadata
  readonly baseStateDate: DateTime.Utc
  readonly stateDate: DateTime.Utc
}): Option.Option<AmendingActPlan> => {
  const { metadata, articles, requested, document, baseStateDate, stateDate } = input
  const identifier = metadata.identifier

  const directDates = metadata.amendedActs.filter(relation => relation.id === document.identifier)
  const reverseDates = document.amendments.filter(relation => relation.id === identifier)

  const dates = new Map(
    [...directDates, ...reverseDates].flatMap(({ date }) =>
      Option.isSome(date) ? [[DateTime.toEpochMillis(date.value), date.value] as const] : [],
    ),
  )

  const ordinaryDate = dates.size === 1 ? dates.values().next().value : undefined

  const due = (date: DateTime.Utc | undefined) =>
    date === undefined ||
    (DateTime.isGreaterThan(date, baseStateDate) && !DateTime.isGreaterThan(date, stateDate))

  const amendments: Array<PlannedAmendment> = []
  const provisions: Array<string> = []
  const warnings: Array<Warning> = []

  if (requested === undefined && articles.length === 0 && due(ordinaryDate)) {
    provisions.push(identifier)
    warnings.push(unavailable('articleUnidentified', identifier))
  }

  for (const article of requested ?? articles.map(entry => entry.article)) {
    const provision = `${identifier} art.${article}`
    const parsed = articles.find(entry => entry.article === article)

    if (parsed === undefined || !parsed.targetConfirmed) {
      if (due(ordinaryDate)) {
        provisions.push(provision)
        warnings.push(
          unavailable(
            requested === undefined ? 'articleUnidentified' : 'articleUnavailable',
            provision,
          ),
        )
      }

      continue
    }

    let articleIncluded = false

    for (const point of parsed.points) {
      const exceptions = parsed.commencements.filter(
        ({ point: prefix }) =>
          prefix === '' || point.point === prefix || point.point.startsWith(`${prefix}/`),
      )

      const [exception] = exceptions
      let date = ordinaryDate

      if (exception !== undefined) {
        date = exceptions.length === 1 ? Option.getOrUndefined(exception.date) : undefined
      }

      if (!due(date)) {
        continue
      }

      articleIncluded = true

      if (date === undefined) {
        warnings.push({
          ...unavailable('uncertainEffectiveDate', `${provision} ${point.point}`.trim()),
          address: point.address,
        })
        continue
      }

      amendments.push({ metadata, article, point, date })
    }

    if (articleIncluded) {
      provisions.push(provision)
    }
  }

  if (provisions.length === 0) {
    return Option.none()
  }

  const [earliest] = amendments.map(amendment => amendment.date).sort(DateTime.Order)

  return Option.some({
    amendments,
    provisions,
    warnings,
    date: earliest ?? ordinaryDate ?? metadata.effectiveFrom,
  })
}

export const applyAmendments = (
  base: ReadonlyArray<DocumentSection>,
  amendments: ReadonlyArray<PlannedAmendment>,
) => {
  const changes: Array<EliAmendmentChange> = []
  const warnings: Array<Warning> = []
  let sections = base

  for (const { metadata, article, point } of amendments.toSorted(amendmentOrder)) {
    const amended =
      point.instruction === undefined ? undefined : applyEliInstruction(sections, point.instruction)

    if (amended === undefined) {
      warnings.push({
        ...warning(`${metadata.identifier} art.${article} ${point.point}: ${point.text}`),
        address: point.address,
      })
      continue
    }

    const before = new Map(sections.map(unit => [unit.address, unit]))
    const after = new Map(amended.map(unit => [unit.address, unit]))

    for (const address of new Set([...before.keys(), ...after.keys()])) {
      if (before.get(address) !== after.get(address)) {
        changes.push({
          identifier: metadata.identifier,
          article,
          point: point.point,
          instruction: Option.some(point.text),
          address,
        })
      }
    }

    sections = amended
  }

  return { sections, changes, warnings }
}
