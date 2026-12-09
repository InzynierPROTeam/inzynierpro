import type { DocumentSection } from '@inzpro/api-contracts/modules/learning-content/responses'
import { documentSectionLabel } from '@inzpro/domain/modules/learning-content/document-section-address'
import type React from 'react'

import { isNumberedUnit, sectionTree, type SectionTree } from '../utils'
import { UnitContent, UnitRow } from './DocumentUnitParts'

type DocumentFragmentTextProps = { sections: ReadonlyArray<DocumentSection> }

export const DocumentFragmentText: React.FC<DocumentFragmentTextProps> = ({ sections }) => {
  const [unit] = sections

  return unit === undefined ? null : (
    <FragmentRoot
      section={unit}
      tree={sectionTree(sections)}
    />
  )
}

type FragmentUnitProps = { section: DocumentSection; tree: SectionTree }

const FragmentRoot: React.FC<FragmentUnitProps> = ({ section, tree }) => (
  <div className="flex flex-col gap-2">
    <div className="flex gap-2">
      <span className="shrink-0 font-semibold">{documentSectionLabel(section.address)}</span>
      {section.title !== null && <span className="font-medium">{section.title}</span>}
      <UnitContent section={section} />
    </div>
    <FragmentChildren
      section={section}
      tree={tree}
    />
  </div>
)

const FragmentUnit: React.FC<FragmentUnitProps> = ({ section, tree }) =>
  isNumberedUnit(section) ? (
    <div className="flex flex-col gap-2">
      <UnitRow section={section} />
      <FragmentChildren
        section={section}
        tree={tree}
      />
    </div>
  ) : (
    <UnitContent section={section} />
  )

const FragmentChildren: React.FC<FragmentUnitProps> = ({ section, tree }) => {
  const children = tree.get(section.address) ?? []

  return (
    children.length > 0 && (
      <div className="flex flex-col gap-2 ps-6">
        {children.map(child => (
          <FragmentUnit
            key={child.address}
            section={child}
            tree={tree}
          />
        ))}
      </div>
    )
  )
}
