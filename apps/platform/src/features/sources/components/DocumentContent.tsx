import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { DocumentOutline } from '@inzpro/ui/components/document-outline'
import { documentTree } from '@inzpro/ui/components/document-units'
import { Link } from '@tanstack/react-router'
import type React from 'react'

import { DocumentText } from './DocumentText'
import { MissingUnitNotice } from './MissingUnitNotice'

type DocumentContentProps = {
  sections: ReadonlyArray<DocumentSection>
  coveredUnits?: ReadonlyArray<DocumentSectionAddress>
}

export const DocumentContent: React.FC<DocumentContentProps> = ({
  sections,
  coveredUnits = [],
}) => {
  const tree = documentTree(sections)

  return (
    <div className="flex justify-center max-sm:px-0.5">
      <div className="flex max-w-prose min-w-0 flex-1 flex-col gap-4">
        <MissingUnitNotice sections={sections} />
        <DocumentText
          tree={tree}
          coveredUnits={coveredUnits}
        />
      </div>
      <div className="w-0 shrink-0">
        <div className="sticky top-32 ms-2.5 w-fit max-md:ms-2 max-sm:ms-0">
          <DocumentOutline
            tree={tree}
            label="Spis treści"
            unitLink={address => (
              <Link
                from="/zrodla/$code"
                to="."
                search={previous => ({ ...previous, jednostka: address })}
                resetScroll={false}
              />
            )}
          />
        </div>
      </div>
    </div>
  )
}
