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
    <div className="flex gap-6 @max-3xl:flex-col">
      <aside className="sticky top-32 max-h-[calc(100dvh-10rem)] w-64 shrink-0 self-start overflow-y-auto @max-3xl:static @max-3xl:max-h-none @max-3xl:w-auto @max-3xl:self-stretch @max-3xl:overflow-visible">
        <DocumentOutline tree={tree} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <MissingUnitNotice sections={sections} />
        <DocumentText tree={tree} />
      </div>
    </div>
  )
}
