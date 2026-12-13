import { CatalogueDocumentMaterialNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import type { CatalogueDocumentFragment } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { DocumentPageNumber } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  type DocumentSectionAddress,
  documentUnitLabel,
  isCitableDocumentSection,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { repealedSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  getCatalogueDocumentFragmentQueryOptions,
  getCatalogueDocumentPdfQueryOptions,
} from '@inzpro/queries/modules/content-catalogue/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@inzpro/ui/components/collapsible'
import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { RichText } from '@inzpro/ui/components/rich-text'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

type ReferencePreviewProps = {
  documentId: ReferenceDocumentId
  address: DocumentSectionAddress | null
  page: DocumentPageNumber | null
}

export const ReferencePreview: React.FC<ReferencePreviewProps> = ({
  documentId,
  address,
  page,
}) => {
  const [open, setOpen] = useState(false)

  if (address === null && page === null) {
    return null
  }

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="flex min-w-0 flex-col gap-2"
    >
      <CollapsibleTrigger
        render={
          <Button
            type="button"
            variant="link"
            size="sm"
            className="self-start px-0"
          />
        }
      >
        {open ? m['content.hideFragment']() : m['content.showFragment']()}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="bg-muted/50 min-w-0 rounded-xl p-3 [overflow-wrap:anywhere]">
          <SuspenseQueryWrapper
            key={address ?? page}
            fallback={<Skeleton className="h-16 w-full" />}
            errorFallback={props =>
              Schema.is(CatalogueDocumentMaterialNotFound)(props.error) ? (
                <Empty className="p-4">
                  <EmptyHeader>
                    <EmptyTitle>{m['content.fragmentMissing']()}</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              ) : (
                <DefaultErrorFallback {...props} />
              )
            }
          >
            {address === null ? (
              <PageLink
                documentId={documentId}
                page={page}
              />
            ) : (
              <Fragment
                documentId={documentId}
                address={address}
              />
            )}
          </SuspenseQueryWrapper>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

type PageLinkProps = Pick<ReferencePreviewProps, 'documentId' | 'page'>

const PageLink: React.FC<PageLinkProps> = ({ documentId, page }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={getCatalogueDocumentPdfQueryOptions(apiHttpClient, session.user.id, {
        params: { documentId },
      })}
      isDataEmpty={() => false}
    >
      {({ url }) => (
        <a
          className="text-primary inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
          href={`${url}#page=${page}`}
          target="_blank"
          rel="noreferrer"
        >
          {m['content.openPdf']()}
          <ExternalLink className="size-3.5" />
        </a>
      )}
    </SuspenseQuery>
  )
}

type FragmentProps = {
  documentId: ReferenceDocumentId
  address: DocumentSectionAddress
}

const Fragment: React.FC<FragmentProps> = ({ documentId, address }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={getCatalogueDocumentFragmentQueryOptions(apiHttpClient, session.user.id, {
        params: { documentId },
        query: { address },
      })}
      isDataEmpty={() => false}
    >
      {({ edition, sections }) => (
        <div className="flex max-h-80 min-w-0 flex-col gap-2 overflow-y-auto text-sm">
          <span className="text-muted-foreground text-xs">
            {m['content.fragmentEdition']({ edition: edition.label })}
          </span>
          {sections.map(section => (
            <FragmentSection
              key={section.address}
              section={section}
              depth={section.address.split('/').length - address.split('/').length}
            />
          ))}
        </div>
      )}
    </SuspenseQuery>
  )
}

type FragmentSectionProps = {
  section: CatalogueDocumentFragment['sections'][number]
  depth: number
}

const FragmentSection: React.FC<FragmentSectionProps> = ({ section, depth }) => (
  <div
    className="flex min-w-0 flex-col gap-1"
    style={{ paddingInlineStart: `${depth}rem` }}
  >
    {isCitableDocumentSection(section.address) && (
      <span className="font-medium">
        {joinWithDivider(
          [
            section.marker ?? documentUnitLabel(section.address),
            section.title,
            section.status === repealedSection && m['content.repealed'](),
          ],
          ' ',
        )}
      </span>
    )}
    {section.content && (
      <RichText
        content={section.content.content}
        assets={section.content.assets}
      />
    )}
  </div>
)
