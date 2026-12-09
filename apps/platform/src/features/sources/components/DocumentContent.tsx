import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
import type React from 'react'

import { sectionTree } from '../utils'
import { DocumentOutline } from './DocumentOutline'
import { DocumentText } from './DocumentText'
import { MissingUnitNotice } from './MissingUnitNotice'

type DocumentContentProps = { sections: ReadonlyArray<DocumentSection> }

export const DocumentContent: React.FC<DocumentContentProps> = ({ sections }) => {
  const tree = sectionTree(sections)

  return (
    <div className="flex justify-center max-sm:px-0.5">
      <div className="flex max-w-prose min-w-0 flex-1 flex-col gap-4">
        <MissingUnitNotice sections={sections} />
        <DocumentText tree={tree} />
      </div>
      <div className="w-0 shrink-0">
        <div className="sticky top-32 ms-2.5 w-fit max-md:ms-2 max-sm:ms-1">
          <DocumentOutline tree={tree} />
        </div>
      </div>
    </div>
  )
}
