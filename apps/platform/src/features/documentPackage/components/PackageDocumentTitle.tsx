import type { DocumentPackageCandidate } from '@inzpro/api-contracts/modules/learning-content/responses'
import { ItemTitle } from '@inzpro/ui/components/item'
import type React from 'react'
import { cn } from 'tailwind-variants'

type PackageDocumentTitleProps = Omit<React.ComponentProps<typeof ItemTitle>, 'children'> & {
  document: Pick<DocumentPackageCandidate, 'abbreviation' | 'title'>
}

export const PackageDocumentTitle: React.FC<PackageDocumentTitleProps> = ({
  document,
  className,
  ...props
}) => (
  <ItemTitle
    className={cn('block', className)}
    {...props}
  >
    {document.abbreviation}{' '}
    <span className="text-muted-foreground font-normal">{document.title}</span>
  </ItemTitle>
)
