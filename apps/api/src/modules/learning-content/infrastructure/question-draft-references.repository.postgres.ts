import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option, Schema } from 'effect'
import type { SqlClient } from 'effect/sql'

import type { DraftReference, ReferenceVerification } from '../domain/question-draft.model.js'

const EssentialReferenceRows = Schema.Array(
  Schema.Struct({
    position: QuestionReferencePosition,
    currentEditionId: Schema.OptionFromNullOr(DocumentEditionId),
    isCitedInCurrentEdition: Schema.Boolean,
    isLocated: Schema.Boolean,
  }),
)

export const questionDraftReferences = (
  sql: SqlClient.SqlClient,
  revisionColumn: 'written_revision_id' | 'oral_revision_id',
) => {
  const column = sql(revisionColumn)

  type RevisionId = QuestionRevisionId | OralRevisionId

  const insertReferences = Effect.fnUntraced(function* (
    revisionId: RevisionId,
    references: ReadonlyArray<DraftReference>,
  ) {
    for (const [index, reference] of references.entries()) {
      const position = index + 1
      const address = Option.getOrNull(reference.address)
      const page = Option.getOrNull(reference.page)

      yield* sql`INSERT INTO question_references (${column},position,document_id,address,pdf_page,kind,is_critical)
 VALUES (${revisionId},${position},${reference.documentId},${address},${page},${reference.kind},${reference.isCritical})`
    }
  })

  return {
    insertReferences,
    essentialReferences: Effect.fn('QuestionDraftReferences.essentialReferences')(function* (
      revisionId: RevisionId,
    ) {
      const rows = yield* sql`SELECT r.position,e.id AS current_edition_id,
 (e.id IS NOT NULL
 AND (r.address IS NULL OR EXISTS(SELECT 1 FROM document_section_contents s WHERE s.edition_id=e.id AND s.address=r.address))
 AND (r.pdf_page IS NULL OR r.pdf_page<=pdf.page_count)) IS TRUE AS is_cited_in_current_edition,
 (r.address IS NOT NULL OR r.pdf_page IS NOT NULL OR (pdf.page_count IS NULL
 AND NOT EXISTS(SELECT 1 FROM document_section_contents s WHERE s.edition_id=e.id))) AS is_located
 FROM question_references r
 JOIN reference_documents d ON d.id=r.document_id
 LEFT JOIN document_editions e ON e.id=d.current_edition_id AND e.published_at IS NOT NULL
 LEFT JOIN content_assets pdf ON pdf.id=e.pdf_asset_id
 WHERE r.${column}=${revisionId} AND r.is_critical ORDER BY r.position`

      return yield* Schema.decodeUnknownEffect(EssentialReferenceRows)(rows)
    }),
    recordReferenceVerification: Effect.fn('QuestionDraftReferences.recordReferenceVerification')(
      function* (
        revisionId: RevisionId,
        { position, editionId, reasoning }: ReferenceVerification,
      ) {
        yield* sql`UPDATE question_references SET verified_edition_id=${editionId},verification_reasoning=${reasoning}
 WHERE ${column}=${revisionId} AND position=${position}`
      },
    ),
  }
}
