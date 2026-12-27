import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  type KnowledgeDepth,
  legalActsSyllabus,
  standardsSyllabus,
  type SyllabusKind,
} from '@inzpro/domain/modules/learning-content/syllabus'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option } from 'effect'

import type { SyllabusItem } from './SyllabusModel.js'

export type ScopeDocument = {
  readonly documentId: ReferenceDocumentId
  readonly editionId: Option.Option<DocumentEditionId>
  readonly depth: Option.Option<KnowledgeDepth>
  readonly partialScope: Option.Option<string>
  readonly coveredUnits: ReadonlyArray<DocumentSectionAddress>
}

export type ScopeSession = {
  readonly sessionId: ExamSessionId
  readonly listKind: SyllabusKind
}

export type ScopeBase = {
  readonly id: PathScopeVersionId
  readonly actsLabel: Option.Option<string>
  readonly standardsLabel: Option.Option<string>
  readonly sessions: ReadonlyArray<ScopeSession>
}

export type ResolvedItem = Pick<ScopeDocument, 'documentId' | 'editionId'>

export const listedByPath = (
  items: ReadonlyArray<SyllabusItem>,
  resolve: (item: SyllabusItem) => Option.Option<ResolvedItem>,
): ReadonlyMap<QualificationPathId, ReadonlyArray<ScopeDocument>> => {
  const paths = new Map<QualificationPathId, Array<ScopeDocument>>()

  for (const item of items) {
    const resolved = resolve(item)

    if (Option.isNone(resolved)) {
      continue
    }

    for (const { pathId, depth } of item.paths) {
      const documents = paths.get(pathId) ?? []

      if (!documents.some(document => document.documentId === resolved.value.documentId)) {
        documents.push({
          ...resolved.value,
          depth,
          partialScope: item.partialScope,
          coveredUnits: item.coveredUnits,
        })
      }

      paths.set(pathId, documents)
    }
  }

  return paths
}

export const withRemovedPaths = (
  listed: ReadonlyMap<QualificationPathId, ReadonlyArray<ScopeDocument>>,
  confirmedItems: ReadonlyArray<SyllabusItem>,
): ReadonlyMap<QualificationPathId, ReadonlyArray<ScopeDocument>> =>
  new Map([
    ...confirmedItems.flatMap(item => item.paths.map(({ pathId }) => [pathId, []] as const)),
    ...listed,
  ])

export const merge = (
  previous: ReadonlyArray<ScopeDocument>,
  listed: ReadonlyArray<ScopeDocument>,
): ReadonlyArray<ScopeDocument> => {
  const byId = new Map(listed.map(document => [document.documentId, document]))

  const merged = previous.flatMap(document => byId.get(document.documentId) ?? [])
  const staying = new Set(merged.map(document => document.documentId))

  for (const [index, document] of listed.entries()) {
    if (staying.has(document.documentId)) {
      continue
    }

    const earlier = listed.slice(0, index).map(candidate => candidate.documentId)
    const after = merged.findLastIndex(candidate => earlier.includes(candidate.documentId))

    merged.splice(after + 1, 0, document)
  }

  return merged
}

export const nextVersion = ({
  kind,
  label,
  sessionIds,
  base,
}: {
  readonly kind: SyllabusKind
  readonly label: string
  readonly sessionIds: ReadonlyArray<ExamSessionId>
  readonly base: Option.Option<ScopeBase>
}) => {
  const listed = new Set(sessionIds)

  const carried = Option.match(base, {
    onNone: () => [],
    onSome: ({ sessions }) =>
      sessions.filter(session => session.listKind !== kind && listed.has(session.sessionId)),
  })

  const inherited = (listKind: SyllabusKind) =>
    kind === listKind
      ? Option.some(label)
      : Option.flatMap(base, previous =>
          listKind === legalActsSyllabus ? previous.actsLabel : previous.standardsLabel,
        )

  return {
    label,
    actsLabel: inherited(legalActsSyllabus),
    standardsLabel: inherited(standardsSyllabus),
    previousVersionId: Option.map(base, ({ id }) => id),
    sessions: [...sessionIds.map(sessionId => ({ sessionId, listKind: kind })), ...carried],
  }
}
