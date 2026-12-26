import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliStateDate } from '@inzpro/domain/modules/learning-content/eli-build'
import { DateTime, Option, Result, Schema } from 'effect'
import { JSDOM } from 'jsdom'

import {
  addUnit,
  repealUnit,
  replaceUnit,
  replaceWordsInUnit,
  type EliParsedInstruction,
  type EliCommencement,
} from '../../domain/eli-import/EliAmendmentRules.js'
import * as FileEliContentParsing from './FileEliContentParsing.js'
import * as FileEliStructureParsing from './FileEliStructureParsing.js'

const addition = 'dodaje się'
const repeal = 'uchyla się'
const replacement = 'otrzymuje brzmienie'

const references = /\b(art|ust|pkt|lit)\.?\s+([1-9]\d*[a-z]*|[a-z])\b/giu
const decodeAddress = Schema.decodeUnknownOption(DocumentSectionAddress)

const targetAddress = (text: string, context: string) => {
  const segments = context.split('/').filter(Boolean)
  const ranks = ['art', 'ust', 'pkt', 'lit']

  for (const [, kind = '', value = ''] of text.matchAll(references)) {
    const rank = ranks.indexOf(kind.toLowerCase())
    const rankOfLast = () => ranks.indexOf(segments.at(-1)?.split(':')[0] ?? '')

    while (segments.length > 0 && rankOfLast() >= rank) {
      segments.pop()
    }

    segments.push(`${kind.toLowerCase()}:${value.toLowerCase()}`)
  }

  return segments.join('/')
}

const readInstruction = (
  text: string,
  quote: Element | undefined,
  context: string,
  point: string,
): EliParsedInstruction => {
  const verb = /otrzymuje brzmienie|dodaje się|uchyla się|wyrazy\s+„/iu.exec(text)
  const operation = verb?.[0].toLowerCase()
  const subject = verb === null ? text : text.slice(0, verb.index)
  const afterVerb = verb === null ? '' : text.slice(verb.index + verb[0].length)
  const anchor = /(?:^|\s)po\s+/iu.test(subject)

  const targetInSubject = targetAddress(subject, context)

  const targetExpression =
    operation === addition || operation === repeal
      ? afterVerb.replace(/\s+w brzmieniu:?$/iu, '')
      : subject

  const address = decodeAddress(targetAddress(targetExpression, targetInSubject))
  const unresolved = { point, text, address }
  const subjectRemainder = subject.replace(references, '').trim()

  const targetRemainder = targetExpression
    .replace(references, '')
    .replace(/[.;,:)]/gu, '')
    .trim()

  if (Option.isNone(address) || verb === null) {
    return unresolved
  }

  const target = address.value

  if (operation === repeal || operation === addition) {
    if (
      !/^(?:w\s+po|w|po)?$/iu.test(subjectRemainder.replace(/\s+/gu, ' ')) ||
      targetRemainder !== '' ||
      !Array.from(targetExpression.matchAll(references)).length ||
      /[,–-]/u.test(targetExpression.replace(/[,;.]$/u, ''))
    ) {
      return unresolved
    }

    if (operation === repeal) {
      return { ...unresolved, instruction: { operation: repealUnit, address: target } }
    }
  } else if (!/^(?:w\s*)*$/iu.test(subjectRemainder)) {
    return unresolved
  }

  const words = /wyrazy\s+„([^”]+)”\s+zastępuje się wyrazami\s+„([^”]+)”[.;,]?$/iu.exec(text)

  const [, wordsBefore, wordsAfter] = words ?? []

  if (wordsBefore !== undefined && wordsAfter !== undefined) {
    return {
      ...unresolved,
      instruction: {
        operation: replaceWordsInUnit,
        address: target,
        before: wordsBefore,
        after: wordsAfter,
      },
    }
  }

  if (
    quote !== undefined &&
    ((operation === replacement && /^\s*:\s*$/u.test(afterVerb)) || operation === addition)
  ) {
    const roots = Array.from(quote.querySelector(':scope > .cite-body')?.children ?? [])
      .flatMap(FileEliStructureParsing.unitsAndContent)
      .filter(node => node.matches('.unit'))

    const [root] = roots

    if (root === undefined || roots.length !== 1) {
      return unresolved
    }

    const parent = Option.getOrNull(decodeAddress(target.split('/').slice(0, -1).join('/')))

    const units = Result.getSuccess(
      Result.flatMap(
        Result.try(() => FileEliStructureParsing.importUnit(root, parent)),
        imported => imported,
      ),
    )

    if (Option.isNone(units)) {
      return unresolved
    }

    return {
      ...unresolved,
      instruction: {
        operation: operation === addition ? addUnit : replaceUnit,
        address: target,
        units: units.value,
        after: anchor
          ? Option.getOrUndefined(decodeAddress(targetAddress(subject, context)))
          : undefined,
      },
    }
  }

  return unresolved
}

