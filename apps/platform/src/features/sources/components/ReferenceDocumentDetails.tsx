import type { GetReferenceDocumentRes } from '@inzpro/api-client/modules/learning-content'
import { Badge } from '@inzpro/ui/components/badge'
import { buttonVariants } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { ExternalLink as ExternalLinkIcon } from 'lucide-react'
import type React from 'react'
import { ExternalLink } from '~platform/components/ExternalLink'

import { documentKindLabel, knowledgeDepthLabel, textKindLabel } from '../utils'

type ReferenceDocumentDetailsProps = { document: GetReferenceDocumentRes['document'] }

export const ReferenceDocumentDetails: React.FC<ReferenceDocumentDetailsProps> = ({ document }) => (
  <Card>
    <CardHeader>
      <Badge variant="outline">{documentKindLabel(document.kind)}</Badge>
    </CardHeader>
    <CardContent className="flex flex-col gap-1.5">
      <CardTitle>
        <h1>
          {document.abbreviation}{' '}
          <span className="text-muted-foreground font-normal">{document.title}</span>
        </h1>
      </CardTitle>
      {document.depth !== null && (
        <p className="text-muted-foreground text-sm">{knowledgeDepthLabel(document.depth)}</p>
      )}
      {document.partialScope !== null && (
        <p className="text-sm">Zakres częściowy: {document.partialScope}</p>
      )}
      {document.description !== null && (
        <CardDescription>
          <p>{document.description}</p>
        </CardDescription>
      )}
    </CardContent>
    <CardFooter className="flex-wrap justify-between gap-x-4 gap-y-2">
      <p className="text-muted-foreground text-xs">
        {joinWithDivider(
          [
            document.edition.label,
            textKindLabel(document.edition.textKind),
            `obowiązuje od ${formatDate(document.edition.effectiveFrom)}`,
          ],
          ' · ',
        )}
      </p>
      <ExternalLink
        href={document.edition.externalUrl}
        className={buttonVariants({ variant: 'ghost', size: 'xs', className: 'ms-auto' })}
      >
        Otwórz źródło zewnętrzne
        <ExternalLinkIcon
          aria-hidden="true"
          data-icon="inline-end"
        />
      </ExternalLink>
    </CardFooter>
  </Card>
)

export const ReferenceDocumentDetailsSkeleton = () => (
  <Card>
    <CardHeader>
      <TextSkeleton
        size="sm"
        className="w-20"
      />
    </CardHeader>
    <CardContent className="flex flex-col gap-1.5">
      <TextSkeleton
        size="base"
        className="max-w-lg"
      />
    </CardContent>
    <CardFooter className="flex-wrap justify-between gap-x-4 gap-y-2">
      <TextSkeleton
        size="xs"
        className="w-64"
      />
      <Skeleton className="ms-auto h-7 w-44 rounded-4xl" />
    </CardFooter>
  </Card>
)
