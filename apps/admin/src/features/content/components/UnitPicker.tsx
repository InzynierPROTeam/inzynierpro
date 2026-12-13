import { CatalogueDocumentMaterialNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { getCatalogueDocumentSectionsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Schema } from 'effect'
import { TextSearch } from 'lucide-react'
import { useState } from 'react'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { UnitPickerDocument } from './UnitPickerDocument'

type UnitPickerProps = {
  id: string
  documentId: ReferenceDocumentId
  address: DocumentSectionAddress | null
  location: string
  disabled: boolean
  onChoose: (address: string) => void
}

export const UnitPicker: React.FC<UnitPickerProps> = ({
  id,
  documentId,
  address,
  location,
  disabled,
  onChoose,
}) => {
  const [open, setOpen] = useState(false)
  const valueId = `${id}-value`

  const choose = (chosen: string) => {
    onChoose(chosen)
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            id={id}
            aria-describedby={valueId}
            className="w-full justify-between"
            disabled={disabled}
          />
        }
      >
        <span
          id={valueId}
          className="truncate"
        >
          {location}
        </span>
        <TextSearch />
      </DialogTrigger>
      <DialogContent
        closeLabel={m['common.close']()}
        className="flex h-[calc(100dvh-2rem)] max-h-none flex-col gap-4 overflow-hidden p-4 sm:max-w-3xl sm:p-6 md:h-[85dvh] md:max-h-none"
      >
        <DialogHeader className="pe-10">
          <DialogTitle>{m['content.chooseUnit']()}</DialogTitle>
          <DialogDescription>{m['content.chooseUnitHint']()}</DialogDescription>
        </DialogHeader>
        <UnitPickerSections
          documentId={documentId}
          address={address}
          onChoose={choose}
        />
      </DialogContent>
    </Dialog>
  )
}

type UnitPickerSectionsProps = Pick<UnitPickerProps, 'documentId' | 'address' | 'onChoose'>

const UnitPickerSections: React.FC<UnitPickerSectionsProps> = ({
  documentId,
  address,
  onChoose,
}) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<UnitPickerSkeleton />}
      errorFallback={props =>
        Schema.is(CatalogueDocumentMaterialNotFound)(props.error) ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{m['content.noStructure']()}</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Button
                type="button"
                variant="outline"
                onClick={() => onChoose('')}
              >
                {m['content.wholeDocument']()}
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <DefaultErrorFallback {...props} />
        )
      }
    >
      <SuspenseQuery
        options={getCatalogueDocumentSectionsQueryOptions(apiHttpClient, session.user.id, {
          params: { documentId },
        })}
        isDataEmpty={() => false}
      >
        {({ edition, sections }) => (
          <UnitPickerDocument
            edition={edition.label}
            sections={sections}
            address={address}
            onChoose={onChoose}
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const UnitPickerSkeleton = () => (
  <div className="flex min-h-0 flex-1 flex-col gap-3">
    <TextSkeleton
      size="lg"
      className="w-48"
    />
    <TextSkeleton />
    <TextSkeleton className="max-w-md" />
    <TextSkeleton />
  </div>
)
