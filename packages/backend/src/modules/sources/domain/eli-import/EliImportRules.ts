import { listedEliAmendments } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  maxReferenceDocumentCodeLength,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { joinWithDivider } from '@inzpro/utils/string'
import { DateTime, Option, Schema } from 'effect'

import {
  type EliBuildFailure,
  EliBuildFailureReason,
  type EliAmendmentChange,
  type EliAmendments,
  type EliBuildReport,
} from '../EliBuildModel.js'
import { warningIdentity } from '../EliBuildRules.js'
import type { EliMetadata } from './EliPublication.js'

export const normalizeAmendments = (request: EliAmendments): EliAmendments => {
  if (request.mode !== listedEliAmendments) {
    return request
  }

  const unique = new Map(
    request.provisions.map(
      provision => [`${provision.identifier}:${provision.article}`, provision] as const,
    ),
  )

  const sorted = [...unique].sort(([left], [right]) =>
    left.localeCompare(right, 'en', { numeric: true }),
  )

  const [first, ...rest] = sorted.map(([, provision]) => provision)

  return first === undefined ? request : { ...request, provisions: [first, ...rest] }
}

export const importedDocumentCode = (identifier: EliIdentifier, attempt: number) => {
  const suffix = attempt === 1 ? '' : `-${attempt}`
  const base = `eli-${identifier.toLowerCase().replaceAll('/', '-')}`

  return ReferenceDocumentCode.make(
    base.slice(0, maxReferenceDocumentCodeLength - suffix.length) + suffix,
  )
}

export const isConsolidated = (act: {
  readonly identifier: EliIdentifier
  readonly documentIdentifier: EliIdentifier
}) => act.identifier !== act.documentIdentifier

const eliFileUrl = (identifier: EliIdentifier, form: 'tj' | 'ogl') =>
  `https://eli.gov.pl/eli/${identifier}/${form}`

export const promulgatedFileUrl = (identifier: EliIdentifier) => eliFileUrl(identifier, 'ogl')

export const baseFileUrl = (act: Parameters<typeof isConsolidated>[0]) =>
  isConsolidated(act) ? eliFileUrl(act.identifier, 'tj') : promulgatedFileUrl(act.identifier)

export const baseFileTitle = (
  act: Pick<EliMetadata, 'identifier' | 'documentIdentifier' | 'title' | 'label'>,
  original: Option.Option<Pick<EliMetadata, 'title'>>,
) =>
  joinWithDivider(
    [
      Option.match(original, {
        onSome: metadata => metadata.title.replace(/\.$/u, ''),
        onNone: () => act.title,
      }),
      `${isConsolidated(act) ? 't.j. ' : ''}${act.label}`,
    ],
    ' – ',
  )

export const consolidationLabel = (stateDate: DateTime.Utc) =>
  `tekst ujednolicony wg wykazu, stan na ${DateTime.formatIsoDateUtc(stateDate)}`

const instructionKey = ({ identifier, article, point, address }: EliAmendmentChange) =>
  JSON.stringify([identifier, article, point, address])

export const mergeReusedReport = (
  kept: EliBuildReport,
  built: EliBuildReport,
  published: boolean,
): EliBuildReport => {
  const known = new Set(kept.warnings.map(warningIdentity))

  const warnings = published
    ? kept.warnings.map(warning => ({ ...warning, handled: true }))
    : [...kept.warnings, ...built.warnings.filter(item => !known.has(warningIdentity(item)))]

  const previousOf = (report: EliBuildReport) =>
    Option.getOrNull(Option.map(report.comparison, value => value.previousEditionId))

  const sameBase = previousOf(kept) === previousOf(built)

  const rebuilt = new Map(built.changes.map(change => [instructionKey(change), change.instruction]))

  return {
    ...kept,
    amendmentBase: sameBase
      ? Option.orElse(kept.amendmentBase, () => built.amendmentBase)
      : kept.amendmentBase,
    changes: kept.changes.map(change => ({
      ...change,
      instruction: Option.orElse(
        change.instruction,
        () => rebuilt.get(instructionKey(change)) ?? Option.none(),
      ),
    })),
    warnings,
  }
}

export const failureReason = (error: EliBuildFailure): Option.Option<EliBuildFailureReason> =>
  Schema.is(EliBuildFailureReason)(error._tag) ? Option.some(error._tag) : Option.none()
