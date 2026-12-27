import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { documentSectionsQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { referenceDocumentRouteApi } from '../utils'
import { DocumentContent } from './DocumentContent'

type DocumentReaderProps = {
  coveredUnits: ReadonlyArray<DocumentSectionAddress>
}

export const DocumentReader: React.FC<DocumentReaderProps> = ({ coveredUnits }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { code } = referenceDocumentRouteApi.useParams()
  const { wydanie: editionId } = referenceDocumentRouteApi.useSearch()

  return (
    <SuspenseQueryWrapper fallback={<DocumentReaderSkeleton />}>
      <SuspenseQuery
        options={documentSectionsQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, code },
          query: editionId ? { editionId } : {},
        })}
        isDataEmpty={() => false}
      >
        {({ sections }) => (
          <DocumentContent
            sections={sections}
            coveredUnits={coveredUnits}
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const DocumentReaderSkeleton = () => (
  <div className="flex justify-center max-sm:px-0.5">
    <div className="flex max-w-prose min-w-0 flex-1 flex-col gap-3">
      <TextSkeleton
        size="lg"
        className="w-48"
      />
      <TextSkeleton />
      <TextSkeleton className="max-w-md" />
      <TextSkeleton />
    </div>
  </div>
)