const enumeration = 'ul[data-template="xEnum"]'

const readPoints = (
  unit: Element,
  context: string,
  point: string,
): ReadonlyArray<EliParsedInstruction> => {
  const inner = unit.querySelector(':scope > .unit-inner') ?? unit
  const elements = Array.from(inner.children).flatMap(FileEliStructureParsing.unitsAndContent)

  const nested = elements.flatMap(node => {
    if (node.matches('.unit')) {
      const designation = node.getAttribute('data-id') ?? node.id.split('-').at(-1) ?? ''

      return [{ node, designation }]
    }

    return node.matches(enumeration)
      ? Array.from(node.querySelectorAll(':scope > li')).map((item, index) => ({
          node: item,
          designation: `tir_${index + 1}`,
        }))
      : []
  })

  const text = elements
    .filter(node => !node.matches(`.unit, .cite-box, ${enumeration}`))
    .map(FileEliContentParsing.printedText)
    .join(' ')
    .trim()

  if (nested.length > 0) {
    const scope = targetAddress(text, context)

    const preamble = /(?:wprowadza się następujące zmiany|[:])$/iu.test(text)
      ? []
      : [readInstruction(text, undefined, context, point)]

    return [
      ...preamble,
      ...nested.flatMap(({ node, designation }) =>
        readPoints(node, scope, point.length === 0 ? designation : `${point}/${designation}`),
      ),
    ]
  }

  const quotes = elements.filter(node => node.matches('.cite-box'))

  return [readInstruction(text, quotes.length === 1 ? quotes[0] : undefined, context, point)]
}

const commencements = /\bwchodz(?:i|ą) w życie\b/giu
const commencementDate = /\bz dniem (\d{1,2}) ([a-ząćęłńóśźż]+) (\d{4}) r\./iu
const exception = /\bz wyjątkiem\b/iu
const amendmentLeadIn = /^w (?:ustawie|rozporządzeniu|dekrecie)\b/iu

const articleReferences =
  /\bart\.\s+([1-9]\d*[a-z]*)(?:\s*[–-]\s*(?:art\.\s+)?([1-9]\d*[a-z]*))?/giu

const pointKinds = new Map([
  ['ust', 'pass'],
  ['pkt', 'pint'],
  ['lit', 'lett'],
])

const statedDate = (text: string) => {
  const match = commencementDate.exec(text)

  const month =
    match?.[2] === undefined
      ? 0
      : FileEliStructureParsing.polishMonths.indexOf(match[2].toLowerCase()) + 1

  if (match?.[1] === undefined || month === 0) {
    return Option.none()
  }

  const iso = `${match[3]}-${String(month).padStart(2, '0')}-${match[1].padStart(2, '0')}`

  return Schema.is(EliStateDate)(iso) ? DateTime.make(iso) : Option.none()
}

const timedClauses = (clause: string) => {
  const timings = Array.from(clause.matchAll(commencements))

  if (timings.length === 0) {
    return [{ cite: clause, timing: Option.none<string>() }]
  }

  return timings.map((timing, index) => {
    const previous = timings[index - 1]
    const start = previous === undefined ? 0 : previous.index + previous[0].length

    return {
      cite: clause.slice(start, timing.index),
      timing: Option.some(
        timings.length === 1 ? clause : clause.slice(timing.index, timings[index + 1]?.index),
      ),
    }
  })
}

const citedPoint = (segment: string) =>
  Array.from(segment.matchAll(references))
    .slice(1)
    .flatMap(([, kind, designation]) => {
      const unit = pointKinds.get(kind?.toLowerCase() ?? '')

      return unit === undefined ? [] : [`${unit}_${designation}`]
    })
    .join('/')

const isCitedBy = (article: string, start: string, end: string | undefined) =>
  start === article ||
  (end !== undefined &&
    article.localeCompare(start, 'pl', { numeric: true }) >= 0 &&
    article.localeCompare(end, 'pl', { numeric: true }) <= 0)

