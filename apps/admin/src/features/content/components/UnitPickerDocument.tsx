import type { CatalogueDocumentFragment } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import {
  type DocumentSectionAddress,
  documentSectionLabel,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { Alert, AlertTitle } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import { DialogFooter } from '@inzpro/ui/components/dialog'
import { DocumentOutline } from '@inzpro/ui/components/document-outline'
import { documentTree, DocumentUnits, scrollToUnit } from '@inzpro/ui/components/document-units'
import { Check, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

type UnitPickerDocumentProps = {
  edition: string
  sections: CatalogueDocumentFragment['sections']
  address: DocumentSectionAddress | null
  onChoose: (address: string) => void
}

export const UnitPickerDocument: React.FC<UnitPickerDocumentProps> = ({
  edition,
  sections,
  address,
  onChoose,
}) => {
  const isMissing = address !== null && !sections.some(section => section.address === address)
  const [selected, setSelected] = useState(isMissing ? null : address)
  const tree = documentTree(sections)

  useEffect(() => {
    if (address !== null) {
      scrollToUnit(address)
    }
  }, [address])

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground text-xs">
          {m['content.fragmentEdition']({ edition })}
        </span>
        <DocumentOutline
          tree={tree}
          label={m['content.outline']()}
          closeLabel={m['common.close']()}
          unitLink={unit => (
            <button
              type="button"
              onClick={() => scrollToUnit(unit)}
            />
          )}
        />
      </div>
      {isMissing && (
        <Alert role="alert">
          <SearchX />
          <AlertTitle>
            {m['content.unitMissing']({ unit: documentSectionLabel(address) })}
          </AlertTitle>
        </Alert>
      )}
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2 [overflow-wrap:anywhere] sm:-mx-6 sm:px-6">
        <article
          aria-label={m['content.documentText']()}
          className="relative flex flex-col gap-6"
        >
          <DocumentUnits
            tree={tree}
            unitProps={section => ({
              'data-selectable': true,
              'data-highlighted': section.address === selected,
              className:
                'cursor-pointer scroll-mt-12 data-[highlighted=false]:[&:hover:not(:has([data-selectable]:hover))]:bg-primary/5 data-[highlighted=false]:[&:hover:not(:has([data-selectable]:hover))]:ring-primary/25 data-[highlighted=false]:[&:hover:not(:has([data-selectable]:hover))]:ring-2 data-[highlighted=false]:[&:hover:not(:has([data-selectable]:hover))]:ring-offset-4',
              onClick: event => {
                event.stopPropagation()
                setSelected(section.address)
              },
            })}
            gutter={section => (
              <Button
                type="button"
                variant="ghost"
                size="empty"
                className="size-3.5 rounded-sm opacity-0 focus-visible:opacity-100 aria-pressed:opacity-100 max-sm:size-2.5 max-sm:-translate-x-0.5"
                aria-label={m['content.markUnit']({ unit: documentSectionLabel(section.address) })}
                aria-pressed={section.address === selected}
              >
                <Check className="size-full" />
              </Button>
            )}
          />
        </article>
      </div>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => onChoose('')}
        >
          {m['content.wholeDocument']()}
        </Button>
        <Button
          type="button"
          disabled={selected === null}
          onClick={() => selected !== null && onChoose(selected)}
        >
          {selected === null
            ? m['content.chooseFragment']()
            : m['content.useUnit']({ unit: documentSectionLabel(selected) })}
        </Button>
      </DialogFooter>
    </>
  )
}
