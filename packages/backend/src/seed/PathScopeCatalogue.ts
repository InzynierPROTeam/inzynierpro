import {
  generalKnowledge,
  legalActsSyllabus,
  standardsSyllabus,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

import { catalogueId } from './CatalogueId.js'
import { seededReferenceDocumentIds } from './ReferenceDocuments.js'
import { buildingLaw } from './WrittenContent.js'

const technicalPath = catalogueId('10', 1)

const buildingLawOnlyPath = catalogueId('10', 2)

const springSession = catalogueId('90', 1)

const autumnSession = catalogueId('90', 3)

const startingLabel = 'Wykaz startowy'

const scopeVersions = (pathId: string) => {
  if (pathId === technicalPath) {
    return [
      {
        label: 'Wykaz wiosna 2027',
        sessionIds: [springSession],
        documentIds: seededReferenceDocumentIds,
        scopeNote: null,
        actsLabel: 'Wykaz wiosna 2027',
        standardsLabel: 'Wykaz norm wiosna 2027',
      },
      {
        label: 'Wykaz jesień 2027',
        sessionIds: [autumnSession],
        documentIds: seededReferenceDocumentIds.slice(0, -1),
        scopeNote: 'Tylko przepisy dotyczące projektowania i wykonywania robót budowlanych.',
        actsLabel: 'Wykaz jesień 2027',
        standardsLabel: null,
      },
    ]
  }

  const documentIds = pathId === buildingLawOnlyPath ? [buildingLaw] : seededReferenceDocumentIds

  return [
    {
      label: startingLabel,
      sessionIds: [],
      documentIds,
      scopeNote: null,
      actsLabel: null,
      standardsLabel: null,
    },
  ]
}

const seedPathScope = Effect.fnUntraced(function* (pathId: string) {
  const sql = yield* SqlClient.SqlClient

  for (const [versionIndex, scope] of scopeVersions(pathId).entries()) {
    const version = versionIndex + 1

    yield* sql`INSERT INTO path_scope_versions (qualification_path_id,version,label,acts_label,standards_label,previous_version_id)
      VALUES (${pathId},${version},${scope.label},${scope.actsLabel},${scope.standardsLabel},
        (SELECT id FROM path_scope_versions WHERE qualification_path_id=${pathId} AND version=${version - 1}))
      ON CONFLICT (qualification_path_id,version) DO NOTHING`

    const listKinds =
      scope.standardsLabel === null ? [legalActsSyllabus] : [legalActsSyllabus, standardsSyllabus]

    for (const sessionId of scope.sessionIds) {
      for (const listKind of listKinds) {
        yield* sql`INSERT INTO path_scope_version_sessions (scope_version_id,exam_session_id,list_kind)
          SELECT id,${sessionId},${listKind} FROM path_scope_versions WHERE qualification_path_id=${pathId} AND version=${version}
          ON CONFLICT DO NOTHING`
      }
    }

    for (const [index, documentId] of scope.documentIds.entries()) {
      const scopeNote = documentId === buildingLaw ? scope.scopeNote : null
      const depth = scopeNote === null ? null : generalKnowledge

      yield* sql`INSERT INTO path_documents (qualification_path_id,document_id) VALUES (${pathId},${documentId})
        ON CONFLICT DO NOTHING`
      yield* sql`INSERT INTO path_scope_documents (scope_version_id,qualification_path_id,document_id,position,depth,partial_scope)
        SELECT id,qualification_path_id,${documentId},${index + 1},${depth},${scopeNote} FROM path_scope_versions WHERE qualification_path_id=${pathId} AND version=${version}
        ON CONFLICT (scope_version_id,document_id) DO NOTHING`
    }
  }
})

export const seedPathScopes = (pathIds: ReadonlyArray<string>) =>
  Effect.forEach(pathIds, seedPathScope, { discard: true })
