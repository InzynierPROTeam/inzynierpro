import type { OffsetPage } from '@inzpro/domain/common/pagination'
import { toMarkdown } from '@inzpro/rich-content/to-markdown'
import { DateTime, Option } from 'effect'
import type { DocumentSection } from '~backend/modules/sources/public.js'

import type { ContentPath, RevisionReference } from '../domain/CatalogueModel.js'
import type {
  OralQuestionSummary,
  OralRevision,
  OralRevisionSummary,
} from '../domain/OralCatalogueModel.js'
import type { ContentDocument, FoundFragment } from '../domain/ReferenceCatalogueModel.js'
import type {
  WrittenQuestionSummary,
  WrittenRevision,
  WrittenRevisionSummary,
} from '../domain/WrittenCatalogueModel.js'

export const excerptLength = 300

const isoOrNull = (value: Option.Option<DateTime.Utc>) =>
  Option.getOrNull(Option.map(value, DateTime.formatIso))

const editionOrNull = <Id>(id: Option.Option<Id>, label: Option.Option<string>) =>
  Option.getOrNull(Option.all({ id, label }))

export const toWrittenMatch = (question: WrittenQuestionSummary) => ({
  snippet: question.snippet ?? question.body,
  approximate: question.approximate ?? false,
  questionId: question.questionId,
  documentAbbreviation: question.documentAbbreviation,
  body: question.body,
  state: question.state,
  draftState: question.draftState,
  pathCount: question.pathCount,
  openWorkItemCount: question.openWorkItemCount,
})

export const toOralMatch = (question: OralQuestionSummary) => ({
  snippet: question.snippet ?? question.body,
  approximate: question.approximate ?? false,
  questionId: question.questionId,
  categoryName: question.categoryName,
  body: question.body,
  state: question.state,
  draftState: question.draftState,
  pathCount: question.pathCount,
  openWorkItemCount: question.openWorkItemCount,
})

export const toPathName = ({ id, name }: ContentPath) => ({ id, name })

export const toDocumentMatch = (document: ContentDocument) => ({
  snippet: document.title,
  approximate: false,
  documentId: document.id,
  abbreviation: document.abbreviation,
  title: document.title,
  paths: document.paths.map(toPathName),
  currentEdition: Option.getOrNull(
    Option.map(document.currentEdition, ({ id, label }) => ({ id, label })),
  ),
})

export const toFragmentMatch = ({ content, title, ...fragment }: FoundFragment) => ({
  ...fragment,
  snippet: fragment.snippet ?? Option.getOrElse(title, () => fragment.address),
  approximate: fragment.approximate ?? false,
  title: Option.getOrNull(title),
  excerpt: Option.match(content, {
    onNone: () => '',
    onSome: found => toMarkdown(found).slice(0, excerptLength),
  }),
})

export const toFragmentUnit = (section: DocumentSection) => ({
  address: section.address,
  parentAddress: Option.getOrNull(section.parentAddress),
  marker: Option.getOrNull(section.marker),
  title: Option.getOrNull(section.title),
  status: section.status,
  markdown: Option.match(section.content, { onNone: () => '', onSome: toMarkdown }),
})

const toReference = (reference: RevisionReference) => ({
  documentId: reference.documentId,
  documentAbbreviation: reference.documentAbbreviation,
  address: Option.getOrNull(reference.address),
  page: Option.getOrNull(reference.page),
  kind: reference.kind,
  isCritical: reference.isCritical,
  currentEdition: editionOrNull(reference.currentEditionId, reference.currentEditionLabel),
  verifiedEdition: editionOrNull(reference.verifiedEditionId, reference.verifiedEditionLabel),
  verificationReasoning: Option.getOrNull(reference.verificationReasoning),
})

const toVerification = (revision: WrittenRevision | OralRevision) => ({
  revisionId: revision.revisionId,
  version: revision.version,
  classification: Option.getOrNull(revision.classification),
  references: revision.references.map(toReference),
  verifiedAt: isoOrNull(revision.verifiedAt),
  expertReasoning: Option.getOrNull(revision.expertReasoning),
  withdrawalReason: Option.getOrNull(revision.withdrawalReason),
})

export const toWrittenContent = (revision: WrittenRevision) => ({
  ...toVerification(revision),
  body: revision.body,
  answers: revision.answers.map(({ text, isCorrect, selectionCount }) => ({
    text,
    isCorrect,
    selectionCount,
  })),
  explanation: toMarkdown(revision.explanation),
  answer: null,
  expansion: null,
  statistics: { answered: revision.answerCount, correct: revision.correctCount },
})

export const toOralContent = (revision: OralRevision) => ({
  ...toVerification(revision),
  body: toMarkdown(revision.body),
  answers: [],
  explanation: null,
  answer: toMarkdown(revision.answer),
  expansion: Option.getOrNull(Option.map(revision.expansion, toMarkdown)),
  statistics: {
    hard: revision.hardCount,
    medium: revision.mediumCount,
    easy: revision.easyCount,
  },
})

const toRevisionEntry = (summary: WrittenRevisionSummary | OralRevisionSummary) => ({
  revisionId: summary.revisionId,
  changeKind: Option.getOrNull(summary.changeKind),
  origin: summary.origin,
  createdAt: DateTime.formatIso(summary.createdAt),
  publishedAt: isoOrNull(summary.publishedAt),
  withdrawnAt: isoOrNull(summary.withdrawnAt),
  isCurrent: summary.isCurrent,
})

export const toHistory = ({
  data,
  meta,
}: OffsetPage<WrittenRevisionSummary> | OffsetPage<OralRevisionSummary>) => ({
  total: meta.total,
  page: meta.page,
  items: data.map(toRevisionEntry),
})
