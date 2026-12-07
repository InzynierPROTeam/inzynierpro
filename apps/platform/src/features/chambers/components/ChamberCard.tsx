import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { AtSign, ExternalLinkIcon } from 'lucide-react'
import type React from 'react'
import { CardSubsection } from '~platform/components/CardSubsection'
import { DetailItemSkeleton } from '~platform/components/DetailItem'
import { ExternalLink } from '~platform/components/ExternalLink'

import type { ChamberDetails } from '../utils'
import { ChamberOffices } from './ChamberOffices'
import { ChamberWebsites } from './ChamberWebsites'

type ChamberCardProps = { chamber: ChamberDetails; action?: React.ReactElement }

export const ChamberCard: React.FC<ChamberCardProps> = ({ chamber, action }) => (
  <Card>
    <CardHeader>
      <CardTitle className="font-semibold">
        <h2>{chamber.name}</h2>
      </CardTitle>
      <CardDescription>{chamber.shortName}</CardDescription>
      {action && <CardAction>{action}</CardAction>}
    </CardHeader>
    <CardContent className="flex flex-col gap-8">
      {chamber.websites.length === 0 && chamber.primaryOffice === undefined ? (
        <NoChamberContacts />
      ) : (
        <>
          {chamber.websites.length > 0 && <ChamberWebsites websites={chamber.websites} />}
          {chamber.primaryOffice && (
            <ChamberOffices
              primaryOffice={chamber.primaryOffice}
              otherOffices={chamber.otherOffices}
            />
          )}
        </>
      )}
    </CardContent>
    {chamber.checkedAt && (
      <ChamberCardFooter
        checkedAt={chamber.checkedAt}
        sources={chamber.sources}
      />
    )}
  </Card>
)

export const ChamberCardSkeleton = () => (
  <Card aria-hidden>
    <CardHeader>
      <CardTitle>
        <TextSkeleton
          size="base"
          className="w-80 max-w-full"
        />
      </CardTitle>
      <CardDescription>
        <TextSkeleton
          size="sm"
          className="w-14"
        />
      </CardDescription>
    </CardHeader>
    <CardContent className="flex flex-col gap-8">
      <CardSubsection
        title={
          <TextSkeleton
            size="base"
            leading="snug"
            className="w-40"
          />
        }
      >
        <ItemGroup render={<ul />}>
          <DetailItemSkeleton />
          <DetailItemSkeleton />
          <DetailItemSkeleton />
        </ItemGroup>
      </CardSubsection>
    </CardContent>
    <CardFooter>
      <TextSkeleton
        size="xs"
        className="w-64 max-w-full"
      />
    </CardFooter>
  </Card>
)

type ChamberCardFooterProps = Pick<ChamberDetails, 'sources'> & {
  checkedAt: NonNullable<ChamberDetails['checkedAt']>
}

const ChamberCardFooter: React.FC<ChamberCardFooterProps> = ({ checkedAt, sources }) => (
  <CardFooter className="text-muted-foreground flex-wrap gap-x-2 gap-y-1 text-xs">
    <span>
      Sprawdzono <time dateTime={checkedAt}>{formatDate(checkedAt)}</time> na podstawie:
    </span>
    {sources.map((source, index) => (
      <ExternalLink
        key={source}
        href={source}
        className="hover:text-foreground inline-flex items-center gap-1 underline underline-offset-2"
      >
        {sources.length === 1 ? 'źródło' : `źródło ${index + 1}`}
        <ExternalLinkIcon
          aria-hidden
          className="size-3"
        />
      </ExternalLink>
    ))}
  </CardFooter>
)

const NoChamberContacts = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <AtSign />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Brak danych kontaktowych</EmptyTitle>
      <EmptyDescription>Nie mamy jeszcze danych kontaktowych tej izby.</EmptyDescription>
    </EmptyHeader>
  </Empty>
)
