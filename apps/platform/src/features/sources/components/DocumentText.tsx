import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { type DocumentTree, DocumentUnits } from '@inzpro/ui/components/document-units'
import type React from 'react'

import { useScrollToUnit } from '../hooks/useScrollToUnit'
import { referenceDocumentRouteApi } from '../utils'
import { UnitQuestions } from './UnitQuestions'

type DocumentTextProps = {
  tree: DocumentTree<DocumentSection>
  coveredUnits: ReadonlyArray<DocumentSectionAddress>
}

export const DocumentText: React.FC<DocumentTextProps> = ({ tree, coveredUnits }) => {
  const { jednostka } = referenceDocumentRouteApi.useSearch()

  useScrollToUnit(jednostka)

  return (
    <article
      aria-label="Treść dokumentu"
      className="relative flex flex-col gap-6"
    >
      <DocumentUnits
        tree={tree}
        unitProps={section => ({
          'data-highlighted': section.address === jednostka,
          'data-covered': coveredUnits.includes(section.address),
        })}
        gutter={section => <UnitQuestions address={section.address} />}
      />
    </article>
  )
}
