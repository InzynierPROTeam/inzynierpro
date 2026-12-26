import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliArticleCount, EliUnitCount } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Option } from 'effect'

import type { LoadedBuild } from '../application/eli-import/EliImportLoading.js'
import type { EliBaseText } from '../domain/eli-import/EliDocumentModel.js'
import type { EliMetadata } from '../domain/eli-import/EliPublication.js'
import type { EliBuild, EliBuildReport } from '../domain/EliBuildModel.js'
import { buildId, day, section } from './SourceSamples.js'

export const actId = EliIdentifier.make('DU/2024/10')

export const amendingId = EliIdentifier.make('DU/2025/5')

export const metadata = (fields: Partial<EliMetadata> = {}): EliMetadata => ({
  identifier: actId,
  documentIdentifier: actId,
  title: 'Prawo budowlane',
  label: 'Dz.U. 2024 poz. 10',
  documentKind: 'statute',
  textKind: 'official_consolidated',
  effectiveFrom: day('2024-02-01'),
  stateDate: day('2024-01-01'),
  hasHtml: true,
  amendments: [],
  amendedActs: [],
  promulgatedAt: day('2024-01-05'),
  ...fields,
})

export const baseText = (fields: Partial<EliBaseText> = {}): EliBaseText => ({
  ...metadata(),
  sections: [section('art:1'), section('art:2')],
  pdf: {
    body: new Uint8Array([1]),
    pageCount: DocumentPageCount.make(2),
    articleCount: Option.some(EliArticleCount.make(2)),
  },
  ...fields,
})

export const report = (fields: Partial<EliBuildReport> = {}): EliBuildReport => ({
  stateDate: day('2025-01-01'),
  unitCount: EliUnitCount.make(2),
  pdfArticleCount: Option.none(),
  comparison: Option.none(),
  amendmentBase: Option.none(),
  warnings: [],
  changes: [],
  ...fields,
})

export const eliBuild = (fields: Partial<EliBuild> = {}): EliBuild => ({
  id: buildId,
  identifier: actId,
  amendments: Option.none(),
  editionId: Option.none(),
  report: Option.none(),
  ...fields,
})

export const baseFile = {
  ...baseText().pdf,
  id: ContentAssetId.make(buildId),
  title: 'Base',
  sourceUrl: 'https://eli.gov.pl/eli/DU/2024/10/ogl',
  storageKey: 'sources/base',
}

export const loadedBuild = (fields: Partial<LoadedBuild> = {}): LoadedBuild => {
  const act = fields.act ?? baseText()

  return {
    id: buildId,
    act,
    original: Option.some(act),
    files: [baseFile],
    baseFile,
    provisions: [],
    editorial: false,
    amended: false,
    sections: act.sections,
    stateDate: act.stateDate,
    effectiveFrom: act.effectiveFrom,
    changes: [],
    warnings: [],
    ...fields,
  }
}