const readCommencements = (
  lines: ReadonlyArray<string>,
  article: string,
): ReadonlyArray<EliCommencement> =>
  lines.flatMap(line => {
    const exceptionStart = exception.exec(line)

    const clause =
      exceptionStart === null ? line : line.slice(exceptionStart.index + exceptionStart[0].length)

    return timedClauses(clause).flatMap(({ cite, timing }) => {
      const citations = Array.from(cite.matchAll(articleReferences))

      return citations.flatMap((citation, index) => {
        const [, start, end] = citation

        if (start === undefined || !isCitedBy(article, start, end)) {
          return []
        }

        const segment = cite.slice(citation.index, citations[index + 1]?.index)
        const ambiguous = /[–-]|\b(?:i|oraz|do)\s+\d/iu.test(segment)
        const date = ambiguous ? Option.none() : Option.flatMap(timing, statedDate)

        return [{ point: ambiguous ? '' : citedPoint(segment), date }]
      })
    })
  })

export const readEliAmendingArticles = (
  html: string,
  acceptedIdentifiers: ReadonlyArray<string>,
  documentTitle: string,
  articles: ReadonlyArray<string> | undefined,
) => {
  const window = new JSDOM(html).window

  try {
    const root = window.document

    const title = documentTitle
      .replace(/\.$/u, '')
      .split(/\s+[–-]\s+/u)
      .at(-1)
      ?.toLowerCase()

    const units = Array.from(root.querySelectorAll('.unit_arti[data-id]')).filter(
      node => node.closest('.cite-box') === null,
    )

    const commencementLines = units
      .filter(unit =>
        /^Ustawa wchodzi w życie/iu.test(
          FileEliContentParsing.printedText(
            unit.querySelector(':scope > .unit-inner > [data-template="xText"]'),
          ),
        ),
      )
      .flatMap(unit =>
        Array.from(unit.querySelectorAll('[data-template="xText"]')).map(
          FileEliContentParsing.printedText,
        ),
      )

    return units.flatMap(node => {
      const designation = node.getAttribute('data-id')?.replace(/^arti_/u, '') ?? ''

      if (articles !== undefined && !articles.includes(designation)) {
        return []
      }

      const introduction = node.querySelector(':scope > .unit-inner > [data-template="xText"]')
      const leadIn = FileEliContentParsing.printedText(introduction)

      const links = Array.from(
        introduction?.querySelectorAll('a.pro-lexlink, span.pro-lexlink') ?? [],
      ).filter(link => link.closest('.xHidden') === null)

      const firstLink = links[0]
      const href = firstLink?.getAttribute('href')

      const targetConfirmed =
        amendmentLeadIn.test(leadIn) &&
        firstLink !== undefined &&
        (href === null || href === undefined
          ? (title !== undefined &&
              FileEliContentParsing.printedText(firstLink)
                .replace(/^(?:ustawie|rozporządzeniu|dekrecie)\s+[–-]\s+/iu, '')
                .replace(/\.$/u, '')
                .toLowerCase() === title) ||
            (title !== undefined &&
              /^(?:ustawie|rozporządzeniu|dekrecie) z dnia /iu.test(
                FileEliContentParsing.printedText(firstLink),
              ) &&
              FileEliContentParsing.printedText(firstLink)
                .replace(/\.$/u, '')
                .toLowerCase()
                .endsWith(` ${title}`))
          : acceptedIdentifiers.some(identifier => href.endsWith(`/${identifier}/text.html`)))

      if (!targetConfirmed) {
        const possiblyAmends =
          amendmentLeadIn.test(leadIn) &&
          (firstLink === undefined || (title !== undefined && leadIn.toLowerCase().includes(title)))

        if (articles === undefined && !possiblyAmends) {
          return []
        }

        return [{ article: designation, targetConfirmed: false, commencements: [], points: [] }]
      }

      if (introduction !== null && firstLink !== undefined) {
        const range = root.createRange()
        range.setStart(introduction, 0)
        range.setEndAfter(firstLink)
        range.deleteContents()
      }

      node.querySelectorAll('.xHidden, .gloss-link, .tooltip-text').forEach(note => note.remove())

      return [
        {
          article: designation,
          targetConfirmed: true,
          commencements: readCommencements(commencementLines, designation),
          points: readPoints(node, '', ''),
        },
      ]
    })
  } finally {
    window.close()
  }
}
