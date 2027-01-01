import {
  expertVerification,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Option } from 'effect'

import type { DraftVerification, EssentialReference } from './QuestionDraft.js'

export const coversEssentialReferences = (
  verification: DraftVerification,
  essential: ReadonlyArray<EssentialReference>,
) => {
  if (verification.kind === expertVerification) {
    return essential.length === 0
  }

  const checked = new Set(verification.references.map(reference => reference.position))

  return (
    essential.length > 0 &&
    checked.size === verification.references.length &&
    checked.size === essential.length &&
    essential.every(reference => checked.has(reference.position))
  )
}

export const locatesEssentialReferences = (essential: ReadonlyArray<EssentialReference>) =>
  essential.every(reference => reference.isLocated)

export const checksCurrentEditions = (
  verification: DraftVerification,
  essential: ReadonlyArray<EssentialReference>,
) =>
  verification.kind !== sourceVerification ||
  verification.references.every(checked =>
    essential.some(
      reference =>
        reference.position === checked.position &&
        reference.isCitedInCurrentEdition &&
        Option.contains(reference.currentEditionId, checked.editionId),
    ),
  )

export const keepsCheckedEditions = (essential: ReadonlyArray<EssentialReference>) =>
  essential.every(({ currentEditionId, verifiedEditionId }) =>
    Option.exists(verifiedEditionId, editionId => Option.contains(currentEditionId, editionId)),
  )

export const checkedReferences = (verification: DraftVerification) =>
  verification.kind === sourceVerification ? verification.references : []

export const expertReasoning = (verification: DraftVerification) =>
  verification.kind === expertVerification
    ? Option.some(verification.reasoning)
    : Option.none<string>()

const normalized = (text: string) =>
  text
    .replace(/[„“”«»]/gu, '"')
    .replace(/[‘’‚]/gu, "'")
    .replace(/\p{Dash}/gu, '-')
    .replace(/\s+/gu, ' ')
    .trim()

export const minimumQuotedWords = 3

const wordCharacter = /[\p{L}\p{N}]/u

const withoutClosingPunctuation = (text: string) => normalized(text).replace(/[\s;,.:]+$/u, '')

const occursAsWholeWords = (text: string, literal: string) => {
  const pattern = literal.replace(/[\\^$.*+?()[\]{}|]/gu, '\\$&')

  return new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, 'u').test(text)
}

export const containsQuote = (provisions: ReadonlyArray<string>, quote: string) => {
  const literal = normalized(quote)

  if (!wordCharacter.test(literal)) {
    return false
  }

  const unit = provisions.join(' ')

  const quotesWholeProvision = [...provisions, unit].some(
    provision => withoutClosingPunctuation(provision) === withoutClosingPunctuation(quote),
  )

  return (
    quotesWholeProvision ||
    (literal.split(' ').filter(word => wordCharacter.test(word)).length >= minimumQuotedWords &&
      occursAsWholeWords(normalized(unit), literal))
  )
}

export const maximumVerifiedChecks = 5
