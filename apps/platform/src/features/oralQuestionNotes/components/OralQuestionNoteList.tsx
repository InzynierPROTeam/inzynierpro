import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralQuestionNotesInfiniteQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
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
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { CircleAlert } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import { QuestionListItemSkeleton } from '~platform/components/QuestionListItem'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { NoQuestionNotes } from '~platform/features/questionNotes/components/NoQuestionNotes'
import { QuestionNoteListItemFooterSkeleton } from '~platform/features/questionNotes/components/QuestionNoteListItemFooter'
import { apiHttpClient } from '~platform/lib/api-client'

import { OralQuestionNoteListItem } from './OralQuestionNoteListItem'

type OralQuestionNoteListProps = { categoryId?: OralQuestionCategoryId }

export const OralQuestionNoteList: React.FC<OralQuestionNoteListProps> = ({ categoryId }) => (
  <ItemGroup render={<ul />}>
    <SuspenseQueryWrapper
      fallback={<OralQuestionNoteListSkeleton categoryId={categoryId} />}
      errorFallback={({ reset }) => <OralQuestionNoteListError reset={reset} />}
    >
      <OralQuestionNoteListContent categoryId={categoryId} />
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const OralQuestionNoteListContent: React.FC<OralQuestionNoteListProps> = ({ categoryId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={oralQuestionNotesInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
        query: { categoryId },
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={<NoQuestionNotes isCategory={categoryId !== undefined} />}
    >
      {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(question => (
              <OralQuestionNoteListItem
                key={question.questionId}
                question={question}
                description={categoryId === undefined && question.category.name}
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

const OralQuestionNoteListSkeleton: React.FC<OralQuestionNoteListProps> = ({ categoryId }) => {
  const description = categoryId === undefined && (
    <TextSkeleton
      size="xs"
      className="max-w-48"
    />
  )

  return (
    <>
      <QuestionListItemSkeleton
        description={description}
        footer={<QuestionNoteListItemFooterSkeleton />}
      />
      <QuestionListItemSkeleton
        description={description}
        footer={<QuestionNoteListItemFooterSkeleton />}
      />
      <QuestionListItemSkeleton
        description={description}
        footer={<QuestionNoteListItemFooterSkeleton />}
      />
    </>
  )
}

type OralQuestionNoteListErrorProps = { reset: () => void }

const OralQuestionNoteListError: React.FC<OralQuestionNoteListErrorProps> = ({ reset }) => (
  <li>
    <Empty role="alert">
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <CircleAlert />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie udało się wczytać notatek</EmptyTitle>
        <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={reset}>Spróbuj ponownie</Button>
      </EmptyContent>
    </Empty>
  </li>
)
