import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralFavoriteQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import { CircleAlert } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { NoOralFavoriteQuestions } from './NoOralFavoriteQuestions'
import {
  OralFavoriteQuestionItem,
  OralFavoriteQuestionItemSkeleton,
} from './OralFavoriteQuestionItem'

type OralFavoriteQuestionListProps = { categoryId?: OralQuestionCategoryId }

export const OralFavoriteQuestionList: React.FC<OralFavoriteQuestionListProps> = ({
  categoryId,
}) => (
  <ItemGroup render={<ul />}>
    <SuspenseQueryWrapper
      fallback={<OralFavoriteQuestionListSkeleton />}
      errorFallback={({ reset }) => <OralFavoriteQuestionListError reset={reset} />}
    >
      <OralFavoriteQuestionListContent categoryId={categoryId} />
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const OralFavoriteQuestionListContent: React.FC<OralFavoriteQuestionListProps> = ({
  categoryId,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={oralFavoriteQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
        query: { categoryId },
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={<NoOralFavoriteQuestions isCategory={categoryId !== undefined} />}
    >
      {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(question => (
              <OralFavoriteQuestionItem
                key={question.questionId}
                question={question}
              />
            ))}
          {(hasNextPage || isFetchingNextPage || isFetchNextPageError) && (
            <li className="flex flex-col">
              <InfiniteQueryFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={fetchNextPage}
              />
            </li>
          )}
        </>
      )}
    </SuspenseInfiniteQuery>
  )
}

const OralFavoriteQuestionListSkeleton = () => (
  <>
    <OralFavoriteQuestionItemSkeleton />
    <OralFavoriteQuestionItemSkeleton />
    <OralFavoriteQuestionItemSkeleton />
  </>
)

type OralFavoriteQuestionListErrorProps = { reset: () => void }

const OralFavoriteQuestionListError: React.FC<OralFavoriteQuestionListErrorProps> = ({ reset }) => (
  <li>
    <Empty role="alert">
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <CircleAlert />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie udało się wczytać ulubionych</EmptyTitle>
        <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={reset}>Spróbuj ponownie</Button>
      </EmptyContent>
    </Empty>
  </li>
)
