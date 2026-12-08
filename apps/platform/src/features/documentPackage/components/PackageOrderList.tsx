import type { DocumentPackageCandidate } from '@inzpro/api-contracts/modules/learning-content/responses'
import { Button } from '@inzpro/ui/components/button'
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia } from '@inzpro/ui/components/item'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'
import { cx } from 'tailwind-variants'

import { PackageDocumentTitle } from './PackageDocumentTitle'

type PackageOrderListProps = {
  documents: ReadonlyArray<DocumentPackageCandidate>
  onMove: (from: number, to: number) => void
}

export const PackageOrderList: React.FC<PackageOrderListProps> = ({ documents, onMove }) => {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  const dropAt = (index: number) => {
    if (draggedIndex !== null) {
      onMove(draggedIndex, index)
    }

    setDraggedIndex(null)
  }

  return (
    <ItemGroup
      render={<ol />}
      aria-label="Kolejność dokumentów w pakiecie"
    >
      {documents.map((document, index) => (
        <Item
          key={document.id}
          render={<li />}
          variant="background-soft"
          size="sm"
          draggable
          onDragStart={() => setDraggedIndex(index)}
          onDragOver={event => event.preventDefault()}
          onDrop={() => dropAt(index)}
          onDragEnd={() => setDraggedIndex(null)}
          className={cx('flex-nowrap', draggedIndex === index && 'opacity-50')}
        >
          <ItemMedia className="text-muted-foreground gap-2 text-sm tabular-nums">
            <GripVertical
              aria-hidden="true"
              className="size-4 cursor-grab max-md:hidden"
            />
            {index + 1}.
          </ItemMedia>
          <ItemContent>
            <PackageDocumentTitle
              document={document}
              className="line-clamp-2"
            />
          </ItemContent>
          <ItemActions className="gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Przesuń wyżej: ${document.abbreviation}`}
              disabled={index === 0}
              onClick={() => onMove(index, index - 1)}
            >
              <ArrowUp aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Przesuń niżej: ${document.abbreviation}`}
              disabled={index === documents.length - 1}
              onClick={() => onMove(index, index + 1)}
            >
              <ArrowDown aria-hidden="true" />
            </Button>
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  )
}
