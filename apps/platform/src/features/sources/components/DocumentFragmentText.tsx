import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
import type React from 'react'

import { isNumberedUnit, sectionTree, type SectionTree } from '../utils'
import { UnitBody, UnitChildren, UnitContent } from './DocumentUnitParts'

type DocumentFragmentTextProps = { sections: ReadonlyArray<DocumentSection> }

export const DocumentFragmentText: React.FC<DocumentFragmentTextProps> = ({ sections }) => {
  const [unit] = sections

  return unit === undefined ? null : (
    <FragmentUnit
      section={unit}
      tree={sectionTree(sections)}
    />
  )
}

type FragmentUnitProps = { section: DocumentSection; tree: SectionTree }

const FragmentUnit: React.FC<FragmentUnitProps> = ({ section, tree }) => {
  if (!isNumberedUnit(section)) {
    return <UnitContent section={section} />
  }

  const children = tree.get(section.address) ?? []

  return (
    <div className="flex flex-col gap-2">
      <UnitBody
        section={section}
        heading="h4"
      />
      {children.length > 0 && (
        <UnitChildren section={section}>
          {children.map(child => (
            <FragmentUnit
              key={child.address}
              section={child}
              tree={tree}
            />
          ))}
        </UnitChildren>
      )}
    </div>
  )
}
