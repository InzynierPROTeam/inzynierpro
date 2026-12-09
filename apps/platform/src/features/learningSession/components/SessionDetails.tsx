import type { SessionCountSettings } from '@inzpro/api-contracts/modules/learning/responses'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { List, Split } from 'lucide-react'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { QuestionCountDialog } from './QuestionCountDialog'

type ChildrenProps = { children: React.ReactNode }

export const SessionDetails: React.FC<ChildrenProps> = ({ children }) => (
  <ItemGroup
    render={<dl />}
    className="gap-8"
  >
    {children}
  </ItemGroup>
)

export const SessionDetail: React.FC<ChildrenProps> = ({ children }) => (
  <Item className="items-start p-0">{children}</Item>
)

export const SessionDetailIcon: React.FC<ChildrenProps> = ({ children }) => (
  <ItemMedia>
    <IconWrapper>{children}</IconWrapper>
  </ItemMedia>
)

export const SessionDetailContent: React.FC<ChildrenProps> = ({ children }) => (
  <ItemContent className="gap-1">{children}</ItemContent>
)

export const SessionDetailLabel: React.FC<ChildrenProps> = ({ children }) => (
  <ItemDescription render={<dt />}>{children}</ItemDescription>
)

export const SessionDetailValue: React.FC<ChildrenProps> = ({ children }) => (
  <ItemTitle
    render={<dd />}
    className="line-clamp-none text-base font-normal"
  >
    {children}
  </ItemTitle>
)

export const SessionDetailSkeleton = () => (
  <SessionDetail>
    <ItemMedia>
      <Skeleton className="size-10 rounded-full" />
    </ItemMedia>
    <SessionDetailContent>
      <TextSkeleton
        size="sm"
        className="w-24"
      />
      <TextSkeleton
        size="base"
        className="w-full max-w-64"
      />
    </SessionDetailContent>
  </SessionDetail>
)

export const SessionPathDetail = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SessionDetail>
      <SessionDetailIcon>
        <Split />
      </SessionDetailIcon>
      <SessionDetailContent>
        <SessionDetailLabel>Specjalność</SessionDetailLabel>
        <SessionDetailValue>
          {joinWithDivider([
            selectedPath.specialization.name,
            selectedPath.qualificationKind.name,
            selectedPath.qualificationScope.name,
          ])}
        </SessionDetailValue>
      </SessionDetailContent>
    </SessionDetail>
  )
}

type SessionCountDetailProps = {
  settings: SessionCountSettings
  count: QuestionCount
  onCountChange: (count: number) => Promise<void>
}

export const SessionCountDetail: React.FC<SessionCountDetailProps> = ({
  settings,
  count,
  onCountChange,
}) => (
  <SessionDetail>
    <SessionDetailIcon>
      <List />
    </SessionDetailIcon>
    <SessionDetailContent>
      <SessionDetailLabel>Liczba pytań</SessionDetailLabel>
      <SessionDetailValue>
        {count}
        {settings.canChangeQuestionCount && (
          <QuestionCountDialog
            settings={settings}
            count={count}
            onCountChange={onCountChange}
          />
        )}
      </SessionDetailValue>
    </SessionDetailContent>
  </SessionDetail>
)
