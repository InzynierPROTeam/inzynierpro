import { isDeepStrictEqual } from 'node:util'

import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  documentSectionSegment,
  isCitableDocumentSection,
  type DocumentSectionAddress,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { repealedSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import {
  articleCountMismatch,
  emptyUnit,
  numberingGap,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { hasRichContent } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'

import { withSiblingPositions } from './document-section.rules.js'
import type { EliBuildWarning } from './eli-build.model.js'
import type { DocumentSection } from './reference-document.model.js'

const firstLetter = 'a'
const letter = 'lit'
const article = 'art'
const paragraph = 'par'

const numberedDesignation = /^(\d+)([a-z]+|_\d+)?$/u

type Numbering = {
  readonly number: string | undefined
  readonly suffix: string
}

const readNumbering = (designation: string): Numbering => {
  const match = numberedDesignation.exec(designation)

  return { number: match?.[1], suffix: match === null ? designation : (match[2] ?? '') }
}

const romanDigits = new Map([
  ['i', 1],
  ['v', 5],
  ['x', 10],
  ['l', 50],
  ['c', 100],
  ['d', 500],
  ['m', 1000],
])

const romanValue = (text: string) => {
  const values = Array.from(text, digit => romanDigits.get(digit) ?? 0)

  return values.reduce(
    (total, value, index) => total + (value < (values[index + 1] ?? 0) ? -value : value),
    0,
  )
}

const nextLetters = (previous: string, next: string) => {
  if (previous.length === 0) {
    return next === firstLetter
  }

  if (next === previous + firstLetter) {
    return true
  }

  return (
    previous.slice(0, -1) === next.slice(0, -1) &&
    next.charCodeAt(next.length - 1) === previous.charCodeAt(previous.length - 1) + 1
  )
}

const isGap = (kind: string, previous: Numbering | undefined, current: Numbering) => {
  const { number, suffix } = current
  const { number: lastNumber, suffix: lastSuffix = '' } = previous ?? {}

  if (kind === letter) {
    return !nextLetters(lastSuffix, suffix)
  }

  if (number === undefined) {
    return romanValue(suffix) !== romanValue(lastSuffix) + 1
  }

  if (lastNumber !== number) {
    return Number(number) !== Number(lastNumber ?? 0) + 1 || suffix !== ''
  }

  if (suffix.startsWith('_')) {
    return (
      Number(suffix.slice(1)) !== (lastSuffix.startsWith('_') ? Number(lastSuffix.slice(1)) : 0) + 1
    )
  }

  return !nextLetters(lastSuffix.startsWith('_') ? '' : lastSuffix, suffix)
}

export const validateEliSections = (
  sections: ReadonlyArray<DocumentSection>,
  pdfArticleCount: Option.Option<number>,
) => {
  const warnings: Array<typeof EliBuildWarning.Type> = []
  const addresses = new Set<DocumentSectionAddress>()
  const parents = new Set(sections.flatMap(section => Option.toArray(section.parentAddress)))
  const previous = new Map<string, Numbering>()
  let duplicate = Option.none<DocumentSectionAddress>()
  let articleCount = 0

  for (const section of sections) {
    const { address, content, parentAddress, status } = section

    if (addresses.has(address) && Option.isNone(duplicate)) {
      duplicate = Option.some(address)
    }

    addresses.add(address)

    if (
      !Option.exists(content, hasRichContent) &&
      !parents.has(address) &&
      status !== repealedSection
    ) {
      warnings.push({
        resolutionAddress: Option.none(),
        handled: false,
        kind: emptyUnit,
        address: Option.some(address),
      })
    }

    if (!isCitableDocumentSection(address)) {
      continue
    }

    const { kind, designation } = documentSectionSegment(address)
    const current = readNumbering(designation)

    if (kind === article) {
      articleCount++
    }

    const key =
      kind === article || kind === paragraph ? kind : `${Option.getOrNull(parentAddress)}:${kind}`

    if (isGap(kind, previous.get(key), current)) {
      warnings.push({
        resolutionAddress: Option.none(),
        handled: false,
        kind: numberingGap,
        address: Option.some(address),
      })
    }

    previous.set(key, current)
  }

  if (Option.exists(pdfArticleCount, count => count !== articleCount)) {
    warnings.push({
      resolutionAddress: Option.none(),
      handled: false,
      kind: articleCountMismatch,
      address: Option.none(),
    })
  }

  return { duplicate, warnings }
}

export const commonSiblingPositions = (
  sections: ReadonlyArray<DocumentSection>,
  common: ReadonlySet<DocumentSectionAddress>,
) =>
  new Map(
    withSiblingPositions(
      sections.filter(section => common.has(section.address)),
      section => Option.getOrNull(section.parentAddress),
    ).map(section => [section.address, section.position]),
  )

export const compareEliSections = (
  previousEditionId: DocumentEditionId,
  previous: ReadonlyArray<DocumentSection>,
  next: ReadonlyArray<DocumentSection>,
) => {
  const old = new Map(previous.map(section => [section.address, section]))

  const common = new Set(
    next.flatMap(section => (old.has(section.address) ? [section.address] : [])),
  )

  const oldPositions = commonSiblingPositions(previous, common)
  const nextPositions = commonSiblingPositions(next, common)
  const added: Array<DocumentSectionAddress> = []
  const changed: Array<DocumentSectionAddress> = []

  for (const section of next) {
    const earlier = old.get(section.address)

    if (earlier === undefined) {
      added.push(section.address)
    } else if (
      !isDeepStrictEqual(earlier, section) ||
      oldPositions.get(section.address) !== nextPositions.get(section.address)
    ) {
      changed.push(section.address)
    }

    old.delete(section.address)
  }

  return { previousEditionId, added, changed, removed: [...old.keys()] }
}

export const warningIdentity = (warning: typeof EliBuildWarning.Type) =>
  JSON.stringify([
    warning.kind,
    Option.getOrNull(warning.address),
    warning.instruction,
    warning.reason,
  ])
