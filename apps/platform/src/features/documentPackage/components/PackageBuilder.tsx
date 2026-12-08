import type { DocumentPackageCandidate } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { FileStack } from 'lucide-react'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { usePackageSelection } from '../hooks/usePackageSelection'
import { selectedCandidates } from '../utils'
import { PackageDocumentList } from './PackageDocumentList'
import { PackageDownloadButton } from './PackageDownloadButton'
import { PackageOrderList } from './PackageOrderList'
import { PackageSummary } from './PackageSummary'

type PackageBuilderProps = { candidates: ReadonlyArray<DocumentPackageCandidate> }

export const PackageBuilder: React.FC<PackageBuilderProps> = ({ candidates }) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  const { selection, toggle, move, restoreDefault } = usePackageSelection(
    selectedPath.id,
    candidates,
  )

  const documents = selectedCandidates(selection, candidates)

  const remove = (code: ReferenceDocumentCode) => {
    if (selection.selected.includes(code)) {
      toggle(code)
    }
  }

  return (
    <div className="flex gap-10 @max-4xl:flex-col">
      <section
        aria-label="Dokumenty do wyboru"
        className="flex min-w-0 flex-1 flex-col"
      >
        <PackageDocumentList
          candidates={candidates}
          selection={selection}
          onToggle={toggle}
        />
      </section>
      <section
        aria-labelledby="package-order-title"
        className="flex min-w-0 flex-1 flex-col gap-4"
      >
        <SectionHeader
          size="sm"
          className="items-center"
        >
          <SectionHeaderContent>
            <SectionHeaderTitle
              id="package-order-title"
              render={<h2 />}
            >
              Kolejność w pakiecie
            </SectionHeaderTitle>
          </SectionHeaderContent>
          {documents.length > 1 && (
            <SectionHeaderActions>
              <Button
                variant="ghost"
                size="sm"
                onClick={restoreDefault}
              >
                Przywróć domyślną kolejność
              </Button>
            </SectionHeaderActions>
          )}
        </SectionHeader>
        {documents.length === 0 ? (
          <EmptyPackageOrder />
        ) : (
          <PackageOrderList
            documents={documents}
            onMove={move}
          />
        )}
        <PackageSummary documents={documents} />
        <PackageDownloadButton
          documents={documents}
          onRemove={remove}
        />
      </section>
    </div>
  )
}

const EmptyPackageOrder = () => (
  <Empty className="py-6">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <FileStack />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Pakiet jest pusty</EmptyTitle>
      <EmptyDescription>Zaznacz akty prawne, które chcesz pobrać.</EmptyDescription>
    </EmptyHeader>
  </Empty>
)
