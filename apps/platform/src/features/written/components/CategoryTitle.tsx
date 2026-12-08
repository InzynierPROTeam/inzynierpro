import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { documentQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

type CategoryTitleProps = { categoryId: ReferenceDocumentId }

export const CategoryTitle: React.FC<CategoryTitleProps> = ({ categoryId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<CategoryTitleSkeleton />}
      errorFallback={() => <CategoryTitleError />}
    >
      <SuspenseQuery
        options={{
          ...documentQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, documentId: categoryId },
          }),
          select: ({ document }) => document.title,
        }}
        isDataEmpty={() => false}
      >
        {title => title}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const CategoryTitleSkeleton = () => <TextSkeleton className="max-w-sm" />

const CategoryTitleError = () => 'Dokument'
