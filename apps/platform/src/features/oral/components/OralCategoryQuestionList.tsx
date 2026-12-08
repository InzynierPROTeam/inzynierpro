import { oralCategoryQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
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
import { RichText } from '@inzpro/ui/components/rich-text'
import { Link } from '@tanstack/react-router'
import { CircleAlert, FileQuestionMark } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import { QuestionListItem, QuestionListItemSkeleton } from '~platform/components/QuestionListItem'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { oralCategoryRouteApi } from '../utils'

export const OralCategoryQuestionList = () => (
  <ItemGroup render={<ul />}>
    <SuspenseQueryWrapper
      fallback={<OralCategoryQuestionListSkeleton />}
      errorFallback={({ reset }) => <OralCategoryQuestionListError reset={reset} />}
    >
      <OralCategoryQuestionListContent />
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const OralCategoryQuestionListContent = () => {
  const { id } = oralCategoryRouteApi.useParams()

  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={oralCategoryQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id, categoryId: id },
        query: {},
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={<NoOralCategoryQuestions />}
    >
      {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(question => (
              <QuestionListItem
                key={question.questionId}
                link={
                  <Link
                    to="/ustny/pytanie/$questionId"
                    params={{ questionId: question.questionId }}
                  />
                }
                isFavorite={question.isFavorite}
                hasNote={question.hasNote}
              >
                <RichText
                  content={question.body.content}
                  assets={question.body.assets}
                />
              </QuestionListItem>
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

const OralCategoryQuestionListSkeleton = () => (
  <>
    <QuestionListItemSkeleton />
    <QuestionListItemSkeleton />
    <QuestionListItemSkeleton />
  </>
)

const NoOralCategoryQuestions = () => (
  <li>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <FileQuestionMark />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Brak pytań w tej kategorii</EmptyTitle>
        <EmptyDescription>Pytania pojawią się tutaj, gdy zostaną opublikowane.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)

type OralCategoryQuestionListErrorProps = { reset: () => void }

const OralCategoryQuestionListError: React.FC<OralCategoryQuestionListErrorProps> = ({ reset }) => (
  <li>
    <Empty role="alert">
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <CircleAlert />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie udało się wczytać pytań</EmptyTitle>
        <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={reset}>Spróbuj ponownie</Button>
      </EmptyContent>
    </Empty>
  </li>
)
