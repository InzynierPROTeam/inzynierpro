import {
  fullContentAvailability,
  editorialConsolidationText,
  metadataOnlyAvailability,
  officialConsolidatedText,
  pdfOnlyAvailability,
  originalText,
} from '@inzpro/domain/modules/learning-content/document-edition'
import {
  ReferenceDocumentId,
  regulationDocument,
  standardDocument,
  statuteDocument,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { RichContent, richContentVersion } from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { withSiblingPositions } from '~backend/modules/learning-content/domain/DocumentSectionRules.js'

import { catalogueId } from './CatalogueId.js'
import {
  buildingLawPdfAssetId,
  professionalSelfGovernmentPdfAssetId,
  technicalConditionsPdfAssetId,
} from './ContentAssets.js'
import {
  buildingLawSections,
  type SeedSection,
  technicalConditionsSections,
} from './DocumentSections.js'
import { buildingLaw, technicalConditions } from './WrittenContent.js'

const structuralDesignBasisStandard = ReferenceDocumentId.make(catalogueId('20', 3))

export const professionalSelfGovernmentAct = ReferenceDocumentId.make(catalogueId('20', 4))

const buildingLawEdition = catalogueId('21', 1)
const revisedBuildingLawEdition = catalogueId('21', 5)

const referenceDocuments = [
  {
    id: buildingLaw,
    kind: statuteDocument,
    code: 'prawo-budowlane',
    eliIdentifier: 'DU/1994/414',
    abbreviation: 'PB',
    title: 'Ustawa z dnia 7 lipca 1994 r. — Prawo budowlane',
    description: null,
    edition: {
      id: buildingLawEdition,
      label: 'Dz.U. 2024 poz. 725 (t.j.)',
      textKind: officialConsolidatedText,
      effectiveFrom: '2024-05-15T22:00:00.000Z',
      externalUrl: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20240000725',
      availability: fullContentAvailability,
      pdfAssetId: buildingLawPdfAssetId,
      downloadable: true,
    },
    sections: buildingLawSections,
  },
  {
    id: technicalConditions,
    kind: regulationDocument,
    code: 'warunki-techniczne',
    abbreviation: 'WT',
    title: 'Warunki techniczne, jakim powinny odpowiadać budynki i ich usytuowanie',
    description: null,
    edition: {
      id: catalogueId('21', 2),
      label: 'Dz.U. 2022 poz. 1225 (t.j.)',
      textKind: officialConsolidatedText,
      effectiveFrom: '2022-06-09T22:00:00.000Z',
      externalUrl: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20220001225',
      availability: fullContentAvailability,
      pdfAssetId: technicalConditionsPdfAssetId,
      downloadable: false,
    },
    sections: technicalConditionsSections,
  },
  {
    id: professionalSelfGovernmentAct,
    kind: statuteDocument,
    code: 'samorzady-zawodowe',
    abbreviation: 'USZ',
    title:
      'Ustawa z dnia 15 grudnia 2000 r. o samorządach zawodowych architektów oraz inżynierów budownictwa',
    description: null,
    edition: {
      id: catalogueId('21', 4),
      label: 'Dz.U. 2025 poz. 1783 (t.j.)',
      textKind: officialConsolidatedText,
      effectiveFrom: '2025-12-14T23:00:00.000Z',
      externalUrl: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU20250001783',
      availability: pdfOnlyAvailability,
      pdfAssetId: professionalSelfGovernmentPdfAssetId,
      downloadable: true,
    },
    sections: [],
  },
  {
    id: structuralDesignBasisStandard,
    kind: standardDocument,
    code: 'pn-en-1990',
    abbreviation: 'PN-EN 1990',
    title: 'Eurokod. Podstawy projektowania konstrukcji',
    description:
      'Norma określa zasady i wymagania dotyczące bezpieczeństwa, użytkowalności i trwałości konstrukcji. Treść normy jest chroniona prawem autorskim, dlatego w aplikacji pokazujemy tylko jej opis. Pełny tekst można nabyć w Polskim Komitecie Normalizacyjnym.',
    edition: {
      id: catalogueId('21', 3),
      label: 'PN-EN 1990:2004',
      textKind: originalText,
      effectiveFrom: '2004-10-31T23:00:00.000Z',
      externalUrl: 'https://www.pkn.pl/',
      availability: metadataOnlyAvailability,
      pdfAssetId: null,
      downloadable: false,
    },
    sections: [],
  },
] as const

export const seededReferenceDocumentIds = referenceDocuments.map(document => document.id)

const sectionContentJson = (section: SeedSection) =>
  section.content === null
    ? Effect.succeed(null)
    : Schema.decodeEffect(RichContent)({
        version: richContentVersion,
        doc: { type: 'doc', content: section.content },
      }).pipe(Effect.map(content => JSON.stringify(content)))

export const seedReferenceDocuments = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  for (const document of referenceDocuments) {
    const { edition } = document

    yield* sql`INSERT INTO reference_documents (id,kind,code,abbreviation,title,description,eli_identifier)
        VALUES (${document.id},${document.kind},${document.code},${document.abbreviation},${document.title},${document.description},${'eliIdentifier' in document ? document.eliIdentifier : null})
        ON CONFLICT (id) DO UPDATE SET kind=EXCLUDED.kind,code=EXCLUDED.code,abbreviation=EXCLUDED.abbreviation,title=EXCLUDED.title,description=EXCLUDED.description,eli_identifier=COALESCE(EXCLUDED.eli_identifier, reference_documents.eli_identifier)`
    yield* sql`INSERT INTO document_editions (id,document_id,label,text_kind,effective_from,external_url,pdf_asset_id,availability,downloadable,published_at)
        VALUES (${edition.id},${document.id},${edition.label},${edition.textKind},${edition.effectiveFrom},${edition.externalUrl},${edition.pdfAssetId},${edition.availability},${edition.downloadable},NULL)
        ON CONFLICT (id) DO UPDATE SET label=EXCLUDED.label,text_kind=EXCLUDED.text_kind,effective_from=EXCLUDED.effective_from,external_url=EXCLUDED.external_url,pdf_asset_id=EXCLUDED.pdf_asset_id,availability=EXCLUDED.availability,downloadable=EXCLUDED.downloadable`

    for (const section of withSiblingPositions(
      document.sections,
      section => section.parentAddress ?? null,
    )) {
      const content = yield* sectionContentJson(section)

      yield* sql`INSERT INTO document_section_contents (edition_id,address,parent_address,position,title,marker,status,content)
        SELECT id,${section.address},${section.parentAddress},${section.position},${section.title},${section.marker},${section.status},${content}::jsonb FROM document_editions WHERE id=${edition.id} AND published_at IS NULL
        ON CONFLICT (edition_id,address) DO UPDATE SET parent_address=EXCLUDED.parent_address,position=EXCLUDED.position,title=EXCLUDED.title,marker=EXCLUDED.marker,status=EXCLUDED.status,content=EXCLUDED.content`
    }

    yield* sql`UPDATE document_editions SET published_at=clock_timestamp() WHERE id=${edition.id} AND published_at IS NULL`
    yield* sql`UPDATE reference_documents SET current_edition_id=${edition.id} WHERE id=${document.id}`
  }

  const changedAddress = 'art:37/ust:1'
  const originalAddress = 'art:47a/ust:1/pkt:2'
  const relocatedAddress = 'art:47a/ust:1/pkt:2a'

  const changedSection = buildingLawSections.find(section => section.address === changedAddress)

  if (changedSection === undefined) {
    return yield* Effect.die(`Missing seeded section ${changedAddress}`)
  }

  const changedContent = yield* sectionContentJson({
    ...changedSection,
    content: [
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'Decyzja o pozwoleniu na budowę wygasa, jeżeli budowa nie została rozpoczęta przed upływem czterech lat od dnia, w którym decyzja stała się ostateczna, lub budowa została przerwana na czas dłuższy niż cztery lata.',
          },
        ],
      },
    ],
  })

  yield* sql`INSERT INTO document_editions
      (id,document_id,label,text_kind,effective_from,external_url,availability,downloadable)
    VALUES (${revisedBuildingLawEdition},${buildingLaw},'Prawo budowlane – wydanie demonstracyjne',${editorialConsolidationText},
      '2026-01-01T00:00:00Z','https://eli.gov.pl/eli/DU/2024/725/ogl',${fullContentAvailability},false)
    ON CONFLICT (id) DO NOTHING`
  yield* sql`INSERT INTO document_section_contents
      (edition_id,address,parent_address,position,title,marker,status,content)
    SELECT ${revisedBuildingLawEdition},
      CASE WHEN address=${originalAddress} THEN ${relocatedAddress} ELSE address END,
      parent_address,position,title,
      CASE WHEN address=${originalAddress} THEN '2a)' ELSE marker END,status,
      CASE WHEN address=${changedAddress} THEN ${changedContent}::jsonb ELSE content END
    FROM document_section_contents
    WHERE edition_id=${buildingLawEdition}
      AND EXISTS (SELECT 1 FROM document_editions WHERE id=${revisedBuildingLawEdition} AND published_at IS NULL)
    ON CONFLICT (edition_id,address) DO NOTHING`
  yield* sql`INSERT INTO section_relocations (edition_id,from_edition_id,from_address,to_address,reason)
    SELECT id,${buildingLawEdition},${originalAddress},${relocatedAddress},'Zmiana numeracji w wydaniu demonstracyjnym.'
    FROM document_editions WHERE id=${revisedBuildingLawEdition} AND published_at IS NULL
    ON CONFLICT DO NOTHING`
  yield* sql`UPDATE document_editions SET published_at=clock_timestamp()
    WHERE id=${revisedBuildingLawEdition} AND published_at IS NULL`
})
