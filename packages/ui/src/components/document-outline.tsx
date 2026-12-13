import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ListTree } from 'lucide-react'
import type * as React from 'react'
import { cx } from 'tailwind-variants'

import { Button } from './button.js'
import {
  type DocumentTree,
  type DocumentUnitData,
  isOutlineUnit,
  unitMarker,
} from './document-units.js'
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from './sheet.js'

type DocumentOutlineProps = {
  tree: DocumentTree
  label: string
  closeLabel?: string
  unitLink: (address: DocumentSectionAddress) => React.ReactElement
}

export const DocumentOutline: React.FC<DocumentOutlineProps> = ({
  tree,
  label,
  closeLabel,
  unitLink,
}) => (
  <Sheet>
    <SheetTrigger
      render={
        <Button
          type="button"
          variant="outline"
          size="icon-xs"
          aria-label={label}
        />
      }
    >
      <ListTree aria-hidden="true" />
    </SheetTrigger>
    <SheetContent
      finalFocus="none"
      closeLabel={closeLabel}
    >
      <SheetHeader>
        <SheetTitle>{label}</SheetTitle>
      </SheetHeader>
      <nav
        aria-label={label}
        className="flex-1 overflow-y-auto px-6 pb-6"
      >
        <OutlineList
          tree={tree}
          parent={null}
          unitLink={unitLink}
        />
      </nav>
    </SheetContent>
  </Sheet>
)

type OutlineListProps = Pick<DocumentOutlineProps, 'tree' | 'unitLink'> & {
  parent: DocumentSectionAddress | null
}

const OutlineList: React.FC<OutlineListProps> = ({ tree, parent, unitLink }) => {
  const units: ReadonlyArray<DocumentUnitData> = (tree.get(parent) ?? []).filter(isOutlineUnit)

  if (units.length === 0) {
    return null
  }

  return (
    <ul className={cx('flex flex-col gap-1 text-sm', parent !== null && 'mt-1 border-l pl-3')}>
      {units.map(section => (
        <li key={section.address}>
          <SheetClose
            render={unitLink(section.address)}
            className="hover:text-primary block w-full rounded-sm py-0.5 text-start"
          >
            <span className="font-medium">{unitMarker(section)}</span>
            {section.title !== null && (
              <span className="text-muted-foreground"> {section.title}</span>
            )}
          </SheetClose>
          <OutlineList
            tree={tree}
            parent={section.address}
            unitLink={unitLink}
          />
        </li>
      ))}
    </ul>
  )
}
