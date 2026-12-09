import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Button } from '@inzpro/ui/components/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@inzpro/ui/components/sheet'
import { Link } from '@tanstack/react-router'
import { ListTree } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'

import { isOutlineUnit, type SectionTree, unitMarker } from '../utils'

type DocumentOutlineProps = { tree: SectionTree }

export const DocumentOutline: React.FC<DocumentOutlineProps> = ({ tree }) => (
  <Sheet>
    <SheetTrigger
      render={
        <Button
          variant="outline"
          size="empty"
          className="size-7 max-md:size-6 max-sm:size-5"
          aria-label="Spis treści"
        />
      }
    >
      <ListTree
        aria-hidden="true"
        className="size-4 max-md:size-3.5 max-sm:size-3"
      />
    </SheetTrigger>
    <SheetContent finalFocus="none">
      <SheetHeader>
        <SheetTitle>Spis treści</SheetTitle>
      </SheetHeader>
      <nav
        aria-label="Spis treści"
        className="flex-1 overflow-y-auto px-6 pb-6"
      >
        <OutlineList
          tree={tree}
          parent={null}
        />
      </nav>
    </SheetContent>
  </Sheet>
)

type OutlineListProps = { tree: SectionTree; parent: DocumentSectionAddress | null }

const OutlineList: React.FC<OutlineListProps> = ({ tree, parent }) => {
  const units = (tree.get(parent) ?? []).filter(isOutlineUnit)

  if (units.length === 0) {
    return null
  }

  return (
    <ul className={cx('flex flex-col gap-1 text-sm', parent !== null && 'mt-1 border-l pl-3')}>
      {units.map(section => (
        <li key={section.address}>
          <SheetClose
            render={
              <Link
                from="/zrodla/$code"
                to="."
                search={{ jednostka: section.address }}
                resetScroll={false}
                className="hover:text-primary block rounded-sm py-0.5"
              />
            }
          >
            <span className="font-medium">{unitMarker(section)}</span>
            {section.title !== null && (
              <span className="text-muted-foreground"> {section.title}</span>
            )}
          </SheetClose>
          <OutlineList
            tree={tree}
            parent={section.address}
          />
        </li>
      ))}
    </ul>
  )
}
